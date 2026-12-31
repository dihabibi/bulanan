-- Bulanan: tabel, izin, permintaan akses, dan email. Satu berkas, dijalankan sekali di SQL Editor. Aman dijalankan ulang.
-- Emailnya belum menyala sampai kunci Resend dipasang. Perintahnya ada di bagian Email.
--
-- Pegangan keamanannya:
--   * Kunci publik ada di situs, jadi siapa pun bisa memanggil API ini. Tamu (anon) hanya boleh memanggil bln_info,
--     dan jawabannya cuma nama pemilik.
--   * Yang belum diizinkan tidak bisa membaca apa pun. Yang sudah diizinkan hanya membaca amplop yang dibuka pemilik.
--     Aturan itu dijaga di sini (RLS), bukan di aplikasi.
--   * Yang "ikut mencatat" hanya bisa menambah pengeluaran, serta mengubah catatannya sendiri.
--   * Tidak ada hak DELETE dari aplikasi. "Hapus" berarti deleted = true. Menghapus sungguhan lewat bln_delete.
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

begin;

/* ---------- Tabel ---------- */
create table if not exists public.bln_books (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  ver int not null default 1, -- naik setiap amplop yang terlihat berubah, supaya HP orang lain memuat ulang
  created_at timestamptz not null default now()
);
-- Amplop yang hanya boleh dilihat pemilik. Tabel sendiri, supaya orang lain tidak tahu apa saja yang disembunyikan.
create table if not exists public.bln_hidden (
  book_id uuid primary key references public.bln_books on delete cascade,
  env text[] not null default '{}'
);
create table if not exists public.bln_members (
  book_id uuid references public.bln_books on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role text not null check (role in ('owner', 'catat', 'lihat')),
  name text check (char_length(name) <= 60),
  email text check (char_length(email) <= 320),
  created_at timestamptz not null default now(),
  primary key (book_id, user_id)
);
-- Semua isi catatan. kind: env (amplop), jatah (jatah per bulan), tx (uang keluar dan masuk), tagihan, bulan (bulan yang sudah ditutup).
-- env: amplop pemilik baris ini, diisi sendiri oleh bln_jaga. Dipakai untuk memeriksa siapa yang boleh melihat.
create table if not exists public.bln_rows (
  book_id uuid references public.bln_books on delete cascade,
  kind text not null check (kind in ('env', 'jatah', 'tx', 'tagihan', 'bulan')),
  id text not null check (char_length(id) between 1 and 80 and left(id, 2) <> '__'),
  env text,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  deleted boolean not null default false,
  created_by uuid,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (book_id, kind, id),
  constraint bln_rows_ukuran check (octet_length(data::text) <= 2048)
);
create table if not exists public.bln_invites (
  code text primary key,
  book_id uuid not null references public.bln_books on delete cascade,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.bln_requests (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.bln_books on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  name text not null check (char_length(name) <= 60),
  email text check (char_length(email) <= 320),
  role text not null check (role in ('catat', 'lihat')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (book_id, user_id)
);
-- Kapan saja seseorang minta izin, untuk membatasi pengajuan ulang. Tidak bisa dibaca lewat API.
create table if not exists public.bln_request_log (
  book_id uuid not null references public.bln_books on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  at timestamptz not null default now()
);
create index if not exists bln_members_user on public.bln_members (user_id);
create index if not exists bln_rows_baru on public.bln_rows (book_id, updated_at);
create index if not exists bln_invites_book on public.bln_invites (book_id) where not revoked;
create index if not exists bln_requests_user on public.bln_requests (user_id);
create index if not exists bln_request_log_orang on public.bln_request_log (book_id, user_id, at);

/* ---------- Siapa boleh melihat ---------- */
create or replace function public.bln_role(p_book uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.role from public.bln_members m where m.book_id = p_book and m.user_id = (select auth.uid())
$$;
-- env kosong: baris yang bukan milik amplop tertentu (penanda bulan ditutup), boleh dilihat semua anggota.
create or replace function public.bln_lihat(p_book uuid, p_env text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.role = 'owner' or p_env is null or not exists (select 1 from public.bln_hidden h where h.book_id = p_book and p_env = any (h.env))
    from public.bln_members m where m.book_id = p_book and m.user_id = (select auth.uid())), false)
$$;

/* ---------- Penjaga baris ---------- */
create or replace function public.bln_jaga() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.book_id is distinct from old.book_id or new.kind is distinct from old.kind or new.id is distinct from old.id then
      raise exception 'Catatan ini tidak bisa dipindah ke tempat lain.' using errcode = '42501';
    end if;
    if new.data = old.data and new.deleted = old.deleted then return null; end if; -- tidak ada yang berubah, jangan memicu kabar
  end if;
  new.env := case new.kind when 'env' then new.id when 'bulan' then null else coalesce(new.data ->> 'e', '_rusak') end;
  new.created_by := case tg_op when 'INSERT' then auth.uid() else old.created_by end; -- tidak bisa mengaku-aku catatan orang lain
  new.updated_by := auth.uid();
  new.updated_at := clock_timestamp();
  if tg_op = 'UPDATE' and new.updated_at <= old.updated_at then new.updated_at := old.updated_at + interval '1 microsecond'; end if;
  return new;
end $$;
drop trigger if exists bln_jaga on public.bln_rows;
create trigger bln_jaga before insert or update on public.bln_rows for each row execute function public.bln_jaga();

-- Paket gratis hanya 500 MB untuk semua orang. 40.000 baris cukup untuk belasan tahun.
create or replace function public.bln_batas() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b uuid; n bigint;
begin
  for b in select distinct x.book_id from baru x loop
    select count(*) into n from public.bln_rows r where r.book_id = b;
    if n > 40000 then raise exception 'Catatan online sudah penuh. Hapus catatan lama dulu.'; end if;
  end loop;
  return null;
end $$;
drop trigger if exists bln_batas on public.bln_rows;
create trigger bln_batas after insert on public.bln_rows referencing new table as baru for each statement execute function public.bln_batas();

/* ---------- Pemilik: membuat, mengatur, menghapus ---------- */
create or replace function public.bln_pemilik(p_book uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Masuk dulu untuk melanjutkan.' using errcode = '28000'; end if;
  -- Catatan orang lain dan catatan yang tidak ada dijawab sama, supaya tidak bisa ditebak-tebak.
  if public.bln_role(p_book) is distinct from 'owner' then raise exception 'Hanya pemilik catatan yang bisa melakukan ini.'; end if;
end $$;

create or replace function public.bln_nama(t text) returns text
language sql immutable set search_path = '' as $$ select left(btrim(regexp_replace(coalesce(t, ''), '[[:space:][:cntrl:]]+', ' ', 'g')), 60) $$;

-- Satu orang satu catatan. Sudah punya: dikembalikan yang itu, jadi aman ditekan dua kali.
create or replace function public.bln_create(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); b uuid; nm text := coalesce(nullif(public.bln_nama(p_name), ''), 'Tanpa nama');
begin
  if me is null then raise exception 'Masuk dulu untuk melanjutkan.' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtextextended('bln' || me::text, 0));
  select x.id into b from public.bln_books x where x.owner = me;
  if b is not null then return b; end if;
  insert into public.bln_books (owner, name) values (me, nm) returning id into b;
  insert into public.bln_members (book_id, user_id, role, name, email) select b, me, 'owner', nm, left(u.email, 320) from auth.users u where u.id = me;
  insert into public.bln_hidden (book_id) values (b);
  return b;
end $$;

create or replace function public.bln_set_hidden(p_book uuid, p_env text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.bln_pemilik(p_book);
  if cardinality(p_env) > 200 then raise exception 'Terlalu banyak amplop.'; end if;
  insert into public.bln_hidden (book_id, env) values (p_book, coalesce(p_env, '{}')) on conflict (book_id) do update set env = excluded.env;
  update public.bln_books b set ver = b.ver + 1 where b.id = p_book;
end $$;

create or replace function public.bln_delete(p_book uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.bln_pemilik(p_book);
  delete from public.bln_books b where b.id = p_book;
end $$;

/* ---------- Link permintaan ---------- */
-- 24 huruf dan angka dari 244 bit acak. Tanpa - dan _ di ujung, karena WhatsApp kadang memotongnya dari link.
create or replace function public.bln_new_invite(p_book uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  c := left(translate(encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'base64'), '+/=', 'xY'), 24);
  insert into public.bln_invites (code, book_id) values (c, p_book);
  return c;
end $$;
create or replace function public.bln_invite(p_book uuid, p_new boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  perform public.bln_pemilik(p_book);
  perform 1 from public.bln_books b where b.id = p_book for update; -- dua HP menekan bersamaan tetap dapat satu link
  if p_new then update public.bln_invites i set revoked = true where i.book_id = p_book and not i.revoked;
  else select i.code into c from public.bln_invites i where i.book_id = p_book and not i.revoked order by i.created_at desc limit 1; end if;
  return coalesce(c, public.bln_new_invite(p_book));
end $$;

/* ---------- Orang lain: membuka link dan minta izin ---------- */
-- Hanya nama pemilik dan keadaan permintaannya sendiri. Tidak ada angka, amplop, atau catatan.
create or replace function public.bln_info(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b uuid; me uuid := auth.uid(); nm text;
begin
  select i.book_id, x.name into b, nm from public.bln_invites i join public.bln_books x on x.id = i.book_id where i.code = p_code and not i.revoked;
  if b is null then raise exception 'Link ini sudah tidak berlaku. Minta link baru ke orang yang mengirimnya.' using hint = 'link'; end if;
  if me is null then return jsonb_build_object('owner', nm, 'mine', null, 'book', null); end if;
  return jsonb_build_object('owner', nm,
    'mine', case when public.bln_role(b) is not null then public.bln_role(b)
      else (select q.status from public.bln_requests q where q.book_id = b and q.user_id = me and q.status in ('pending', 'rejected')) end,
    'book', case when public.bln_role(b) is not null then b end);
end $$;

create or replace function public.bln_ask(p_code text, p_role text, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare b uuid; me uuid := auth.uid(); nm text; em text;
begin
  if me is null then raise exception 'Masuk dulu untuk minta izin.' using errcode = '28000'; end if;
  select i.book_id into b from public.bln_invites i where i.code = p_code and not i.revoked;
  if b is null then raise exception 'Link ini sudah tidak berlaku. Minta link baru ke orang yang mengirimnya.' using hint = 'link'; end if;
  if p_role is null or p_role not in ('catat', 'lihat') then raise exception 'Pilih dulu izin yang kamu minta.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('bln' || b::text || me::text, 0)); -- tombol yang ditekan dua kali
  if public.bln_role(b) is not null then raise exception 'Kamu sudah punya akses ke catatan ini.'; end if;
  if exists (select 1 from public.bln_requests q where q.book_id = b and q.user_id = me and q.status = 'pending') then raise exception 'Permintaanmu sudah terkirim. Tunggu jawabannya dulu.'; end if;
  select left(u.email, 320) into em from auth.users u where u.id = me;
  nm := coalesce(nullif(public.bln_nama(p_name), ''), nullif(split_part(coalesce(em, ''), '@', 1), ''), 'Tanpa nama');
  if (select count(*) from public.bln_request_log l where l.book_id = b and l.user_id = me and l.at > now() - interval '7 days') >= 3 then
    raise exception 'Kamu sudah tiga kali minta izin minggu ini. Hubungi pemiliknya langsung, atau coba lagi beberapa hari lagi.'; end if;
  if (select count(*) from public.bln_requests q where q.book_id = b and q.status = 'pending') >= 50 then raise exception 'Permintaan untuk catatan ini sedang menumpuk. Coba lagi nanti.'; end if;
  delete from public.bln_request_log l where l.user_id = me and l.at < now() - interval '30 days';
  insert into public.bln_request_log (book_id, user_id) values (b, me);
  -- id ikut diganti: layar pemilik yang masih menampilkan permintaan lama tidak bisa menerima yang baru tanpa sadar
  insert into public.bln_requests (book_id, user_id, name, email, role) values (b, me, nm, em, p_role)
    on conflict (book_id, user_id) do update set id = gen_random_uuid(), name = excluded.name, email = excluded.email, role = excluded.role, status = 'pending', created_at = now(), decided_at = null;
end $$;

create or replace function public.bln_cancel(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.bln_requests q using public.bln_invites i where i.code = p_code and q.book_id = i.book_id and q.user_id = auth.uid() and q.status = 'pending';
end $$;

/* ---------- Pemilik: memutuskan dan mengatur orang ---------- */
create or replace function public.bln_decide(p_request uuid, p_accept boolean, p_role text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare q public.bln_requests; r text;
begin
  select * into q from public.bln_requests x where x.id = p_request for update;
  perform public.bln_pemilik(q.book_id);
  if q.status <> 'pending' then raise exception 'Permintaan ini sudah dijawab.'; end if;
  r := coalesce(p_role, q.role);
  if p_accept is null or r not in ('catat', 'lihat') then raise exception 'Izin ini tidak bisa diberikan.'; end if;
  update public.bln_requests x set status = case when p_accept then 'accepted' else 'rejected' end, decided_at = now() where x.id = q.id;
  if p_accept then insert into public.bln_members (book_id, user_id, role, name, email) values (q.book_id, q.user_id, r, q.name, q.email) on conflict (book_id, user_id) do nothing; end if;
end $$;
create or replace function public.bln_set_role(p_book uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.bln_pemilik(p_book);
  if p_role is null or p_role not in ('catat', 'lihat') then raise exception 'Izin ini tidak bisa diberikan.'; end if;
  update public.bln_members m set role = p_role where m.book_id = p_book and m.user_id = p_user and m.role <> 'owner';
  if not found then raise exception 'Orang ini sudah tidak punya akses.'; end if;
end $$;
create or replace function public.bln_remove(p_book uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.bln_pemilik(p_book);
  delete from public.bln_members m where m.book_id = p_book and m.user_id = p_user and m.role <> 'owner';
  if not found then raise exception 'Orang ini sudah tidak punya akses.'; end if;
end $$;
create or replace function public.bln_leave(p_book uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Masuk dulu untuk melanjutkan.' using errcode = '28000'; end if;
  if public.bln_role(p_book) = 'owner' then raise exception 'Ini catatanmu sendiri.'; end if;
  delete from public.bln_members m where m.book_id = p_book and m.user_id = auth.uid();
end $$;

/* ---------- Email ke pemilik setiap ada yang minta izin ---------- */
-- Dikirim lewat Resend. Kuncinya disimpan terenkripsi di Vault dengan nama bulanan_resend, tidak pernah ditulis di berkas ini.
--   select public.email_pasang('KUNCI_RESEND');   memasang kunci lalu mengirim email percobaan
--   select public.email_cek();                    hasil email terakhir, dalam kalimat biasa
--   select public.email_matikan();                berhenti mengirim email
-- Kunci juga bisa dipasang dari halaman Vault di Supabase, asal namanya bulanan_resend.
create table if not exists public.bln_mail_log (id bigint not null, at timestamptz not null default now()); -- nomor kiriman saja, isinya tidak disimpan

create or replace function public.bln_kirim(p_to text, p_subject text, p_lines text[], p_button text, p_url text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare k text; n bigint; aman text;
begin
  select v.decrypted_secret into k from vault.decrypted_secrets v where v.name = 'bulanan_resend'; k := btrim(coalesce(k, ''), E' \t\r\n''"');
  if k = '' or coalesce(p_to, '') = '' then return null; end if;
  -- Nama ditulis sendiri oleh yang meminta, jadi tidak boleh ikut terbaca sebagai HTML.
  select string_agg('<p style="margin:0 0 14px">' || replace(replace(replace(replace(l, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;') || '</p>', '' order by i) into aman from unnest(p_lines) with ordinality z(l, i);
  select net.http_post(url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'User-Agent', 'Bulanan', 'Authorization', 'Bearer ' || k),
    body := jsonb_build_object('from', 'Bulanan <onboarding@resend.dev>', 'to', jsonb_build_array(p_to), 'subject', p_subject,
      'text', array_to_string(p_lines, E'\n\n') || E'\n\n' || p_button || E':\n' || p_url,
      'html', '<div style="max-width:480px;margin:0 auto;padding:24px 20px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:16px;line-height:1.5;color:#22346b">' || aman
        || '<p style="margin:24px 0 0"><a href="' || p_url || '" style="display:inline-block;padding:14px 24px;border-radius:14px;background:#304b8e;color:#ffffff;text-decoration:none;font-weight:600">' || p_button || '</a></p></div>'),
    timeout_milliseconds := 10000) into n;
  delete from public.bln_mail_log l where l.at < now() - interval '30 days'; insert into public.bln_mail_log (id) values (n); return n;
end $$;

create or replace function public.bln_mail() returns trigger
language plpgsql security definer set search_path = '' as $$
declare em text;
begin
  if new.status <> 'pending' or (tg_op = 'UPDATE' and old.id = new.id) then return null; end if;
  select x.email into em from public.bln_books b join auth.users x on x.id = b.owner where b.id = new.book_id;
  perform public.bln_kirim(em, format('%s minta akses ke catatan bulananmu', new.name), array[
    format('%s%s ingin %s.', new.name, coalesce(' (' || nullif(new.email, '') || ')', ''), case new.role when 'catat' then 'melihat dan ikut mencatat di catatan bulananmu' else 'melihat catatan bulananmu' end),
    format('Selama belum kamu izinkan, %s tidak bisa melihat apa pun.', new.name), format('Kalau kamu tidak kenal %s, abaikan saja email ini.', new.name)],
    'Lihat dan jawab', 'https://dihabibi.github.io/bulanan/?izin=' || new.book_id);
  return null;
exception when others then -- email yang gagal tidak boleh menggagalkan permintaannya
  raise warning 'Email permintaan izin tidak terkirim: %', sqlerrm; return null;
end $$;

-- p_email kosong: memakai email akun pertama yang pernah masuk ke Bulanan.
create or replace function public.email_pasang(p_key text, p_email text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare k text := btrim(coalesce(p_key, ''), E' \t\r\n''"'); em text := nullif(btrim(coalesce(p_email, '')), ''); s uuid;
begin
  if k !~ '^re_[A-Za-z0-9_]{8,}$' then return 'Belum dipasang. Kunci Resend selalu diawali re_ dan tanpa spasi. Salin ulang dari halaman API Keys di Resend.'; end if;
  select v.id into s from vault.secrets v where v.name = 'bulanan_resend';
  if s is null then perform vault.create_secret(k, 'bulanan_resend', 'Kunci Resend untuk email Bulanan'); else perform vault.update_secret(s, k); end if;
  if em is null then select u.email into em from auth.users u order by u.created_at limit 1; end if;
  if em is null then return 'Kunci tersimpan. Email percobaan belum dikirim karena belum ada yang pernah masuk ke Bulanan.'; end if;
  perform public.bln_kirim(em, 'Email dari Bulanan sudah menyala', array['Ini email percobaan. Mulai sekarang, setiap ada yang minta akses ke catatan bulananmu, kabarnya masuk ke sini.'], 'Buka Bulanan', 'https://dihabibi.github.io/bulanan/');
  return format('Kunci tersimpan. Email percobaan sedang dikirim ke %s. Tunggu sekitar 10 detik, lalu jalankan: select public.email_cek();', em);
end $$;

create or replace function public.email_cek() returns text
language plpgsql security definer set search_path = '' as $$
declare l public.bln_mail_log; c int; b text; e text; o boolean; w text;
begin
  if not exists (select 1 from vault.secrets v where v.name = 'bulanan_resend') then return 'Email belum menyala. Pasang kuncinya dulu dengan email_pasang.'; end if;
  select * into l from public.bln_mail_log x order by x.at desc, x.id desc limit 1;
  if l.id is null then return 'Kunci sudah terpasang, tapi belum ada email yang dikirim.'; end if;
  w := 'Email terakhir, jam ' || to_char(l.at at time zone 'Asia/Jakarta', 'HH24.MI') || ' WIB: ';
  select r.status_code, coalesce(r.content, ''), r.error_msg, r.timed_out into c, b, e, o from net._http_response r where r.id = l.id order by r.created desc limit 1;
  if not found then return w || case when l.at > now() - interval '2 minutes' then 'masih dikirim. Tunggu beberapa detik, lalu jalankan lagi.' else 'hasilnya sudah tidak tersimpan. Supabase cuma menyimpannya 6 jam.' end; end if;
  return w || case
    when c between 200 and 299 then 'terkirim. Kalau tidak ada di kotak masuk, cek folder Spam.'
    when b ilike '%own email address%' then 'ditolak. Resend cuma mau mengirim ke email yang dipakai mendaftar di Resend.'
    when c = 401 or b ilike '%api_key%' or b ilike '%api key%' then 'ditolak karena kuncinya salah atau sudah dihapus. Buat kunci baru di Resend, lalu pasang lagi.'
    when c = 429 then 'ditolak karena jatah email gratis hari ini sudah habis. Besok jalan lagi sendiri.'
    when c is null then 'Resend tidak bisa dihubungi. ' || coalesce(e, case when o then 'Waktunya habis.' else '' end)
    else 'ditolak Resend dengan kode ' || c || '. ' || left(b, 300) end;
end $$;

create or replace function public.email_matikan() returns text
language plpgsql security definer set search_path = '' as $$
begin
  delete from vault.secrets v where v.name = 'bulanan_resend';
  return case when found then 'Email dimatikan dan kuncinya dihapus dari sini. Hapus juga kuncinya di Resend.' else 'Email memang belum menyala.' end;
end $$;
drop trigger if exists bln_mail on public.bln_requests;
create trigger bln_mail after insert or update on public.bln_requests for each row execute function public.bln_mail();

/* ---------- Izin ---------- */
alter table public.bln_books enable row level security;
alter table public.bln_hidden enable row level security;
alter table public.bln_members enable row level security;
alter table public.bln_rows enable row level security;
alter table public.bln_invites enable row level security;
alter table public.bln_requests enable row level security;
alter table public.bln_request_log enable row level security;
alter table public.bln_mail_log enable row level security;
revoke all on public.bln_books, public.bln_hidden, public.bln_members, public.bln_rows, public.bln_invites, public.bln_requests, public.bln_request_log, public.bln_mail_log from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.bln_books, public.bln_hidden, public.bln_members, public.bln_rows, public.bln_requests to authenticated;
-- env, created_by, updated_by, dan updated_at tidak ada di daftar, jadi klien yang mencoba mengisinya langsung ditolak.
grant insert (book_id, kind, id, data, deleted), update (book_id, kind, id, data, deleted) on public.bln_rows to authenticated;

drop policy if exists lihat on public.bln_books;
create policy lihat on public.bln_books for select to authenticated using (public.bln_role(id) is not null);
drop policy if exists lihat on public.bln_hidden;
create policy lihat on public.bln_hidden for select to authenticated using (public.bln_role(book_id) = 'owner');
-- Anggota lain hanya melihat dirinya sendiri. Daftar lengkapnya untuk pemilik.
drop policy if exists lihat on public.bln_members;
create policy lihat on public.bln_members for select to authenticated using (user_id = (select auth.uid()) or public.bln_role(book_id) = 'owner');
drop policy if exists lihat on public.bln_requests;
create policy lihat on public.bln_requests for select to authenticated using (public.bln_role(book_id) = 'owner');
drop policy if exists lihat on public.bln_rows;
create policy lihat on public.bln_rows for select to authenticated using (public.bln_lihat(book_id, env));
drop policy if exists tambah on public.bln_rows;
create policy tambah on public.bln_rows for insert to authenticated with check (
  public.bln_role(book_id) = 'owner' or (public.bln_role(book_id) = 'catat' and kind = 'tx' and env not in ('_masuk', '_rusak') and public.bln_lihat(book_id, env)));
drop policy if exists ubah on public.bln_rows;
create policy ubah on public.bln_rows for update to authenticated using (public.bln_lihat(book_id, env)) with check (
  public.bln_role(book_id) = 'owner' or (public.bln_role(book_id) = 'catat' and kind = 'tx' and created_by = (select auth.uid()) and env not in ('_masuk', '_rusak') and public.bln_lihat(book_id, env)));

-- Supabase memberi EXECUTE ke anon dan authenticated secara bawaan, jadi dicabut dulu semuanya.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proname like 'bln\_%' or p.proname in ('email_pasang', 'email_cek', 'email_matikan')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.bln_info(text) to anon, authenticated;
grant execute on function public.bln_role(uuid), public.bln_lihat(uuid, text), public.bln_create(text), public.bln_set_hidden(uuid, text[]), public.bln_delete(uuid),
  public.bln_invite(uuid, boolean), public.bln_ask(text, text, text), public.bln_cancel(text), public.bln_decide(uuid, boolean, text),
  public.bln_set_role(uuid, uuid, text), public.bln_remove(uuid, uuid), public.bln_leave(uuid) to authenticated;

/* ---------- Kabar langsung ke perangkat lain (realtime) ---------- */
do $$
declare x text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach x in array array['bln_rows', 'bln_books', 'bln_members', 'bln_requests'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = x) then
      execute format('alter publication supabase_realtime add table public.%I', x);
    end if;
  end loop;
end $$;

commit;

-- Memberi tahu API bahwa ada tabel baru, lalu menampilkan hasilnya. Yang harus muncul: "Bulanan sudah siap".
notify pgrst, 'reload schema';
select case when count(*) = 8 then 'Bulanan sudah siap' else 'Belum lengkap, baru ' || count(*) || ' dari 8 tabel' end as hasil
from pg_tables where schemaname = 'public' and tablename in ('bln_books', 'bln_hidden', 'bln_members', 'bln_rows', 'bln_invites', 'bln_requests', 'bln_request_log', 'bln_mail_log');
