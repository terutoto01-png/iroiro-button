// iPadの硬貨絵文字は銀色なので、売値も所持金も同じ金貨で描く。
const coin = new Image();
coin.alt = 'おかね';
coin.className = 'goldCoin';
coin.src = new URL('./coin.svg', import.meta.url).href;
export const coinHTML = coin.outerHTML;

export function moneyText(el, text) {
  const [first, ...rest] = text.split('🪙');
  el.textContent = first;
  for (const part of rest) el.append(coin.cloneNode(), part);
}

let sprite = null; // SVG を まいかい えにすると おそいので 1かいだけ
export const coinReady = () => coin.naturalWidth > 0;
export function drawCoin(ctx, x, y, size) {
  if (!coinReady()) return;
  if (!sprite) { sprite = document.createElement('canvas'); sprite.width = sprite.height = 128; sprite.getContext('2d').drawImage(coin, 0, 0, 128, 128); }
  ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
}
