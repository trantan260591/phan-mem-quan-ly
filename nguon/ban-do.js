/* Bản đồ số nhà: mở gói mã hóa và vẽ lên canvas, kéo và phóng to bằng tay.
   Gói bản đồ khóa bằng khóa rút từ các tệp mẫu báo cáo nằm trong gói dữ liệu, nên máy nào đã kích hoạt thì tự mở được, không phải nhập lại mã. */
(function (goc) {
'use strict';
const N = goc.NK || require('./loi.js'), C = () => goc.crypto;
async function khoa(mau) {
  const t = mau.tep, chu = JSON.stringify(Object.keys(t).sort().map(k => [k, t[k]]));
  return C().subtle.importKey('raw', await C().subtle.digest('SHA-256', new TextEncoder().encode('ban-do-khu-pho|' + chu)), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
const BANDO = {
  async khoaLai(d, mau) { const g = await N.dongGoi(await khoa(mau), d); return { v: 1, iv: N.b64(g.iv), ct: N.b64(g.ct) }; },
  async mo(g, mau) { return N.moGoi(await khoa(mau), { iv: N.tuB64(g.iv), ct: N.tuB64(g.ct) }); },
  /* Gắn bản đồ vào thẻ canvas. xem: {x, y, s, ca: đang xem cả khu phố thì khung đổi cỡ là căn lại} giữ lại giữa các lần vẽ lại; co(i): nhà i có người trong danh sách; bam(i): bấm vào nhà i; hien: { 0: số cũ, 1: số mới, 3: số cũ nhất } lớp chữ đang bật */
  gan(cv, d, { xem, co, kd, chon, bam, hien }) {
    const ct = cv.getContext('2d'), duong = a => { const p = new Path2D(); let x = a[0], y = a[1]; p.moveTo(x, y); for (let i = 2; i < a.length; i += 2) p.lineTo(x += a[i], y += a[i + 1]); return p; };
    const nen = d._ve || (d._ve = { thua: d.thua.map(duong), ranh: duong(d.ranh), khac: d.khac.map(duong) });
    let W = 0, H = 0, hen = 0, sel = chon, bo = [0, 0, 0, 0];
    { let x = d.ranh[0], y = d.ranh[1]; bo = [x, y, x, y]; for (let i = 2; i < d.ranh.length; i += 2) { x += d.ranh[i]; y += d.ranh[i + 1]; bo = [Math.min(bo[0], x), Math.min(bo[1], y), Math.max(bo[2], x), Math.max(bo[3], y)]; } }
    const vua = () => Math.min(W / (bo[2] - bo[0] + 360), H / (bo[3] - bo[1] + 360)), kep = s => Math.max(vua() * .8, Math.min(4, s));
    const toan = () => { xem.s = vua(); xem.x = (bo[0] + bo[2]) / 2; xem.y = (bo[1] + bo[3]) / 2; xem.ca = 1; ve(); };
    const raX = x => (x - xem.x) * xem.s + W / 2, raY = y => H / 2 - (y - xem.y) * xem.s, vaoX = x => (x - W / 2) / xem.s + xem.x, vaoY = y => (H / 2 - y) / xem.s + xem.y;
    const chuXoay = (t, x, y, goc, co, mau, giua) => { ct.save(); ct.translate(raX(x), raY(y)); ct.rotate(-goc * Math.PI / 180); ct.font = `${giua ? 700 : 500} ${co}px system-ui, sans-serif`; ct.fillStyle = mau; ct.textAlign = giua ? 'center' : 'left'; ct.fillText(t, 0, 0); ct.restore(); };
    const that = () => {
      hen = 0; const r = goc.devicePixelRatio || 1, s = xem.s; ct.setTransform(1, 0, 0, 1, 0, 0); ct.fillStyle = '#eef1f5'; ct.fillRect(0, 0, cv.width, cv.height);
      ct.setTransform(r * s, 0, 0, -r * s, r * (W / 2 - xem.x * s), r * (H / 2 + xem.y * s));
      ct.fillStyle = '#fff'; ct.fill(nen.ranh); ct.lineWidth = .8 / s; ct.strokeStyle = '#b9c2ce'; for (const p of nen.thua) ct.stroke(p);
      ct.lineWidth = 1.2 / s; ct.strokeStyle = '#b79ad0'; ct.setLineDash([6 / s, 5 / s]); for (const p of nen.khac) ct.stroke(p); ct.setLineDash([]);
      ct.lineWidth = 2.6 / s; ct.strokeStyle = '#6a1b9a'; ct.stroke(nen.ranh);
      ct.setTransform(r, 0, 0, r, 0, 0); const trong = (x, y) => x > -80 && y > -80 && x < W + 80 && y < H + 80;
      ct.fillStyle = 'rgba(46,125,80,.34)'; const bk = Math.max(2, Math.min(17 * s, 26)); d.nha.forEach((a, i) => { const x = raX(a[3]), y = raY(a[4]); if (trong(x, y) && co(i)) { ct.beginPath(); ct.arc(x, y, bk, 0, 7); ct.fill(); } });
      if (kd) { const q = Math.max(5, bk * .9); ct.fillStyle = '#e07b00'; d.nha.forEach((a, i) => { const x = raX(a[3]), y = raY(a[4]); if (trong(x, y) && kd(i)) ct.fillRect(x - q / 2, y - q / 2, q, q); }); }
      const MAU = ['#1c2430', '#c62828', '#1d4fd7', '#8f5a00'];
      for (const c of d.chu) { if (!thay(c)) continue; const cao = c[5] * s; if (cao < 5.5) continue; const x = raX(c[2]), y = raY(c[3]); if (trong(x, y)) chuXoay(c[1], c[2], c[3], c[4], cao, MAU[c[0]]); }
      for (const t of d.ten) chuXoay(t[0], t[1], t[2], t[3], Math.max(11, Math.min(26, 55 * s)), '#1e3a5f', 1);
      for (const i of sel) { const a = d.nha[i], x = raX(a[3]), y = raY(a[4]); ct.lineWidth = 3; ct.strokeStyle = '#e08a00'; ct.beginPath(); ct.arc(x, y, Math.max(13, 26 * s), 0, 7); ct.stroke(); }
    };
    const thay = c => c[0] === 2 ? hien[0] || hien[1] : hien[c[0]]; // chữ xanh: số mới trùng số cũ
    const ve = () => { if (!hen) hen = requestAnimationFrame(that); };
    const phong = (k, px, py) => { xem.ca = 0; const x = vaoX(px), y = vaoY(py); xem.s = kep(xem.s * k); xem.x = x - (px - W / 2) / xem.s; xem.y = y + (py - H / 2) / xem.s; ve(); };
    const den = i => { xem.ca = 0; const a = d.nha[i]; xem.s = Math.max(xem.s, .75); xem.x = a[3]; xem.y = a[4]; ve(); };
    const co_ = () => { /* clientWidth không bị hiệu ứng mở cửa sổ làm sai */ const w = cv.parentElement.clientWidth, c = cv.parentElement.clientHeight, r = goc.devicePixelRatio || 1; if (!w || !c) return; const dau = !W; W = w; H = c; cv.width = Math.round(W * r); cv.height = Math.round(H * r); if (!xem.s || xem.ca) toan(); if (dau && sel.length) den(sel[0]); ve(); };
    /* Một ngón kéo, hai ngón phóng to, chạm nhẹ là chọn nhà */
    const ng = new Map(); let di = 0, cu = null;
    const vt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, hai = () => { const [a, b] = [...ng.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ng.set(e.pointerId, vt(e)); if (ng.size === 1) di = 0; else { di = 99; cu = hai(); } };
    cv.onpointermove = e => { const a = ng.get(e.pointerId); if (!a) return; const b = vt(e); ng.set(e.pointerId, b); if (ng.size === 1) { di += Math.hypot(b[0] - a[0], b[1] - a[1]); if (di > 5) { xem.ca = 0; xem.x -= (b[0] - a[0]) / xem.s; xem.y += (b[1] - a[1]) / xem.s; ve(); } } else if (ng.size === 2 && cu) { const n = hai(); xem.x -= (n.x - cu.x) / xem.s; xem.y += (n.y - cu.y) / xem.s; phong(n.d / cu.d, n.x, n.y); cu = n; } };
    cv.onpointerup = e => { const a = ng.get(e.pointerId); ng.delete(e.pointerId); cu = null; if (!a || ng.size || di > 8) return; const x = vaoX(a[0]), y = vaoY(a[1]), gan = Math.max(35, 18 / xem.s); let i = -1, m = gan;
      for (const c of d.chu) { if (c[6] < 0 || !thay(c)) continue; const g = c[4] * Math.PI / 180, w = c[1].length * c[5] * .3, k = Math.hypot(c[2] + Math.cos(g) * w - Math.sin(g) * c[5] / 2 - x, c[3] + Math.sin(g) * w + Math.cos(g) * c[5] / 2 - y); if (k < m) { m = k; i = c[6]; } } bam(i); };
    cv.onpointercancel = e => { ng.delete(e.pointerId); cu = null; };
    cv.onwheel = e => { e.preventDefault(); phong(Math.exp(-e.deltaY * .0015), ...vt(e)); };
    new ResizeObserver(co_).observe(cv.parentElement); co_();
    return { toan, veLai: ve, phong: k => phong(k, W / 2, H / 2), chon(a, toi) { sel = a; if (toi && a.length) den(a[0]); ve(); } };
  },
};
goc.BANDO = BANDO; if (typeof module !== 'undefined') module.exports = BANDO;
})(globalThis);
