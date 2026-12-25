// Run locally, never at build time: node scripts/marketplace-premiums-build.mjs <individual_market_medical.xlsx> <2026 OEP County-Level Public Use File.csv> <out.json>
// The price sheet is 340 MB of XML, so it is streamed through `unzip -p` instead of a workbook library.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [pricesPath, signUpsPath, outPath] = process.argv.slice(2);
const READ_ON = '2026-12-25';
const STATES = {
  AK: 'Alaska', AL: 'Alabama', AR: 'Arkansas', AZ: 'Arizona', DE: 'Delaware', FL: 'Florida', HI: 'Hawaii', IA: 'Iowa', IN: 'Indiana',
  KS: 'Kansas', LA: 'Louisiana', MI: 'Michigan', MO: 'Missouri', MS: 'Mississippi', MT: 'Montana', NC: 'North Carolina', ND: 'North Dakota',
  NE: 'Nebraska', NH: 'New Hampshire', OH: 'Ohio', OK: 'Oklahoma', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', WI: 'Wisconsin', WV: 'West Virginia', WY: 'Wyoming',
};
const PRICE = { bronze40: ['Bronze', 40, 0], bronze50: ['Bronze', 50, 0], bronze60: ['Bronze', 60, 0], benchmark40: ['Silver', 40, 1] };

const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const plain = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const number = (s) => Number(String(s).replace(/[$,\s]/g, ''));

const shared = [...execFileSync('unzip', ['-p', pricesPath, 'xl/sharedStrings.xml'], { maxBuffer: 2 ** 28 }).toString('utf8').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
  plain([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')),
);
const column = (letters) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

async function* sheetRows() {
  const sheet = spawn('unzip', ['-p', pricesPath, 'xl/worksheets/sheet1.xml']);
  sheet.stdout.setEncoding('utf8');
  let rest = '';
  for await (const chunk of sheet.stdout) {
    rest += chunk;
    let from = 0;
    for (let end; (end = rest.indexOf('</row>', from)) >= 0; from = end + 6) {
      const cells = [];
      for (const [, letters, attributes, inner] of rest.slice(rest.indexOf('<row', from), end).matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const value = inner?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        cells[column(letters)] = value === undefined ? '' : /t="s"/.test(attributes) ? shared[Number(value)] : plain(value);
      }
      yield cells;
    }
    rest = rest.slice(from);
  }
}

const counties = new Map();
let header;
for await (const cells of sheetRows()) {
  if (!header) {
    const names = Array.from(cells, (name) => (name ?? '').replace(/\s+/g, ' ').trim());
    if (names.includes('Metal Level')) header = names;
    continue;
  }
  const at = (name) => cells[header.indexOf(name)];
  const fips = at('FIPS County Code');
  if (!counties.has(fips)) counties.set(fips, { state: STATES[at('State Code')], plans: [] });
  counties.get(fips).plans.push({
    metal: at('Metal Level').replace('Expanded ', ''),
    price: Object.fromEntries([40, 50, 60].map((age) => [age, number(at(`Premium Adult Individual Age ${age}`))])),
  });
}

const [columns, ...lines] = readFileSync(signUpsPath, 'utf8').trim().split(/\r?\n/).map((line) => [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]));
const signUps = new Map(lines.map((r) => [r[columns.indexOf('County_FIPS_Cd')].padStart(5, '0'), number(r[columns.indexOf('Cnsmr')]) || 0]));

const priced = [...counties].map(([fips, { state, plans }]) => {
  if (!state) throw new Error(`county ${fips} is in a state without a name`);
  const nth = ([metal, age, index]) => plans.filter((p) => p.metal === metal).map((p) => p.price[age]).sort((a, b) => a - b)[index];
  const row = { state, weight: signUps.get(fips) ?? 0, ...Object.fromEntries(Object.entries(PRICE).map(([key, pick]) => [key, nth(pick)])) };
  if (Object.keys(PRICE).some((key) => !(row[key] > 0))) throw new Error(`county ${fips} has a missing price`);
  return row;
});
const average = (rows) => {
  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  return { signUps: total, ...Object.fromEntries(Object.keys(PRICE).map((key) => [key, +(rows.reduce((sum, r) => sum + r[key] * r.weight, 0) / total).toFixed(3)])) };
};
const names = [...new Set(priced.map((r) => r.state))].sort();
const data = {
  planYear: 2027,
  readOn: READ_ON,
  counties: priced.length,
  sources: { 'cms-2027-bronze-premium': sha(pricesPath), 'cms-2026-county-sign-ups': sha(signUpsPath) },
  average: average(priced),
  states: names.map((state) => ({ state, ...average(priced.filter((r) => r.state === state)) })),
};
writeFileSync(outPath, `${JSON.stringify(data, null, 1).replace(/\{\s+"state"[^}]+\}/g, (row) => row.replace(/\s+/g, ' '))}\n`);
console.log(priced.length, 'counties', names.length, 'states', data.average);
