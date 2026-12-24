// Session report for Claude to coach from: node scripts/report.mjs [results/rounds.jsonl] [--last N] [--since ISO] [--json]
import fs from 'node:fs';
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const file = args.find(a => a.endsWith('.jsonl')) ?? 'results/rounds.jsonl';
if (!fs.existsSync(file)) { console.log(`No rounds yet (${file} is missing). Play a few spins first.`); process.exit(0); }
let R = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
if (opt('--since')) R = R.filter(r => r.ts >= opt('--since'));
if (opt('--last')) R = R.slice(-Number(opt('--last')));
const CHANCE = 342 / 37, CH3 = 7 / 37;
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN, f1 = x => Number.isFinite(x) ? x.toFixed(1) : '-', pct = x => Number.isFinite(x) ? (100 * x).toFixed(0) + '%' : '-';
const called = R.filter(r => r.miss !== null);
const stat = rs => ({ n: rs.length, miss: mean(rs.map(r => r.miss)), model: mean(rs.map(r => r.model_miss)), exact: rs.filter(r => r.miss === 0).length,
  within3: mean(rs.map(r => r.miss <= 3 ? 1 : 0)), lead: mean(rs.map(r => r.lead)), bias: mean(rs.map(r => r.signed)) });
const all = stat(called), half = Math.floor(called.length / 2);
const byLead = [...called].sort((a, b) => b.lead - a.lead), early = stat(byLead.slice(0, half)), late = stat(byLead.slice(half));
const groups = (key) => Object.fromEntries([...new Set(called.map(r => String(r[key])))].map(k => [k, stat(called.filter(r => String(r[key]) === k))]));
const out = { rounds: R.length, called: called.length, skipped: R.length - called.length, chance_miss: +CHANCE.toFixed(2), chance_within3: +CH3.toFixed(3),
  you: all, first_half: stat(called.slice(0, half)), second_half: stat(called.slice(half)), early_calls: early, late_calls: late, by_mode: groups('mode'), by_hints: groups('hints'),
  last: R.slice(-10).map(r => ({ mode: r.mode, guess: r.guess, actual: r.actual, model: r.model, miss: r.miss, model_miss: r.model_miss, lead: r.lead, signed: r.signed })) };
if (args.includes('--json')) { console.log(JSON.stringify(out, null, 1)); process.exit(0); }
const line = (name, s) => `${name.padEnd(22)} n=${String(s.n).padStart(3)}  miss ${f1(s.miss).padStart(4)}  model ${f1(s.model).padStart(4)}  within 3: ${pct(s.within3).padStart(4)}  exact ${s.exact}  lead ${f1(s.lead)} s`;
console.log(`Spin Sense report: ${R.length} rounds, ${called.length} with a call (${out.skipped} skipped)`);
console.log(`Chance: average miss ${CHANCE.toFixed(1)} pockets, within 3 pockets ${pct(CH3)}, exact 1 in 37\n`);
console.log(line('all calls', all));
if (called.length >= 6) { console.log(line('first half', out.first_half)); console.log(line('second half', out.second_half));
  console.log(line('earliest calls', early)); console.log(line('latest calls', late)); }
for (const [k, s] of Object.entries(out.by_mode)) console.log(line(`mode ${k}`, s));
for (const [k, s] of Object.entries(out.by_hints)) console.log(line(`hints ${k === 'true' ? 'on' : 'off'}`, s));
const b = all.bias;
console.log(`\nDirection: mean signed miss ${f1(b)} pockets (${!Number.isFinite(b) || Math.abs(b) < 1.5 ? 'no clear lean' : b > 0 ? 'you call too far along the ball\'s path' : 'you call short of where the ball ends up'})`);
if (called.length < 20) console.log(`Note: ${called.length} calls is a small sample; differences under ~2 pockets are noise until about 20 rounds.`);
console.log('\nLast rounds (guess -> actual, model):');
for (const r of out.last) console.log(`  ${r.mode.padEnd(6)} ${String(r.guess ?? '-').padStart(2)} -> ${String(r.actual).padStart(2)}  miss ${r.miss ?? '-'}  model ${r.model} (${r.model_miss} off)  lead ${r.lead} s`);
