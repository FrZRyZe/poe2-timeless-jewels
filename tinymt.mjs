// PoE 2 variant of TinyMT32. All state assignments wrap to 32 bits.
const MAT1 = 0x8f7011ee;
const MAT2 = 0xfc78ff1f;
const TMAT = 0x3793fdff;
const RANGE = 2 ** 32;

export function tinyMT(keys) {
  if (![3, 5].includes(keys.length) || keys.some(k => k !== (k >>> 0))) {
    throw new RangeError('Expected three or five unsigned 32-bit words');
  }
  const s = new Uint32Array([0, MAT1, MAT2, TMAT]);

  // init_by_array for the two key lengths used here.
  for (let j = 0; j < 12; j++) {
    const i = j & 3, next = (j + 1) & 3, far = (j + 2) & 3, prev = (j + 3) & 3;
    if (j < 8) {
      const t = s[i] ^ s[next] ^ s[prev];
      const v = Math.imul(t ^ (t >>> 27), 1664525);
      s[next] += v;
      s[i] = v + i + (j === 0 ? keys.length : (keys[j - 1] ?? 0));
      s[far] += s[i];
    } else {
      const t = (s[i] + s[next] + s[prev]) >>> 0;
      const v = Math.imul(t ^ (t >>> 27), 1566083941);
      s[next] ^= v;
      s[i] = v - i;
      s[far] ^= s[i];
    }
  }

  function advance() {
    let x = (s[0] & 0x7fffffff) ^ s[1] ^ s[2];
    let y = s[3];
    y ^= y << 1;
    x ^= (x >>> 1) ^ y;
    s[0] = s[1];
    s[1] = s[2] ^ ((x & 1) ? MAT1 : 0);
    s[2] = y ^ (x << 10) ^ ((x & 1) ? MAT2 : 0);
    s[3] = x;
  }
  for (let i = 0; i < 8; i++) advance();

  function word() {
    advance();
    const t = (s[0] + (s[2] >>> 8)) >>> 0;
    return (s[3] ^ t ^ ((t & 1) ? TMAT : 0)) >>> 0;
  }
  function below(n) {
    if (!Number.isInteger(n) || n < 1 || n > RANGE) throw new RangeError('Invalid range');
    const limit = RANGE - RANGE % n;
    let v;
    do v = word(); while (v >= limit);
    return v % n;
  }
  return {word, below};
}
