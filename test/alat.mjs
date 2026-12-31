// Database tes: PGlite (Postgres asli di dalam Node) dengan bentuk seperti Supabase.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
export const SQL = readFileSync(new URL('../supabase/bulanan.sql', import.meta.url), 'utf8').replace(/^create extension.*$/gm, ''); // pg_net dan Vault ditiru di bawah
export const U = Object.fromEntries(['raka', 'sinta', 'wati', 'asing'].map((n, i) => [n, `00000000-0000-4000-8000-00000000000${i + 1}`]));
// bawaan: false = proyek Supabase baru, yang tidak otomatis membuka tabel dan fungsi baru lewat API
export async function buat({ email = false, bawaan = true } = {}) {
  const db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
    grant usage on schema auth to anon, authenticated; ${bawaan ? 'grant usage on schema public to anon, authenticated; alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;' : 'revoke usage on schema public from public; alter default privileges revoke execute on functions from public;'}
    create publication supabase_realtime; insert into auth.users values ${Object.entries(U).map(([n, id]) => `('${id}', '${n}@contoh.id')`).join()};`);
  if (email) await db.exec(`create schema vault; create table vault.decrypted_secrets (name text, decrypted_secret text); insert into vault.decrypted_secrets values ('bulanan_resend', 're_tes'); create schema net; create table net.antre (id bigserial, url text, headers jsonb, body jsonb);
    create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.antre (url, headers, body) values (url, headers, body) returning id $$;`);
  await db.exec(SQL); await db.exec(SQL); // dua kali: harus aman dijalankan ulang
  // Jalankan sebagai orang tertentu, persis seperti lewat API
  const as = async (who, q, a = []) => db.transaction(async t => {
    await t.query(`select set_config('request.jwt.claims', $1, true)`, [who ? JSON.stringify({ sub: U[who] }) : '']); await t.exec(`set local role ${who ? 'authenticated' : 'anon'}`);
    return (await t.query(q, a)).rows;
  });
  const row = (b, kind, id, data) => [`insert into bln_rows (book_id, kind, id, data) values ($1, $2, $3, $4) on conflict (book_id, kind, id) do update set data = excluded.data, deleted = false returning id`, [b, kind, id, data]];
  return { db, as, put: (who, b, kind, id, data) => as(who, ...row(b, kind, id, data)) };
}
