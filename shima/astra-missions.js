// ほしぞらじまの「島の上で動くお題」。看板まで行くと始まり、できると星が出る。
// サーバーへ送るのは最後の「星を見つけた」だけで、途中の動きは自分の画面だけのもの。
import { MISSIONS, nameOf } from './astra-stars.js?v=1';
import { stars, zones, pass } from './astra-world.js?v=3';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pickOne = (n) => Math.floor(Math.random() * n);

export function createMissions({ me, tile, pen, available, find, walk, halt, tone, panel }) {
  const { c, oval, star, halo, icon, label } = pen;
  let m = null,
    time = 0;
  const near = (p, r = 0.9) => gap(p, me) < r;
  const px = (p) => p.x * tile,
    py = (p) => p.y * tile;
  const note = (text) => panel(nameOf(m.s), text);
  const helped = () => m.help >= 3 || m.fail >= 2;
  const good = (i = 0) => tone(440 + i * 70, 0.18);
  const bad = () => tone(170, 0.25);
  function miss(text) {
    m.fail++;
    bad();
    note(text);
  }
  function win() {
    m.done = true;
    m.retry = 0;
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22), i * 90));
    note('できた！ ほしを とろう');
  }
  // ふんだ場所の番号。同じ所に居つづけても1回だけ。stop=true なら足をとめたときだけ
  function touch(list, stop, r = 0.9) {
    const i = list.findIndex((p) => near(p, r));
    if (i < 0) m.on = -1;
    if (i < 0 || i === m.on || (stop && m.still < 0.12)) return -1;
    m.on = i;
    return i;
  }

  const KINDS = {
    first: { step() {}, draw() {} },

    // 掘ると手がかりが出る。3回までに見つける
    dig: {
      begin() {
        m.list = [...m.at, m.home];
        m.dug = new Map();
        m.wipe = 0;
      },
      step() {
        if (m.wipe) {
          if (m.t < m.wipe) return;
          m.wipe = 0;
          m.dug.clear();
          note('つちが もどったよ。もういちど かんがえよう');
        }
        const i = touch(m.list, true);
        if (i < 0 || m.dug.has(i)) return;
        if (i === m.list.length - 1) return win();
        const p = m.list[i],
          d = gap(p, m.home);
        const turn = Math.atan2(m.home.y - p.y, m.home.x - p.x) + (m.q.lie === i ? Math.PI : 0);
        const level = d < 4.5 ? 3 : d < 7 ? 2 : 1;
        const steps = Math.abs(p.x - m.home.x) + Math.abs(p.y - m.home.y);
        m.dug.set(i, { turn, level, steps });
        if (m.q.clue === 'sound') for (let j = 0; j < level; j++) setTimeout(() => tone(330 + level * 110, 0.16), j * 170);
        else tone(300, 0.14);
        if (m.dug.size < 3) return note(`あと ${3 - m.dug.size}かい ほれるよ`);
        miss('3かい ほったよ。てがかりを よく みて おぼえてね');
        m.wipe = m.t + 3;
      },
      assist: () => m.home,
      draw() {
        for (const [e, x, y] of m.q.props || []) icon(e, (m.home.x + x) * tile, (m.home.y + y) * tile - 12, 40);
        m.list.forEach((p, i) => {
          const x = px(p),
            y = py(p),
            d = m.dug.get(i);
          const cloud = m.s.z === 9;
          oval(x, y, 24, 11, cloud ? '#c9d2f2' : '#5b4038');
          oval(x, y - (d ? 0 : 6), d ? 15 : 17, d ? 6 : 11, d ? '#2a1c26' : cloud ? '#f2f5ff' : '#8c654e');
          if (!d) return;
          const up = y - 88;
          if (m.q.clue === 'arrow') {
            oval(x, up, 24, 24, '#fff7e2');
            c.save();
            c.translate(x, up);
            c.rotate(d.turn);
            pen.poly('#d8574c', -15, -5, 2, -5, 2, -13, 17, 0, 2, 13, 2, 5, -15, 5);
            c.restore();
          } else label(m.q.clue === 'sound' ? '♪'.repeat(d.level) : m.q.clue === 'steps' ? `あと ${d.steps}ぽ` : 'ここには ない', x, up, 16);
        });
      },
    },

    // 光った順（または逆の順）に石をふむ
    stones: {
      begin() {
        m.round = 0;
        this.again();
      },
      again() {
        m.play = -1;
        m.show = m.t + 0.9;
        m.lit = -1;
      },
      seq() {
        return m.q.rounds ? m.q.seq.slice(0, m.q.rounds[m.round]) : m.q.seq;
      },
      want() {
        return m.q.reverse ? this.seq().slice().reverse() : this.seq();
      },
      step() {
        const seq = this.seq();
        if (m.play < 0) {
          const i = Math.floor((m.t - m.show) / 0.66);
          if (i !== m.lit) {
            m.lit = i;
            if (i >= 0 && i < seq.length) tone(330 + seq[i] * 90, 0.3);
          }
          if (i >= seq.length) {
            m.play = 0;
            // はじめに ふむ石の上で待っていたら、そのまま1つめに数える
            m.on = m.at.findIndex((p) => near(p));
            if (m.on === this.want()[0]) m.on = -1;
            note(m.q.reverse ? 'さあ、さいごに ひかった いしから！' : 'さあ、おなじ じゅんに ふもう');
          }
          return;
        }
        const i = touch(m.at, true);
        if (i < 0) return;
        if (i !== this.want()[m.play]) {
          miss('ちがう いしだったよ。もういちど みてね');
          return this.again();
        }
        tone(330 + i * 90, 0.3);
        m.play++;
        if (m.play < seq.length) return;
        if (++m.round < (m.q.rounds?.length || 1)) {
          note('そのちょうし！ つぎは もっと ながいよ');
          return this.again();
        }
        win();
      },
      assist: () => m.at[KINDS.stones.want()[m.play]],
      avoid: () => m.at.filter((_, i) => i !== KINDS.stones.want()[m.play]).map((p) => ({ ...p, r: 1 })),
      draw() {
        const seq = this.seq(),
          now = (m.t - m.show) / 0.66;
        m.at.forEach((p, i) => {
          const on = m.play < 0 ? seq[Math.floor(now)] === i && now % 1 < 0.72 : m.on === i;
          const hue = ['#7fd6ff', '#ffb0d0', '#b9f29a', '#ffd98a', '#c9b1ff'][i];
          if (on) halo(px(p), py(p), 74, '#fff2a0');
          oval(px(p), py(p) + 5, 32, 17, '#18213f');
          oval(px(p), py(p), 32, 17, on ? '#fffbd6' : hue);
          oval(px(p), py(p) - 2, 21, 10, on ? '#ffe36b' : '#ffffff44');
        });
      },
    },

    // 入れかわる器の中から、星の入ったものを目で追う
    shuffle: {
      begin() {
        m.round = 0;
        this.again();
      },
      again() {
        m.slot = Array.from({ length: m.q.cups }, (_, i) => i);
        m.cup = pickOne(m.q.cups);
        m.left = m.q.swaps;
        m.swap = null;
        m.phase = 'look';
        m.until = m.t + 1.7;
      },
      spot(k) {
        return { x: m.home.x + (k - (m.q.cups - 1) / 2) * 2, y: m.home.y - 2.1 };
      },
      where(i) {
        if (!m.swap?.pair.includes(i)) return this.spot(m.slot[i]);
        const other = m.swap.pair.find((v) => v !== i),
          k = Math.min(1, (m.t - m.swap.t) / m.speed),
          e = k * k * (3 - 2 * k);
        const a = this.spot(m.slot[i]),
          b = this.spot(m.slot[other]);
        const side = i === m.swap.pair[0] ? 1 : -1;
        return { x: a.x + (b.x - a.x) * e, y: a.y + Math.sin(e * Math.PI) * 0.8 * side };
      },
      step() {
        m.speed = m.q.speed * (1 + Math.min(3, m.fail) * 0.25);
        if (m.phase === 'look' && m.t > m.until) m.phase = 'swap';
        if (m.phase === 'open' && m.t > m.until) this.again();
        if (m.phase !== 'swap') return;
        if (m.swap && m.t - m.swap.t < m.speed) return;
        if (m.swap) {
          const [a, b] = m.swap.pair;
          [m.slot[a], m.slot[b]] = [m.slot[b], m.slot[a]];
          m.swap = null;
        }
        if (!m.left) {
          m.phase = 'pick';
          return note('ほしは どこ？ タッチしてね');
        }
        // 星の入った器が、続けて動かないままに ならないように
        const a = m.left % 2 ? m.cup : pickOne(m.q.cups);
        const b = (a + 1 + pickOne(m.q.cups - 1)) % m.q.cups;
        m.swap = { pair: [a, b], t: m.t };
        m.left--;
        tone(260 + (m.left % 3) * 40, 0.07);
      },
      tap(p) {
        const i = m.slot.findIndex((_, j) => gap(this.where(j), p) < 1.05);
        if (i < 0) return false;
        if (m.phase !== 'pick') return true;
        if (i !== m.cup) {
          miss('からっぽだった！ もういちど みててね');
          m.phase = 'open';
          m.until = m.t + 1.4;
        } else if (++m.round < m.q.rounds) {
          good(3);
          note('あたり！ もう 1かい いくよ');
          this.again();
        } else win();
        return true;
      },
      draw() {
        for (let i = 0; i < m.q.cups; i++) {
          const p = this.where(i),
            x = px(p),
            y = py(p);
          const open = i === m.cup && (m.phase === 'look' || m.phase === 'open');
          oval(x, y + 20, 26, 8, '#0a142e77');
          if (open) star(x, y - 34, 17, '#ffe27a', 5);
          icon(m.q.cup, x, y - (open ? 6 : 0), 50);
          if (i === m.cup && m.phase === 'pick' && helped()) star(x + 18, y - 20, 6 + Math.sin(time * 6) * 3, '#fff6b0');
        }
      },
    },

    // 見られている間は止まる
    daruma: {
      begin() {
        m.back = false;
        m.turn = 0;
        this.rest();
      },
      rest() {
        m.phase = 'away';
        m.until = m.t + (m.q.beat ? 1.25 : (m.q.who.length > 1 ? 0.9 : 1.1) + Math.random() + Math.min(3, m.fail) * 0.15);
        if (m.q.beat) tone(392, 0.12);
      },
      step(dt, moving) {
        if (m.sleep && m.t > m.sleep) m.sleep = 0;
        if (m.t > m.until && !m.sleep) {
          if (m.phase === 'away' && !m.q.beat) {
            m.phase = 'turn';
            m.until = m.t + 0.5;
            tone(300, 0.12);
          } else if (m.phase === 'look' || (m.phase === 'turn' && m.q.feint && Math.random() < 0.4)) this.rest();
          else {
            m.phase = 'look';
            m.since = m.t;
            m.turn = (m.turn + 1) % m.q.who.length;
            m.until = m.t + (m.q.beat ? 1 : 1.1 + Math.random() * 0.5);
            tone(m.q.beat ? 196 : 620, 0.12);
          }
        }
        if (m.back) {
          if (near(m.at[0], 1.2)) {
            m.back = false;
            note('もういちど！ こんどは ピタッと とまろう');
          }
          return;
        }
        if (near(m.home, 1.6)) return win();
        if (m.phase === 'look' && moving && m.t - m.since > (m.q.beat ? 0.45 : 0.25) + Math.min(3, m.fail) * 0.08 && !near(m.at[0], 1)) {
          miss('みつかっちゃった！ はじめから');
          m.back = true;
          walk(m.at[0]);
        }
      },
      tap() {
        if (m.back) return true;
        return !near(m.home, 1.6) && halt();
      },
      assist() {
        // こまったら、しばらく ねむってくれる
        m.phase = 'away';
        m.sleep = m.t + 7;
        m.back = false;
        note('うとうと… ねむっちゃった。いまの うちに！');
        return m.home;
      },
      draw() {
        const a = m.at[0];
        c.strokeStyle = '#fff3b0aa';
        c.lineWidth = 4;
        c.setLineDash([10, 8]);
        c.beginPath();
        c.moveTo(px(a), py(a) - 40);
        c.lineTo(px(a), py(a) + 40);
        c.stroke();
        c.setLineDash([]);
        m.q.who.forEach((e, i) => {
          const x = px(m.home) + (i - (m.q.who.length - 1) / 2) * 74,
            y = py(m.home) - 18;
          const active = m.q.who.length === 1 || m.turn === i;
          const look = m.phase === 'look' && active,
            turn = m.phase === 'turn' && (m.q.who.length === 1 || m.turn !== i);
          oval(x, y + 24, 27, 9, '#0a142e77');
          if (look) halo(x, y, 72, '#ff6a5c');
          c.save();
          c.translate(x, y);
          c.scale(look ? 1 : turn ? 0.35 + 0.3 * Math.abs(Math.sin(time * 14)) : -1, 1);
          if (!look && !turn) c.globalAlpha = 0.72;
          icon(e, 0, 0, 58);
          c.restore();
          label(look ? '👀' : m.sleep ? '💤' : turn ? '…？' : m.q.beat ? 'ぺっ' : '♪', x, y - 50, 15, look ? '#b5322b' : '#14244be0');
        });
        if (m.q.beat && m.phase === 'look') label('たん！', px(m.home), py(m.home) - 94, 17, '#b5322b');
      },
    },

    // スイッチをふんで、間に合う道で星へ
    switch: {
      begin() {
        m.hit = [];
        m.end = 0;
      },
      limit: () => m.q.T + m.at.length * 0.3 + (m.q.doors ? 2.5 : 0) + (m.q.ease ? Math.min(2, m.fail) * m.q.ease : m.fail * 1.8),
      open: () => m.hit.length === m.at.length,
      reset(text) {
        miss(text);
        m.hit = [];
        m.end = 0;
      },
      step() {
        if (m.end && m.t > m.end) return this.reset('じかんぎれ！ べつの みちも かんがえて みよう');
        const i = touch(m.at, false);
        if (i >= 0 && !m.hit.includes(i)) {
          if (m.q.order && m.q.order[m.hit.length] !== i) {
            if (m.hit.length) return this.reset('じゅんばんが ちがったよ');
            return miss('さきに ふむのは どっちかな？');
          }
          m.hit.push(i);
          good(m.hit.length);
          m.end ||= m.t + this.limit();
          note(this.open() ? 'ほしが でた！ いそいで！' : `あと ${m.at.length - m.hit.length}つ！`);
        }
        if (!this.open()) return;
        if (m.doors.some((d) => near(d, 1))) return this.reset('すいしょうに さわっちゃった！ とびらが しまったよ');
        if (near(m.home, 1.3)) win();
      },
      assist() {
        if (this.open()) return m.home;
        return m.at[(m.q.order || m.q.best || [0]).find((i) => !m.hit.includes(i))];
      },
      avoid: () => [...m.doors.map((d) => ({ ...d, r: 1.25 })), ...m.mud.map((d) => ({ ...d, r: d.r + 0.4 }))],
      draw() {
        for (const d of m.mud) {
          oval(px(d), py(d), d.r * tile + 6, d.r * tile * 0.86 + 5, '#3d2a2a');
          oval(px(d), py(d), d.r * tile, d.r * tile * 0.82, '#6e4a37');
          for (let i = 0; i < 5; i++) oval(px(d) + Math.sin(i * 2.4) * d.r * 26, py(d) + Math.cos(i * 2.4) * d.r * 20, 7, 4, '#94694d');
        }
        m.at.forEach((p, i) => {
          const on = m.hit.includes(i);
          oval(px(p), py(p) + 4, 27, 14, '#20160f');
          oval(px(p), py(p) - (on ? 0 : 6), 24, 12, on ? '#8df0a8' : '#e2574c');
          if (m.q.marks) icon(m.q.marks[i], px(p), py(p) - 40, 34);
        });
        for (const d of m.doors) {
          const lit = this.open();
          if (lit) halo(px(d), py(d) - 20, 58, '#ff8ad0');
          for (const k of [-1, 0, 1]) {
            const x = px(d) + k * 17,
              y = py(d) + 8 - Math.abs(k) * 4,
              t = k ? 38 : 58;
            pen.poly(lit ? '#ff9fd8' : '#7fa9d8', x - 10, y, x, y - t, x + 10, y);
          }
        }
        if (!m.end) return;
        const k = Math.max(0, (m.end - m.t) / this.limit());
        c.strokeStyle = k < 0.3 ? '#ff7a66' : '#8df0a8';
        c.lineWidth = 7;
        c.beginPath();
        c.arc(px(m.home), py(m.home) - 20, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
        c.stroke();
        if (this.open()) {
          halo(px(m.home), py(m.home) - 20, 60, '#ffe27a');
          star(px(m.home), py(m.home) - 20, 24, '#ffd45e', 5);
        }
      },
    },

    // きらきらを、時間内に / 順番どおりに / 見えている間に / 落ちてくる所で 集める
    coins: {
      begin() {
        m.got = new Set();
        m.end = 0;
        m.next = 0;
        m.caught = 0;
        if (m.q.mode === 'fall') this.drop();
      },
      limit: () => m.q.T + m.at.length * 0.35 + m.fail * 2,
      seen: (i) => Math.sin(m.t * 1.7 + i * 2.1) > -0.15 - Math.min(3, m.fail) * 0.1,
      drop() {
        let i;
        do i = pickOne(m.at.length);
        while (i === m.next);
        m.next = i;
        m.from = m.t;
        m.air = 2 + Math.min(4, m.fail) * 0.25;
      },
      step() {
        const mode = m.q.mode;
        if (mode === 'fall') {
          if (m.t < m.from + m.air) return;
          if (near(m.at[m.next], 1.4)) {
            good(++m.caught);
            note(`${m.caught}つ キャッチ！ あと ${m.q.need - m.caught}つ`);
            if (m.caught === m.q.need) return win();
          } else {
            m.drops = (m.drops || 0) + 1;
            if (m.drops % 3 === 0) m.fail++;
            bad();
          }
          return this.drop();
        }
        if (m.end && m.t > m.end) {
          miss(m.q.tide ? 'なみに さらわれちゃった！ まわる じゅんを かえて みよう' : 'じかんぎれ！ まわる じゅんを かえて みよう');
          m.got.clear();
          m.end = 0;
        }
        const i = touch(m.at, false, 0.85);
        if (i < 0 || m.got.has(i)) return;
        if (mode === 'blink' && !this.seen(i)) {
          m.on = -1;
          return;
        }
        if (mode === 'order' && i !== m.got.size) {
          miss('じゅんばんが ちがったよ。はじめから！');
          return m.got.clear();
        }
        m.got.add(i);
        good(m.got.size);
        if (mode === 'time') m.end ||= m.t + this.limit();
        if (m.got.size === m.at.length) win();
        else note(`${m.got.size}つ あつめた！ あと ${m.at.length - m.got.size}つ`);
      },
      assist() {
        if (m.q.mode === 'fall') return m.at[m.next];
        if (m.q.mode === 'order') return m.at[m.got.size];
        if (m.end) m.end += 1.5;
        return m.at
          .filter((_, i) => !m.got.has(i))
          .sort((a, b) => gap(a, me) - gap(b, me))[0];
      },
      avoid: () => (m.q.mode === 'order' ? m.at.filter((_, i) => i > m.got.size).map((p) => ({ ...p, r: 1 })) : []),
      draw() {
        const q = m.q;
        if (q.mode === 'fall') {
          const p = m.at[m.next],
            k = Math.min(1, (m.t - m.from) / m.air);
          oval(px(p), py(p), 14 + 26 * k, 7 + 12 * k, '#050a1caa');
          c.strokeStyle = '#ffe27a';
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(px(p), py(p), 44, 20, 0, 0, Math.PI * 2);
          c.stroke();
          const y = py(p) - (1 - k) * 560,
            x = px(p) + (1 - k) * 210;
          halo(x, y, 50, '#ffe27a');
          star(x, y - 12, 22, '#fff3a6', 5);
          return;
        }
        m.at.forEach((p, i) => {
          if (m.got.has(i)) return;
          const x = px(p),
            y = py(p) - 16 + Math.sin(time * 3 + i) * 4;
          oval(x, py(p), 17, 6, '#0a142e66');
          if (q.mode === 'blink' && !this.seen(i)) return oval(x, y, 10, 7, '#ffffff33');
          if (q.colors) {
            pen.poly(q.colors[i], x - 13, y, x, y - 28, x + 13, y);
            oval(x, y + 2, 14, 13, q.colors[i]);
            oval(x - 4, y - 1, 3, 5, '#ffffffbb');
          } else if (q.marks) {
            oval(x, y, 21, 21, '#fff2dc');
            label(q.marks[i], x, y, 18, '#c25a63');
          } else if (q.moons) {
            const f = q.moons[i];
            oval(x, y, 21, 21, '#33406f');
            c.fillStyle = '#fff0a8';
            c.beginPath();
            c.arc(x, y, 20, -Math.PI / 2, Math.PI / 2);
            c.ellipse(x, y, Math.abs(1 - 2 * f) * 20, 20, 0, Math.PI / 2, -Math.PI / 2, f < 0.5);
            c.fill();
          } else if (q.sizes) icon('💎', x, y, q.sizes[i] * 1.5);
          else {
            halo(x, y, 34, '#ffe27a');
            star(x, y, 15, '#fff0a0');
          }
        });
        if (!m.end) return;
        const k = Math.max(0, (m.end - m.t) / this.limit());
        if (q.tide) {
          // 外側から波が寄せる
          c.fillStyle = '#4fb6e066';
          c.beginPath();
          c.rect(px(m.home) - 900, py(m.home) - 900, 1800, 1800);
          c.arc(px(m.home), py(m.home), 60 + 400 * k, 0, Math.PI * 2, true);
          c.fill();
        }
        c.fillStyle = '#0c1736cc';
        c.fillRect(px(me) - 36, py(me) - 92, 72, 11);
        c.fillStyle = k < 0.3 ? '#ff7a66' : '#8df0a8';
        c.fillRect(px(me) - 34, py(me) - 90, 68 * k, 7);
      },
      // くらやみ：自分のまわりだけ見える
      over() {
        if (!m.q.dark || m.done) return;
        const x = px(me),
          y = py(me) - 14;
        if (!m.shade) {
          m.shade = document.createElement('canvas');
          m.shade.width = m.shade.height = 128;
          const g = m.shade.getContext('2d'),
            r = g.createRadialGradient(64, 64, 14, 64, 64, 62);
          r.addColorStop(0, '#04081500');
          r.addColorStop(1, '#040815f4');
          g.fillStyle = r;
          g.fillRect(0, 0, 128, 128);
        }
        const R = 185 + Math.min(3, m.fail) * 40;
        c.drawImage(m.shade, x - R, y - R, R * 2, R * 2);
        c.fillStyle = '#040815f4';
        c.fillRect(x - 1600, y - 1600, 3200, 1601 - R);
        c.fillRect(x - 1600, y + R - 1, 3200, 1600);
        c.fillRect(x - 1600, y - R, 1601 - R, R * 2);
        c.fillRect(x + R - 1, y - R, 1600, R * 2);
      },
    },

    // 頼まれた品をおぼえて届ける
    errand: {
      begin() {
        m.bag = [];
        m.given = 0;
        this.again();
      },
      again() {
        m.show = m.t + 2.2 + m.q.want.length * 0.7;
      },
      step() {
        const i = touch(m.at, true);
        const cap = m.q.ordered ? 1 : m.q.want.length;
        const given = m.q.ordered ? m.q.want.slice(0, m.given) : [];
        if (i >= 0 && !m.bag.includes(i) && !given.includes(i)) {
          if (m.bag.length >= cap) return note('もう もてないよ。とどけに いこう');
          m.bag.push(i);
          good(m.bag.length);
          note(m.bag.length < cap ? 'つぎは なんだったかな？' : 'とどけに いこう');
        }
        const home = near(m.home, 1.8);
        if (!home) m.asked = false;
        if (!home || m.still < 0.12) return;
        if (!m.bag.length) {
          if (!m.asked && m.t > m.show) this.again();
          m.asked = true;
          return;
        }
        if (m.q.ordered) {
          if (m.bag[0] !== m.q.want[m.given]) this.wrong();
          else if (++m.given === m.q.want.length) win();
          else {
            good(m.given);
            note(`ありがとう！ あと ${m.q.want.length - m.given}つ`);
          }
          return (m.bag = []);
        }
        if (m.bag.some((v) => !m.q.want.includes(v))) {
          this.wrong();
          m.bag = [];
        } else if (m.bag.length === cap) win();
        else if (!m.asked) {
          m.asked = true;
          note(`まだ あと ${cap - m.bag.length}つ あるよ`);
        }
      },
      wrong() {
        miss('ちがう ものだったよ。もういちど きいてね');
        this.again();
      },
      assist() {
        if (m.q.ordered) return m.bag.length ? m.home : m.at[m.q.want[m.given]];
        const left = m.q.want.find((v) => !m.bag.includes(v));
        return left === undefined || m.bag.some((v) => !m.q.want.includes(v)) ? m.home : m.at[left];
      },
      draw() {
        // 自分と かさならないよう、となりに立ってもらう
        const x = px(m.home) + 52,
          y = py(m.home);
        oval(x, y + 6, 27, 9, '#0a142e77');
        icon(zones[m.s.z].animal, x, y - 20, 56);
        const list = m.q.want;
        if (m.t < m.show && !m.done) {
          const wide = list.length * 44 + 20;
          c.fillStyle = '#fff7e2';
          c.beginPath();
          c.roundRect(x - wide / 2, y - 122, wide, 56, 20);
          c.fill();
          pen.poly('#fff7e2', x - 9, y - 68, x + 9, y - 68, x, y - 54);
          list.forEach((v, j) => icon(m.q.goods[v], x + (j - (list.length - 1) / 2) * 44, y - 94, 34));
        }
        m.at.forEach((p, i) => {
          if (m.bag.includes(i) || (m.q.ordered && list.indexOf(i) >= 0 && list.indexOf(i) < m.given)) return;
          oval(px(p), py(p), 21, 8, '#0a142e66');
          icon(m.q.goods[i], px(p), py(p) - 16, 40);
        });
      },
      over() {
        m.bag.forEach((v, j) => icon(m.q.goods[v], px(me) + (j - (m.bag.length - 1) / 2) * 30, py(me) - 82, 28));
      },
    },

    // 近づくと逃げる動物を、後ろに回って家へ追いこむ
    herd: {
      begin() {
        m.pets = m.at.map((p) => ({ x: p.x, y: p.y, from: p, in: false, lone: 0 }));
      },
      free: (x, y) =>
        pass(Math.round(x), Math.round(y), 100) &&
        y < 25 === m.home.y < 25 &&
        gap({ x, y }, m.home) < 9.5 &&
        !m.rocks.some((r) => gap(r, { x, y }) < 1.15),
      go(p, angle, far) {
        for (const turn of m.q.mode === 'jump' ? [0, 0.4, -0.4] : [0, 0.5, -0.5, 1, -1]) {
          const x = p.x + Math.cos(angle + turn) * far,
            y = p.y + Math.sin(angle + turn) * far;
          if (this.free(x, y)) return Object.assign(p, { x, y });
        }
        return null;
      },
      lose(p) {
        p.hide = m.t + 0.9;
        tone(240, 0.18);
        note('かくれちゃった！ おうちと はんたいがわから ちかづこう');
      },
      step(dt) {
        const q = m.q;
        for (const p of m.pets) {
          if (p.in) continue;
          const d = gap(p, me);
          if (!p.hide && gap(p, m.home) < 1.5) {
            p.in = true;
            good(4);
            note(m.pets.every((v) => v.in) ? '' : 'あと 1ぴき！');
            if (m.pets.every((v) => v.in)) return win();
            continue;
          }
          if (m.tame) {
            p.hide = 0;
            const a = Math.atan2(m.home.y - p.y, m.home.x - p.x);
            p.x += Math.cos(a) * 2.6 * dt;
            p.y += Math.sin(a) * 2.6 * dt;
            continue;
          }
          // 外がわへ追いつめると かくれて、遠いほうの場所に出てくる（まっすぐ追うだけでは終わらない）
          if (p.hide) {
            if (m.t < p.hide) continue;
            const far = [p.from, { x: 2 * m.home.x - p.from.x, y: 2 * m.home.y - p.from.y }].filter((v) => this.free(v.x, v.y));
            far.sort((a, b) => gap(b, me) - gap(a, me));
            if (gap(far[0], me) > 3.4) Object.assign(p, { x: far[0].x, y: far[0].y, hide: 0 });
            continue;
          }
          const flee = Math.atan2(p.y - me.y, p.x - me.x);
          if (q.mode === 'side') {
            if (d < 2.7) {
              const way = Math.sign(p.x - me.x) || 1;
              if (this.free(p.x + way * 0.6, p.y)) p.x += way * 7.8 * dt;
              else this.lose(p);
            }
          } else if (q.mode === 'jump') {
            if (p.hop) {
              p.hop.t += dt / 0.32;
              const k = Math.min(1, p.hop.t);
              p.x = p.hop.a.x + (p.hop.b.x - p.hop.a.x) * k;
              p.y = p.hop.a.y + (p.hop.b.y - p.hop.a.y) * k;
              if (k === 1) {
                p.hop = null;
                p.wait = 0.45;
              }
            } else if ((p.wait = Math.max(0, (p.wait || 0) - dt)) === 0 && d < 3) {
              const b = this.go({ x: p.x, y: p.y }, flee, 2.4);
              if (b) p.hop = { a: { x: p.x, y: p.y }, b, t: 0 };
              else this.lose(p);
              tone(520, 0.06);
            }
          } else if (d < 2.7 && !this.go(p, flee, (q.slow ? 3.6 : 5) * dt)) this.lose(p);
          if (q.wind && this.free(p.x + 0.3, p.y)) p.x += q.wind * dt;
          // だれも追っていないと、もとの場所へ もどる
          p.lone = d > 6 ? p.lone + dt : 0;
          if (p.lone > 4 && gap(p, p.from) > 0.5 && !p.hop) this.go(p, Math.atan2(p.from.y - p.y, p.from.x - p.x), 2 * dt);
        }
      },
      assist() {
        m.tame = true;
        note('つかれて おうちに かえりたく なったみたい。いっしょに いこう');
        return m.home;
      },
      draw() {
        const x = px(m.home),
          y = py(m.home);
        oval(x, y, 62, 30, '#ffe7a62e');
        for (let i = 0; i < 9; i++) {
          const a = Math.PI * (0.94 + (i / 8) * 1.12);
          c.fillStyle = '#e8c998';
          c.fillRect(x + Math.cos(a) * 60 - 4, y + Math.sin(a) * 28 - 26, 8, 28);
        }
        label('おうち', x, y - 62, 13);
        for (const r of m.rocks) {
          oval(px(r), py(r), 30, 11, '#0a142e77');
          icon('🪨', px(r), py(r) - 18, 54);
        }
        if (m.q.wind)
          for (let i = 0; i < 6; i++) {
            const k = (time * 0.5 + i / 6) % 1;
            c.fillStyle = '#ffffff55';
            c.fillRect(x - 330 + k * 660, y - 190 + ((i * 83) % 330), 46, 3);
          }
        m.pets.forEach((p, i) => {
          const at = p.in ? { x: m.home.x + (i - (m.pets.length - 1) / 2), y: m.home.y } : p;
          const up = p.hop ? Math.sin(Math.min(1, p.hop.t) * Math.PI) * 46 : 0;
          if (p.hide && !p.in) {
            if (p.hide - m.t > 0.3) icon('💨', px(at), py(at) - 14, 36);
            return;
          }
          oval(px(at), py(at), 20, 7, '#0a142e77');
          icon(m.q.who, px(at), py(at) - 18 - up, 44);
          if (!p.in && !m.tame && gap(p, me) < 3.4) label('！', px(at), py(at) - 58, 14, '#b5322b');
        });
      },
    },
  };

  const postOf = (s) => {
    const q = MISSIONS[s.id];
    const [x, y] = q.post || (q.kind === 'daruma' ? q.at[0] : [0, 0]);
    return { x: s.x + x, y: s.y + y };
  };
  function start(s) {
    const q = MISSIONS[s.id];
    const place = (a) => ({ x: s.x + a[0], y: s.y + a[1] });
    m = { s, q, home: { x: s.x, y: s.y }, at: q.at.map(place), rocks: (q.rocks || []).map(place), doors: (q.doors || []).map(place), mud: (q.mud || []).map((a) => ({ ...place(a), r: a[2] })) };
    Object.assign(m, { t: 0, fail: 0, help: 0, still: 0, on: -1, done: false });
    KINDS[q.kind].begin?.();
    note(q.how);
  }
  function stop() {
    if (!m) return;
    m = null;
    panel(null);
  }
  return {
    postOf,
    start,
    stop,
    get active() {
      return m;
    },
    // だるまさんは そーっと歩く。どろんこの中も ゆっくり
    get pace() {
      if (!m || m.done) return 1;
      if (m.mud.some((d) => near(d, d.r))) return 0.22;
      return m.q.kind === 'daruma' && !m.back ? 0.28 : 1;
    },
    step(dt, moving, now) {
      time = now;
      const first = stars[10];
      if (available(first) && near(first)) find(first);
      if (!m) return;
      if (!available(m.s)) return stop();
      m.t += dt;
      m.still = moving ? 0 : m.still + dt;
      if (gap(me, m.home) > 23) return stop();
      if (!m.done) return KINDS[m.q.kind].step(dt, moving);
      if (near(m.home, 1.8) && m.still > 0.1 && m.t > m.retry) {
        m.retry = m.t + 3;
        find(m.s);
      }
    },
    // お題の途中でのタッチ。使ったら true
    tap: (p) => Boolean(m && !m.done && KINDS[m.q.kind].tap?.call(KINDS[m.q.kind], p)),
    // 「さがす」：はじめの2回は説明、3回目（2回失敗したら すぐ）から助ける
    guide() {
      if (m.done) return walk(m.home);
      const k = KINDS[m.q.kind];
      m.help++;
      const to = helped() ? k.assist?.call(k) : null;
      if (m.q.kind === 'stones' && m.play < 0) return note('いま ひかって いるよ。じゅんばんを みててね');
      if (to) return walk(to, k.avoid?.call(k));
      note(m.q.how);
      if (k.again && m.q.kind !== 'shuffle') k.again();
      if (m.q.kind === 'shuffle' || m.q.kind === 'errand') if (!near(m.home, 2)) walk(m.home);
    },
    draw(visible) {
      for (const s of stars) {
        if (s.kind !== 'world' || !available(s) || m?.s === s) continue;
        const p = postOf(s);
        if (!visible(p)) continue;
        const x = px(p),
          y = py(p);
        if (s.id === 10) {
          const v = y - 21 + 5 * Math.sin(time * 2);
          halo(x, v, 48, '#ffef83');
          star(x, v, 25, '#fffcee', 5);
          star(x, v, 21, '#ffca4d', 5);
          continue;
        }
        oval(x, y, 24, 8, '#0a142e77');
        c.fillStyle = '#8a5b3c';
        c.fillRect(x - 4, y - 34, 8, 34);
        c.fillStyle = '#f2d6a2';
        c.strokeStyle = '#8a5b3c';
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(x - 27, y - 68, 54, 38, 8);
        c.fill();
        c.stroke();
        star(x, y - 49 + Math.sin(time * 3 + s.id) * 2, 14, '#ff9f43', 5);
        if (gap(p, me) < 7) label(nameOf(s), x, y - 86, 13, '#14244bee');
      }
      if (!m) return;
      if (!m.done) return KINDS[m.q.kind].draw();
      const y = py(m.home) - 24 + Math.sin(time * 4) * 6;
      if (m.q.kind === 'errand' || m.q.kind === 'daruma') icon(m.q.kind === 'errand' ? zones[m.s.z].animal : m.q.who[0], px(m.home) + 52, py(m.home) - 20, 52);
      halo(px(m.home), y, 74, '#ffe27a');
      star(px(m.home), y, 30, '#fffcee', 5);
      star(px(m.home), y, 25, '#ffca4d', 5);
    },
    over() {
      if (m && !m.done) KINDS[m.q.kind].over?.call(KINDS[m.q.kind]);
    },
  };
}
