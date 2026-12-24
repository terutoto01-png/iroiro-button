import { ITEMS } from './rules.js?v=52';

// かばん・家・洞窟から同じ手順で、食べるか１個渡すかを選べる。
export function meals({ bag, send, eat, apple, notice, color }) {
  const panel = document.querySelector('#meals'),
    box = panel.querySelector('section');
  box.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });
  const close = () => {
    panel.hidden = true;
    box.replaceChildren();
  };
  panel.onpointerdown = (e) => {
    if (e.target === panel) close();
  };
  const button = (text, fn, main = false) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = fn;
    if (main) b.className = 'go';
    box.append(b);
    return b;
  };
  function title(text) {
    box.replaceChildren();
    const h = document.createElement('strong');
    h.textContent = text;
    box.append(h);
    button('×', close).className = 'dismiss';
    panel.hidden = false;
  }
  function note(text) {
    const el = document.createElement('small');
    el.textContent = text;
    box.append(el);
  }
  function open(peers, place, chosen, share = false) {
    const me = bag(),
      keys = Object.keys(me.bag).filter((k) => ITEMS[k]?.food && me.bag[k] > 0);
    const label = (q) => q.av + (q.where ? ' ' + q.where : '');
    const choose = (q) => {
      title(q ? label(q) + ' に あげる' : '🍙 おなか ' + Math.floor(me.hun) + ' / 100');
      if (q) note('１こ かばんに とどけるよ');
      if (!keys.length) {
        note('🍎 あかい みの きを きるか、おみせで 🍙 を かおう');
        if (place.h === -1 && place.floor === undefined)
          button(
            '🍎 りんごの きへ',
            () => {
              close();
              apple();
            },
            true
          );
        return;
      }
      for (const k of keys) {
        const it = ITEMS[k];
        button(
          it.e + ' ×' + me.bag[k] + '　' + (q ? 'あげる' : 'たべる') + ' ＋' + it.food,
          () => {
            if (!q) {
              close();
              eat(k);
              return;
            }
            title(q.av + ' に ' + it.e + ' を１こ あげる？');
            button(
              'わたす',
              () => {
                close();
                send({ t: 'food', k, to: q.id, rev: me.giftRev, ...place });
              },
              true
            );
            button('もどる', () => choose(q));
          },
          true
        ).disabled = !q && me.hun >= 100;
      }
      if (!q) {
        if (me.hun >= 100) note('おなか いっぱい！');
        button('🎁 なかまに あげる', people);
      }
    };
    function people() {
      title('🎁 だれに あげる？');
      if (!peers.length) note('なかまの ちかくで ためしてね');
      for (const q of peers) {
        const el = button(label(q), () => choose(q));
        el.style.borderLeft = '10px solid ' + color(q.id);
      }
    }
    if (share && !chosen) people();
    else choose(chosen);
  }
  function reply(m) {
    if (m.why) notice(m.why === 'far' ? 'なかまの ちかくで ためしてね' : 'もちものを たしかめよう');
    else notice(m.from ? m.from + ' から ' + ITEMS[m.k].e + ' ＋1' : m.to + ' に ' + ITEMS[m.k].e + ' を わたしたよ');
  }
  return { open, close, reply };
}
