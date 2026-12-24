// しまぐらし の きまり。サーバー（worker-shima）と がめん（shima/main.js）が おなじ ものを つかう。
// ・せかいの かたち（ます）と、しごと（たたく・たがやす・うえる・みず・とる・うる・かう・たべる）の けっか を きめる
// ・apply() は state と player を その ばで かえて、かわった ますの ばんごう を かえす。サーバーは これで きめ、がめんは さきに おなじ けいさんを して すぐ みせる

export const RULES_V = 1;
const TAU = Math.PI * 2;

// じめん
export const G = { WATER: 0, SAND: 1, GRASS: 2, SOIL: 3, PLAZA: 4 };
// おいて ある もの
export const O = { NONE: 0, TREE: 1, STUMP: 2, ROCK: 3, BIG: 4, WEED: 5, SHOP: 6, CROP: 7, HOUSE: 8, FOUNT: 9 };

// たたいて こわせる もの。hp = たいきゅう、drop = [しなもの, かず, でる わりあい]
export const OBJ = {
  [O.TREE]: { hp: 30, block: 1, next: O.STUMP, drop: [['wood', 3], ['apple', 1, 0.35]] },
  [O.STUMP]: { hp: 40, block: 1, next: O.NONE, drop: [['wood', 2]] },
  [O.ROCK]: { hp: 50, block: 1, next: O.NONE, drop: [['stone', 3], ['iron', 1, 0.2]] },
  [O.BIG]: { hp: 300, block: 1, next: O.NONE, drop: [['stone', 10], ['iron', 2], ['gem', 1, 0.5]] },
  [O.WEED]: { hp: 1, block: 0, next: O.NONE, drop: [['weed', 1], ['cseed', 1, 0.12]] },
  [O.SHOP]: { block: 1 },
  [O.CROP]: { block: 0 },
  [O.HOUSE]: { block: 1 },
  [O.FOUNT]: { block: 1 },
};
export const HITS = [O.TREE, O.STUMP, O.ROCK, O.BIG, O.WEED];

// しなもの。p = うる ねだん、buy = みせで かう ねだん、food = たべると おなかが もどる ぶん
export const ITEMS = {
  soup:{e:'🥣',p:42,food:48}, juice:{e:'🧃',p:45,food:55}, grill:{e:'🍢',p:38,food:54}, stew:{e:'🍲',p:90,food:90},
  cake:{e:'🍰',p:115,food:70}, popcorn:{e:'🍿',p:72,food:55}, salad:{e:'🥗',p:95,food:65}, pie:{e:'🥧',p:185,food:100}, curry:{e:'🍛',p:240,food:100},
  mackerel: {e:'🐟',p:18}, butterfly: {e:'🐠',p:26}, puffer: {e:'🐡',p:42},
  egg:{e:'🥚',p:26,food:15}, milk:{e:'🥛',p:44,food:25}, wool:{e:'🧶',p:60},
  omelet:{e:'🍳',p:95,food:60}, pancake:{e:'🥞',p:145,food:80}, cheese:{e:'🧀',p:120,food:55},
  // きのこの森。e が 私用文字（\uE1xx）の ものは forage-art.js の え（文字の ところも えに おきかわる）
  mush:{e:'\uE101',p:22}, redcap:{e:'\uE102',p:34}, glow:{e:'\uE103',p:70}, goldm:{e:'\uE104',p:220}, honey:{e:'🍯',p:55,food:20},
  ladybug:{e:'🐞',p:30}, hopper:{e:'🦗',p:36}, bluefly:{e:'\uE108',p:60}, hotaru:{e:'\uE107',p:90}, kabuto:{e:'\uE105',p:120}, kuwa:{e:'\uE106',p:140},
  mrice:{e:'🍚',p:85,food:65}, mstew:{e:'🥘',p:130,food:75}, candy:{e:'🍬',p:78,food:40}, pizza:{e:'🍕',p:310,food:100},
  // うみに もぐって とる もの（え は sea-art.js）
  kumanomi:{e:'\uE109',p:22}, hagi:{e:'\uE10A',p:26}, tatsu:{e:'\uE10B',p:40}, ebi:{e:'\uE119',p:18}, kurage:{e:'\uE10C',p:32}, tako:{e:'\uE118',p:44}, ei:{e:'\uE10E',p:58}, kame:{e:'\uE10D',p:85}, mambo:{e:'\uE10F',p:110},
  ika:{e:'\uE110',p:60}, mendako:{e:'\uE111',p:74}, chouchin:{e:'\uE112',p:92}, ryugu:{e:'\uE113',p:210}, jinbei:{e:'\uE114',p:300}, hitode:{e:'\uE115',p:15}, sango:{e:'\uE116',p:22}, pearl:{e:'\uE117',p:80},
  bouquet:{e:'💐',p:80},
  wood: { e: '🪵', p: 5 },
  stone: { e: '🪨', p: 6 },
  pick:{e:'⛏️',p:70},silver:{e:'◻️',p:32}, gold:{e:'🟨',p:50}, shard:{e:'🔷',p:12},
  sword:{p:0,e:'🗡️',slot:'weapon',name:'てつの つるぎ',power:4},
  gold_blade:{p:0,e:'🗡️',slot:'weapon',name:'きんの つるぎ',power:7,dig:1},
  crystal_blade:{p:0,e:'⚔️',slot:'weapon',name:'すいしょうの つるぎ',power:10,dig:1},
  star_blade:{p:0,e:'🌟',slot:'weapon',name:'ほしのつるぎ',power:15,dig:1},
  plate:{p:0,e:'🛡️',slot:'armor',name:'てつの よろい',hp:12,def:3},
  mirror:{p:0,e:'💠',slot:'armor',name:'ぎんの よろい',hp:16,def:4,counter:3},
  gold_armor:{p:0,e:'👑',slot:'armor',name:'きんの よろい',hp:24,def:6,counter:4},
  iron: { e: '🔩', p: 25 },
  gem: { e: '💎', p: 120 },
  star: { e: '🌟', p: 300 },
  weed: { e: '🌿', p: 1 },
  rice:{e:'🍙',p:5,buy:10,food:30},
  apple: { e: '🍎', p: 15, food: 20 },
  cseed: { e: '🌱', p: 5, buy: 10, seed: 'carrot' },
  sseed: { e: '🌱', p: 7, buy: 15, seed: 'strawberry' },
  mseed: { e: '🌱', p: 10, buy: 20, seed: 'corn' },
  tseed: { e: '🌱', p: 9, buy: 18, seed: 'tomato' },
  pseed: { e: '🌱', p: 17, buy: 35, seed: 'pumpkin' },
  carrot: { e: '🥕', p: 30, food: 25 },
  strawberry: { e: '🍓', p: 38, food: 22 },
  corn: { e: '🌽', p: 58, food: 35 },
  tomato: { e: '🍅', p: 48, food: 28 },
  pumpkin: { e: '🎃', p: 130, food: 45 },
  house: { e: '🏠', p: 0, kit: 1 },
  // かぐ（fur = へやに おける。w,h = へやの ます、use = さわった ときの うごき）
  bed: { e: '🛏️', p: 60, buy: 120, fur: 1, w: 2, h: 1, use: 'sleep' },
  sofa: { e: '🛋️', p: 75, buy: 150, fur: 1, w: 2, h: 1, use: 'sit' },
  chair: { e: '🪑', p: 20, buy: 40, fur: 1, w: 1, h: 1, use: 'sit' },
  tv: { e: '📺', p: 100, buy: 200, fur: 1, w: 1, h: 1, use: 'tv' },
  plant: { e: '🪴', p: 15, buy: 30, fur: 1, w: 1, h: 1 },
  bear: { e: '🧸', p: 25, buy: 50, fur: 1, w: 1, h: 1, use: 'hug' },
  frame: { e: '🖼️', p: 40, buy: 80, fur: 1, w: 1, h: 1, wall: 1 },
  bath: { e: '🛁', p: 90, buy: 180, fur: 1, w: 2, h: 1, use: 'bath' },
  lamp: { e: '🏮', p: 30, buy: 60, fur: 1, w: 1, h: 1, use: 'lamp' },
  clock: { e: '🕰️', p: 35, buy: 70, fur: 1, w: 1, h: 1, wall: 1 },
  piano: { e: '🎹', p: 125, buy: 250, fur: 1, w: 2, h: 1, use: 'play' },
  radio: { e: '📻', p: 45, buy: 90, fur: 1, w: 1, h: 1, use: 'music' },
  vase: { e: '💐', p: 20, buy: 40, fur: 1, w: 1, h: 1 },
  aquarium: { e: '🐠', p: 110, fur: 1, w: 2, h: 1 },
  trophy: { e: '🏆', p: 160, fur: 1, w: 1, h: 1 },
  dragon_statue: { e: '🐉', p: 350, fur: 1, w: 2, h: 1 },
  sheep: { e: '🐑', p: 230, fur: 1, w: 1, h: 1, use: 'hug' },
  mstool: { e: '🍄', p: 170, fur: 1, w: 1, h: 1, use: 'sit' },
  mlamp: { e: '🍄', p: 330, fur: 1, w: 1, h: 1, use: 'lamp' },
  poster: { e: '🖼️', p: 30, buy: 60, fur: 1, w: 1, h: 1, wall: 1, my: 1 },
  rug: { e: '🧶', p: 50, buy: 100, fur: 1, w: 2, h: 2, flat: 1, my: 1 },
  mat: { e: '🧶', p: 25, buy: 50, fur: 1, w: 1, h: 1, flat: 1, my: 1 },
  shell: { e: '🐚', p: 12 },
  // はなびらの やま・はっぱの やまで みつかる（mates.js の leafAt）
  kuri: { e: '🌰', p: 40, food: 22 }, momiji: { e: '🍁', p: 28 }, sakura: { e: '🌸', p: 28 }, yamana: { e: '🥬', p: 40, food: 22 }, suika: { e: '🍉', p: 40, food: 30 },
  bugbox: { e: '🖼️', p: 380, fur: 1, w: 1, h: 1, wall: 1 },
  goldshroom: { e: '🏆', p: 680, fur: 1, w: 1, h: 1 },
  // おまつりの やたい（ふつうの みせには ない）
  floss: { e: '🍭', p: 15, food: 25, fest: 60 }, kakigori: { e: '🍧', p: 12, food: 20, fest: 50 }, dango: { e: '🍡', p: 20, food: 35, fest: 80 },
  flantern: { e: '🏮', p: 90, fur: 1, w: 1, h: 1, use: 'lamp', fest: 300 },
  gbowl: { e: '🐠', p: 150, fur: 1, w: 1, h: 1, fest: 500 },
  mask: { e: '🦊', p: 200, fur: 1, w: 1, h: 1, wall: 1, fest: 700 },
  taiko: { e: '🥁', p: 360, fur: 1, w: 1, h: 1, use: 'drum', fest: 1200 },
  myagura: { e: '🏮', p: 750, fur: 1, w: 2, h: 1, fest: 2500 },
  // クリスマスと なかよしの おくりもの（うっていない。え = mate-art.js）
  mtree: { e: '🎄', p: 200, fur: 1, w: 1, h: 1, use: 'lamp' }, globe: { e: '⛄', p: 260, fur: 1, w: 1, h: 1 }, kado: { e: '🎍', p: 220, fur: 1, w: 1, h: 1 }, mochi: { e: '🍊', p: 220, fur: 1, w: 1, h: 1 },
  fr0: { e: '🌰', p: 150, fur: 1, w: 1, h: 1, use: 'sit' }, fr1: { e: '🌵', p: 150, fur: 1, w: 1, h: 1 }, fr2: { e: '🪷', p: 150, fur: 1, w: 1, h: 1 }, fr3: { e: '🌙', p: 150, fur: 1, w: 1, h: 1, use: 'lamp' }, fr4: { e: '🌻', p: 150, fur: 1, w: 1, h: 1 }, fr5: { e: '🌿', p: 150, fur: 1, w: 2, h: 1, use: 'sit' }, fr6: { e: '🐚', p: 150, fur: 1, w: 1, h: 1, use: 'sit' },
  ph0: { e: '🖼️', p: 50, fur: 1, w: 1, h: 1, wall: 1 }, ph1: { e: '🖼️', p: 50, fur: 1, w: 1, h: 1, wall: 1 }, ph2: { e: '🖼️', p: 50, fur: 1, w: 1, h: 1, wall: 1 }, ph3: { e: '🖼️', p: 50, fur: 1, w: 1, h: 1, wall: 1 }, ph4: { e: '🖼️', p: 50, fur: 1, w: 1, h: 1, wall: 1 }, ph5: { e: '🖼️', p: 50, fur: 1, w: 1, h: 1, wall: 1 }, ph6: { e: '🖼️', p: 50, fur: 1, w: 1, h: 1, wall: 1 },
  // おまちの かぐやさん だけで かえる（town = ねだん。え = town-fur.js）
  pkin: { e: '🐠', p: 12, art: 1, w: 1, h: 1 }, pdeme: { e: '🐟', p: 16, art: 1, w: 1, h: 1 }, pkoi: { e: '🐟', p: 26, art: 1, w: 1, h: 1 }, pnama: { e: '🐟', p: 34, art: 1, w: 1, h: 1 }, pnishi: { e: '🐠', p: 55, art: 1, w: 1, h: 1 }, pgold: { e: '🐟', p: 160, art: 1, w: 1, h: 1 }, pboot: { e: '👢', p: 3, art: 1, w: 1, h: 1 }, // つりぼり
  ybead: { e: '🔮', p: 3, art: 1, w: 1, h: 1 }, yball: { e: '⚽', p: 4, art: 1, w: 1, h: 1 }, ycar: { e: '🚗', p: 6, art: 1, w: 1, h: 1 }, yyoyo: { e: '🎯', p: 6, art: 1, w: 1, h: 1 }, ycrane: { e: '🐦', p: 5, art: 1, w: 1, h: 1 }, yrobo: { e: '🤖', p: 14, art: 1, w: 1, h: 1 }, ypin: { e: '🎳', p: 100, fur: 1, w: 1, h: 1 }, ykuma: { e: '🧸', p: 100, fur: 1, w: 1, h: 1 }, // まとあての けいひん
  dfig: { e: '🍒', p: 20, art: 1, w: 1, h: 1 }, dgem: { e: '💎', p: 40, art: 1, w: 1, h: 1 }, dcoco: { e: '🥥', p: 30, art: 1, w: 1, h: 1 }, dpearl: { e: '🐚', p: 60, art: 1, w: 1, h: 1 }, dbone: { e: '🦴', p: 45, art: 1, w: 1, h: 1 }, dfos: { e: '🦖', p: 300, fur: 1, w: 2, h: 1 }, // きょうりゅうの しま
  yfusen: { e: '🎈', p: 12, fur: 1, w: 1, h: 1 }, // ふうせんやさん
  thorse: { e: '🐴', p: 300, fur: 1, w: 1, h: 1, use: 'sit', town: 600 }, tjuke: { e: '🎵', p: 900, fur: 1, w: 1, h: 1, use: 'music', town: 1800 },
  tgacha: { e: '🔴', p: 400, fur: 1, w: 1, h: 1, town: 800 }, tneon: { e: '⭐', p: 350, fur: 1, w: 1, h: 1, wall: 1, use: 'lamp', town: 700 },
  tfrog: { e: '🐸', p: 600, fur: 1, w: 2, h: 1, use: 'sit', town: 1200 }, trocket: { e: '🚀', p: 450, fur: 1, w: 1, h: 1, use: 'lamp', town: 900 },
  tpeng: { e: '🐧', p: 250, fur: 1, w: 1, h: 1, use: 'hug', town: 500 }, ttrain: { e: '🚂', p: 500, fur: 1, w: 2, h: 1, town: 1000 },
  tcloud: { e: '☁️', p: 800, fur: 1, w: 2, h: 1, use: 'sleep', town: 1600 }, train: { e: '🌈', p: 300, fur: 1, w: 1, h: 1, wall: 1, town: 600 },
  tcake: { e: '🍰', p: 350, fur: 1, w: 1, h: 1, town: 700 }, tice: { e: '🍦', p: 280, fur: 1, w: 1, h: 1, use: 'sit', town: 560 },
  twheel: { e: '🎡', p: 1200, fur: 1, w: 1, h: 1, town: 2400 }, tsky: { e: '🌙', p: 400, fur: 1, w: 1, h: 1, wall: 1, town: 800 },
  // かべがみ・ゆか（deco。はると まえの ものは かばんに もどる）
  wp1: { e: '🌸', p: 30, buy: 60, deco: 'wp' },
  wp2: { e: '⭐', p: 30, buy: 60, deco: 'wp' },
  wp3: { e: '🍋', p: 30, buy: 60, deco: 'wp' },
  fl1: { e: '🧶', p: 30, buy: 60, deco: 'fl' },
  fl2: { e: '🍀', p: 30, buy: 60, deco: 'fl' },
  fl3: { e: '❄️', p: 30, buy: 60, deco: 'fl' },
};
export const SEA_ITEMS = ['kumanomi', 'hagi', 'tatsu', 'ebi', 'kurage', 'tako', 'ei', 'kame', 'mambo', 'ika', 'mendako', 'chouchin', 'ryugu', 'jinbei', 'hitode', 'sango', 'pearl'];
// そうびの せつめいは じっさいの かず から つくる（洞窟の けいさん = mine.js の loadout も おなじ かずを つかう）
for (const it of Object.values(ITEMS)) if (it.slot) it.effect = [['こうげき', it.power], ['ほる＋', it.dig], ['HP＋', it.hp], ['まもり', it.def], ['おかえし', it.counter]].filter(q => q[1]).map(q => q.join('')).join('・');
export const ITEM_KEYS = Object.keys(ITEMS);
// そうびは つるぎ1本と よろい1つ。かじやで 1だんずつ つよくする（まえの だんは あたらしい ものに かわる）
export const GEAR = { weapon: ['sword', 'gold_blade', 'crystal_blade', 'star_blade'], armor: ['plate', 'mirror', 'gold_armor'] };
export const gearLv = (p, slot) => GEAR[slot].findLastIndex((k) => p.bag?.[k] > 0); // -1 = まだ ない
export const gearNext = (p, slot) => GEAR[slot][gearLv(p, slot) + 1];
export function setGear(p, k) { for (const q of GEAR[ITEMS[k].slot]) delete p.bag[q]; p.bag[k] = 1; }
// まえの きまり（なんぼんも もてた・大づち）の 人の データを いまの かたちに そろえる
export function tidyGear(p) {
  if (!p.bag) return;
  if (p.bag.hammer) p.bag.gold_blade = 1;
  delete p.bag.hammer; delete p.gear;
  if (p.dex) p.dex = [...new Set(p.dex.map((k) => (k === 'hammer' ? 'gold_blade' : k)))];
  for (const slot in GEAR) { const n = gearLv(p, slot); if (n < 0) continue; setGear(p, GEAR[slot][n]); p.dex = [...new Set([...(p.dex || []), ...GEAR[slot].slice(0, n + 1)])]; }
}
// 島の倉庫に預けられる消耗品。個人の装備・家具・建築キットは含めない。
export const STOCK = {
  wood:'もくざい', stone:'いし', weed:'くさ',
  cseed:'にんじんの たね', sseed:'いちごの たね', mseed:'とうもろこしの たね', tseed:'トマトの たね', pseed:'かぼちゃの たね',
  iron:'てつ', silver:'ぎん', gold:'きん', shard:'すいしょう', gem:'ほうせき', star:'ほしのかけら',
  apple:'りんご', carrot:'にんじん', strawberry:'いちご', corn:'とうもろこし', tomato:'トマト', pumpkin:'かぼちゃ',
  rice:'おにぎり', soup:'スープ', juice:'ジュース', grill:'くしやき', stew:'シチュー',
  cake:'いちごショート', popcorn:'やきとうもろこし', salad:'トマトサラダ', pie:'かぼちゃパイ', curry:'しまカレー',
  egg:'たまご', milk:'ミルク', wool:'けいと', omelet:'オムレツ', pancake:'パンケーキ', cheese:'チーズ',
  mush:'ちゃいろきのこ', redcap:'あかきのこ', glow:'ひかりきのこ', goldm:'きんのきのこ', honey:'はちみつ',
  ladybug:'てんとうむし', hopper:'ばった', bluefly:'あおいちょう', hotaru:'ほたる', kabuto:'かぶとむし', kuwa:'くわがた',
  mrice:'きのこごはん', mstew:'きのこシチュー', candy:'はちみつあめ', pizza:'きのこピザ',
  shell:'かいがら', mackerel:'サバ', butterfly:'チョウチョウウオ', puffer:'フグ',
  pkin:'きんぎょ', pdeme:'でめきん', pkoi:'こい', pnama:'なまず', pnishi:'にしきごい', pgold:'きんの こい', pboot:'ながぐつ',
  dfig:'おおきな みの たば', dgem:'きらきらいし', dcoco:'ヤシの み', dpearl:'おおきな しんじゅ', dbone:'むかしの ほね',
  ybead:'ビーだま', yball:'スーパーボール', ycar:'ミニカー', yyoyo:'ヨーヨー', ycrane:'おりづる', yrobo:'ロボット',
  kumanomi:'クマノミ', hagi:'ナンヨウハギ', tatsu:'タツノオトシゴ', ebi:'エビ', kurage:'クラゲ', tako:'タコ', ei:'エイ', kame:'ウミガメ', mambo:'マンボウ',
  ika:'ホタルイカ', mendako:'メンダコ', chouchin:'チョウチンアンコウ', ryugu:'リュウグウノツカイ', jinbei:'ジンベエザメ', hitode:'ヒトデ', sango:'さんご', pearl:'しんじゅ', bouquet:'はなたば'
};
export const DEX = [
  { title: '🌱 さくもつ', hint: 'はたけで そだてる', items: [['carrot','にんじん'],['strawberry','いちご'],['corn','とうもろこし'],['tomato','トマト'],['pumpkin','かぼちゃ']] },
  { title: '🐟 うみ', hint: 'はしの さきで つる・すなはまで ひろう', items: [['mackerel','サバ'],['butterfly','チョウチョウウオ'],['puffer','フグ'],['shell','かいがら']] },
  { title: '🤿 うみの なか', hint: 'おおきな ふなつきばから もぐる', items: SEA_ITEMS.map(k => [k, STOCK[k]]) },
  { title: '🐄 どうぶつの しま', hint: 'ふねで わたって せわを する', items: [['egg','たまご'],['milk','ミルク'],['wool','けいと'],['omelet','オムレツ'],['pancake','パンケーキ'],['cheese','チーズ'],['sheep','ひつじの ぬいぐるみ']] },
  { title: '🍄 きのこの もり', hint: 'まいあさ かわる きのこと はちみつ', items: [['mush','ちゃいろきのこ'],['redcap','あかきのこ'],['glow','ひかりきのこ'],['goldm','きんのきのこ'],['honey','はちみつ'],['mrice','きのこごはん'],['mstew','きのこシチュー'],['candy','はちみつあめ'],['pizza','きのこピザ']] },
  { title: '🦋 むし', hint: 'きのこの もりで つかまえる', items: [['ladybug','てんとうむし'],['hopper','ばった'],['bluefly','あおいちょう'],['hotaru','ほたる'],['kabuto','かぶとむし'],['kuwa','くわがた']] },
  { title: '🏮 おまつり', hint: 'おまつりの やたいで かう', items: [['floss','わたあめ'],['kakigori','かきごおり'],['dango','おだんご'],['flantern','まつりちょうちん'],['gbowl','きんぎょばち'],['mask','きつねの おめん'],['taiko','たいこ'],['myagura','ミニやぐら']] },
  { title: '⛏️ こうせき・ほうせき', hint: 'どうくつ・いわば', items: [['stone','いし'],['iron','てつ'],['silver','ぎん'],['gold','きん'],['shard','すいしょう'],['gem','ほうせき'],['star','ほしのかけら']] },
  { title: '🍲 りょうり', hint: 'あおぞら しょくどうで つくる', items: [['soup','にんじんスープ'],['juice','りんごジュース'],['grill','やきざかな'],['stew','うみの シチュー'],['cake','いちごショート'],['popcorn','やきとうもろこし'],['salad','トマトサラダ'],['pie','かぼちゃパイ'],['curry','しまカレー']] },
  { title: '⚔️ どうぐ・そうび', hint: 'き こうじょう・かじや', items: [['pick','つよい ツルハシ'],['sword','てつの つるぎ'],['gold_blade','きんの つるぎ'],['crystal_blade','すいしょうの つるぎ'],['star_blade','ほしのつるぎ'],['plate','てつの よろい'],['mirror','ぎんの よろい'],['gold_armor','きんの よろい']] },
];
DEX.push({ title: '🍂 きせつの みつけもの', hint: 'はる・あきは きの そばの やま、なつは すなはま', items: [['suika', 'すいか'], ['sakura', 'さくらの はな'], ['yamana', 'やまな'], ['kuri', 'くり'], ['momiji', 'まっかな はっぱ']] });
DEX.push({ title: '💛 おくりもの', hint: 'じゅうにんと なかよく なる・クリスマス・おしょうがつ', items: [['fr0','どんぐりの いす'],['fr1','さぼてん'],['fr2','すいれんばち'],['fr3','つきの ランプ'],['fr4','ひまわり'],['fr5','ハンモック'],['fr6','かいがらの いす'],['ph0','リスさんの しゃしん'],['ph1','ハリネズミさんの しゃしん'],['ph2','カメさんの しゃしん'],['ph3','フクロウさんの しゃしん'],['ph4','ハムスターさんの しゃしん'],['ph5','ナマケモノさんの しゃしん'],['ph6','カワウソさんの しゃしん'],['mtree','ミニツリー'],['globe','スノードーム'],['kado','かどまつ'],['mochi','かがみもち']] });
DEX.push({ title: '🎣 つりぼり', hint: 'おまちの しまの いけで つる', items: ['pkin', 'pdeme', 'pkoi', 'pnama', 'pnishi', 'pgold', 'pboot'].map((k) => [k, STOCK[k]]) });
DEX.push({ title: '🦖 きょうりゅうの しま', hint: 'きょうりゅうに のって さがす', items: [...['dfig', 'dgem', 'dcoco', 'dpearl', 'dbone'].map((k) => [k, STOCK[k]]), ['dfos', 'きょうりゅうの ほね']] });
DEX.push({ title: '🎯 おまちの あそび', hint: 'おまちの しまの あそびで もらう', items: [...['ybead', 'yball', 'ycar', 'yyoyo', 'ycrane', 'yrobo'].map((k) => [k, STOCK[k]]), ['ykuma', 'おおきな くま'], ['ypin', 'おおきな ピン'], ['yfusen', 'ふうせん']] });
DEX.push({ title: '🎡 おまちの かぐ', hint: 'おまちの しまの かぐやさん', items: [['thorse','ゆらゆら うま'],['tjuke','ジュークボックス'],['tgacha','ガチャガチャ'],['tneon','ひかる ほし'],['tfrog','カエルの ソファ'],['trocket','ロケット ランプ'],['tpeng','おおきな ペンギン'],['ttrain','きしゃの おもちゃ'],['tcloud','くもの ベッド'],['train','にじの かざり'],['tcake','ケーキの テーブル'],['tice','アイスの いす'],['twheel','ミニ かんらんしゃ'],['tsky','よるの まど']] });
export const SHOP_SELLS = ['cseed','sseed','tseed','mseed','pseed','rice', 'chair', 'plant', 'vase', 'bear', 'lamp', 'clock', 'frame', 'radio', 'bed', 'sofa', 'bath', 'tv', 'piano', 'poster', 'mat', 'rug', 'wp1', 'wp2', 'wp3', 'fl1', 'fl2', 'fl3'];
export const HOUSE_W = 4, HOUSE_H = 3, YARD = 4; // しまの うえの いえ。となりとは YARD ます あける
export const SHOP_W = 5, SHOP_H = 3;
export const REST_MS=500; // ベッドで満腹度が1回復する時間
export const ROOM_W = 9, ROOM_H = 6; // 基本の へやサイズ（Lv.1）
export const HOUSE_LV = [
  { w: 9, h: 6, name: 'はじめのおうち' },
  { w: 11, h: 7, name: 'ひろいおうち', cost: { wood: 20, stone: 15, money: 300 } },
  { w: 13, h: 8, name: 'おおきなおやしき', cost: { wood: 35, stone: 25, gold: 2, money: 800 } },
];
export function roomSize(h) {
  const spec = HOUSE_LV[Math.max(0, Math.min(HOUSE_LV.length - 1, h?.lv || 0))];
  return { w: spec.w, h: spec.h, doorX: Math.floor(spec.w / 2) };
}
// まいにちミッション（朝ごとに3つ選ばれる）
export const MISSION_POOL = [
  { id: 'gather', icon: '🪵', title: 'きや いわを 3かい こわそう', need: 3, money: 60, item: 'cseed', itemN: 2 },
  { id: 'harvest', icon: '🥕', title: 'はたけの やさいを 2かい とろう', need: 2, money: 80, item: 'rice', itemN: 2 },
  { id: 'fish', icon: '🎣', title: 'さかなを 2ひき つろう', need: 2, money: 90, item: 'sseed', itemN: 2 },
  { id: 'cook', icon: '🍲', title: 'しょくどうで 1かい りょうりしよう', need: 1, money: 100, item: 'iron', itemN: 2 },
  { id: 'mine', icon: '⛏️', title: 'どうくつで 5かい ほる・たおそう', need: 5, money: 120, item: 'shard', itemN: 2 },
  { id: 'care', icon: '🐄', title: 'どうぶつの せわを 4かい しよう', need: 4, money: 100, item: 'egg', itemN: 2 },
  { id: 'forage', icon: '🍄', title: 'きのこの もりで 5こ とろう', need: 5, money: 110, item: 'honey', itemN: 1 },
  { id: 'shell', icon: '🐚', title: 'すなはまで かいがらを 5こ ひろおう', need: 5, money: 80, item: 'rice', itemN: 1 },
  { id: 'flower', icon: '🌷', title: 'おはなに 5かい みずを あげよう', need: 5, money: 80, item: 'weed', itemN: 5 },
  { id: 'gift', icon: '🎁', title: 'どうぶつに 1かい プレゼントしよう', need: 1, money: 70, item: 'apple', itemN: 2 },
];
// いま できる ことだけ（橋・食堂・洞窟が まだ なら ださない。洞窟は 今週 ぜんぶ おわった ひとにも ださない）
export function missionOpen(S, p, id, now) {
  if (id === 'fish') return bridgeOpen(S.bridge);
  if (id === 'cook') return !!S.sites?.cafe && finished('cafe', S.sites.cafe);
  if (id === 'mine') return !!S.sites?.mine && finished('mine', S.sites.mine) && !(p.miner?.won && p.miner.week === weekOf(now));
  if (id === 'forage') return !!S.grove;
  if (id === 'flower' && dayWeather(S, dayOf(now)) === 'rain') return false; // あめが みずを やって くれる
  if (id === 'flower') { let n = 0; for (const c of S.garden?.d.values() || []) if (/^(tulip|cosmos|rose|pansy):/.test(c[0]) && ++n >= 5) return true; return false; }
  if (id === 'care') return !!S.farm?.herd.length;
  return true;
}
// その ひとの きょうの ミッション。朝に きめた ids を つかう（とちゅうで 工事が おわっても かわらない）
export const missionList = (ms, seed, day) => ms?.day === day && ms.ids ? ms.ids.map(id => MISSION_POOL.find(m => m.id === id)) : dailyMissions(seed, day);
export function dailyMissions(seed, day, can = () => true) {
  const pool = MISSION_POOL.filter(m => can(m.id));
  const out = [];
  for (let k = 0; k < 3; k++) {
    const idx = Math.floor(hash(seed, day, 901, k) * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

// さくもつ。grow = みずを やって いる あいだに そだつ じかん
export const CROPS = {
  carrot: { seed: 'cseed', item: 'carrot', n: 2, grow: 10 * 60e3 },
  strawberry: { seed: 'sseed', item: 'strawberry', n: 2, grow: 6 * 60e3 },
  tomato: { seed: 'tseed', item: 'tomato', n: 2, grow: 9 * 60e3 },
  corn: { seed: 'mseed', item: 'corn', n: 2, grow: 12 * 60e3 },
  pumpkin: { seed: 'pseed', item: 'pumpkin', n: 1, grow: 18 * 60e3 },
};
export const SEED_TO_CROP = { cseed: 'carrot', sseed: 'strawberry', tseed: 'tomato', mseed: 'corn', pseed: 'pumpkin' };

// 共同工事は既存の広場の上に重ねる。島の地形データには手を加えない。
export const benchSite = s => ({x:s.W/2+3, y:s.H/2+1.5});
export const benchCost = {wood:6, stone:3};
export const complete = b => b.wood===benchCost.wood && b.stone===benchCost.stone;
// 全員が同じ30分を共有。朝6時から夕方まで20分、次の朝まで10分。7日で1週間。
export const DAY_MS = 30 * 60e3;
export const WEEK_MS = 7 * DAY_MS;
export const JST = 9 * 3600e3; // 使用量集計は実際の日本時間
export const dayOf = now => Math.floor(now / DAY_MS);
export const weekOf = now => Math.floor(dayOf(now) / 7);
export const weekdayOf = now => ((dayOf(now) % 7) + 7) % 7;
export const WEEK_DAYS = ['げつ', 'か', 'すい', 'もく', 'きん', 'ど', 'にち'];
export const WEEK_EVENTS = [
  { id: 'crop', day: 'げつ', icon: '🌱', name: 'やさいの ひ', desc: 'はたけの やさいが 2ばい はやく そだつ！' },
  { id: 'fish', day: 'か', icon: '🎣', name: 'さかなの ひ', desc: 'めずらしい さかなが つれやすい！' },
  { id: 'shop', day: 'すい', icon: '🪙', name: 'おトクな ひ', desc: 'おみせで いつもより たかく うれる！' },
  { id: 'ore', day: 'もく', icon: '⛏️', name: 'いしが いっぱい', desc: 'どうくつで いしが 1こ おおく とれる！' },
  { id: 'cook', day: 'きん', icon: '🍲', name: 'ごはんの ひ', desc: 'しょくどうで りょうりが 2こ できる！' },
  { id: 'gift', day: 'ど', icon: '🎁', name: 'プレゼントの ひ', desc: 'プレゼントの おれいが いつもより おおい！' },
  { id: 'star', day: 'にち', icon: '🌟', name: 'ほしぞらまつり', desc: 'どうくつの たからばこが 1こ おおい！ あしたの あさ あたらしく なるよ' },
];
export const weekEvent = (nowOrDay) => {
  const d = nowOrDay > 1e9 ? dayOf(nowOrDay) : nowOrDay;
  return WEEK_EVENTS[((d % 7) + 7) % 7];
};
export function untilReset(now) {
  const rem = WEEK_MS - (now % WEEK_MS);
  const mins = Math.ceil(rem / 60e3);
  const h = Math.floor(mins / 60), m = mins % 60;
  return h ? h + 'じかん ' + m + 'ふん' : m + 'ふん';
}
export function islandHour(now){
  const phase=(now%DAY_MS)/DAY_MS;
  return phase<2/3 ? 6+18*phase : (18+36*(phase-2/3))%24;
}
export function untilMorning(now){
  const seconds=Math.ceil((DAY_MS-now%DAY_MS)/1000);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}

// ---- きせつと てんき ----
// きせつは ほんとうの こよみ（12〜2月 = ふゆ・3〜4月 = はる・10〜11月 = あき）、てんきは しまの 1日ごと。どちらも とけいと たねから きまるので くばらない
export const winter = now => { const m = new Date(now + JST).getUTCMonth(); return m === 11 || m < 2; };
export const season = now => (winter(now) ? 'winter' : { 2: 'spring', 3: 'spring', 9: 'autumn', 10: 'autumn' }[new Date(now + JST).getUTCMonth()] || 'summer');
export function dayWeather(S, day) {
  const now = day * DAY_MS, d = new Date(now + JST), r = hash(S.seed, day, 0, 81);
  if (!winter(now)) return r < 0.3 ? 'rain' : 'clear';
  return d.getUTCMonth() === 11 && [24, 25].includes(d.getUTCDate()) || r < 0.45 ? 'snow' : r < 0.6 ? 'rain' : 'clear'; // クリスマスは かならず ゆき
}
// いまの そら { k, f: つよさ 0〜1, bow: にじ 0〜1 }。あめは あさから ひるまで、そのあと にじ
export function skyAt(S, now) {
  const day = dayOf(now), k = dayWeather(S, day), h = 6 + 18 * (now % DAY_MS) / DAY_MS;
  if (k === 'snow') return { k, f: 0.6 + 0.4 * Math.sin(now / 90e3), bow: 0 };
  if (k !== 'rain') return { k, f: 0, bow: 0 };
  const end = 10.5 + 2.5 * hash(S.seed, day, 0, 82), f = Math.max(0, Math.min(1, (end - h) / 0.6));
  return { k: f ? 'rain' : 'clear', f, bow: h < end - 0.2 || h > end + 3.4 ? 0 : Math.min(1, (h - end + 0.2) / 0.7, (end + 3.4 - h) / 0.8) };
}
function rainCrops(S, now) { // あめの ひの あさ、はたけ ぜんぶに みず
  const out = [];
  for (const [i, c] of S.crop) if (!cropRipe(S, c, now)) { c.gr = cropGrown(S, c, now); c.u = now; c.w = now + DAY_MS / (S.fast || 1); out.push(i); }
  return out;
}

export const REACH = 1.75; // ます の まんなかから この きょり（ます）まで とどく
export const SHOP_REACH = 2.6;
export const SPEED = 4.6; // ます / びょう
// ✋ きもち [え, なまえ, ながさ ms]。0 = てを ふる
export const MOODS = [['✋', 'やあ', 1500], ['💕', 'だいすき', 2600], ['😂', 'わらう', 2600], ['😲', 'びっくり', 2200], ['🎵', 'おどる', 6000], ['👏', 'はくしゅ', 2600], ['🎉', 'やったね', 2600], ['💤', 'ねむい', 5000], ['❓', 'なあに', 2400]];
export const HUNGRY_SPEED = 0.6; // おなかが 0 の とき（とまらない。おそく なるだけ）
export const HIT_GAP = 250; // サーバーが うけつける たたく かんかく（がめんは 420ms で おくる）
export const REGEN_WAIT = 10e3, REGEN_FULL = 10e3; // たたかないと 10びょうで もどりはじめ、もう 10びょうで まんたん
export const START = { money: 50, bag: { cseed: 5, house: 1 }, hun: 100 };

// ---- たね から きまる らんすう ----
export function hash(...a) {
  let h = 2166136261;
  for (const v of a) { h ^= (v | 0) + 0x9e3779b9; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
}
function noise(seed, x, y, s) { // なめらかな でこぼこ（0〜1）
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
  const a = hash(seed, ix, iy), b = hash(seed, ix + 1, iy), c = hash(seed, ix, iy + 1), d = hash(seed, ix + 1, iy + 1);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

// ---- せかいを つくる ----
export function makeWorld(seed, W, H) {
  const g = new Uint8Array(W * H), o = new Uint8Array(W * H);
  const cx = W / 2, cy = H / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = (x + 0.5 - cx) / (W / 2), dy = (y + 0.5 - cy) / (H / 2);
    const r = Math.hypot(dx, dy) + (noise(seed, x, y, 7) - 0.5) * 0.22 + (noise(seed + 1, x, y, 3) - 0.5) * 0.06;
    g[i] = r < 0.8 ? G.GRASS : r < 0.9 ? G.SAND : G.WATER;
  }
  // まんなかの ひろば（ひろく。まんなかに ふんすい）
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.25) < 9.5) g[y * W + x] = G.PLAZA;
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) o[(Math.floor(cy) - 1 + y) * W + Math.floor(cx) - 1 + x] = O.FOUNT;
  // ひろばの きたに おみせ（SHOP_W×SHOP_H）
  const sx = Math.floor(cx) - 2, sy = Math.floor(cy) - 7 - SHOP_H;
  for (let y = sy; y < sy + SHOP_H; y++) for (let x = sx; x < sx + SHOP_W; x++) { g[y * W + x] = G.PLAZA; o[y * W + x] = O.SHOP; }
  // みなみに はじめの はたけ（8×3）。ひろばから すこし はなす
  for (let y = Math.floor(cy) + 12; y < Math.floor(cy) + 15; y++) for (let x = Math.floor(cx) - 4; x < Math.floor(cx) + 4; x++) g[y * W + x] = G.SOIL;
  // にし は もり、ひがし は いわば、ところどころ くさ
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (g[i] !== G.GRASS) continue;
    const near = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.15);
    if (near < 15) continue; // ひろばの まわりは ひらけた のはら（いえを たてる ところ）
    const side = (x - cx) / (W / 2), f = noise(seed + 7, x, y, 6), q = hash(seed, x, y, 3);
    if (side < -0.15 && f > 0.38 && q < 0.62) o[i] = O.TREE;
    else if (side > 0.2 && f > 0.42 && q < 0.4) o[i] = q < 0.05 ? O.BIG : O.ROCK;
    else if (q > 0.93) o[i] = O.WEED;
    else if (q > 0.88 && hash(seed, x, y, 9) < 0.5) o[i] = O.TREE;
  }
  return { W, H, seed, g, o };
}

// ---- じょうたい ----
// state: { W, H, seed, g, o, hp: Map(i → { h, t, by: { pid: t } }), crop: Map(i → { k, own, gr, u, w }), day, sold: { k: n }, fast }
export const AVS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🦊', '🐧', '🐷', '🐥', '🦁', '🐨', '🦖', '🦕', '🦄', '🤖', '👻', '👽']; // えらべる かお
export const AVS0 = 12; // はじめに くじで あたる かず
// player: { id, av, money, bag: { k: n }, hun, x, y, lh }
export function newState(w, fast = 1) {
  return { ...w, hp: new Map(), crop: new Map(), house: new Map(), day: 0, sold: {}, fast };
}
export const tx = (S, i) => i % S.W, ty = (S, i) => Math.floor(i / S.W);
export const walkable = (S, i) => i >= 0 && i < S.W * S.H && (!S.reserved?.has(i)||i===S.stairs) && (S.g[i] !== G.WATER || S.crossing?.has(i) || S.farmland?.has(i) || S.grove?.has(i)) && !(OBJ[S.o[i]] && OBJ[S.o[i]].block);


// 潮だまり島は元の海の上に重ねる。既存のチャンクや住宅は移動しない。
export const FACILITIES={
 forge:{name:'かじや',icon:'⚒️',cost:{wood:12,stone:18,money:150},recipes:[
 ['sword',{iron:1,wood:2}],['plate',{iron:2,stone:3}],['gold_blade',{gold:2,iron:3,wood:5}],['mirror',{silver:4,shard:3}],
 ['crystal_blade',{shard:8,silver:5,iron:3}],['gold_armor',{gold:6,silver:3,gem:2}],['star_blade',{star:1,gold:5,shard:8}]
 ].map(([k,needs])=>[k,ITEMS[k].name,needs])},
 mine:{name:'きたの いしだん',icon:'⛏️',cost:{stone:24,wood:12,money:200},recipes:[]},
 mill:{name:'き こうじょう',icon:'🪵',cost:{wood:18,stone:6,money:100},recipes:[
 ['chair','いす',{wood:3}],['lamp','ランプ',{wood:3,stone:2}],['bed','ベッド',{wood:7,weed:3}],['sofa','ソファ',{wood:9,weed:5}],['clock','ぎんの とけい',{silver:1,wood:2}],['radio','すいしょう ラジオ',{shard:3,iron:1}],['pick','つよい ツルハシ',{iron:2,silver:1,wood:3}],['aquarium','おおきな すいそう',{wood:4,shard:2,butterfly:1}],['piano','きんの ピアノ',{gold:1,wood:8}],['trophy','ぼうけんトロフィー',{gold:1,gem:1,stone:2}],['dragon_statue','ドラゴンの ぞう',{star:1,stone:5,gold:1}],['sheep','ひつじの ぬいぐるみ',{wool:3,weed:3}]]},
 aqua:{name:'すいぞくかん',icon:'🐠',cost:{wood:35,stone:45,money:900},recipes:[]},
 cafe:{name:'あおぞら しょくどう',icon:'🍲',cost:{wood:12,stone:12,carrot:3,money:120},recipes:[
 ['soup','にんじんスープ',{carrot:1}],['juice','りんごジュース',{apple:2}],['grill','やきざかな',{mackerel:1}],['stew','うみの シチュー',{carrot:1,butterfly:1}],
 ['popcorn','やきとうもろこし',{corn:1}],['salad','トマトサラダ',{tomato:1,carrot:1}],['cake','いちごショート',{strawberry:2,apple:1}],['pie','かぼちゃパイ',{pumpkin:1,strawberry:1}],['curry','しまカレー',{carrot:1,tomato:1,pumpkin:1}],
 ['omelet','オムレツ',{egg:1,tomato:1}],['pancake','パンケーキ',{egg:1,milk:1,strawberry:1}],['cheese','チーズ',{milk:2}],
 ['mrice','きのこごはん',{mush:2,rice:1}],['mstew','きのこシチュー',{mush:2,milk:1}],['candy','はちみつあめ',{honey:1}],['pizza','きのこピザ',{redcap:2,tomato:1,cheese:1}]]},
 port:{name:'ふねの のりば',icon:'⛵',cost:{wood:30,stone:18,money:300},recipes:[]},
 barn:{name:'どうぶつごや',icon:'🐄',cost:{wood:24,stone:12,money:200},recipes:[]},
 pier:{name:'みなみの のりば',icon:'🛶',cost:{wood:40,stone:25,money:500},recipes:[]},
 wharf:{name:'おおきな ふなつきば',icon:'🚢',cost:{wood:80,stone:50,money:1200},recipes:[]},
 kobo:{name:'もりの こうぼう',icon:'🍄',cost:{wood:30,stone:15,money:400},recipes:[
 ['mstool','きのこの いす',{redcap:3,wood:4}],['mlamp','きのこランプ',{glow:3,wood:3}],['bugbox','むしの ひょうほん',{kabuto:1,kuwa:1,wood:4}],['goldshroom','きんの きのこぞう',{goldm:2,stone:5}]]}
};
export const SEASIDE=['port','pier','wharf'];
export const finished=(name,site)=>Object.entries(FACILITIES[name].cost).every(([k,n])=>site[k]===n);
export function setSites(s,sites){
 s.sites=sites;s.reserved=new Set();
 s.farmland=sites.port&&finished('port',sites.port)?FARM_TILES:null;
 s.grove=sites.pier&&finished('pier',sites.pier)?GROVE_WALK:null;
 s.stairs=-1;
 for(const [id,site] of Object.entries(sites)){
   const {door}=site;
   if(SEASIDE.includes(id))continue; // さんばしは 海の うえ。みちを ふさがない
   if(id==='mine'&&finished(id,site))s.stairs=door-s.W;
   for(let dy=-2;dy<0;dy++)for(let dx=-1;dx<=1;dx++)s.reserved.add(door+dy*s.W+dx)
 }
}
export function planSites(s,players,sites={}){
 setSites(s,sites);
 const occupied=new Set([...players].map(p=>Math.floor(p.y)*s.W+Math.floor(p.x)));
 for(const [name,x,y] of [['mill',36,41],['cafe',55,51],['mine',48,22],['forge',59,34],['aqua',64,45]]){
   if(sites[name])continue;
   const wide=name==='aqua'?24:10; // あとから できた しせつは、いえや はたけで うまった しまでも おける ように ひろく さがす
   const dist=i=>Math.hypot(i%s.W-x,Math.floor(i/s.W)-y);
   const choices=Array.from(s.g.keys()).filter(i=>dist(i)<wide&&s.g[i]===G.GRASS).sort((i,j)=>dist(i)-dist(j));
   for(const door of choices){
     let ok=true;
     for(let dy=-3;dy<=1;dy++)for(let dx=-2;dx<=2;dx++){
       const j=door+dy*s.W+dx;
       if(!walkable(s,j)||occupied.has(j)||s.garden?.p.has(j)||s.garden?.d.has(j)||s.taken?.has(j)||s.o[j]||s.g[j]===G.SOIL||dy<0&&s.g[j]!==G.GRASS)ok=false;
     }
     if(!ok)continue;
     sites[name]={door,rev:0,by:{},...Object.fromEntries(Object.keys(FACILITIES[name].cost).map(k=>[k,0]))};
     setSites(s,sites);break;
   }
 }
 return sites
}
// ---- どうぶつの島（北西の 海の うえに かさねる。ふねで わたる） ----
export const FARM = { x: 8, y: 7, rx: 6.6, ry: 5.6 };
export const FARM_DOCK = 7 * 96 + 14, BARN_DOOR = 6 * 96 + 8;
export const FARM_TILES = new Set();
for (let y = 1; y <= 13; y++) for (let x = 1; x <= 15; x++) if (Math.hypot((x - FARM.x) / FARM.rx, (y - FARM.y) / FARM.ry) <= 1) FARM_TILES.add(y * 96 + x);
export const FARM_TUFTS = [[4, 5], [12, 4], [3, 9], [6, 11], [11, 11]].map(([x, y]) => y * 96 + x); // まいあさ はえる ほしくさ
export const onFarm = (S, i) => S.W === 96 && FARM_TILES.has(i);
export function planFarm(s, sites) {
  if (s.W !== 96 || s.H !== 80) return sites;
  const make = (name, door) => { sites[name] = { door, rev: 0, by: {}, ...Object.fromEntries(Object.keys(FACILITIES[name].cost).map(k => [k, 0])) }; };
  // はまで、dir（-1 ひだり / 1 みぎ）に sea ますの うみが ある ところ（tx, ty に いちばん ちかい）
  const beach = (tx, ty, top, dir = -1, sea = 4, up = 1) => {
    const W = s.W, seen = new Set([41 * W + 48]);
    for (const i of seen) for (const j of [i - 1, i + 1, i - W, i + W]) if (!seen.has(j) && Math.abs(j % W - i % W) <= 1 && s.g[j] && walkable(s, j)) seen.add(j);
    let best, score = Infinity;
    for (const i of seen) {
      const x = i % W, y = Math.floor(i / W), d = Math.hypot(x - tx, y - ty);
      if (s.g[i] !== G.SAND || s.o[i] || (x > 44) !== (dir > 0) || x > 87 || y < top || d >= score) continue;
      let free = true; for (let v = -up; v <= 1; v++) for (let u = 1; u <= sea; u++) if (s.g[i + v * W + dir * u] !== G.WATER) free = false;
      if (free) { best = i; score = d; }
    }
    return best;
  };
  for (const [name, tx, ty, top] of [['port', 14, 26, 0], ['pier', 16, 60, 42]]) if (!sites[name]) { const i = beach(tx, ty, top); if (i !== undefined) make(name, i); }
  // ひがしの はま。ひろい うみから さがし、なければ すこしずつ せまく
  if (!sites.wharf) for (const [sea, up] of [[8, 2], [6, 2], [5, 1], [4, 1], [3, 0]]) { const i = beach(86, 42, 27, 1, sea, up); if (i !== undefined) { make('wharf', i); break; } }
  if (sites.port && !sites.barn) make('barn', BARN_DOOR);
  if (sites.pier && !sites.kobo) make('kobo', KOBO_DOOR);
  setSites(s, sites); return sites;
}
// ---- きのこの森の島（南西の 海の うえ）。とれる ものは まいあさ かわり、ひとりずつ とれる ----
const at96 = (x, y) => y * 96 + x;
export const GROVE = { x: 8, y: 72, rx: 6.6, ry: 5.6 };
export const GROVE_DOCK = at96(14, 72), KOBO_DOOR = at96(5, 72);
export const GROVE_TREES = [[7, 68], [10, 68], [12, 70], [3, 74], [6, 76], [11, 75]].map(q => at96(...q));
export const GROVE_BIG = [[2, 70], [12, 76]].map(q => at96(...q)); // おおきな きのこ（かざり）
export const HIVES = [at96(10, 68), at96(3, 74), at96(11, 75)];
export const MUSH_SPOTS = [[8, 69], [11, 71], [9, 71], [10, 73], [13, 73], [7, 73], [4, 76], [8, 75], [9, 77], [5, 74], [12, 73], [2, 72]].map(q => at96(...q));
export const GROVE_TILES = new Set();
for (let y = 66; y <= 78; y++) for (let x = 1; x <= 15; x++) if (Math.hypot((x - GROVE.x) / GROVE.rx, (y - GROVE.y) / GROVE.ry) <= 1) GROVE_TILES.add(at96(x, y));
export const GROVE_WALK = new Set([...GROVE_TILES].filter(i => !GROVE_TREES.includes(i) && !GROVE_BIG.includes(i)));
export const ISLES = [{ port: 'port', dock: FARM_DOCK, tiles: FARM_TILES }, { port: 'pier', dock: GROVE_DOCK, tiles: GROVE_TILES }];
export const isleAt = (S, i) => S.W === 96 ? ISLES.findIndex(q => q.tiles.has(i)) : -1; // -1 = ほんとう
// きょうの きのこ: ひごとに おおい しゅるいが きまる。きんの きのこは たまに
export const mushTheme = (S, day) => ['mush', 'redcap', 'glow'][Math.floor(hash(S.seed, day, 0, 51) * 3)];
export function mushAt(S, day, v) {
  const r = hash(S.seed, day, v, 52);
  return r < 0.045 ? 'goldm' : r < 0.5 ? mushTheme(S, day) : r < 0.72 ? 'mush' : r < 0.9 ? 'redcap' : 'glow';
}
export const BUG_N = 6;
export const BUGS = { ladybug: 0.25, hopper: 0.24, bluefly: 0.2, hotaru: 0.14, kabuto: 0.1, kuwa: 0.07 };
export function bugAt(S, day, v) { let r = hash(S.seed, day, v, 53); for (const [k, w] of Object.entries(BUGS)) if ((r -= w) < 0) return k; return 'ladybug'; }
// むしは とまる → とぶ を くりかえす。とまって いる ときだけ つかまる（めずらしい むしほど すぐ とぶ）
const BUG_PERCH = [...GROVE_WALK].filter(i => Math.hypot((i % 96 - GROVE.x) / GROVE.rx, (Math.floor(i / 96) - GROVE.y) / GROVE.ry) < 0.8 && !(Math.abs(i % 96 - 5) <= 1 && Math.abs(Math.floor(i / 96) - 70.5) < 1));
export function bugPos(S, v, now) {
  const k = bugAt(S, dayOf(now), v), seg = { kabuto: 3600, kuwa: 3300, hotaru: 4200 }[k] || 5000, T = now + v * 1700, n = Math.floor(T / seg), u = (T % seg) / seg;
  const spot = j => { const i = BUG_PERCH[Math.floor(hash(S.seed, v, j, 54) * BUG_PERCH.length)]; return [i % 96 + 0.5, Math.floor(i / 96) + 0.6]; };
  const [ax, ay] = spot(n), [bx, by] = spot(n + 1), w = Math.min(1, u / 0.36), e = w * w * (3 - 2 * w);
  return { k, x: ax + (bx - ax) * e, y: ay + (by - ay) * e, walk: u < 0.36, face: bx >= ax ? 1 : -1 };
}
// ハチは おきる → ねむる を くりかえす。ねむって いる ときだけ はちみつが とれる
export const beesAwake = (v, now) => (now + v * 3100) % 9000 < 4800;
export const groveOf = (P, day) => P.grove?.day === day ? P.grove : { day, m: [], h: [], b: [] };
// kind: m きのこ / h はちみつ / b むし。slack = 通信の おくれを ゆるす ミリびょう
export function forage(S, P, kind, v, now, slack = 0) {
  const day = dayOf(now), n = { m: MUSH_SPOTS.length, h: HIVES.length, b: BUG_N }[kind];
  if (!S.grove || !n || !Number.isInteger(v) || v < 0 || v >= n) return null;
  const mine = groveOf(P, day); if (mine[kind].includes(v)) return { did: 'gone' };
  if (kind === 'h' && beesAwake(v, now) && beesAwake(v, now - slack)) return { did: 'awake' };
  if (kind === 'b' && bugPos(S, v, now).walk && bugPos(S, v, now - slack).walk) return { did: 'flew' };
  const k = kind === 'm' ? mushAt(S, day, v) : kind === 'h' ? 'honey' : bugAt(S, day, v);
  P.grove = { ...mine, [kind]: [...mine[kind], v] }; add(P, k, 1); return { did: 'got', k, n: 1 };
}
// ---- 広場の おまつり ----
// やぐらに みんなで おかねや たべものを もちよる。FEST_GOAL に なると その場で「おおまつり」が はじまる（たまった ぶんは きえずに のこる）。
// 日ようび（ほしぞら祭）は あつまり ぐあいに かかわらず やたいが でる。
export const FEST_DOOR = at96(42, 43), FOOD_DOOR = at96(53, 43), GOODS_DOOR = at96(53, 37);
export const FEST_GOAL = 3000, FEST_MS = 15 * 60e3;
export const newFest = () => ({ pot: 0, by: {}, until: 0, n: 0, fame: 0 });
export const festBig = (f, now) => !!f && now < f.until;
export const festOpen = (f, now) => !!f && (festBig(f, now) || weekdayOf(now) === 6);
export const festLv = (f, now) => festBig(f, now) ? 3 : f.pot >= 2000 ? 2 : f.pot >= 800 ? 1 : 0;
export const festEnd = (f, now) => weekdayOf(now) === 6 ? Math.max(f.until, (dayOf(now) + 1) * DAY_MS) : f.until;
export const festGift = k => k === 'money' ? 1 : Object.hasOwn(ITEMS, k) && ITEMS[k].food && !ITEMS[k].fest ? Math.round(ITEMS[k].p * 1.2) : 0; // さしいれは うるより すこし たかく かぞえる
export const FEST_FOOD = ['floss', 'kakigori', 'dango'];
export const FEST_GOODS = [['flantern', 0], ['gbowl', 0], ['mask', 1], ['taiko', 2], ['myagura', 3]]; // [しな, でてくる にぎやかさ]
export const FIREWORKS = { s: { name: 'ちいさな はなび', icon: '✨', cost: 30 }, heart: { name: 'ハートの はなび', icon: '💖', cost: 80 }, big: { name: 'おおだま', icon: '🎆', cost: 200 }, star: { name: 'スターマイン', icon: '🌟', cost: 500 } };
// もちより。とった かずを かえす（ゴールを こえる ぶんは とらない）
export function festGive(S, P, k, c, now) {
  const f = S.fest, v = typeof k === 'string' ? festGift(k) : 0;
  if (!v || !Number.isInteger(c) || c < 1 || festBig(f, now)) return null;
  c = Math.min(c, Math.ceil((FEST_GOAL - f.pot) / v), k === 'money' ? P.money : P.bag[k] || 0); if (c < 1) return null;
  if (k === 'money') P.money -= c; else add(P, k, -c);
  f.pot = Math.min(FEST_GOAL, f.pot + c * v); f.by[P.id] = { av: P.av, n: (f.by[P.id]?.n || 0) + c * v };
  const start = f.pot >= FEST_GOAL;
  addFame(f, c * v, now);
  if (start) { f.sunLv = dayFame(f, now); addFame(f, FAME.big, now); f.bigLv = fameLv(f.fame); f.pot = 0; f.until = now + FEST_MS; f.n++; f.last = f.by; f.by = {}; }
  return { c, v: c * v, start };
}
// ---- 人気度と おきゃくさん（おおきな ふなつきばから くる どうぶつ） ----
// 人気度は へらない。もちより・花火に つかった 1円 = 1、しせつや おおまつりや あいさつでも ふえる
export const FAME = { build: 200, big: 500, greet: 50 };
export const FAME_LV = [0, 1500, 4000, 8000, 13000, 19000, 26000, 35000, 46000, 60000];
export const fameLv = n => { let l = 1; while (l < FAME_LV.length && (n || 0) >= FAME_LV[l]) l++; return l; };
// まつりの とちゅうで レベルが あがっても、きている おきゃくさんは かわらない（つぎから ふえる）
const dayFame = (f, now) => fameLv(f.base?.day === dayOf(now) ? f.base.n : f.fame);
export function addFame(f, n, now) { if (f.base?.day !== dayOf(now)) f.base = { day: dayOf(now), n: f.fame || 0 }; f.fame = (f.fame || 0) + n; }
export const GUESTS = [['🐑', 'ひつじ'], ['🐐', 'やぎ'], ['🐇', 'うさぎ'], ['🐈', 'ねこ'], ['🐕', 'いぬ'], ['🦆', 'かも'], ['🐒', 'さる'], ['🐖', 'ぶた'], ['🐓', 'にわとり'], ['🦌', 'しか'], ['🐫', 'らくだ'], ['🦝', 'あらいぐま'],
  ['🦓', 'しまうま'], ['🦘', 'カンガルー'], ['🦒', 'きりん'], ['🐘', 'ぞう'], ['🦙', 'ラマ'], ['🦩', 'フラミンゴ'], ['🦚', 'くじゃく'], ['🐊', 'わに'], ['🐅', 'とら'], ['🦏', 'さい'], ['🦄', 'ユニコーン'], ['🦖', 'きょうりゅう']];
export const guestKinds = lv => Math.min(GUESTS.length, 4 + 2 * lv); // でてくる しゅるい
export const guestCount = (lv, big) => big ? Math.ceil((2 + lv) * 1.5) : 2 + lv;
export const GUEST_TIP = 30; // はじめて あった どうぶつの おみやげ
const SHIP_MS = 7000, WALK = 3.2; // ふねが つく・でる までと、あるく はやさ
// いま きている おきゃくさん [{ id, k, n, t0, end }]。とけいと たねから きまるので、サーバーも がめんも おなじ
export function guests(S, now) {
  const f = S.fest, w = S.sites?.wharf; if (!f || !w || !finished('wharf', w) || !festOpen(f, now)) return [];
  const big = festBig(f, now), t1 = f.until - FEST_MS, day = dayOf(big ? t1 : now), out = [], sun = ((day % 7) + 7) % 7 === 6;
  const pick = (key, n, lv, t0, end) => {
    const max = guestKinds(lv), pool = [...Array(max).keys()].filter(k => !out.some(q => q.k === k)).sort((a, b) => hash(S.seed, key, a, 71) - hash(S.seed, key, b, 71));
    // いちばん あたらしい なかまは かならず 1ぴき くる
    const fresh = pool.findIndex(k => k >= max - 2); if (fresh > 0) pool.unshift(...pool.splice(fresh, 1));
    for (const k of pool.slice(0, n)) out.push({ id: key + ':' + k, k, n: out.length, t0: t0 + SHIP_MS + (out.length % 20) * 900, end });
  };
  const dayEnd = (day + 1) * DAY_MS;
  if (sun) { const lv = big ? f.sunLv || 1 : dayFame(f, now); pick(day, guestCount(lv), lv, day * DAY_MS, big ? Math.max(f.until, dayEnd) : dayEnd); }
  if (big) { const lv = f.bigLv || 1; pick(-f.n, Math.max(0, guestCount(lv, true) - out.length), lv, t1, f.until); }
  return out;
}
// ふねの いち: 0 = ついている、1 = おき。null = いない
export function shipAt(S, now) {
  const f = S.fest, w = S.sites?.wharf; if (!f || !w || !finished('wharf', w) || !festOpen(f, now)) return null;
  const day = dayOf(now), t0 = festBig(f, now) ? (weekdayOf(f.until - FEST_MS) === 6 ? dayOf(f.until - FEST_MS) * DAY_MS : f.until - FEST_MS) : day * DAY_MS;
  return Math.max(0, 1 - (now - t0) / SHIP_MS, 1 - (festEnd(f, now) - now) / SHIP_MS);
}
// ふなつきばから ひろばまでの みち（木や いえを よける。ふさがれたら さがしなおす）
const FEST_IN = [[55, 41], [55, 40], [55, 42], [54, 41], [55, 39], [55, 43], [48, 45]];
function festRoute(S) {
  const W = S.W, from = S.sites.wharf.door, old = S.route;
  if (old?.from === from && old.tiles.every(i => walkable(S, i))) return old;
  const goals = new Set(FEST_IN.map(q => at96(...q)).filter(i => walkable(S, i))), prev = new Map([[from, -1]]); let hit;
  for (const i of prev.keys()) { if (goals.has(i)) { hit = i; break; } for (const j of [i - 1, i + W, i - W, i + 1]) if (!prev.has(j) && walkable(S, j) && Math.abs(j % W - i % W) <= 1) prev.set(j, i); }
  const tiles = []; for (let i = hit; i !== undefined && i !== -1; i = prev.get(i)) tiles.push(i); tiles.reverse();
  const pts = [[from % W + 3.6, Math.floor(from / W) + 0.5], ...tiles.map(i => [i % W + 0.5, Math.floor(i / W) + 0.5])];
  if (!tiles.length) pts.push([from % W + 0.5, Math.floor(from / W) + 0.5]);
  const len = [0]; for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return S.route = { from, tiles, pts, len, L: len.at(-1) };
}
const along = (r, d) => {
  let k = 1; while (k < r.len.length - 1 && r.len[k] < d) k++;
  const u = Math.max(0, Math.min(1, (d - r.len[k - 1]) / (r.len[k] - r.len[k - 1]))), [a, b] = r.pts[k - 1], [x, y] = r.pts[k];
  return { x: a + (x - a) * u, y: b + (y - b) * u, dx: x - a };
};
const GSEG = 10000;
function guestSpot(S, q, k, r) {
  const [ex, ey] = r.pts.at(-1); if (k <= 0 || !r.tiles.length) return { x: ex, y: ey }; // みちが なければ はまで まっている
  const p = hash(S.seed, q.t0 / 1000, q.k, k, 72);
  if (p < 0.5) { const i = [FEST_DOOR, FOOD_DOOR, GOODS_DOOR][Math.floor(p * 6)]; return { x: i % 96 + 0.5 + (hash(S.seed, q.k, k, 73) - 0.5) * 2.6, y: Math.floor(i / 96) + 1 + hash(S.seed, q.k, k, 74) * 0.7, shop: 1 }; }
  return villSpot(S, 40 + q.k, k);
}
export function guestPos(S, q, now) { // ふねの なかなら null
  const r = festRoute(S), trip = r.L / WALK * 1000, home = q.end - SHIP_MS - 1500 - q.n * 200 - trip, at = q.t0 + trip;
  if (now < q.t0) return null;
  const wander = t => {
    const T = t - at, k = Math.floor(T / GSEG), u = (T % GSEG) / GSEG, a = guestSpot(S, q, k, r), b = guestSpot(S, q, k + 1, r), w = Math.min(1, u / 0.6), e = w * w * (3 - 2 * w), far = Math.hypot(b.x - a.x, b.y - a.y) > 0.1;
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, walk: u < 0.6 && far, face: b.x >= a.x ? 1 : -1, shop: u >= 0.6 && b.shop };
  };
  if (now >= home) { const p = along(r, r.L - (now - home) / 1000 * WALK); return now >= home + trip ? null : { ...p, walk: true, face: p.dx > 0 ? -1 : 1 }; }
  if (now < at) { const p = along(r, (now - q.t0) / 1000 * WALK); return { ...p, walk: true, face: p.dx >= 0 ? 1 : -1 }; }
  // かえる まえの 4びょうで みちの はしへ もどる
  const back = home - 4000; if (now > back && back > at) { const p = wander(back), [x, y] = r.pts.at(-1), u = (now - back) / 4000; return { x: p.x + (x - p.x) * u, y: p.y + (y - p.y) * u, walk: true, face: x >= p.x ? 1 : -1 }; }
  return wander(now);
}
// あいさつ: 1かいの おまつりで 1ぴき 1かい。はじめての どうぶつは おみやげを くれる
export function greet(S, P, id, now) {
  const q = guests(S, now).find(g => g.id === id); if (!q || P.met?.includes(id)) return null;
  P.met = [...(P.met || []).slice(-59), id]; P.pals ||= [];
  const first = !P.pals.includes(q.k); if (first) { P.pals.push(q.k); P.money += GUEST_TIP; }
  addFame(S.fest, FAME.greet, now);
  return { k: q.k, first };
}
// どうぶつ: { k, by, at: えさの じかん, made: なんかい つくったか, got: { pid: どこまで もらったか }, love, pet: { pid: なでた ひ } }
// みんなの もの。できた ものは ひとりずつ もらえる（3かい ぶんまで とって おける）
export const BEASTS = {
  hen: { name: 'にわとり', e: '🐔', item: 'egg', cost: 120, feed: 1 },
  cow: { name: 'うし', e: '🐄', item: 'milk', cost: 300, feed: 2 },
  lamb: { name: 'ひつじ', e: '🐑', item: 'wool', cost: 400, feed: 2 },
};
export const BEAST_MS = 5 * 60e3, LOVE_MAX = 6, HERD_CAP = [4, 8], BARN_UP = { wood: 40, stone: 20, money: 600 };
export const newFarm = () => ({ herd: [], lv: 0, rev: 0 });
export const newBeast = (k, by) => ({ k, by, at: 0, made: 0, got: {}, love: 0, pet: {} });
export const beastCost = (farm, k) => Math.round(BEASTS[k].cost * (1 + 0.5 * farm.herd.filter(a => a.k === k).length) / 10) * 10;
export function beastState(S, a, pid, now) {
  const busy = a.made > 0 && now < a.at + BEAST_MS / (S.fast || 1), ripe = a.made - (busy ? 1 : 0);
  return { busy, ripe, have: Math.max(0, Math.min(3, ripe - (a.got[pid] ?? Math.max(0, ripe - 1)))), pet: a.pet[pid] !== dayOf(now) };
}
// さわった ときに する こと: もらう → えさ → なでる
export function careFor(S, P, v, now) {
  const a = S.farm?.herd[v]; if (!a) return null;
  const B = BEASTS[a.k], q = beastState(S, a, P.id, now);
  if (q.have) { const n = q.have * (a.love >= LOVE_MAX ? 2 : 1); a.got[P.id] = q.ripe; add(P, B.item, n); return { did: 'take', k: B.item, n }; }
  if (!q.busy && P.bag.weed >= B.feed) { a.got[P.id] ??= a.made; a.at = now; a.made++; add(P, 'weed', -B.feed); return { did: 'feed', n: B.feed }; }
  if (q.pet) { a.pet[P.id] = dayOf(now); a.love = Math.min(LOVE_MAX, a.love + 1); return { did: 'pet', love: a.love }; }
  return { did: q.busy ? 'happy' : 'hungry', n: B.feed };
}
// まきばを ぶらぶら。とけいと たねから きまる（じゅうにんと おなじ）
const BSEG = 11000;
export function beastPos(S, v, now) {
  const spot = k => { const a = hash(S.seed, v, k, 41) * TAU, r = Math.sqrt(hash(S.seed, v, k, 42)); return [8 + Math.cos(a) * r * 4.4, 9.1 + Math.sin(a) * r * 1.9]; };
  const T = now + v * 3700, k = Math.floor(T / BSEG), u = (T % BSEG) / BSEG, [ax, ay] = spot(k), [bx, by] = spot(k + 1), w = Math.min(1, u / 0.45), e = w * w * (3 - 2 * w);
  return { x: ax + (bx - ax) * e, y: ay + (by - ay) * e, walk: u < 0.45, face: bx >= ax ? 1 : -1 };
}
export const BRIDGE_COST = { wood: 12, stone: 6, money: 60 };
export const bridgeOpen = b => !!b && Object.keys(BRIDGE_COST).every(k => b[k] === BRIDGE_COST[k]);
export const FISH = ['mackerel','butterfly','puffer'];
export const fishHut = S => 6*S.W+89;
export const fishingSpots = S => [4*S.W+92,7*S.W+93,10*S.W+90];
export function planCoast(S) {
  const {W,H,g,o}=S;
  if(W!==96||H!==80)return null;
  const island=[];
  for(let y=2;y<=10;y++)for(let x=84;x<=93;x++){
    if(Math.hypot((x-88.5)/5.45,(y-6)/4.9)>1 && !(y===10&&[85,86].includes(x)))continue;
    const i=y*W+x;
    if(g[i]!==G.WATER||o[i])return null;
    island.push(i);
  }
  // 岸の候補は広場から歩ける砂浜に限定する。
  const seen=new Set([41*W+48]);
  for(const i of seen)for(const j of [i-1,i+1,i-W,i+W]){
    if(!seen.has(j)&&Math.abs(j%W-i%W)<=1&&g[j]&&walkable(S,j))seen.add(j);
  }
  const shore=[...seen].filter(i=>g[i]===G.SAND&&!o[i]);
  let best;
  for(const start of shore){
    const x=start%W,y=Math.floor(start/W);
    if(x>=85&&x<=89&&y>=12&&y<=29){
      const rows=[];
      for(let v=y-1;v>=11;v--)rows.push([v*W+x,v*W+x+1]);
      const score=rows.length+Math.abs(y-16)*.35;
      if(rows.every(row=>row.every(i=>g[i]===G.WATER&&!o[i]))&&(!best||score<best.score))best={start,rows,score};
    }
    if(x<52||x>83||y<12||y>29)continue;
    for(const top of [y-1,y]){
    const rows=[];
    // 幅2マスの桟橋。曲がり角も両側の板をつなぐ。
    for(let u=x+1;u<=86;u++)rows.push([top*W+u,(top+1)*W+u]);
    for(let v=top-1;v>=11;v--)rows.push([v*W+85,v*W+86]);
    if(rows.some(row=>row.some(i=>g[i]!==G.WATER||o[i])))continue;
    const score=rows.length+Math.abs(y-16)*.35;
    if(!best||best.score>score)best={start,rows,score};
    }
  }
  if(!best)return null;
  const beach=shore.filter(i=>i/W>=H*.76).sort((i,j)=>Math.abs(i%W-48)-Math.abs(j%W-48));
  const supplies=[];
  for(const i of beach){
    if(supplies.every(j=>Math.hypot(i%W-j%W,Math.floor(i/W)-Math.floor(j/W))>=2))supplies.push(i);
    if(supplies.length===12)break;
  }
  return {start:best.start,rows:best.rows,island,supplies};
}
export function setCoast(S,coast,bridge){
  S.coast=coast;
  S.bridge=bridge;
  S.crossing=new Set();
  if(!coast||!bridgeOpen(bridge))return;
  for(const i of [...coast.island,...coast.rows.flat()]){
    const x=i%S.W,y=Math.floor(i/S.W);
    if(!(x>=88&&x<=90&&y>=4&&y<=5))S.crossing.add(i);
  }
}

export function hpNow(S, i, now) {
  const max = OBJ[S.o[i]] && OBJ[S.o[i]].hp; if (!max) return 0;
  const e = S.hp.get(i); if (!e) return max;
  const idle = now - e.t;
  if (idle < REGEN_WAIT) return e.h;
  return Math.min(max, e.h + (idle - REGEN_WAIT) / REGEN_FULL * max);
}
export const growMs = (S, k) => CROPS[k].grow / ((S.fast || 1) * (weekEvent(S.day || 0).id === 'crop' ? 2 : 1));
// みずを やった あいだ（u から w まで）だけ そだつ
export function cropGrown(S, c, now) { return c.gr + Math.max(0, Math.min(now, c.w) - c.u); }
export const cropRipe = (S, c, now) => cropGrown(S, c, now) >= growMs(S, c.k);
export const cropWet = (c, now) => c.w > now;

const shopMul = (S) => (weekEvent(S.day || 0).id === 'shop' ? 1.25 : 1);
// おなじ ものを きょう たくさん うると さがる（あさ もどる）。ふつうは はんがくまで。
// 木と 岩から いくらでも とれる ものは、17こめから さらに さがる（かずが おおきいほど ゆっくり。30ぷんで 3000えん くらいに なるように きめた）
const BULK = { wood: 30, stone: 30, apple: 16, iron: 12, gem: 4 };
function unitPrice(S, k, n) {
  const p = ITEMS[k].p * shopMul(S), b = BULK[k];
  return b && n > 16 ? Math.max(1, Math.round(p * 0.5 * b / (b + n - 16))) : Math.max(Math.ceil(p * 0.5), Math.round(p * (1 - 0.03 * n)));
}
export const price = (S, k) => unitPrice(S, k, S.sold[k] || 0);
export function sellValue(S, k, c) { let s = 0; for (let j = 0; j < c; j++) s += unitPrice(S, k, (S.sold[k] || 0) + j); return s; }

const near = (S, P, i, r) => Math.hypot(P.x - (tx(S, i) + 0.5), P.y - (ty(S, i) + 0.5)) <= r;
function nearShop(S, P) { for (let i = 0; i < S.W * S.H; i++) if (S.o[i] === O.SHOP && near(S, P, i, SHOP_REACH)) return true; return false; }
const add = (P, k, n) => { P.bag[k] = (P.bag[k] || 0) + n; if (P.bag[k] <= 0) delete P.bag[k]; };
const intIn = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

// ---- いえ ----
// house: Map(ひだりうえの ます → { own, f: [[k, x, y], ...] })
export const houseOf = (S, id) => { for (const [i, h] of S.house) if (h.own === id) return i; return -1; };
export const houseTiles = (S, i) => { const out = []; for (let y = 0; y < HOUSE_H; y++) for (let x = 0; x < HOUSE_W; x++) out.push(i + y * S.W + x); return out; };
export const houseDoor = (S, i) => [i + HOUSE_H * S.W + 1, i + HOUSE_H * S.W + 2]; // げんかんの まえの ます
export const houseAt = (S, i) => { if (S.o[i] !== O.HOUSE) return -1; for (let y = 0; y < HOUSE_H; y++) for (let x = 0; x < HOUSE_W; x++) { const a = i - y * S.W - x; if (tx(S, i) - x >= 0 && S.house.has(a)) return a; } return -1; };
// ひろばから はたけへの まっすぐな みち（plaza.js の えと おなじ ます）。みんなの みちなので いえは たてない
export const onRoad = (S, j) => { const x = tx(S, j) - S.W / 2, y = ty(S, j) - S.H / 2; return (x === 0 || x === -1) && y >= 2 && y < 12; };
export function canBuild(S, i) {
  const x = tx(S, i), y = ty(S, i); if (x < 1 || y < 2 || x + HOUSE_W + 1 > S.W || y + HOUSE_H + 2 > S.H) return false;
  for (const j of houseTiles(S, i)) if (S.g[j] !== G.GRASS || S.o[j] !== O.NONE || onRoad(S, j)) return false;
  for (let yy = Math.max(0, y - YARD); yy < Math.min(S.H, y + HOUSE_H + YARD); yy++) for (let xx = Math.max(0, x - YARD); xx < Math.min(S.W, x + HOUSE_W + YARD); xx++) {
    const o = S.o[yy * S.W + xx]; if (o === O.HOUSE || o === O.SHOP) return false; // となりの いえとは はなす
  }
  for (let yy = y - 1; yy <= y + HOUSE_H + 1; yy++) for (let xx = x - 1; xx <= x + HOUSE_W; xx++) { // まわり 1ます と げんかんの まえ 2れつは あいて いる こと
    const j = yy * S.W + xx; if (S.reserved?.has(j) || S.taken?.has(j) || S.g[j] === G.WATER || (OBJ[S.o[j]] && OBJ[S.o[j]].block)) return false;
  }
  return true;
}
export const shopDoor = (S) => { const a = S.o.indexOf(O.SHOP); return a + (SHOP_H - 1) * S.W + 2; };
export function furFree(h, k, x, y, skip = -1) {
  const it = ITEMS[k]; if (!it || !it.fur) return false;
  const { w: RW, h: RH, doorX } = roomSize(h);
  if (it.wall ? y !== 0 : y < 1) return false; // かべの えは いちばん うえ、ほかは ゆか
  if (x < 0 || x + it.w > RW || y + it.h > RH) return false;
  if (!it.wall && !it.flat && y + it.h - 1 === RH - 1 && x <= doorX && x + it.w - 1 >= doorX) return false; // げんかんは あける
  return h.f.every(([q, a, b], j) => j === skip || layerOf(ITEMS[q]) !== layerOf(it) || a + ITEMS[q].w <= x || x + it.w <= a || b + ITEMS[q].h <= y || y + it.h <= b);
}
export const layerOf = (it) => (it.wall ? 'w' : it.flat ? 'r' : 'f'); // かべ・しきもの・かぐ は かさなって よい
export function furAt(h, x, y) { // しきものは うえに なにも ない ときだけ
  const at = (flat) => h.f.findIndex(([q, a, b]) => !!ITEMS[q].flat === flat && x >= a && x < a + ITEMS[q].w && y >= b && y < b + ITEMS[q].h);
  const j = at(false); return j >= 0 ? j : at(true);
}

// 既存の家は一度だけ補う。玄関から歩ける範囲を分断しない壁際を選ぶ。
export function furnishBed(room,owner){
  if(room.starterBed)return false;
  room.starterBed=true;
  if(room.f.some(([k])=>k==='bed'))return true;
  function floor(bed=-1){
    const seen=new Set([4+(ROOM_H-1)*ROOM_W]);
    for(const i of seen)for(const j of [i-1,i+1,i-ROOM_W,i+ROOM_W]){
      if(j<ROOM_W||j>=ROOM_W*ROOM_H||Math.abs(i%ROOM_W-j%ROOM_W)>1||seen.has(j)||j===bed||j===bed+1)continue;
      if(furAt(room,j%ROOM_W,Math.floor(j/ROOM_W))<0)seen.add(j);
    }
    return seen;
  }
  const before=floor();
  for(const y of [1,2,3,4,5])for(const x of [1,6,0,7]){
    const i=y*ROOM_W+x;
    if(!before.has(i)||!before.has(i+1)||!furFree(room,'bed',x,y))continue;
    if(floor(i).size!==before.size-2)continue;
    room.f.push(['bed',x,y]);return true;
  }
  owner.bag.bed=(owner.bag.bed||0)+1;
  return true;
}

// ---- じゅうにん（うごきは とけいと たね から きまる。サーバーも がめんも おなじ いちを けいさんできる） ----
// love = だいすきな もの（いつでも よろこぶ）、gift = なかよし 3で くれる かぐ
export const VILL = [
  { e: '🐿️', name: 'リスさん', love: ['apple', 'mush', 'pie'], gift: 'fr0' }, { e: '🦔', name: 'ハリネズミさん', love: ['strawberry', 'cake', 'redcap'], gift: 'fr1' }, { e: '🐢', name: 'カメさん', love: ['tomato', 'salad', 'shell'], gift: 'fr2' },
  { e: '🦉', name: 'フクロウさん', love: ['glow', 'mstew', 'shard'], gift: 'fr3' }, { e: '🐹', name: 'ハムスターさん', love: ['corn', 'popcorn', 'pumpkin'], gift: 'fr4' }, { e: '🦥', name: 'ナマケモノさん', love: ['honey', 'candy', 'juice'], gift: 'fr5' }, { e: '🦦', name: 'カワウソさん', love: ['mackerel', 'grill', 'ebi'], gift: 'fr6' },
];
export const MOVE_IN = [12, 30, 60, 100]; // しま ぜんたいの なかよしの かずで ひっこして くる
export const villN = (S) => 3 + (S.folk?.n || 0);
export const FRIEND = [3, 8, 16, 26, 40]; // ❤️ 1〜5
export const friendLv = (n) => FRIEND.filter((q) => (n || 0) >= q).length;
export const friendGift = (v, lv) => [null, { money: 100 }, { wood: 10, stone: 10 }, { [VILL[v].gift]: 1 }, { money: 500 }, { ['ph' + v]: 1 }][lv];
const petted = (P, v, n) => { // なかよしが ふえる。だんかいが あがると おくりもの
  const a = P.fr?.[v] || 0, l0 = friendLv(a), l1 = friendLv(a + n); P.fr = { ...P.fr, [v]: a + n };
  if (l1 > l0) for (const [k, c] of Object.entries(friendGift(v, l1))) if (k === 'money') P.money += c; else add(P, k, c);
  return l1 > l0 ? l1 : undefined;
};
// あそびに くる: ❤️ 2 いじょうの いえへ、あさから 5ふんご〜17ふんごまで
export function planVisits(S, day, who) {
  const out = {}; for (let v = 0; v < villN(S); v++) { const l = [...S.house].filter(([, h]) => friendLv(who(h.own)?.fr?.[v]) >= 2).map(([i]) => i).sort((a, b) => a - b); if (l.length && hash(S.seed, day, v, 91) < 0.7) out[v] = l[Math.floor(hash(S.seed, day, v, 92) * l.length)]; }
  return out;
}
export function villHome(S, v, now) { const F = S.folk, m = (now % DAY_MS) / 6e4, i = F?.day === dayOf(now) && m >= 5 && m < 17 ? F.vis[v] : undefined; return i !== undefined && S.house.has(i) ? i : -1; }
const byVill = (S, P, v, now) => { const h = villHome(S, v, now); if (h >= 0) return P.in === h; if ((P.in ?? -1) >= 0) return false; const q = villPos(S, v, now); return Math.hypot(P.x - q.x, P.y - q.y) <= 11; }; // がめんを ひらいて いる あいだに あるいて いくので ひろめに
const VSEG = 9000;
function villSpot(S, v, k) {
  const cx = S.W / 2, cy = S.H / 2;
  for (let n = 0; n < 30; n++) { const x = Math.floor(cx - 8 + hash(S.seed, v, k, n) * 16), y = Math.floor(cy - 5 + hash(S.seed, v, k, n, 1) * 11), i = y * S.W + x; if (S.g[i] === G.PLAZA && S.o[i] === O.NONE) return { x: x + 0.5, y: y + 0.5 }; }
  return { x: cx, y: cy };
}
export function villPos(S, v, now) {
  const k = Math.floor(now / VSEG) + v * 3, u = (now % VSEG) / VSEG, a = villSpot(S, v, k), b = villSpot(S, v, k + 1), w = Math.min(1, u / 0.5), e = w * w * (3 - 2 * w);
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, walk: u < 0.5 && Math.hypot(b.x - a.x, b.y - a.y) > 0.1, face: b.x >= a.x ? 1 : -1 };
}
const WANTS = ['apple', 'carrot', 'strawberry', 'tomato', 'corn', 'pumpkin', 'wood', 'stone', 'weed'];
export const villWant = (S, v, now) => WANTS[Math.floor(hash(S.seed, v, dayOf(now), 3) * WANTS.length)];
export const giftValue = (k, day) => Math.round((Math.round(ITEMS[k].p * 1.6) + 10) * (day !== undefined && weekEvent(day).id === 'gift' ? 1.5 : 1));

// ひにちが かわったら: うりね を もどし、くさを はやす
export const hasApple=(s,i)=>s.o[i]===O.TREE&&hash(s.seed,i,s.day,77)<OBJ[O.TREE].drop[1][2];
// 木と岩は はじめに あった ばしょに すこしずつ もどる（1あさ 1%。るすが ながくても 24あさ ぶん まで）。
// いえ・みせ・はたけ・しせつ・ひとの そばには はえない
export const REGROW = 0.01, REGROW_MAX = 24;
function regrow(S, days, people) {
  const N = S.W * S.H, wild = S.wild ||= makeWorld(S.seed, S.W, S.H).o, keep = new Uint8Array(N), out = [];
  const guard = (i, r) => { const x = tx(S, i), y = ty(S, i); for (let v = Math.max(0, y - r); v <= Math.min(S.H - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(S.W - 1, x + r); u++) keep[v * S.W + u] = 1; };
  for (let i = 0; i < N; i++) if (S.o[i] === O.HOUSE || S.o[i] === O.SHOP) guard(i, YARD); else if (S.g[i] === G.SOIL) guard(i, 1);
  for (const i of S.reserved || []) guard(i, 2);
  for (const i of S.taken || []) guard(i, 1);
  if (S.coast) guard(S.coast.start, 2);
  if (S.garden) for (const M of [S.garden.p, S.garden.d]) for (const i of M.keys()) keep[i] = 1; // かざった ところは そのまま
  for (const p of people) guard(Math.floor(p.y) * S.W + Math.floor(p.x), 1);
  const rate = 1 - (1 - REGROW) ** Math.min(days, REGROW_MAX);
  for (let i = 0; i < N; i++) {
    const w = wild[i], o = S.o[i];
    if (w !== O.TREE && w !== O.ROCK && w !== O.BIG || keep[i] || S.g[i] !== G.GRASS) continue;
    if (o !== O.NONE && o !== O.WEED && o !== O.STUMP || hash(S.seed, S.day, i, 78) >= rate) continue;
    S.o[i] = w; S.hp.delete(i); out.push(i);
  }
  return out;
}
export function daily(S, now, people = []) {
  const d = dayOf(now); if (S.day === d) return [];
  const first = S.day === 0, days = Math.max(1, d - S.day); S.day = d; S.sold = {}; if (first) return [];
  const out = regrow(S, days, people);
  if (dayWeather(S, d) === 'rain') out.push(...rainCrops(S, now));
  for (let k = 0, n = 0; k < 400 && n < 14; k++) {
    const i = Math.floor(hash(S.seed, d, k) * S.W * S.H);
    if (!S.reserved?.has(i) && !S.taken?.has(i) && !S.garden?.p.has(i) && !S.garden?.d.has(i) && S.g[i] === G.GRASS && S.o[i] === O.NONE) { S.o[i] = O.WEED; out.push(i); n++; }
  }
  return out;
}

// しごと。a = { a: 'hit'|'till'|'plant'|'water'|'harvest'|'sell'|'buy'|'eat', i, k, c }
// かえす もの: { ok: true, tiles: [...], gave: [[pid, k, n]] } か { ok: false, why }
export function apply(S, P, a, now) {
  const no = (why) => ({ ok: false, why });
  const N = S.W * S.H, i = a.i;
  switch (a.a) {
    case 'hit': {
      if (!intIn(i, 0, N - 1) || !HITS.includes(S.o[i])) return no('target');
      if (!near(S, P, i, REACH)) return no('far');
      if (now - (P.lh || 0) < HIT_GAP) return no('fast');
      P.lh = now; P.hun = Math.max(0, P.hun - 1);
      const D = OBJ[S.o[i]], h = hpNow(S, i, now) - 10, gave = [];
      if (h > 0) {
        const e = S.hp.get(i) || { h: D.hp, t: now, by: {} };
        e.h = h; e.t = now; e.by[P.id] = now; S.hp.set(i, e);
        return { ok: true, tiles: [i], gave };
      }
      // こわれた: こわした ひとに ぜんぶ、5びょう いないに いっしょに たたいた ひとに 1つめを 1こ
      const e = S.hp.get(i), r = hash(S.seed, i, S.day, 77);
      for (const [k, n, pr] of D.drop) if (pr === undefined || r < pr) { add(P, k, n); gave.push([P.id, k, n]); }
      if (e) for (const id in e.by) if (id !== P.id && now - e.by[id] < 5e3) gave.push([id, D.drop[0][0], 1]);
      S.hp.delete(i); S.o[i] = D.next;
      return { ok: true, tiles: [i], gave, broke: 1 };
    }
    case 'till': {
      if (!intIn(i, 0, N - 1) || S.reserved?.has(i) || S.taken?.has(i) || S.garden?.p.has(i) || S.garden?.d.has(i) || S.g[i] !== G.GRASS || S.o[i] !== O.NONE) return no('target');
      if (!near(S, P, i, REACH)) return no('far');
      if (now - (P.lh || 0) < HIT_GAP) return no('fast');
      P.lh = now; P.hun = Math.max(0, P.hun - 0.5); S.g[i] = G.SOIL;
      return { ok: true, tiles: [i] };
    }
    case 'level': { // なにも うえて いない はたけを くさちに もどす
      if (!intIn(i, 0, N - 1) || S.g[i] !== G.SOIL || S.o[i] !== O.NONE) return no('target');
      if (!near(S, P, i, REACH)) return no('far');
      if (now - (P.lh || 0) < HIT_GAP) return no('fast');
      P.lh = now; S.g[i] = G.GRASS;
      return { ok: true, tiles: [i] };
    }
    case 'plant': {
      const k = SEED_TO_CROP[a.k];
      if (!k || !(P.bag[a.k] > 0)) return no('item');
      if (!intIn(i, 0, N - 1) || S.g[i] !== G.SOIL || S.o[i] !== O.NONE) return no('target');
      if (!near(S, P, i, REACH)) return no('far');
      add(P, a.k, -1); S.o[i] = O.CROP; S.crop.set(i, { k, own: P.id, gr: 0, u: now, w: skyAt(S, now).k === 'rain' ? now + DAY_MS / (S.fast || 1) : now }); // あめの なかなら みずは いらない
      return { ok: true, tiles: [i] };
    }
    case 'water': {
      const c = intIn(i, 0, N - 1) && S.o[i] === O.CROP && S.crop.get(i);
      if (!c || cropRipe(S, c, now) || cropWet(c, now)) return no('target');
      if (!near(S, P, i, REACH)) return no('far');
      c.gr = cropGrown(S, c, now); c.u = now; c.w = now + DAY_MS / (S.fast || 1);
      return { ok: true, tiles: [i] };
    }
    case 'harvest': {
      const c = intIn(i, 0, N - 1) && S.o[i] === O.CROP && S.crop.get(i);
      if (!c || !cropRipe(S, c, now)) return no('target');
      if (c.own !== P.id) return no('owner');
      if (!near(S, P, i, REACH)) return no('far');
      const C = CROPS[c.k]; add(P, C.item, C.n); S.o[i] = O.NONE; S.crop.delete(i);
      return { ok: true, tiles: [i], gave: [[P.id, C.item, C.n]] };
    }
    case 'sell': {
      if (!ITEMS[a.k] || ITEMS[a.k].kit || ITEMS[a.k].slot || !intIn(a.c, 1, 999) || !((P.bag[a.k] || 0) >= a.c)) return no('item');
      if (!nearShop(S, P)) return no('far');
      P.money += sellValue(S, a.k, a.c); add(P, a.k, -a.c); S.sold[a.k] = (S.sold[a.k] || 0) + a.c;
      return { ok: true, tiles: [], sold: 1 };
    }
    case 'buy': {
      const it = ITEMS[a.k];
      if (!SHOP_SELLS.includes(a.k) || !intIn(a.c, 1, 99)) return no('item');
      if (P.money < it.buy * a.c) return no('money');
      if (!nearShop(S, P)) return no('far');
      P.money -= it.buy * a.c; add(P, a.k, a.c);
      return { ok: true, tiles: [] };
    }
    case 'build': {
      if (a.k !== 'house' || !(P.bag.house > 0) || houseOf(S, P.id) >= 0) return no('item');
      if (!intIn(i, 0, N - 1) || !canBuild(S, i)) return no('target');
      const ts = houseTiles(S, i); if (!ts.some(j => near(S, P, j, REACH + 0.6))) return no('far');
      if (ts.includes(Math.floor(P.y) * S.W + Math.floor(P.x))) return no('target'); // じぶんの たって いる ところには たてない
      add(P, 'house', -1); for (const j of ts) S.o[j] = O.HOUSE; S.house.set(i, { own: P.id, f: [['bed',1,1]], starterBed:true });
      return { ok: true, tiles: ts, houses: [i] };
    }
    case 'place': { // いえの なかは ばしょを たしかめない（はいって いる ひとだけ そうさ できる がめん）
      const h = S.house.get(i); if (!h || h.own !== P.id) return no('owner');
      const { w: RW, h: RH } = roomSize(h);
      if (!(P.bag[a.k] > 0) || !intIn(a.x, 0, RW - 1) || !intIn(a.y, 0, RH - 1) || !furFree(h, a.k, a.x, a.y)) return no('target');
      add(P, a.k, -1); h.f.push([a.k, a.x, a.y]);
      return { ok: true, tiles: [], houses: [i] };
    }
    case 'take': {
      const h = S.house.get(i); if (!h || h.own !== P.id) return no('owner');
      const { w: RW, h: RH } = roomSize(h);
      const j = intIn(a.x, 0, RW - 1) && intIn(a.y, 0, RH - 1) ? furAt(h, a.x, a.y) : -1; if (j < 0) return no('target');
      add(P, h.f[j][0], 1); h.f.splice(j, 1);
      return { ok: true, tiles: [], houses: [i] };
    }
    case 'style': { // かぐの いろ（c: null もとの いろ / 0〜9 / 'm0'〜'm7' マイデザイン）と むき（m）
      const h = S.house.get(i); if (!h || h.own !== P.id) return no('owner');
      const { w: RW, h: RH } = roomSize(h), j = intIn(a.x, 0, RW - 1) && intIn(a.y, 0, RH - 1) ? furAt(h, a.x, a.y) : -1; if (j < 0) return no('target');
      if (!(a.c === null || intIn(a.c, 0, 9) || (ITEMS[h.f[j][0]].my && /^m[0-7]$/.test(a.c))) || !intIn(a.m, 0, 1)) return no('item');
      h.f[j] = [...h.f[j].slice(0, 3), ...(a.c !== null || a.m ? [a.c, a.m] : [])];
      return { ok: true, tiles: [], houses: [i] };
    }
    case 'expand': {
      const h = S.house.get(i); if (!h || h.own !== P.id) return no('owner');
      const nextLv = (h.lv || 0) + 1;
      const spec = HOUSE_LV[nextLv];
      if (!spec?.cost) return no('max');
      for (const [k, n] of Object.entries(spec.cost)) {
        const has = k === 'money' ? P.money : (P.bag[k] || 0);
        if (has < n) return no('short');
      }
      for (const [k, n] of Object.entries(spec.cost)) {
        if (k === 'money') P.money -= n;
        else add(P, k, -n);
      }
      h.lv = nextLv;
      return { ok: true, tiles: [], houses: [i] };
    }
    case 'deco': {
      const h = S.house.get(i); if (!h || h.own !== P.id) return no('owner');
      const it = ITEMS[a.k]; if (!it || !it.deco || !(P.bag[a.k] > 0) || h[it.deco] === a.k) return no('item');
      add(P, a.k, -1); if (h[it.deco]) add(P, h[it.deco], 1); h[it.deco] = a.k;
      return { ok: true, tiles: [], houses: [i] };
    }
    case 'gift': {
      const v = a.v; if (!intIn(v, 0, villN(S) - 1) || !(P.bag[a.k] > 0)) return no('item');
      const love = VILL[v].love.includes(a.k); if (!love && a.k !== villWant(S, v, now)) return no('item');
      const d = dayOf(now); if (P.gv && P.gv[v] === d) return no('again'); // ひとりに 1日 1かい
      if (!byVill(S, P, v, now)) return no('far');
      add(P, a.k, -1); P.money += giftValue(a.k, d); P.gv = { ...P.gv, [v]: d };
      return { ok: true, tiles: [], gift: v, love, warm: love ? 3 : 2, up: petted(P, v, love ? 3 : 2) };
    }
    case 'talk': { // おはなしは 1日 1かい なかよしが ふえる
      const v = a.v, d = dayOf(now); if (!intIn(v, 0, villN(S) - 1)) return no('item');
      const tk = P.tk?.d === d ? P.tk.v : []; if (tk.includes(v)) return no('again'); if (!byVill(S, P, v, now)) return no('far');
      P.tk = { d, v: [...tk, v] }; return { ok: true, tiles: [], warm: 1, up: petted(P, v, 1) };
    }
    case 'eat': {
      const it = ITEMS[a.k];
      if (!it || !it.food || !(P.bag[a.k] > 0)) return no('item');
      if (P.hun >= 100) return no('full');
      add(P, a.k, -1); P.hun = Math.min(100, P.hun + it.food);
      return { ok: true, tiles: [] };
    }
  }
  return no('action');
}

// ます 1つの ようす（サーバーから おくる かたち）
export function tileInfo(S, i) {
  const c = S.crop.get(i), e = S.hp.get(i);
  return [i, S.g[i], S.o[i], e ? Math.round(e.h * 10) / 10 : -1, e ? e.t : 0, c ? c.k : '', c ? c.own : '', c ? c.gr : 0, c ? c.u : 0, c ? c.w : 0];
}
export function setTile(S, d) {
  const [i, g, o, h, t, k, own, gr, u, w] = d;
  S.g[i] = g; S.o[i] = o;
  if (h >= 0) { const old = S.hp.get(i); S.hp.set(i, { h, t, by: old ? old.by : {} }); } else S.hp.delete(i);
  if (k) S.crop.set(i, { k, own, gr, u, w }); else S.crop.delete(i);
}

// うつしを つくる（がめんの さきよみ用）
export function cloneState(S) {
  const hp = new Map(); for (const [i, e] of S.hp) hp.set(i, { h: e.h, t: e.t, by: { ...e.by } });
  const crop = new Map(); for (const [i, c] of S.crop) crop.set(i, { ...c });
  const house = new Map(); for (const [i, h] of S.house) house.set(i, { ...h, f: h.f.map(q => q.slice()) });
  return { ...S, g: S.g.slice(), o: S.o.slice(), hp, crop, house, sold: { ...S.sold } };
}
