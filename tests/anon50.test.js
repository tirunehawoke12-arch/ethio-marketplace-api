const test = require('node:test'), assert = require('node:assert'), crypto = require('crypto');
const TOKEN = '123:TESTTOKEN';
const init = (id, first, age = 0) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000) - age), user: JSON.stringify({ id, first_name: first }) }); const str = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'), sec = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest(); p.set('hash', crypto.createHmac('sha256', sec).update(str).digest('hex')); return p.toString(); };
function setup() {
  const routes = {}, d = {}, sent = [], notes = [], app = { get: (p, h) => routes['GET ' + p] = h, post: (p, h) => routes['POST ' + p] = h };
  const api = require('../server/anongroup')({ app, col: p => d[p] || (d[p] = {}), limit: () => true, persist() { }, pool: null, token: TOKEN, adminChat: () => '100', notifyAdmin: t => notes.push(t), tg: async (m, b) => sent.push([m, b]), baseUrl: 'https://x.et' });
  const call = async (m, p, who, { body, query } = {}) => { let code = 200, out; const res = { set() { }, status(c) { code = c; return res; }, json(o) { out = o; }, send(o) { out = o; } }; await routes[m + ' ' + p]({ headers: { 'x-tg-init': who }, body: body || {}, query: query || {}, ip: '1' }, res); return { code, out }; };
  return { call, sent, notes, api, d };
}
test('ስም-አልባ ግሩፕ፦ ጥያቄ → አድሚን ፍቃድ → መልእክት፤ ላኪ ለአባላት አይታይም፣ አድሚንም እንደ አባል', async () => {
  const { call, sent, notes } = setup(), A = init(100, 'አድሚን'), U1 = init(1, 'ሰላም'), U2 = init(2, 'ዮሐንስ'), U3 = init(3, 'ውጭ');
  assert.equal((await call('GET', '/api/anon/state', 'bad')).code, 401, 'የውሸት initData');
  assert.equal((await call('GET', '/api/anon/state', init(1, 'x', 99999))).code, 401, 'ያረጀ');
  assert.equal((await call('GET', '/api/anon/state', U1)).out.role, 'none');
  assert.equal((await call('POST', '/api/anon/send', U1, { body: { text: 'hi' } })).code, 403, 'አባል ያልሆነ መጻፍ አይችልም');
  assert.equal((await call('GET', '/api/anon/msgs', U1)).code, 403);
  await call('POST', '/api/anon/join', U1); await call('POST', '/api/anon/join', U2); await call('POST', '/api/anon/join', U1);
  assert.equal(notes.length, 2, 'አድሚን ተነገረ (ድግግሞሽ የለም)'); assert.equal((await call('GET', '/api/anon/state', U1)).out.role, 'pending');
  assert.equal((await call('POST', '/api/anon/admin', U1, { body: { act: 'approve', id: '1' } })).code, 403, 'አባል ራሱን ማጽደቅ አይችልም');
  assert.equal((await call('GET', '/api/anon/admin', U1)).code, 403);
  assert.equal((await call('GET', '/api/anon/state', A)).out.reqs, 2);
  assert.equal((await call('POST', '/api/anon/admin', A, { body: { act: 'approve', id: '1' } })).out.ok, true); await call('POST', '/api/anon/admin', A, { body: { act: 'approve', id: '2' } });
  assert.ok(sent.some(s => s[1].chat_id === '1' && /ተቀባይነት/.test(s[1].text)), 'ተጠቃሚው ተነገረ');
  await call('POST', '/api/anon/send', U1, { body: { text: 'ሰላም ለሁላችሁ' } }); await call('POST', '/api/anon/send', A, { body: { text: 'የአድሚን መልእክት' } }); await call('POST', '/api/anon/send', U2, { body: { text: '  ' } });
  const m2 = (await call('GET', '/api/anon/msgs', U2)).out, raw = JSON.stringify(m2);
  assert.equal(m2.msgs.length, 2); assert.equal(m2.count, 3, 'አድሚን በአባላት ቁጥር ይቆጠራል');
  for (const bad of ['ሰላም"', 'ዮሐንስ', '"w"', '"s"', '"id"', 'አድሚን"']) assert.ok(!raw.includes(bad), 'ምንም መለያ አይታይም ' + bad);
  assert.deepEqual(m2.msgs.map(m => Object.keys(m).sort().join()), ['i,mine,t,ts', 'i,mine,t,ts'], 'ለአባል ተመሳሳይ ቅርጽ (አድሚን ምልክት የለውም)');
  assert.equal(m2.msgs.filter(m => m.mine).length, 0);
  const ma = (await call('GET', '/api/anon/msgs', A)).out; assert.equal(ma.msgs[0].w, 'ሰላም', 'አድሚን ላኪውን ያያል'); assert.equal(ma.msgs[1].mine, true); assert.equal(ma.msgs[1].w, undefined);
  assert.equal((await call('GET', '/api/anon/msgs', U2, { query: { after: 1 } })).out.msgs.length, 1);
  assert.equal((await call('POST', '/api/anon/del', U2, { body: { i: 1 } })).code, 403, 'የሌላ ሰው መሰረዝ አይቻልም');
  assert.equal((await call('POST', '/api/anon/del', A, { body: { i: 1 } })).out.ok, true);
  const t = (await call('GET', '/api/anon/msgs', U2)).out.msgs[0]; assert.equal(t.x, 1); assert.equal(t.t, undefined);
  assert.equal((await call('GET', '/api/anon/admin', A)).out.members.length, 2);
  await call('POST', '/api/anon/admin', A, { body: { act: 'ban', id: '2' } }); assert.equal((await call('GET', '/api/anon/msgs', U2)).code, 403); assert.equal((await call('GET', '/api/anon/state', U2)).out.role, 'banned');
  await call('POST', '/api/anon/join', U3); await call('POST', '/api/anon/admin', A, { body: { act: 'reject', id: '3' } }); assert.equal((await call('GET', '/api/anon/state', U3)).out.role, 'none');
});
test('ስም-አልባ ግሩፕ፦ ገደብ፣ ገጽ፣ ዳታ ከውጭ API አይነበብም', async () => {
  const { call, d } = setup(), A = init(100, 'አ'); const long = 'ሀ'.repeat(5000);
  await call('GET', '/api/anon/state', A); assert.equal((await call('POST', '/api/anon/send', A, { body: { text: long } })).out.msg.t.length, 1000);
  for (let i = 0; i < 450; i++) await call('POST', '/api/anon/send', A, { body: { text: 'm' + i } });
  assert.equal(d._grp.g.msgs.length, 400); const PAGE = require('../server/anongroup').PAGE; assert.match(PAGE, /x-tg-init/); assert.ok(!/innerHTML\s*=\s*[^;]*m\.t/.test(PAGE), 'መልእክት በ textContent');
  const src = require('fs').readFileSync(__dirname + '/../server/app.js', 'utf8'); assert.match(src, /const t0 = .*t0\[0\] === '_'/, '`_` ቅድመ-ቅጥያ ከውጭ ተዘግቷል');
});
