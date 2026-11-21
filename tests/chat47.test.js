const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
async function harness(onChatFix) {
  process.env.ANTHROPIC_API_KEY = 'k'; const srv = http.createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.end('{}'); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port, realFetch = global.fetch, seen = [];
  global.fetch = async (url, o) => { if (/anthropic/.test(url)) { const b = JSON.parse(o.body), last = b.messages[b.messages.length - 1].content, txt = Array.isArray(last) ? last.map(x => x.text || '').join('\n') : last; seen.push(txt); return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: onChatFix(b.system, txt) }] }), text: async () => '' }; } return realFetch(url, o); };
  const sent = []; const tg = async (m, p) => { sent.push([m, p]); return { ok: true }; };
  const svc = require('../server/aisvc')({ app: { get() { }, post() { } }, col: (() => { const d = {}; return p => d[p] || (d[p] = {}); })(), who: () => null, adminOnly: () => false, saveMany: async () => { }, bad() { }, S: (x, n) => String(x == null ? '' : x).slice(0, n || 1e9), N: Number, nid: () => 'x' + Math.random(), limit: () => true, ai: require('../server/ai').shared() });
  const bot = require('../server/bot')({ aisvc: svc, tg, tokFor: () => 't', port, baseUrl: 'https://x.et', adminChat: '999', bindAdmin() { }, adminPhone: '', token: 'T', botUsername: 'B', getDb: () => ({ accounts: { k: { chatId: 7 } } }), getStore: () => ({ docs: { 'data/users/U1': { acct: { name: 'ተ' } } } }), accKey: () => 'k', findUid: () => 'U1', normPhoneET: x => x, authApi: {}, pool: null, pgUpsert: async () => { }, isSusp: () => false });
  const to = id => sent.filter(x => x[0] === 'sendMessage' && String(x[1].chat_id) === String(id)).map(x => x[1].text).join('\n'), kb = id => JSON.stringify(sent.filter(x => String(x[1].chat_id) === String(id)).map(x => x[1].reply_markup || ''));
  return { sent, seen, to, kb, say: (C, t) => bot.handle({ message: { chat: { id: C, type: 'private' }, from: { id: C }, text: t, message_id: 1 } }), cb: (C, d) => bot.handle({ callback_query: { id: 'q' + Math.random(), data: d, message: { chat: { id: C, type: 'private' } } } }), done: () => { global.fetch = realFetch; srv.close(); } };
}
test('ቻት ተርጓሚ፦ ፈቃድ የሌለው ይከለከላል → ጥያቄ → አድሚን ይፈቅዳል → ላቲን አማርኛ ወደ መደበኛ፤ ግምቶች፤ መሻር', async () => {
  const h = await harness((sys, txt) => (/mnhonh/.test(txt.split('[ለመቀየር የተላከ ጽሑፍ]')[1] || '') ? JSON.stringify({ kind: 'am_latin', std: 'ምን ሆነህ ነው?', conf: 0.95, intent: 'ምን እንደተፈጠረ ለመጠየቅ', alts: ['ሌላ'] }) : JSON.stringify({ kind: 'am_latin', std: 'ምን ይሆን?', conf: 0.3, intent: 'ግልጽ አይደለም', alts: ['ምን ማለት ነው?', 'ምን ሆነ?', 'ምን ፈለግህ?', 'ምን አለ?', 'ምን እየሠራህ ነው?', 'ስድስተኛ'] })));
  try {
    await h.say(7, '/chat mnhonh nw'); assert.ok(/በአድሚን ፈቃድ/.test(h.to(7)) && h.kb(7).includes('ct:rq') && h.seen.length === 0, 'ፈቃድ የለውም'); await h.cb(7, 'ct:rq'); assert.ok(/ፈቃድ ጥያቄ/.test(h.to(999)) && h.kb(999).includes('ct:gr:7'), 'ለአድሚን ተላከ');
    await h.cb(7, 'ct:gr:7'); assert.equal(h.seen.length, 0, 'ተጠቃሚ ራሱ መፍቀድ አይችልም'); h.sent.length = 0; await h.cb(999, 'ct:gr:7'); assert.ok(/ተፈቅዶልዎታል/.test(h.to(7)) && h.kb(7).includes('💬 ቻት'), 'ቁልፍ ወደ ማውጫው ተጨመረ');
    h.sent.length = 0; await h.say(7, '💬 ቻት'); assert.ok(/ቻት ተርጓሚ በርቷል/.test(h.to(7))); h.sent.length = 0; await h.say(7, 'mnhonh nw'); assert.ok(/ምን ሆነህ ነው\?/.test(h.to(7)) && /ምን እንደተፈጠረ/.test(h.to(7)) && !h.kb(7).includes('ct:p:'), 'መደበኛ አማርኛ፣ ግምት የለም');
    h.sent.length = 0; await h.say(7, 'mn'); const t = h.to(7); assert.ok(/የተቆራረጠ/.test(t) && h.kb(7).includes('ct:p:4') && !h.kb(7).includes('ct:p:5'), 'ቢበዛ 5 ግምት'); assert.ok(/ቀዳሚ መልእክቶች[\s\S]*mnhonh nw/.test(h.seen[h.seen.length - 1]), 'ቀዳሚ ውይይት ለአውድ ተላከ');
    h.sent.length = 0; await h.cb(7, 'ct:p:1'); assert.ok(/<code>ምን ሆነ\?<\/code>/.test(h.to(7)), 'የተመረጠ ግምት');
    h.sent.length = 0; await h.cb(7, 'ct:vt'); assert.ok(/ድምፅ ጠፍቷል/.test(h.to(7))); await h.cb(7, 'ct:x'); h.sent.length = 0; await h.say(7, 'selam'); assert.ok(!h.seen.some(x => /selam/.test(x) && /ለመቀየር የተላከ ጽሑፍ/.test(x)), 'ከተዘጋ በኋላ ወደ ቻት ተርጓሚ አይሄድም');
    h.sent.length = 0; await h.say(999, '/chatusers'); assert.ok(/<code>7<\/code>/.test(h.to(999))); await h.cb(999, 'ct:rv:7'); h.sent.length = 0; await h.say(7, '/chat mnhonh nw'); assert.ok(/በአድሚን ፈቃድ/.test(h.to(7)), 'ከተሻረ በኋላ ይከለከላል');
    h.sent.length = 0; await h.say(999, '/chat mnhonh nw'); assert.ok(/ምን ሆነህ ነው/.test(h.to(999)), 'አድሚን ሁልጊዜ ይችላል');
  } finally { h.done(); }
});
