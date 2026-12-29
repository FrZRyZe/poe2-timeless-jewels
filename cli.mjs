import {calculator, tree} from './calculator.mjs';

const usage = [
  'node cli.mjs sockets',
  'node cli.mjs predict TYPE SOCKET_ID SEED',
  'node cli.mjs search TYPE SOCKET_ID "REPLACEMENT" ...',
  'node cli.mjs export TYPE SOCKET_ID',
].join('\n');

function main([command, type, id, ...args]) {
  if (command === 'sockets' && type === undefined) {
    for (const s of tree.sockets) console.log(s.id, s.index, s.notables.map(n => n.name).join(' | '));
    return;
  }
  if (!['predict', 'search', 'export'].includes(command) || !id) throw new Error(usage);
  const calc = calculator(Number(type), Number(id));
  if (command === 'predict' && args.length === 1) {
    const {seed, hidden, names} = calc.predict(Number(args[0]));
    console.log(`${calc.family.name} / seed ${seed} / socket ${id} / index ${calc.socket.index} / hidden ${hidden}`);
    calc.socket.notables.forEach((n, i) => console.log(`${n.id}  ${n.name} → ${names[i]}`));
  } else if (command === 'search' && args.length) {
    const matches = [...calc.search(args)];
    console.log(matches.length + ' matching seeds');
    console.log(matches.map(row => row.seed).join(', '));
  } else if (command === 'export' && !args.length) {
    const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
    console.log(['Seed', 'Hidden', ...calc.socket.notables.map(n => n.name)].map(quote).join(','));
    for (const row of calc.search([])) console.log([row.seed, row.hidden, ...row.names.map(quote)].join(','));
  } else throw new Error(usage);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
