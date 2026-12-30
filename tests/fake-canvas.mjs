// 화면 없이 그리기를 시험하는 가짜 캔버스. 색은 칠하지 않고 부른 것만 적는다. 숫자가 아닌 자리나 그림 밖 네모는 바로 잡는다.
import { MAP, SIZE } from '../web/src/art-map.js';

export const log = [];
class Ctx {
  constructor(cv) { this.canvas = cv; this.globalAlpha = 1; this.fillStyle = '#000'; this.globalCompositeOperation = 'source-over'; }
  note(k, a) { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} 에 숫자가 아닌 값 ${a}`); log.push([k, a, this.canvas, this.fillStyle, this.globalAlpha]); }
  fillRect(...a) { this.note('fill', a); }
  drawImage(im, ...a) { if (!im) throw new Error('없는 그림'); if (a.length === 8 && (a[0] < 0 || a[1] < 0 || a[0] + a[2] > im.width || a[1] + a[3] > im.height)) throw new Error(`그림 밖 ${a.slice(0, 4)}`); this.note('draw', a); }
  clearRect() {}
  getImageData(x, y, w, h) { return this.createImageData(w, h); }
  createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  putImageData() {}
}
export class Fake { constructor(w, h) { this.width = w; this.height = h; this.ctx = new Ctx(this); } getContext() { return this.ctx; } }
globalThis.OffscreenCanvas = Fake;
export const sheet = () => new Fake(...SIZE);
// 한 장면을 그리게 하고, 그 이름의 그림이 찍힌 것만 [칸, 줄, x, y, w, h, 투명도]로 돌려준다
export function shot(draw, name) {
  log.length = 0; draw(); const m = MAP[name], [x, y, w, h, c, r] = m;
  return log.filter(([k, a, cv]) => k === 'draw' && a.length === 8 && cv.width < 1000 && a[2] === w && a[3] === h && a[0] >= x && a[1] >= y && a[0] < x + w * c && a[1] < y + h * r && (a[0] - x) % w === 0 && (a[1] - y) % h === 0).map(([, a, , , al]) => [(a[0] - x) / w, (a[1] - y) / h, a[4], a[5], a[6], a[7], al]);
}
