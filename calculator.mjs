import {readFileSync} from 'node:fs';
import {tinyMT} from './tinymt.mjs';

const read = file => JSON.parse(readFileSync(new URL('./data/' + file, import.meta.url), 'utf8'));
export const tree = read('tree.json');
const families = [read('heroic-tragedy.json'), read('undying-hate.json')];

export function calculator(type, socketId) {
  const family = families.find(f => f.type === type);
  const socket = tree.sockets.find(s => s.id === socketId);
  if (!family) throw new RangeError('Use 6 for Heroic Tragedy or 7 for Undying Hate');
  if (!socket) throw new RangeError('Unknown ordinary jewel socket on tree 1_0');
  const index = tree.slots.indexOf(socketId);
  if (index < 0 || index !== socket.index) throw new Error('Socket index mismatch');
  const pool = family.notables.filter(entry => entry.weight > 0);

  function hidden(seed) {
    if (!Number.isInteger(seed) || seed < family.min || seed > family.max) {
      throw new RangeError(`Expected an integer seed from ${family.min} to ${family.max}`);
    }
    const rng = tinyMT([seed, type, family.revision, index, 0]);
    return (rng.word() & 0xffff) ^ 0x8000;
  }

  function choose(nodeId, value) {
    const rng = tinyMT([nodeId, value, 12345]);
    rng.below(101);
    let total = 0, chosen;
    for (const entry of pool) {
      total += entry.weight;
      if (rng.below(total) < entry.weight) chosen = entry;
    }
    return chosen.name;
  }

  function predict(seed) {
    const value = hidden(seed);
    const names = socket.notables.map(node => choose(node.id, value));
    return {seed, hidden: value, names};
  }

  // Repeated terms require distinct occurrences. Keep every matching seed.
  function* search(terms) {
    const required = new Map();
    for (const name of terms) {
      if (!pool.some(entry => entry.name === name)) throw new Error('Unknown active notable: ' + name);
      required.set(name, (required.get(name) ?? 0) + 1);
    }
    const filters = [...required];
    for (let seed = family.min; seed <= family.max; seed++) {
      const result = predict(seed);
      if (filters.every(([name, count]) => result.names.filter(n => n === name).length >= count)) {
        yield result;
      }
    }
  }
  return {family, socket, hidden, choose, predict, search};
}
