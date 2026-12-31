import { createContext, useContext } from 'react';
import { Easing } from 'react-native-reanimated';
// b: bagian amplop yang gelap (dalam dan tutupnya)
const E = (pokok, anak, pribadi, simpan) => ({ pokok, anak, pribadi, simpan, jingga: ['#FFB78A', '#EB8549'], ungu: ['#CBB2FF', '#9A78E6'], langit: ['#8EDCF0', '#42B2CE'] });
export const PALET = {
  laut: { n: 'Laut', bg: '#F0EFE0', kertas: '#FFFFFF', tinta: '#22346B', pudar: '#56608A', garis: '#D6D8CB', aksi: '#304B8E', aksiT: '#FFFFFF', lembut: '#DDE6E4', slip: '#FFFFFF', slipG: '#C5CDD9', at: '#1D2C5C', awas: '#A81E3B', awasL: '#FFDDE4', env: E(['#83D7EA', '#4688BD'], ['#F7B7A3', '#E07F62'], ['#F3D27A', '#CF9C2B'], ['#A6D6B4', '#5DA577']) },
  nota: { n: 'Nota', bg: '#E6ECF9', kertas: '#FFFFFF', tinta: '#1B2566', pudar: '#4F5A8C', garis: '#CBD5EE', aksi: '#2A3DB8', aksiT: '#FFFFFF', lembut: '#D3DDF5', slip: '#FFFFFF', slipG: '#B9C6EA', at: '#1B2566', awas: '#A81E3B', awasL: '#FFDDE4', env: E(['#8DB2FF', '#5C86EA'], ['#FFA6BF', '#EC6F95'], ['#FFD75E', '#DFA41F'], ['#86DBB7', '#43AF83']) },
  pandan: { n: 'Pandan', bg: '#E8F2E4', kertas: '#FFFFFF', tinta: '#143B2A', pudar: '#476555', garis: '#C9DDC5', aksi: '#1C6B45', aksiT: '#FFFFFF', lembut: '#D2E6CC', slip: '#FFFFFF', slipG: '#BCD3BC', at: '#143B2A', awas: '#A81E3B', awasL: '#FFDDE4', env: E(['#9AD58A', '#5BA84C'], ['#FFB4A0', '#E67C62'], ['#F8DA6A', '#D6A425'], ['#8FCFE2', '#4A9FBB']) },
  malam: { n: 'Malam', gelap: true, bg: '#11152B', kertas: '#1C2140', tinta: '#EEF1FF', pudar: '#A7B0D8', garis: '#323A63', aksi: '#8DA2FF', aksiT: '#11152B', lembut: '#262D54', slip: '#F3F5FF', slipG: '#B9C6EA', at: '#141A45', awas: '#FF9DB0', awasL: '#4A1F30', env: E(['#8DB2FF', '#5C86EA'], ['#FFA6BF', '#EC6F95'], ['#FFD75E', '#DFA41F'], ['#86DBB7', '#43AF83']) },
};
export const ThemeCtx = createContext(PALET.laut), useC = () => useContext(ThemeCtx);
export const FONTS = { G4: require('../assets/fonts/Gabarito_400Regular.ttf'), G5: require('../assets/fonts/Gabarito_500Medium.ttf'), G6: require('../assets/fonts/Gabarito_600SemiBold.ttf'), G7: require('../assets/fonts/Gabarito_700Bold.ttf') };
export const OUT = Easing.bezier(0.22, 1, 0.36, 1), IO = Easing.bezier(0.65, 0, 0.2, 1);
