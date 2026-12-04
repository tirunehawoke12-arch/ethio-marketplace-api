const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
test('አፕ ስቶር፦ ዝርዝር (ድር አፕ)፣ አድሚን APK ይጨምራል፣ ተጠቃሚ ይጭናል፣ ዝማኔ ይነገራል፣ ፍለጋ፣ ማረጋገጫ፣ ተጠቃሚ ማስተዳደር አይችልም', async () => {
  process.env.ANTHROPIC_API_KEY = 'k'; const srv = http.createServer((q, r) => r.end('{}')); await new Promise(r => srv.listen(0, r)); const port = srv.address().port, sent = [];
  const svc = require('../server/aisvc')({ app: { get() { }, post() { } }, col: (() => { const d = {}; return p => d[p] || (d[p] = {}); })(), who: () => null, adminOnly: () => false, saveMany: async () => { }, bad() { }, S: (x, n) => String(x == null ? '' : x).slice(0, n || 1e9), N: Number, nid: () => 'x' + Math.random(), limit: () => true, ai: require('../server/ai').shared() });
  const bot = require('../server/bot')({ aisvc: svc, tg: async (m, p) => { sent.push([m, p]); return { ok: true }; }, tokFor: () => 't', port, baseUrl: 'https://x.et', adminChat: '999', bindAdmin() { }, adminPhone: '', token: 'T', botUsername: 'B', getDb: () => ({ accounts: { k: { chatId: 7 } } }), getStore: () => ({ docs: { 'data/users/U1': { acct: { name: 'ተ' } } } }), accKey: () => 'k', findUid: () => 'U1', normPhoneET: x => x, authApi: {}, pool: null, pgUpsert: async () => { }, isSusp: () => false });
  const say = (C, t) => bot.handle({ message: { chat: { id: C, type: 'private' }, from: { id: C }, text: t, message_id: 1 } }), cb = (C, d) => bot.handle({ callback_query: { id: 'q' + Math.random(), data: d, message: { chat: { id: C, type: 'private' } } } }), apk = (C, nm) => bot.handle({ message: { chat: { id: C, type: 'private' }, from: { id: C }, document: { file_id: 'APKF-' + nm, file_name: nm, mime_type: 'application/vnd.android.package-archive', file_size: 45 * 1048576 }, message_id: 2 } });
  const to = C => sent.filter(x => String(x[1].chat_id) === String(C)), txt = C => to(C).filter(x => x[0] === 'sendMessage').map(x => x[1].text).join('\n'), kb = C => JSON.stringify(to(C).map(x => x[1].reply_markup || ''));
  try {
    await say(7, '🏬 አፕ ስቶር'); assert.ok(/አፕ ስቶር/.test(txt(7)) && kb(7).includes('ap:v:market'), 'የራሱ ማርኬት ተዘርዝሯል'); sent.length = 0;
    await cb(7, 'ap:v:market'); assert.ok(/ኦፊሴላዊ/.test(txt(7)) && kb(7).includes('"web_app":{"url":"https://x.et"}'), 'ድር አፕ በ Mini App ይከፈታል'); sent.length = 0;
    await say(7, '/appadd x | tool'); assert.ok(/አድሚን ብቻ/.test(txt(7))); await cb(7, 'ap:vf:market'); assert.ok(/አድሚን ብቻ/.test(txt(7)), 'ተጠቃሚ ማረጋገጥ አይችልም'); sent.length = 0;
    await say(999, '/appadd ጥሪ ጠባቂ | tool | 1.0 | ጥሪ በዝምታ ውድቅ ያደርጋል'); assert.ok(/APK ፋይሉን/.test(txt(999))); await apk(999, 'callguard.apk');
    const id = (/ap:v:(\w+)/.exec(kb(999)) || [])[1]; assert.ok(id && /ተጨምሯል/.test(txt(999)), 'APK ተጨመረ'); sent.length = 0;
    await cb(7, 'ap:c:tool:0'); assert.ok(txt(7).includes('1') && kb(7).includes('ap:v:' + id)); sent.length = 0; await cb(7, 'ap:v:' + id); assert.ok(/APK/.test(txt(7)) && /45\.0 MB/.test(txt(7)) && kb(7).includes('ap:i:' + id)); sent.length = 0;
    await cb(7, 'ap:i:' + id); const d = to(7).find(x => x[0] === 'sendDocument'); assert.ok(d && d[1].document === 'APKF-callguard.apk' && /ከዚህ ምንጭ ፍቀድ/.test(d[1].caption), 'APK ተላከ (file_id)');
    sent.length = 0; await say(999, `/appupdate ${id} | 2.0 | አዲስ`); assert.ok(/አዲሱን/.test(txt(999))); await apk(999, 'callguard2.apk'); assert.ok(/ተዘምኗል — 1 ሰዎች/.test(txt(999)) && /v2\.0/.test(txt(7)), 'ጫኚው ዝማኔ ተነገረው');
    sent.length = 0; await cb(7, 'ap:l'); assert.ok(kb(7).includes('🔔'), 'የእኔ አፕ ዝማኔ ምልክት'); sent.length = 0; await cb(7, 'ap:i:' + id); assert.equal(to(7).find(x => x[0] === 'sendDocument')[1].document, 'APKF-callguard2.apk', 'አዲሱ ስሪት');
    sent.length = 0; await cb(7, 'ap:s'); await say(7, 'ጠባቂ'); assert.ok(kb(7).includes('ap:v:' + id) && !kb(7).includes('ap:v:market'), 'ፍለጋ');
    sent.length = 0; await cb(999, 'ap:vf:' + id); assert.ok(/ያልተረጋገጠ/.test(txt(999)), 'ማረጋገጫ ተነሳ'); await cb(999, 'ap:rmy:' + id); sent.length = 0; await cb(7, 'ap:v:' + id); assert.ok(/አልተገኘም/.test(txt(7)), 'ተሰርዟል');
  } finally { srv.close(); }
});
