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

export function drawCoin(ctx, x, y, size) {
  if (coin.naturalWidth) ctx.drawImage(coin, x - size / 2, y - size / 2, size, size);
}
