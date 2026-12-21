const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const WS = require('ws');
const { once } = require('node:events');

async function test() {
  const script = readFileSync(__dirname + '/src/index.js', 'utf8');
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script,
      compatibilityDate: '2026-01-01',
      durableObjects: { ROOM: { className: 'Room', useSQLite: true } },
    })
  );
  const sockets = [];
  try {
    const url = new URL('/ws/group--pauseqa', await mf.ready);
    url.protocol = 'ws:';
    async function join() {
      const ws = new WS(url, { origin: 'http://localhost:8765' });
      sockets.push(ws);
      ws.messages = [];
      ws.on('message', (data) => ws.messages.push(JSON.parse(data)));
      await once(ws, 'message', { signal: AbortSignal.timeout(4000) });
      assert.equal(ws.messages[0].t, 'hello');
      return ws;
    }
    async function waitFor(ws, pred) {
      const sig = AbortSignal.timeout(4000);
      while (!ws.messages.some(pred)) await once(ws, 'message', { signal: sig });
      return ws.messages.find(pred);
    }

    const parent = await join();
    const kid = await join();
    assert(!parent.messages[0].paused);
    assert(!kid.messages[0].paused);

    // 親が一時停止を送ると、全員に pause(v:1) が届く
    parent.send(JSON.stringify({ t: 'pause', v: 1 }));
    await Promise.all([
      waitFor(parent, (m) => m.t === 'pause' && m.v === 1),
      waitFor(kid, (m) => m.t === 'pause' && m.v === 1),
    ]);

    // 停止中にリロード・途中参加した端末も hello.paused === 1 でロックされる
    const lateKid = await join();
    assert.equal(lateKid.messages[0].paused, 1);

    // 親が再開を送ると、全員に pause(v:0) が届く
    parent.send(JSON.stringify({ t: 'pause', v: 0 }));
    await Promise.all([
      waitFor(parent, (m) => m.t === 'pause' && m.v === 0),
      waitFor(kid, (m) => m.t === 'pause' && m.v === 0),
      waitFor(lateKid, (m) => m.t === 'pause' && m.v === 0),
    ]);

    // 再開後に参加した端末は停止されていない
    const afterResume = await join();
    assert(!afterResume.messages[0].paused);

    console.log('OK: room pause broadcasts to all peers, persists for late joiners, and resumes cleanly');
  } finally {
    for (const ws of sockets) ws.terminate();
    await mf.dispose();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
