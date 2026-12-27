/* Dữ liệu bịa để kiểm thử: tên, số định danh, địa chỉ đều do máy sinh ra */
const H = require('../nguon/nhap.js');
module.exports = hatDau => {
let hat = hatDau; const nn = n => { hat = (hat * 1103515245 + 12345) & 0x7fffffff; return Math.floor(hat / 65536) % n; }, lay = a => a[nn(a.length)];
const HO = ['NGUYỄN', 'TRẦN', 'LÊ', 'PHẠM', 'VÕ'], DEM = ['VĂN', 'THỊ', 'NGỌC', 'MINH'], TEN = ['AN', 'BÌNH', 'CHI', 'DŨNG', 'HOA', 'LAN', 'NAM', 'SƠN'];
const ns = () => `${1940 + nn(86)}-${String(1 + nn(12)).padStart(2, '0')}-${String(1 + nn(28)).padStart(2, '0')}`;
function bia(n) {
  const d = []; let i = 0;
  const ng = (dien, them) => { const gt = lay(['Nam', 'Nữ']), b = ns(), y = +b.slice(0, 4); i++; return { dien, tt: 'o', ten: `${lay(HO)} ${lay(DEM)} ${lay(TEN)}`, ns: b, gt, cc: '079' + (Math.floor((y - 1900) / 100) * 2 + (gt === 'Nữ' ? 1 : 0)) + String(y).slice(2) + String(i).padStart(6, '0'), ...them }; };
  for (let k = 0; k < n; k++) { const dc = `${1 + nn(400)}/${1 + nn(40)} ${lay(['Đường Bịa Một', 'Đường Bịa Hai'])}, Khu phố 10`, m = 1 + nn(6); for (let j = 0; j < m; j++) d.push(ng('TT', { so: 'HS' + k, dc, qh: j ? 'Con' : 'Chủ hộ', vang: nn(4) ? '' : lay(['NT', 'NX', 'TX']) })); }
  for (let k = 0; k < n / 4; k++) { const c = ng('TAM', { dc: `${k + 1} Đường Bịa Ba, Khu phố 10`, qh: 'Chủ hộ', nguon: lay(['NT', 'NX', 'TX']), tu: '2026-01-01', han: '2027-01-01', noTT: 'x' }); c.chu = c.ten; d.push(c); }
  for (let k = 0; k < n / 8; k++) d.push(ng('CDK', { dc: `${k + 1} Đường Bịa Bốn, Khu phố 10`, tu: '2026-01-01' }));
  return H.taoMoi(d, { duongKP: 'Đường Bịa Một, Đường Bịa Hai, Đường Bịa Ba, Đường Bịa Bốn' }).S;
}
/* Bản đồ bịa cho dữ liệu bịa: mỗi địa chỉ ở ba đường đầu là một nhà xếp ô vuông. Cứ 5 nhà thì một nhà địa chỉ ghi số cũ, một nhà không có trên bản đồ, một nhà nằm ngoài ranh */
function banDo(S) {
  const duong = ['Bịa Một', 'Bịa Hai', 'Bịa Ba'], N = require('../nguon/loi.js'), nha = [], chu = [], thua = [], ngoai = [], da = new Set();
  for (const x of S.h) {
    const { so, duong: d } = N.tachNha(x.dc), st = duong.indexOf(d), k = da.size; if (st < 0 || da.has(st + so)) continue; da.add(st + so);
    if (k % 5 === 3) continue; if (k % 5 === 4) { ngoai.push([st, so, '', '9', 40, 1, '55', 0]); continue; }
    const X = (nha.length % 25) * 80 + 40, Y = Math.floor(nha.length / 25) * 120 + 40, i = nha.length, cu = k % 5 === 2; nha.push([st, cu ? so : '', cu ? String(5000 + k) : so, X, Y, `${900 + i}/7`, '']); thua.push([X - 40, Y - 40, 80, 0, 0, 120, -80, 0, 0, -120]);
    chu.push([cu ? 1 : 2, nha[i][2], X - 20, Y, 20, 18, i]); chu.push([3, `${900 + i}/7`, X - 20, Y - 25, 0, 13, i]); if (cu) chu.push([0, so, X - 20, Y + 30, 0, 16, i]);
  }
  const H = Math.ceil(nha.length / 25) * 120; return { v: 1, duong, kpCu: ['77'], ranh: [0, 0, 2000, 0, 0, H, -2000, 0, 0, -H], khac: [[-300, 0, 0, H]], thua, nha, chu, ngoai, ten: [['ĐƯỜNG BỊA MỘT', 1000, -80, 0], ['ĐƯỜNG BỊA HAI', 1000, H + 60, 0]] };
}
return { nn, lay, ns, bia, banDo };
};
