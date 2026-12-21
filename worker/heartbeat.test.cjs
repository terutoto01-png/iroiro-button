const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const WS = require('ws');
const { once } = require('node:events');

// 独立したローカルの部屋で、実際の WebSocket とアラームを短い間隔で検証。
async function test() {
  const script = readFileSync(__dirname + '/src/index.js', 'utf8').replace('SILENCE_MS = 50000', 'SILENCE_MS = 2500');
  const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script, compatibilityDate: '2026-01-01',
    durableObjects: { ROOM: { className: 'Room', useSQLite: true } } }));
  const sockets = [];
  let timer;
  try {
    const url = new URL('/ws/group--heartbeat', await mf.ready);
    url.protocol = 'ws:';
    async function join() {
      const ws = new WS(url, { origin: 'http://localhost:8765' });
      sockets.push(ws);
      ws.messages = [];
      ws.on('message', data => ws.messages.push(JSON.parse(data)));
      await once(ws, 'message', { signal: AbortSignal.timeout(4000) });
      assert.equal(ws.messages[0].t, 'hello');
      return ws;
    }
    const silent = await join(), watching = await join();
    assert.equal(watching.messages[0].members.length, 1);
    timer = setInterval(() => { if (watching.readyState === 1) watching.send('{"t":"ping"}'); }, 500);
    const leave = AbortSignal.timeout(6000);
    while (!watching.messages.some(m => m.t === 'peers' && m.members.length === 1)) {
      await once(watching, 'message', { signal: leave });
    }

    await new Promise(r => setTimeout(r, 350));
    assert(watching.messages.some(m => m.t === 'pong'));
    assert(watching.messages.some(m => m.t === 'peers' && m.members.length === 1));
    const late = await join();
    assert.deepEqual(late.messages[0].members.map(m => m.id), [watching.messages[0].id]);
    console.log('OK: silent peer removed, idle viewer retained, roster corrected on rejoin');
  } finally {
    clearInterval(timer);
    for (const ws of sockets) ws.terminate();
    await mf.dispose();
  }
}
test().catch(e => { console.error(e); process.exitCode = 1; });
