/** Checks the translation build step with a pretend DeepL. Sends nothing over the network. */
import assert from 'node:assert/strict';
import { deepl, due, fill, fromXml, maySpend, merge, places, published, toXml, valid } from './translate.mjs';
import { collectStrings } from './i18n-strings.mjs';

const { strings } = collectStrings();
for (const s of strings) assert.equal(fromXml(toXml(s)), s, 'text must survive the trip to DeepL and back');

const lang = { code: 'de', name: 'Deutsch', deepl: 'DE' };
const key = '**{0}** removes access within {1} working days. <a>See R&D</a>';
assert.equal(toXml(key), '<strong><v0>Acme</v0></strong> removes access within <v1>14</v1> working days. <a>See R&amp;D</a>');
assert.ok(valid(key, 'In {1} Tagen <a>R&D</a> **{0}**'));
assert.ok(!valid(key, 'In 14 Tagen <a>R&D</a> **{0}**'), 'a lost value is refused');
assert.ok(!valid(key, 'In {1} Tagen R&D **{0}**'), 'a lost link is refused');

/** Pretend server: `rules` answers a request, or returns nothing for the normal answer. */
function pretend({ limit = 1e6, rules = () => undefined } = {}) {
  const calls = [];
  const fetcher = async (url, init) => {
    const path = new URL(url).pathname;
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method: init.method, path, body });
    const special = rules({ path, body, calls });
    const [status, json] = special ?? (path === '/v2/usage' ? [200, { character_count: 0, character_limit: limit }] : path === '/v2/translate' ? [200, { translations: body.text.map((x) => ({ text: x.replace('removes', 'entfernt') })) }] : init.method === 'POST' ? [201, { glossary_id: 'g1' }] : [204, null]);
    return { ok: status < 300, status, json: async () => json };
  };
  return { calls, call: deepl('test:fx', fetcher, async () => undefined) };
}
const quiet = () => undefined;
const many = Array.from({ length: 100 }, (_, i) => `Sentence number ${i} removes something.`);
const texts = ['Incident Response Policy', ...many];

let have = {};
let p = pretend();
await fill(lang, texts, have, p.call, quiet);
assert.equal(Object.keys(have).length, 101);
assert.ok(p.calls.filter((c) => c.body?.glossary_id === 'g1').length === 3, 'sentences use the glossary of titles');
assert.equal(p.calls.at(-1).method, 'DELETE', 'the glossary is removed afterwards');

p = pretend({ limit: 50 });
await assert.rejects(fill(lang, texts, {}, p.call, quiet), /allowance has 50 left/);
assert.ok(!p.calls.some((c) => c.path === '/v2/translate'), 'nothing is spent when there is not enough left');

have = {};
p = pretend({ rules: ({ path, calls }) => (path === '/v2/translate' && calls.filter((c) => c.path === path).length > 2 ? [456, {}] : undefined) });
await assert.rejects(fill(lang, texts, have, p.call, quiet), /used up/);
assert.equal(Object.keys(have).length, 41, 'what was already translated is kept');

have = {};
p = pretend({ rules: ({ path, body }) => (path === '/v2/translate' && body.glossary_id ? [400, {}] : undefined) });
await fill(lang, texts, have, p.call, quiet);
assert.equal(Object.keys(have).length, 101, 'works without a glossary');

have = {};
p = pretend({ rules: ({ path, body }) => (path === '/v2/translate' && body.formality ? [400, {}] : undefined) });
await fill(lang, texts, have, p.call, quiet);
assert.equal(Object.keys(have).length, 101, 'works for a language without a formal tone setting');

const plan = [{ code: 'a', status: 'preview' }, { code: 'b', status: 'on', from: '2027-01-06' }, { code: 'c', status: 'off' }];
assert.deepEqual(due(plan, '2027-01-05').map((l) => l.code), ['a']);
assert.deepEqual(due(plan, '2027-01-06').map((l) => l.code), ['a', 'b']);

have = {};
let busy = 2;
p = pretend({ rules: () => (busy-- > 0 ? [429, {}] : undefined) });
await fill(lang, texts, have, p.call, quiet);
assert.equal(Object.keys(have).length, 101, 'waits and tries again when DeepL is busy');

// Who may spend characters.
const env = { NETLIFY: 'true', DEEPL_API_KEY: 'k' };
assert.ok(maySpend({ ...env, CONTEXT: 'production', BRANCH: 'main' }));
assert.ok(maySpend({ ...env, CONTEXT: 'branch-deploy', BRANCH: 'staging' }));
assert.ok(!maySpend({ ...env, CONTEXT: 'branch-deploy', BRANCH: 'other' }));
assert.ok(!maySpend({ ...env, CONTEXT: 'deploy-preview', BRANCH: 'staging' }));
assert.ok(!maySpend({ NETLIFY: 'true', CONTEXT: 'production' }));

// Staging's translations are found when the live site has none, and a failed check is not taken for "none".
assert.deepEqual(places({ URL: 'https://opensourceitdocs.com', SITE_NAME: 'x' }), ['https://opensourceitdocs.com', 'https://staging--x.netlify.app']);
const answer = (status, json) => async () => ({ ok: status === 200, status, json: async () => json });
const now = async () => undefined;
assert.deepEqual(await published('s', 'de', answer(200, { B: 'b' }), now), { texts: { B: 'b' }, sure: true });
assert.deepEqual(await published('s', 'de', answer(404), now), { texts: {}, sure: true });
assert.deepEqual(await published('s', 'de', answer(401), now), { texts: {}, sure: false });
assert.deepEqual(await published('s', 'de', async () => { throw new Error('offline'); }, now), { texts: {}, sure: false });

assert.deepEqual(merge(['A {0}', 'B', 'C'], { 'A {0}': 'broken', B: 'checked' }, { 'A {0}': 'x {0}', B: 'machine', old: 'gone' }), { 'A {0}': 'x {0}', B: 'checked' });

console.log('Translation build step OK.');
