// 🎵 しまの うた（みんなの 1つ）と げんかんの うた（ひとりに 1つ）。
// もじれつ 17もじ = おと 16こ（0 = やすみ、1〜8 = ひくい〜たかい）＋ ねいろ 1こ。どの おとを ならべても にごらない 5つの おとだけ つかう
export const SONG_LEN = 16, PITCH = 8, STEP_MS = 190, RING_MS = 6000;
export const VOICES = [['🔔', 'すず'], ['🎹', 'ピアノ'], ['🎺', 'ラッパ'], ['🎸', 'ギター']];
export const FIRST = '13530030656530300';
export const EMPTY = '0'.repeat(SONG_LEN + 1);
export const isSong = (v) => typeof v === 'string' && /^[0-8]{16}[0-3]$/.test(v);
export const silent = (v) => !isSong(v) || /^0{16}/.test(v);
export function setNote(s, i, v) { // i = 16 は ねいろ。だめなら null
  if (!Number.isInteger(i) || i < 0 || i > SONG_LEN || !Number.isInteger(v) || v < 0 || v > (i === SONG_LEN ? VOICES.length - 1 : PITCH)) return null;
  return s.slice(0, i) + v + s.slice(i + 1);
}
const HZ = [0, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
export function note(sound, v, voice, vol = 1) {
  const f = HZ[v]; if (!f) return;
  if (voice === 0) { sound.tone(f * 2, 0.7, 'sine', 0.15 * vol); sound.tone(f * 4, 0.3, 'sine', 0.05 * vol); }
  else if (voice === 1) { sound.tone(f, 0.55, 'triangle', 0.2 * vol); sound.tone(f * 2, 0.2, 'sine', 0.06 * vol); }
  else if (voice === 2) sound.tone(f, 0.26, 'square', 0.06 * vol);
  else { sound.tone(f, 0.4, 'sawtooth', 0.05 * vol); sound.tone(f * 1.004, 0.4, 'sawtooth', 0.04 * vol); }
}
let timer = 0;
export function stopSong() { clearTimeout(timer); timer = 0; }
export function playSong(sound, get, { vol = 1, step, end, wait = 0 } = {}) { // get() = いまの うた（ならしながら かえられる）
  stopSong(); let k = 0;
  const go = () => {
    const s = get(); if (k >= SONG_LEN || !isSong(s)) { timer = 0; step?.(-1); return end?.(); }
    step?.(k); note(sound, +s[k], +s[SONG_LEN], vol); k++; timer = setTimeout(go, STEP_MS);
  };
  timer = setTimeout(go, wait);
}
