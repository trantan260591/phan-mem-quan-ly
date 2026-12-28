/* Lõi của phần mềm quản lý nhân hộ khẩu: ngày tháng, kỳ báo cáo, phân loại địa bàn,
   ghi biến động, tính số liệu CT12/KV8/CV777, kiểm tra dữ liệu, gộp hai máy, mã hóa.
   Không đụng tới giao diện nên chạy được cả trong trình duyệt lẫn Node (để kiểm thử). */
(function (goc) {
'use strict';

/* ───────── Chữ và ngày tháng ───────── */
const khongDau = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const gon = s => String(s == null ? '' : s).replace(/[\u00a0\s]+/g, ' ').trim();
const hai = n => String(n).padStart(2, '0');
const maMoi = p => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function docNgay(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number') {
    if (v > 1850 && v < 2200 && Number.isInteger(v)) return String(v);
    if (v < 1 || v > 80000) return '';
    const d = new Date(Math.round((Math.floor(v) - 25569) * 864e5));
    return d.toISOString().slice(0, 10);
  }
  const s = gon(v);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return ngayDung(+m[1], +m[2], +m[3]);
  m = s.match(/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/);
  if (m) return ngayDung(+m[3], +m[2], +m[1]);
  m = s.match(/^\D{0,3}(\d{4})$/);
  if (m) return m[1];
  if (/^\d{5}(\.\d+)?$/.test(s)) return docNgay(parseFloat(s));
  return '';
}
function ngayDung(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  if (y < 1850 || y > 2200 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return '';
  return `${y}-${hai(m)}-${hai(d)}`;
}
const hienNgay = s => { if (!s) return ''; const a = s.split('-'); return a.length === 3 ? `${a[2]}/${a[1]}/${a[0]}` : s; };
function congNgay(s, n) { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function congThang(s, n) {
  const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + n, 1));
  const cuoi = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${t.getUTCFullYear()}-${hai(t.getUTCMonth() + 1)}-${hai(Math.min(d, cuoi))}`;
}
const cachNgay = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
function homNay() { const d = new Date(); return `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}`; }
/* Đủ n tuổi tính đến ngày den. Chỉ có năm sinh thì tính theo năm. */
function duTuoi(ns, n, den) {
  if (!ns) return false;
  if (ns.length === 4) return +ns + n <= +den.slice(0, 4);
  return `${+ns.slice(0, 4) + n}${ns.slice(4)}` <= den;
}
function tuoi(ns, den) {
  if (!ns) return null;
  den = den || homNay();
  let t = +den.slice(0, 4) - +ns.slice(0, 4);
  if (ns.length === 10 && den.slice(5) < ns.slice(5)) t--;
  return t;
}

/* ───────── Kỳ báo cáo ─────────
   Tên kỳ 'YYYY-MM'. Kỳ tháng m chạy từ ngày chốt tháng m-1 đến trước ngày chốt tháng m
   (đúng quy ước trong file Excel của Khu phố 10). Ngày chốt = 1 nghĩa là theo tháng dương lịch. */
function dichKy(ky, n) { let [y, m] = ky.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${hai(m)}`; }
function kyCua(ngay, chot) { const k = ngay.slice(0, 7); return chot > 1 && +ngay.slice(8, 10) >= chot ? dichKy(k, 1) : k; }
function khoangKy(ky, chot) {
  if (chot <= 1) return { tu: ky + '-01', den: congNgay(dichKy(ky, 1) + '-01', -1) };
  return { tu: dichKy(ky, -1) + '-' + hai(chot), den: congNgay(ky + '-' + hai(chot), -1) };
}
const tenKy = ky => `${ky.slice(5)}/${ky.slice(0, 4)}`;

/* ───────── Địa chỉ ───────── */
const NUOC_NGOAI = ['hop chung quoc', 'hoa ky', 'cong hoa', 'xingapo', 'singapore', 'oxtraylia', 'australia', 'vuong quoc', 'dai loan', 'han quoc', 'nhat ban', 'trung quoc', 'canada', 'nuoc ngoai', 'phap quoc', 'cong hoa lien bang duc'];
function cungKhuPho(s, kp) { return new RegExp('(^|[^a-z0-9])(khu pho|khu|kp)\\.?\\s*0?' + kp + '(?![0-9a-z])').test(s); }
/* Trả về: 'O' (ở tại khu phố), 'NT' ngoài tỉnh, 'NX' ngoài xã trong tỉnh, 'TX' trong xã */
function phanLoaiNoiO(dc, cd, dcGoc) {
  const s = khongDau(dc);
  if (!s) return '';
  if (dcGoc) {
    const g = khongDau(dcGoc);
    if (s === g || s.split(',')[0].trim() === g.split(',')[0].trim()) return 'O';
  }
  const ph = khongDau(cd.phuong), kp = String(cd.soKP), tinh = khongDau(cd.tinh).replace(/^(thanh pho|tinh|tp\.?)\s*/, '');
  const trongTinh = s.includes(tinh) || /tp\.?\s*hcm/.test(s);
  if (!trongTinh && NUOC_NGOAI.some(x => new RegExp('(^|[^a-z])' + x + '($|[^a-z])').test(s))) return 'NT';
  if (!trongTinh && /(^|[,\s])(tinh|thanh pho|tp\.)\s+[a-z]/.test(s)) return 'NT';
  // tên phường/xã sau chữ "phường", "xã", "đặc khu"
  const cu = s.match(/(?:^|[,\s\-])(?:phuong|xa|dac khu|p\.)\s*([a-z0-9 ]+?)\s*(?:,|$|-)/g) || [];
  const ten = cu.map(x => x.replace(/^[,\s\-]*(phuong|xa|dac khu|p\.)\s*/, '').replace(/[,\-\s]+$/, ''));
  const laPhuongNha = ten.some(t => t === ph) || s.includes('quan ' + ph);
  const khac = ten.filter(t => t !== ph && !/^\d+$/.test(t) && !cungTenDuong(t));
  if (laPhuongNha) return cungKhuPho(s, kp) ? 'O' : 'TX';
  if (khac.length || (trongTinh && ten.length)) return 'NX';
  if (cungKhuPho(s, kp)) return 'O';
  return trongTinh && !s.includes(ph) && s.split(',').length > 2 ? 'NX' : 'TX';
}
const cungTenDuong = t => /\d+ .*(quang trung|phan van tri|le duc tho)/.test(t);

/* Tách "1234/56 Quang Trung, Khu phố 10" thành số nhà và đường, để gom theo nhà và sắp thứ tự */
function tachNha(dc) {
  let s = gon(dc).replace(/^địa chỉ\s*:?\s*/i, '').replace(/^(số nhà|số|nhà số|sn)\s*:?\s*/i, '');
  s = s.replace(/^([0-9][0-9A-Za-zĐđ\/.\-]*)\s*,\s*/, '$1 ');            // "7/8, Quang Trung" → "7/8 Quang Trung"
  s = s.split(',')[0].replace(/\s*[-–.]\s*(khu phố|kp|khu)\b.*$/i, '');
  const m = s.match(/^([0-9][0-9A-Za-zĐđ\/.\-]*(?:\s+bis)?)(?=\s)\s*[-–]?\s*(.*)$/i);
  let so = m ? m[1].toUpperCase().replace(/\s+/g, ' ') : '', duong = (m ? m[2] : s).replace(/^(đường|đ\.)\s+/i, '').replace(/[\s.\-–]+$/, '').trim();
  duong = duong.replace(/\s*[,\-–]?\s*(tổ|khu ph[oôố]|kp)\s*\d+.*$/i, '');
  if (duong === duong.toUpperCase()) duong = duong.toLowerCase().replace(/(^|\s)(\S)/g, (a, b, c) => b + c.toUpperCase());
  return { so, duong, khoa: khongDau(duong) + '|' + so };
}
/* Địa chỉ ở trong hay ngoài khu phố? Trả 'ngoai', 'trong', hoặc '' khi không chắc.
   Cài đặt duongKP ghi từng đường, có thể kèm bên chẵn lẻ, số bắt đầu, và số cũ bắt đầu: "Đường A chẵn từ 386, Đường B lẻ từ 1351 số cũ từ 1329, Đường C".
   - Có bản đồ thì tra số nhà trên bản đồ trước, không thấy mới xét theo số bắt đầu.
   - Đường không giống đường nào của khu phố (kể cả gõ sai một, hai chữ): ngoài. Riêng Nguyễn Văn Lượng không kết luận vì giấy tờ cũ ghi lẫn với Thống Nhất.
   - Số ngay trước số bắt đầu: ngoài, trừ khi có thể là số cũ. Số nhỏ hơn một nửa là kiểu số cũ theo hẻm nên không kết luận. */
const saiChu = (a, b) => { let d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const e = [i]; for (let j = 1; j <= b.length; j++) e[j] = Math.min(d[j] + 1, e[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = e; } return d[b.length]; };
const DUONG_CU = 'Quang Trung, Phan Văn Trị, Thống Nhất'; // cách ghi mặc định trước khi có số bắt đầu
const duongKP = cd => cd.duongKP == null || cd.duongKP === DUONG_CU ? CD_MAC_DINH.duongKP : String(cd.duongKP);
/* Tên đường k (đã bỏ dấu) là đường thứ mấy trong ds: khớp hẳn trước, rồi mới cho gõ sai một, hai chữ */
const timDuong = (k, ds) => { const i = ds.findIndex(d => k.includes(d)); return i >= 0 ? i : ds.findIndex(d => saiChu(k.slice(0, d.length + 2), d) <= (d.length > 9 ? 2 : d.length > 6 ? 1 : 0)); };
/* Bản đồ số nhà của khu phố (gói riêng, mã hóa). Mỗi nhà có thể mang ba đời số: số mới, số cũ, và số cũ nhất kiểu tổ/số nhà.
   d: { duong: [tên đường], kpCu: [số khu phố cũ gộp thành khu phố này],
        nha: [[đường, số cũ, số mới, x, y, số cũ nhất, số cũ khác]], nhiều số thì cách nhau dấu cách
        soatLai: ['đường|số'] những số bản đồ trước báo nhầm là ở ngoài,
        xacNhan: ['đường|số'] những số cán bộ đã xác nhận không thuộc khu phố,
        ngoai: [[đường (-1 nếu không rõ), số, số mới của nhà đó ('' nếu chính là số mới), khu phố mới nếu biết, cách ranh (m), 1 nếu chắc là ngoài, khu phố cũ nếu biết, 1 nếu là số cũ nhất]], ... phần vẽ } */
let bd = null;
const chuanSo = s => s.toUpperCase().replace(/\s+/g, '').split('/').map(x => x.replace(/^0+(?=\d)/, '')).join('/').replace(/[/.\-]+$/, '');
const tachSo = s => { const m = s.match(/^(.*\/)?(\d+)([^/\d][^/]*)?$/); return m ? [m[1] || '', +m[2]] : null; }; // 990/5A thành ['990/', 5]
function datBanDo(d) {
  if (!d) { bd = null; return; }
  const them = (m, k, v) => { if (m.has(k)) { if (!m.get(k).includes(v)) m.get(k).push(v); } else m.set(k, [v]); };
  const gom = cot => { const m = new Map(); d.nha.forEach((a, i) => { for (const j of cot) if (a[j]) for (const s of a[j].split(' ')) them(m, s, i); }); for (const v of m.values()) v.sort((x, y) => !d.nha[x][2] - !d.nha[y][2]); return m; }, ngoai = new Map(), ngKe = new Map(), ke = new Map();
  for (const a of d.ngoai) { them(ngoai, a[1], a); const t = tachSo(a[1]); if (t) them(ngKe, t.join(''), a); }
  d.nha.forEach((a, i) => { for (const s of new Set([a[1], a[6], a[5]].filter(Boolean).join(' ').split(' '))) { const t = tachSo(s); if (t) them(ke, t[0], { n: t[1], s, i }); } });
  bd = { d, ten: d.duong.map(khongDau), moi: gom([2]), cu: gom([1, 6]), dau: gom([5]), ngoai, ngKe, ke, soatLai: new Set(d.soatLai || []), xacNhan: new Set(d.xacNhan || []) };
}
const tenNha = a => `${(a[2] || a[6] || a[1] || a[5]).split(' ')[0]} ${bd.d.duong[a[0]] || ''}`.trim();
const noiNgoai = a => (a[2] ? `ở gần ${a[2]} ${bd.d.duong[a[0]] || ''}`.trim() : `nằm ngoài ranh, cách ${a[4]} m`) + (a[3] ? `, thuộc khu phố ${a[3]}` : '');
/* Tra địa chỉ trên bản đồ, trả null nếu chưa có bản đồ hoặc địa chỉ thiếu số nhà:
   { kq: 'trong' | 'ngoai' | '' (không chắc) | undefined (không thấy số này), nha: [thứ tự nhà], moi: 1 nếu khớp số mới, cu: 1 nếu khớp số cũ, 2 nếu khớp số cũ nhất,
     ng: [nhà cùng số ở ngoài khu phố], canh: [nhà trong khu phố có số liền bên], canhNg: [nhà ngoài khu phố có số liền bên], gc }.
   Số cũ nhất đánh theo tổ nên cùng một số có thể ở cả hai bên đường, và tên đường đi kèm không chắc đúng. */
function traNha(dc) {
  const { so, duong } = tachNha(dc); if (!bd || !so) return null;
  const s = chuanSo(so), k = khongDau(duong), st = timDuong(k, bd.ten), to = s.includes('/'), lay = m => m.get(s) || [], cung = a => a.filter(i => bd.d.nha[i][0] === st), ten = i => tenNha(bd.d.nha[i]);
  if (st < 0 && /[a-z]{2}/.test(k) && !/nguyen van luong/.test(k)) return { nha: [], gc: 'đường này không có trên bản đồ khu phố' };
  const hopDuong = a => a[0] === st || (to && (a[0] < 0 || a[7])), xep = (a, b) => (b[0] === st) - (a[0] === st) || a[4] - b[4], ng = lay(bd.ngoai).filter(hopDuong).sort(xep), conCo = ng.length ? `số này còn có ${noiNgoai(ng[0])}, ngoài khu phố` : '';
  const moi = lay(bd.moi), cu = lay(bd.cu), dau = lay(bd.dau);
  if (bd.xacNhan.has(st + '|' + s)) return { kq: 'ngoai', nha: [], ng, xacNhan: 1, gc: `${ng.length ? `${cung(cu).length ? `nhà mang số mới ${so}` : 'trên bản đồ'} ${noiNgoai(ng[0])}; ` : ''}đã xác nhận không thuộc khu phố` };
  if (cung(moi).length) return { kq: 'trong', nha: cung(moi), moi: 1, gc: '' };
  if (cung(cu).length) {
    const m = ng.find(a => !a[2] && a[0] === st);
    return m ? { kq: '', nha: cung(cu), cu: 1, ng, gc: `là số cũ của ${ten(cung(cu)[0])} trong khu phố, nhưng nhà mang số mới ${so} thì ${noiNgoai(m)}` } : { kq: 'trong', nha: cung(cu), cu: 1, ng, gc: conCo };
  }
  if (cung(dau).length || (to && dau.length)) return { kq: 'trong', nha: cung(dau).length ? cung(dau) : dau, cu: 2, ng, gc: conCo };
  if (moi.length) return { kq: '', nha: moi, saiDuong: 1, gc: `trên bản đồ số ${so} là ở đường ${bd.d.duong[bd.d.nha[moi[0]][0]]}` };
  const t = tachSo(s), L = ((t && bd.ke.get(t[0])) || []).filter(x => to || bd.d.nha[x.i][0] === st), c1 = t ? L.filter(x => x.n === t[1]) : [], cha = t && t[0] ? tachSo(t[0].slice(0, -1)) : null;
  c1.sort((a, b) => !bd.d.nha[a.i][2] - !bd.d.nha[b.i][2]);
  const c2 = c1.length || !t ? [] : L.filter(x => Math.abs(x.n - t[1]) <= 3).sort((a, b) => Math.abs(a.n - t[1]) - Math.abs(b.n - t[1])), c3 = c1.length || c2.length || !cha ? [] : (bd.ke.get(cha[0]) || []).filter(x => x.n === cha[1]);
  const gan = [...c1, ...c2, ...c3], canh = [...new Set(gan.map(x => x.i))], canhNg = t ? (bd.ngKe.get(t.join('')) || []).filter(a => a[1] !== s && a[4] < 200 && hopDuong(a)).sort(xep) : [];
  const ke = gan.length && ten(gan[0].i), gcCanh = !gan.length ? '' : ke.startsWith(gan[0].s + ' ') ? `số liền bên ${ke} ở trong khu phố` : `số liền bên ${gan[0].s} nay là ${ke}, trong khu phố`, gcNg = canhNg.length ? `${gan.length ? '; ' : ''}số ${canhNg[0][1]} ${noiNgoai(canhNg[0])}, ngoài khu phố` : '';
  const kh = cu.length ? cu : dau;
  if (!to && kh.length) return { kq: '', nha: kh, cu: cu.length ? 1 : 2, ng, saiDuong: 1, gc: `trên bản đồ là số cũ của ${ten(kh[0])}` };
  if (ng.length) { const m = ng.find(a => a[5] && a[0] === st && (!a[2] || !(to ? L : [...c1, ...c2]).length)), a = m || ng[0]; /* cùng tổ, liền số có nhà trong khu phố thì một mình số cũ chưa đủ để kết luận */ return { kq: m ? 'ngoai' : to && cu.length ? 'trong' : '', nha: m || !to ? [] : cu, cu: 1, ng, canh, canhNg, gcCanh, gc: (a[2] ? 'số cũ, trên bản đồ ' : 'trên bản đồ ') + noiNgoai(a) + (!m && gcCanh ? `; ${gcCanh}` : '') }; }
  if (kh.length) return { kq: 'trong', nha: kh, cu: cu.length ? 1 : 2, gc: `trên bản đồ là số cũ của ${ten(kh[0])}` };
  return { kq: c1.length && !canhNg.length ? 'trong' : undefined, nha: [], canh, canhNg, gcCanh, gc: 'không thấy số này trên bản đồ' + (gcCanh || gcNg ? '; ' + gcCanh + gcNg : '') };
}
/* File gốc ghi "hệ thống ghi ... Khu phố 18": số khu phố trước khi gộp */
const ghiKP = p => (p.gc || '').match(/hệ thống ghi.*?(?:khu ph[oôố]|kp)\s*(\d+)/i)?.[1] || '';
/* Xếp cả hộ: như xepDiaBan, thêm số khu phố cũ ghi trong hồ sơ để phân biệt khi cùng một số nhà có ở cả trong và ngoài khu phố.
   ps: người trong hộ; ghiNha: số khu phố ghi ở hộ khác cùng địa chỉ. Trả { kq, gc } */
function xepHo(dc, ps, cd, ghiNha) {
  const kq = xepDiaBan(dc, cd), t = traNha(dc); if (!t || t.xacNhan) return { kq, gc: t?.gc || '' };
  const minh = k => k === cd.soKP || bd.d.kpCu.includes(k), ho = [...new Set(ps.map(ghiKP).filter(Boolean))], g = ho.length ? ho : ghiNha || [], dung = g.some(minh), K = g.join(', ');
  const ng = [...(t.ng || []), ...(t.canhNg || [])].find(a => a[6] && g.includes(a[6]));
  if (kq !== 'ngoai' && !t.moi && ho.length && !dung) {
    if (ng) return { kq: 'ngoai', gc: `hồ sơ ghi khu phố ${K}, khớp với nhà ${ng[1]} ${noiNgoai(ng)}` };
    if (t.ng?.length && !t.nha.length) return { kq: 'ngoai', gc: `hồ sơ ghi khu phố ${K}; ${t.gc}` };
    if (t.ng?.length) return { kq: '', gc: `hồ sơ ghi khu phố ${K}; số này có ở ${t.nha.length ? tenNha(bd.d.nha[t.nha[0]]) + ' trong khu phố, và ' : ''}${noiNgoai(t.ng[0]).replace(/^ở /, '')}, ngoài khu phố` };
  }
  if (kq === 'ngoai' && dung && t.ng?.length && t.ng.every(a => a[6] && !g.includes(a[6])) && !t.canh.length) return { kq: '', gc: `hồ sơ ghi khu phố ${K}, ${t.gc}` };
  if (kq !== 'trong' && dung && !ng && !t.saiDuong && t.canh?.length) return { kq: 'trong', gc: `hồ sơ ghi khu phố ${K}, hợp với ${t.gcCanh}` };
  return { kq, gc: t.gc };
}
function xepDiaBan(dc, cd) {
  const ds = duongKP(cd).split(',').map(x => khongDau(x).replace(/^duong /, '').match(/^(.*?)(?: (chan|le))?(?: tu (?:so )?(\d+))?(?: so cu tu (\d+))?$/)).filter(m => m && m[1]);
  const { so, duong } = tachNha(dc), k = khongDau(duong).replace(/^duong /, '').replace(/\W+$/, '');
  if (!ds.length || !so || !/[a-z]{2}/.test(k) || /^(khu pho|kp|to|phuong) ?\d*$/.test(k)) return '';
  if (/nguyen van luong/.test(k)) return traNha(dc)?.kq || '';
  const m = ds[timDuong(k, ds.map(x => x[1]))]; if (!m) return 'ngoai';
  const t = traNha(dc); if (t?.kq !== undefined) return t.kq;
  const n = parseInt(so, 10), tu = +m[3] || 0, cu = +m[4] || tu; if (!tu) return '';
  return n >= tu ? (m[2] && (n % 2 ? 'le' : 'chan') !== m[2] ? '' : 'trong') : n >= tu / 2 && n < cu ? 'ngoai' : '';
}
function soSanhSo(a, b) {
  const x = String(a).match(/\d+|[A-Za-z]+/g) || [], y = String(b).match(/\d+|[A-Za-z]+/g) || [];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === undefined) return -1; if (y[i] === undefined) return 1;
    const p = /^\d/.test(x[i]), q = /^\d/.test(y[i]);
    if (p && q) { if (+x[i] !== +y[i]) return x[i] - y[i]; }
    else if (p !== q) return p ? 1 : -1;
    else if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  }
  return 0;
}
const soSanhNha = (a, b) => { const x = tachNha(a), y = tachNha(b), d = khongDau(x.duong).localeCompare(khongDau(y.duong)); return d || soSanhSo(x.so, y.so); };

/* ───────── Danh mục ───────── */
const DIEN = { TT: 'Thường trú', TAM: 'Tạm trú', CDK: 'Chưa đủ điều kiện đăng ký', KB: 'Khai báo thông tin cư trú', NN: 'Người nước ngoài' };
const PV = { NT: 'Ngoài tỉnh', NX: 'Ngoài xã, trong tỉnh', TX: 'Trong xã' };
const DAC = { DCNN: 'Định cư ở nước ngoài về', TON: 'Ở cơ sở tôn giáo, tín ngưỡng', XH: 'Ở cơ sở trợ giúp xã hội', TAU: 'Sống trên tàu, thuyền', BG: 'Ở khu vực biên giới' };
const DIEM_TV = {
  a: 'Bị can, bị cáo tại ngoại; người bị kết án phạt tù đang tại ngoại, hoãn hoặc tạm đình chỉ; án treo, quản chế, cải tạo không giam giữ…',
  b: 'Người bị áp dụng giáo dục tại phường, đang được hoãn hoặc tạm đình chỉ biện pháp đưa vào cơ sở giáo dục, cai nghiện, trường giáo dưỡng',
  c: 'Người trong độ tuổi nghĩa vụ quân sự hoặc có nghĩa vụ khác với Nhà nước, đi khỏi nơi cấp huyện từ 3 tháng',
  d: 'Người đi khỏi phạm vi cấp xã nơi thường trú từ 12 tháng liên tục trở lên',
};
/* nhom: nhóm hiện khi chọn; kieu: cách thay đổi danh sách; dien: diện áp dụng; ten: đúng tên trong file Excel */
const LOAI = {
  'TT+SINH': { ten: 'ĐKTT - Trẻ mới sinh', nhom: 'Thường trú tăng', kieu: 'them', dien: 'TT', dau: 1 },
  'TT+DEN': { ten: 'ĐKTT - Chuyển đến', nhom: 'Thường trú tăng', kieu: 'them', dien: 'TT', dau: 1, pv: 1 },
  'TT+NN': { ten: 'ĐKTT - Người định cư ở nước ngoài về', nhom: 'Thường trú tăng', kieu: 'them', dien: 'TT', dau: 1 },
  'TT-DI': { ten: 'TT giảm - Chuyển khẩu đi nơi khác', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1, pv: 1, noi: 'Chuyển đến nơi nào' },
  'XTT-CHET': { ten: 'Xóa ĐKTT - Chết, mất tích', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-12T': { ten: 'Xóa ĐKTT - Vắng mặt từ 12 tháng trở lên', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-HUY': { ten: 'Xóa ĐKTT - Hủy bỏ đăng ký', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-NN': { ten: 'Xóa ĐKTT - Ra nước ngoài định cư', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-QT': { ten: 'Xóa ĐKTT - Thôi, hủy, tước quốc tịch', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'XTT-CHO': { ten: 'Xóa ĐKTT - Không còn chỗ ở hợp pháp', nhom: 'Thường trú giảm', kieu: 'bot', dien: 'TT', dau: -1 },
  'TACH': { ten: 'Tách hộ', nhom: 'Hộ và thông tin', kieu: 'tach', dien: 'TT', dau: 0 },
  'KCT+': { ten: 'Không cư trú tại nơi ĐKTT - Đi khỏi (tăng)', nhom: 'Đi, về và tạm vắng', kieu: 'vang', dien: 'TT', dau: 0, pv: 1, noi: 'Nơi ở hiện tại' },
  'KCT-': { ten: 'Không cư trú tại nơi ĐKTT - Đã về lại (giảm)', nhom: 'Đi, về và tạm vắng', kieu: 've', dien: 'TT', dau: 0 },
  'TAM+': { ten: 'ĐK tạm trú mới', nhom: 'Tạm trú', kieu: 'them', dien: 'TAM', dau: 1, pv: 1 },
  'XTAM-KHAC': { ten: 'Xóa tạm trú - Chuyển đi / hết hạn (lý do khác)', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-CHET': { ten: 'Xóa tạm trú - Chết, mất tích', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-6T': { ten: 'Xóa tạm trú - Vắng mặt từ 6 tháng trở lên', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-HUY': { ten: 'Xóa tạm trú - Hủy bỏ đăng ký', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-DKTT': { ten: 'Xóa tạm trú - Đã ĐKTT tại chính nơi tạm trú', nhom: 'Tạm trú', kieu: 'cung', dien: 'TAM', dau: -1 },
  'XTAM-QT': { ten: 'Xóa tạm trú - Thôi, hủy, tước quốc tịch', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'XTAM-CHO': { ten: 'Xóa tạm trú - Không còn chỗ ở hợp pháp', nhom: 'Tạm trú', kieu: 'bot', dien: 'TAM', dau: -1 },
  'GH': { ten: 'Gia hạn tạm trú', nhom: 'Tạm trú', kieu: 'giahan', dien: 'TAM', dau: 0 },
  'CDK+': { ten: 'Chưa ĐK cư trú (thực tế cư trú) - Tăng', nhom: 'Chưa đăng ký cư trú', kieu: 'them', dien: 'CDK', dau: 1 },
  'CDK-': { ten: 'Chưa ĐK cư trú (thực tế cư trú) - Giảm', nhom: 'Chưa đăng ký cư trú', kieu: 'bot', dien: 'CDK', dau: -1 },
  'KBCT': { ten: 'Khai báo thông tin về cư trú', nhom: 'Chưa đăng ký cư trú', kieu: 'them', dien: 'KB', dau: 1 },
  'KBCT-': { ten: 'Khai báo thông tin về cư trú - Giảm', nhom: 'Chưa đăng ký cư trú', kieu: 'bot', dien: 'KB', dau: -1 },
  'TV-a': { ten: 'Tạm vắng - Điểm a K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-b': { ten: 'Tạm vắng - Điểm b K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-c': { ten: 'Tạm vắng - Điểm c K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-d': { ten: 'Tạm vắng - Điểm d K1 Đ31', nhom: 'Đi, về và tạm vắng', kieu: 'tamvang', dau: 0, noi: 'Nơi đến' },
  'TV-': { ten: 'Tạm vắng - Kết thúc (giảm)', nhom: 'Đi, về và tạm vắng', kieu: 'hetvang', dau: 0 },
  'DC-CHU': { ten: 'Điều chỉnh - Thay đổi chủ hộ', nhom: 'Hộ và thông tin', kieu: 'chuho', dau: 0 },
  'DC-HT': { ten: 'Điều chỉnh - Thay đổi thông tin hộ tịch', nhom: 'Hộ và thông tin', kieu: 'hotich', dau: 0 },
  'DC-DG': { ten: 'Điều chỉnh - Thay đổi địa chỉ do điều chỉnh địa giới', nhom: 'Hộ và thông tin', kieu: 'diagioi', dau: 0 },
  'NN+': { ten: 'Người nước ngoài - Đến cư trú', nhom: 'Người nước ngoài', kieu: 'them', dien: 'NN', dau: 1 },
  'NN-': { ten: 'Người nước ngoài - Đi khỏi', nhom: 'Người nước ngoài', kieu: 'bot', dien: 'NN', dau: -1 },
  'SUA': { ten: 'Đính chính dữ liệu', kieu: 'tudong', dau: 0 },
  'NHAP': { ten: 'Nhập từ file Excel', kieu: 'tudong', dau: 0 },
};

const CD_MAC_DINH = {
  tenKP: 'Khu phố 10', soKP: '10', phuong: 'Gò Vấp', tinh: 'Thành phố Hồ Chí Minh', ngayChot: 10, canBo: '', lanhDao: '', duongKP: 'Quang Trung chẵn từ 386, Phan Văn Trị lẻ từ 1351 số cũ từ 1329, Thống Nhất',
  cachHoVang: 'het', nhacHan: 30, khoaSau: 10, tenNgan: 'KP10',
  mauCT12: 'Mẫu CT12 ban hành\n theo TT số 53/2025/TT-BCA\nngày 01/7/2025',
};
const trangTrong = () => ({ v: 1, cd: { ...CD_MAC_DINH }, p: [], h: [], e: [], cs: [], hc: [], vc: [], k: {}, tay: {}, x: {}, t: Date.now() });

/* Các trường ảnh hưởng tới số liệu báo cáo */
const TRUONG_BC = ['tt', 'dien', 'hoId', 'gt', 'ns', 'vang', 'nguon', 'tv', 'dac', 'qh'];

/* ───────── Tra cứu nhanh ───────── */
function chiMuc(S) {
  const p = new Map(), h = new Map(), theoHo = new Map(), theoNha = new Map();
  for (const x of S.h) { h.set(x.id, x); theoHo.set(x.id, []); }
  for (const x of S.p) { p.set(x.id, x); if (x.hoId) { if (!theoHo.has(x.hoId)) theoHo.set(x.hoId, []); theoHo.get(x.hoId).push(x); } }
  const thu = { 'Chủ hộ': 0, 'Vợ': 1, 'Chồng': 1, 'Cha': 2, 'Mẹ': 2 };
  for (const a of theoHo.values()) a.sort((x, y) => (thu[x.qh] ?? 5) - (thu[y.qh] ?? 5) || (x.ns || '9').localeCompare(y.ns || '9'));
  for (const x of S.h) {
    const n = tachNha(x.dc); if (!n.so && !n.duong) continue;
    if (!theoNha.has(n.khoa)) theoNha.set(n.khoa, { khoa: n.khoa, so: n.so, duong: n.duong, dc: x.dc, ho: [] });
    theoNha.get(n.khoa).ho.push(x);
  }
  return { p, h, theoHo, theoNha };
}
const chuHo = (cm, hoId) => { const a = cm.theoHo.get(hoId) || []; return a.find(x => x.tt === 'o' && x.qh === 'Chủ hộ') || a.find(x => x.qh === 'Chủ hộ') || null; };
const tenChuHo = (cm, ho) => { if (!ho) return ''; const c = chuHo(cm, ho.id); return c ? c.ten : (ho.chu || ''); };

/* ───────── Áp dụng thay đổi và ghi biến động ───────── */
function kyDaChot(S) { return Object.keys(S.k).filter(k => S.k[k].chot).sort().pop() || ''; }
function kyMo(S, ngay) {           // kỳ mà một thay đổi có ngày `ngay` được tính vào
  const k = kyCua(ngay, S.cd.ngayChot), c = kyDaChot(S);
  return c && k <= c ? dichKy(c, 1) : k;
}
/* Kỳ sớm nhất chưa chốt; trước lần chốt đầu tiên thì '' (mọi sửa chữa là chỉnh số liệu gốc) */
function kyDinhChinh(S) { const c = kyDaChot(S); return c ? dichKy(c, 1) : ''; }

const bang = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
function vaBanGhi(o, dat, luc) {    // trả về giá trị cũ của các trường đã đổi
  const cu = {}; let co = false;
  for (const k in dat) if (!bang(o[k], dat[k] === '' ? undefined : dat[k]) && !(o[k] === undefined && (dat[k] === '' || dat[k] === null))) {
    cu[k] = o[k] === undefined ? null : o[k]; co = true;
    if (dat[k] === '' || dat[k] === null || dat[k] === undefined) delete o[k]; else o[k] = dat[k];
  }
  if (co) o.u = luc;
  return co ? cu : null;
}
/* th: {loai, ngay, pv, noi, lyDo, gc, ho, pMoi:[...], pSua:[{id,dat}], hMoi:[...], hSua:[{id,dat}]} */
function ghi(S, th) {
  const cm = chiMuc(S), luc = Math.max(Date.now(), (S.t || 0) + 1);
  S.t = luc;
  const e = { id: maMoi('e'), t: luc, u: luc, ngay: th.ngay, loai: th.loai, ng: [], h: [] };
  const tuDong = th.loai === 'SUA' || th.loai === 'NHAP';
  e.ky = tuDong ? kyDinhChinh(S) : kyMo(S, th.ngay);
  for (const k of ['pv', 'noi', 'lyDo', 'gc', 'cung']) if (th[k]) e[k] = th[k];
  for (const x of th.hMoi || []) { const o = { ...x, id: x.id || maMoi('h'), u: luc }; x.id = o.id; S.h.push(o); e.h.push([o.id, null]); }
  for (const x of th.pMoi || []) { const o = { tt: 'o', ...x, id: x.id || maMoi('p'), u: luc }; x.id = o.id; for (const k in o) if (o[k] === '' || o[k] == null) delete o[k]; S.p.push(o); e.ng.push([o.id, null]); }
  const trong = {};
  for (const x of th.pSua || []) { const o = cm.p.get(x.id); if (!o) continue; const cu = vaBanGhi(o, x.dat, luc); if (cu || x.giu) e.ng.push([o.id, cu || {}]); if (cu) trong[x.id] = 1; }
  for (const x of th.hSua || []) { const o = cm.h.get(x.id); if (!o) continue; const cu = vaBanGhi(o, x.dat, luc); if (cu) e.h.push([o.id, cu]); }
  if (th.ho !== undefined) e.ho = th.ho;
  if (!e.ng.length && !e.h.length) return null;
  S.e.push(e);
  return e;
}
/* Số hộ mà một nhóm người làm tăng (hộ mới có) hoặc làm giảm (hộ hết người) trong diện `dien` */
function demHoDoi(S, dien, ids, huong) {
  const cm = chiMuc(S), nhom = new Set(ids), ho = new Set(ids.map(i => cm.p.get(i)?.hoId).filter(Boolean));
  let n = 0;
  for (const h of ho) {
    const con = (cm.theoHo.get(h) || []).filter(x => x.tt === 'o' && x.dien === dien && !nhom.has(x.id));
    if (!con.length) n++;
  }
  return n;
}
function sua(S, id, dat, ngay) { return ghi(S, { loai: 'SUA', ngay: ngay || homNay(), pSua: [{ id, dat }] }); }
function suaHo(S, id, dat, ngay) { return ghi(S, { loai: 'SUA', ngay: ngay || homNay(), hSua: [{ id, dat }] }); }

/* Một cửa cho mọi loại biến động người dùng nhập.
   v: {loai, ngay, pv, noi, lyDo, gc, chon:[id], moi:[người], hoId, hoMoi:{...}, ho, han, tu, den, chuMoi, quanHe:{id:qh}, dat:{...}, dcMoi} */
function lapBienDong(S, v) {
  const L = LOAI[v.loai], cm = chiMuc(S);
  if (!L) throw new Error('Không rõ loại biến động');
  if (!/^\d{4}-\d\d-\d\d$/.test(v.ngay || '')) throw new Error('Chưa chọn ngày biến động');
  if (L.pv && !PV[v.pv]) throw new Error('Chưa chọn phạm vi (ngoài tỉnh, ngoài xã trong tỉnh hay trong xã)');
  const chon = (v.chon || []).filter(i => cm.p.has(i)), moi = v.moi || [];
  const th = { loai: v.loai, ngay: v.ngay, pv: v.pv, noi: v.noi, lyDo: v.lyDo, gc: v.gc, pMoi: [], pSua: [], hMoi: [], hSua: [] };
  const can = (n, s) => { if (!n) throw new Error(s); };
  let phu = null;

  if (L.kieu === 'them') {
    can(chon.length + moi.length, 'Chưa có người nào. Hãy nhập người mới hoặc chọn người có sẵn');
    let hoId = v.hoId, tinhHo = 0;
    if (v.hoMoi) { can(gon(v.hoMoi.dc), 'Chưa nhập địa chỉ của hộ mới'); const h = { loai: L.dien, ...v.hoMoi, id: maMoi('h') }; th.hMoi.push(h); hoId = h.id; tinhHo = 1; }
    can(hoId, 'Chưa chọn hộ');
    const dich = v.hoMoi ? th.hMoi[0] : cm.h.get(hoId);
    if (!v.hoMoi && !(cm.theoHo.get(hoId) || []).some(x => x.tt === 'o' && x.dien === L.dien && !chon.includes(x.id))) tinhHo = 1;
    const chung = { dien: L.dien, hoId, tt: 'o' };
    if (L.dien === 'TT') chung.ndk = v.ngay;
    if (L.dien === 'TAM') { chung.tu = v.tu || v.ngay; chung.han = v.han || ''; chung.nguon = v.pv; }
    if (L.dien === 'CDK' || L.dien === 'KB') chung.tu = v.tu || v.ngay;
    if (v.loai === 'TT+NN') chung.dac = ['DCNN'];
    for (const m of moi) {
      can(gon(m.ten), 'Có người chưa nhập họ tên'); can(m.gt, `Chưa chọn giới tính của ${m.ten}`); can(m.ns, `Chưa nhập ngày sinh của ${m.ten}`);
      const o = { ...m, ten: gon(m.ten).toUpperCase(), ...chung }; if (v.noi && L.dien === 'TAM' && !o.noTT) o.noTT = v.noi; if (v.noi && L.dien !== 'TAM' && !o.den) o.den = v.noi; th.pMoi.push(o);
    }
    const tuTam = [];
    for (const id of chon) {
      const o = cm.p.get(id), dat = { ...chung, qh: (v.quanHe || {})[id] ?? '', vang: '', noHT: '', lyDoXoa: '', ngayXoa: '' };
      if (L.dien === 'TAM' && v.noi) dat.noTT = v.noi;
      if (L.dien !== 'TAM') { dat.han = ''; dat.nguon = ''; }
      if (o.dien === 'TAM' && o.tt === 'o' && L.dien === 'TT') tuTam.push(o);
      th.pSua.push({ id, dat });
    }
    if (tuTam.length) { const nha = tachNha(dich.dc).khoa, cung = tuTam.filter(o => tachNha(cm.h.get(o.hoId)?.dc || '').khoa === nha); phu = { loai: cung.length ? 'XTAM-DKTT' : 'XTAM-KHAC', ids: tuTam.map(o => o.id), ho: demHoDoi(S, 'TAM', tuTam.map(o => o.id)) }; }
    th.ho = v.ho ?? tinhHo;
  } else if (L.kieu === 'bot') {
    can(chon.length, 'Chưa chọn người');
    th.ho = v.ho ?? demHoDoi(S, L.dien, chon);
    for (const id of chon) th.pSua.push({ id, dat: { tt: 'xoa', lyDoXoa: v.loai, ngayXoa: v.ngay, noDen: v.noi || '', tv: null } });
  } else if (L.kieu === 'tach') {
    can(chon.length, 'Chưa chọn người tách ra'); can(v.hoMoi && gon(v.hoMoi.dc), 'Chưa nhập địa chỉ của hộ mới'); can(v.chuMoi && chon.includes(v.chuMoi), 'Chưa chọn chủ hộ của hộ mới');
    const h = { loai: 'TT', ...v.hoMoi, id: maMoi('h') }; th.hMoi.push(h);
    for (const id of chon) th.pSua.push({ id, dat: { hoId: h.id, qh: id === v.chuMoi ? 'Chủ hộ' : ((v.quanHe || {})[id] || '') } });
    th.ho = v.ho ?? 1;
  } else if (L.kieu === 'vang') {
    can(chon.length, 'Chưa chọn người');
    for (const id of chon) th.pSua.push({ id, dat: { vang: v.pv, noHT: v.noi || '', vangTu: v.ngay }, giu: 1 });
    th.ho = v.ho ?? demHoDoi(S, 'TT', chon.concat(S.p.filter(x => x.vang && x.tt === 'o').map(x => x.id)).filter(i => chon.some(c => cm.p.get(c).hoId === cm.p.get(i).hoId)));
  } else if (L.kieu === 've') {
    can(chon.length, 'Chưa chọn người');
    const hetVang = new Set(chon.map(i => cm.p.get(i).hoId).filter(h => (cm.theoHo.get(h) || []).filter(x => x.tt === 'o' && x.dien === 'TT').every(x => x.vang)));
    th.ho = v.ho ?? hetVang.size;
    for (const id of chon) th.pSua.push({ id, dat: { vang: '', noHT: '', vangTu: '' } });
  } else if (L.kieu === 'giahan') {
    can(chon.length, 'Chưa chọn người'); can(v.han, 'Chưa nhập thời hạn mới'); can(v.han > v.ngay, 'Thời hạn mới phải sau ngày gia hạn');
    for (const id of chon) th.pSua.push({ id, dat: { han: v.han }, giu: 1 });
    th.ho = v.ho ?? new Set(chon.map(i => cm.p.get(i).hoId)).size;
  } else if (L.kieu === 'tamvang') {
    can(chon.length, 'Chưa chọn người');
    for (const id of chon) th.pSua.push({ id, dat: { tv: { diem: v.loai.slice(3), tu: v.ngay, den: v.den || '', noi: v.noi || '' } } });
  } else if (L.kieu === 'hetvang') {
    can(chon.length, 'Chưa chọn người');
    for (const id of chon) th.pSua.push({ id, dat: { tv: null } });
  } else if (L.kieu === 'chuho') {
    can(v.chuMoi, 'Chưa chọn chủ hộ mới');
    const o = cm.p.get(v.chuMoi);
    for (const x of cm.theoHo.get(o.hoId) || []) if (x.tt === 'o') {
      const q = x.id === o.id ? 'Chủ hộ' : ((v.quanHe || {})[x.id] ?? (x.qh === 'Chủ hộ' ? '' : x.qh));
      if ((q || '') !== (x.qh || '')) th.pSua.push({ id: x.id, dat: { qh: q || '' } });
    }
    can(th.pSua.length, 'Người này đang là chủ hộ rồi'); th.ho = v.ho ?? 1; th.dem = 1;
  } else if (L.kieu === 'hotich') {
    can(chon.length === 1, 'Chọn đúng một người'); can(v.dat && Object.keys(v.dat).length, 'Chưa nhập thông tin thay đổi');
    th.pSua.push({ id: chon[0], dat: v.dat }); th.ho = v.ho ?? 1;
  } else if (L.kieu === 'diagioi') {
    can(v.hoId, 'Chưa chọn hộ'); can(gon(v.dcMoi), 'Chưa nhập địa chỉ mới');
    th.hSua.push({ id: v.hoId, dat: { dc: gon(v.dcMoi) } });
    for (const x of cm.theoHo.get(v.hoId) || []) if (x.tt === 'o') th.pSua.push({ id: x.id, dat: {}, giu: 1 });
    th.ho = v.ho ?? 1;
  } else throw new Error('Loại này phần mềm tự ghi');

  const e = ghi(S, th);
  if (!e) throw new Error('Không có gì thay đổi so với hiện tại');
  if (th.dem) e.dem = th.dem;
  if (phu) {
    const e2 = { id: maMoi('e'), t: ++S.t, u: S.t, ngay: v.ngay, ky: e.ky, loai: phu.loai, ng: phu.ids.map(i => [i, {}]), h: [], ho: phu.ho, cung: e.id };
    S.e.push(e2); e.cung = e2.id;
  }
  return e;
}
const soNguoi = e => e.dem ?? e.ng.length;

/* Hủy một biến động ghi nhầm: trả mọi thông tin về như trước */
function huyBienDong(S, id) {
  const e = S.e.find(x => x.id === id); if (!e) throw new Error('Không tìm thấy biến động');
  const chot = kyDaChot(S);
  if (e.ky && chot && e.ky <= chot) throw new Error(`Kỳ ${tenKy(e.ky)} đã chốt. Mở lại kỳ rồi mới hủy được`);
  const cung = e.cung ? S.e.find(x => x.id === e.cung) : null, nhom = [e, cung].filter(Boolean), boQua = new Set(nhom.map(x => x.id));
  const dinh = new Set(e.ng.map(x => x[0])), dinhH = new Set(e.h.map(x => x[0]));
  const sau = S.e.filter(x => !boQua.has(x.id) && x.t > e.t && (x.ng.some(n => dinh.has(n[0])) || x.h.some(n => dinhH.has(n[0]))));
  if (sau.length) throw new Error(`Sau biến động này còn ${sau.length} thay đổi khác của cùng người hoặc cùng hộ. Hãy hủy các thay đổi đó trước, bắt đầu từ cái mới nhất`);
  const cm = chiMuc(S), luc = ++S.t, bo = { p: new Set(), h: new Set() };
  for (const x of nhom) {
    for (const [i, cu] of x.ng) { const o = cm.p.get(i); if (!o) continue; if (cu === null) bo.p.add(i); else vaBanGhi(o, cu, luc); }
    for (const [i, cu] of x.h) { const o = cm.h.get(i); if (!o) continue; if (cu === null) bo.h.add(i); else vaBanGhi(o, cu, luc); }
    S.x[x.id] = luc;
  }
  for (const i of [...bo.p, ...bo.h]) S.x[i] = luc;
  S.p = S.p.filter(x => !bo.p.has(x.id)); S.h = S.h.filter(x => !bo.h.has(x.id)); S.e = S.e.filter(x => !boQua.has(x.id));
}

/* ───────── Tính số liệu báo cáo ───────── */
const nguoiCot = [];   // [tên cột, điều kiện(bản ghi, đủ 14)]
const them = (...a) => nguoiCot.push(a);
them('TT', r => r.dien === 'TT'); them('TT.nu', r => r.dien === 'TT' && r.gt === 'Nữ'); them('TT.14', (r, m) => r.dien === 'TT' && m);
for (const v of ['NT', 'NX', 'TX']) {
  them('V' + v, r => r.dien === 'TT' && r.vang === v); them(`V${v}.nu`, r => r.dien === 'TT' && r.vang === v && r.gt === 'Nữ'); them(`V${v}.14`, (r, m) => r.dien === 'TT' && r.vang === v && m);
  them('T' + v, r => r.dien === 'TAM' && r.nguon === v); them(`T${v}.nu`, r => r.dien === 'TAM' && r.nguon === v && r.gt === 'Nữ'); them(`T${v}.14`, (r, m) => r.dien === 'TAM' && r.nguon === v && m);
}
for (const d of ['CDK', 'KB', 'NN']) { them(d, r => r.dien === d); them(d + '.nu', r => r.dien === d && r.gt === 'Nữ'); them(d + '.14', (r, m) => r.dien === d && m); }
them('TV', r => !!r.tv); them('TV.nu', r => !!r.tv && r.gt === 'Nữ');
for (const k of Object.keys(DAC)) for (const d of ['TT', 'TAM']) them(`D${k}.${d}`, r => r.dien === d && (r.dac || []).includes(k));

const layBC = o => { const r = {}; for (const k of TRUONG_BC) if (o[k] !== undefined) r[k] = o[k]; return r; };
const cotCuaNguoi = (r, den) => { if (!r || r.tt !== 'o') return []; const m = duTuoi(r.ns, 14, den), a = []; for (const [t, dk] of nguoiCot) if (dk(r, m)) a.push(t); return a; };
/* Hộ: mỗi hộ chỉ thuộc một phạm vi (theo chủ hộ, không có thì theo số đông), trừ khi chọn cách đếm "từng phạm vi" */
function cotCuaHo(ds, cach) {
  const a = [], o = ds.filter(r => r.tt === 'o'), co = d => o.filter(r => r.dien === d);
  const phamVi = (n, k) => { const c = n.find(r => r.qh === 'Chủ hộ' && r[k]); if (c) return c[k]; const d = {}; let t = ''; for (const r of n) if (r[k]) { d[r[k]] = (d[r[k]] || 0) + 1; if (!t || d[r[k]] > d[t]) t = r[k]; } return t; };
  const tt = co('TT'), tam = co('TAM');
  if (tt.length) {
    a.push('TT');
    if (cach === 'tung') { for (const v of new Set(tt.map(r => r.vang).filter(Boolean))) a.push('V' + v); }
    else if (tt.every(r => r.vang)) a.push('V' + phamVi(tt, 'vang'));
  }
  if (tam.length) { const v = phamVi(tam, 'nguon'); if (v) a.push('T' + v); }
  for (const d of ['CDK', 'KB', 'NN']) if (co(d).length) a.push(d);
  for (const k of Object.keys(DAC)) { if (tt.some(r => (r.dac || []).includes(k))) a.push(`D${k}.TT`); if (tam.some(r => (r.dac || []).includes(k))) a.push(`D${k}.TAM`); }
  return a;
}
function quayLui(m, e) {
  for (const [i, cu] of e.ng) {
    if (cu === null) { m.delete(i); continue; }
    const r = m.get(i); if (!r) continue;
    const n = { ...r }; let co = 0;
    for (const k in cu) if (TRUONG_BC.includes(k)) { if (cu[k] === null) delete n[k]; else n[k] = cu[k]; co = 1; }
    if (co) m.set(i, n);
  }
}
/* Trạng thái danh sách tại cuối kỳ `ky` (bỏ qua các biến động của kỳ sau) */
function trangThaiCuoiKy(S, ky) {
  const m = new Map(); for (const o of S.p) m.set(o.id, layBC(o));
  for (const e of [...S.e].sort((a, b) => b.t - a.t)) if (e.ky && e.ky > ky) quayLui(m, e);
  return m;
}
function dem(m, den, cach) {
  const nk = {}, ho = {}, theoHo = new Map(), khongRo = [];
  for (const [t] of nguoiCot) nk[t] = 0;
  for (const [i, r] of m) {
    if (r.tt !== 'o') continue;
    for (const c of cotCuaNguoi(r, den)) nk[c]++;
    if (r.dien === 'TAM' && !r.nguon) khongRo.push(i);
    const h = r.hoId || '?' + i; if (!theoHo.has(h)) theoHo.set(h, []); theoHo.get(h).push(r);
  }
  for (const ds of theoHo.values()) for (const c of cotCuaHo(ds, cach)) ho[c] = (ho[c] || 0) + 1;
  return { nk, ho, khongRo };
}
function baoCao(S, ky) {
  const cach = S.cd.cachHoVang, { tu, den } = khoangKy(ky, S.cd.ngayChot), denTruoc = congNgay(tu, -1);
  const m = trangThaiCuoiKy(S, ky), nay = dem(m, den, cach), trong = [];
  for (const e of [...S.e].sort((a, b) => b.t - a.t)) if (e.ky === ky) {
    const sa = new Map(); for (const [i] of e.ng) sa.set(i, m.get(i));
    quayLui(m, e); trong.unshift({ e, sa });
  }
  const truoc = dem(m, denTruoc, cach);
  // chạy tới từng biến động để có tăng, giảm và danh sách người trong từng ô
  const nk = {}, ho = {}, muc = (b, c) => b[c] || (b[c] = { tang: [], giam: [] });
  for (const [i, r] of m) {        // đủ 14 tuổi trong kỳ
    if (r.tt !== 'o') continue;
    const a = duTuoi(r.ns, 14, denTruoc), b = duTuoi(r.ns, 14, den);
    if (a !== b) for (const c of cotCuaNguoi(r, den)) if (c.endsWith('.14')) muc(nk, c).tang.push([i, '14']);
  }
  const theoHo = new Map(); for (const [i, r] of m) if (r.hoId) { if (!theoHo.has(r.hoId)) theoHo.set(r.hoId, new Set()); theoHo.get(r.hoId).add(i); }
  const cotHo = h => new Set(cotCuaHo([...(theoHo.get(h) || [])].map(i => m.get(i)), cach));
  let dinhChinh = 0;
  for (const { e, sa } of trong) {
    const ho0 = new Map(), dung = new Set();
    for (const [i] of e.ng) { const a = m.get(i), b = sa.get(i); if (a?.hoId) dung.add(a.hoId); if (b?.hoId) dung.add(b.hoId); }
    for (const h of dung) ho0.set(h, cotHo(h));
    let doi = false;
    for (const [i] of e.ng) {
      const a = m.get(i), b = sa.get(i), x = new Set(cotCuaNguoi(a, den)), y = new Set(cotCuaNguoi(b, den));
      for (const c of y) if (!x.has(c)) { muc(nk, c).tang.push([i, e.id]); doi = true; }
      for (const c of x) if (!y.has(c)) { muc(nk, c).giam.push([i, e.id]); doi = true; }
      if (a?.hoId && a.hoId !== b?.hoId) theoHo.get(a.hoId)?.delete(i);
      if (b) { m.set(i, b); if (b.hoId) { if (!theoHo.has(b.hoId)) theoHo.set(b.hoId, new Set()); theoHo.get(b.hoId).add(i); } } else m.delete(i);
    }
    for (const h of dung) { const x = ho0.get(h), y = cotHo(h); for (const c of y) if (!x.has(c)) { muc(ho, c).tang.push([h, e.id]); doi = true; } for (const c of x) if (!y.has(c)) { muc(ho, c).giam.push([h, e.id]); doi = true; } }
    if (doi && (e.loai === 'SUA' || e.loai === 'NHAP')) dinhChinh++;
  }
  return { ky, tu, den, truoc, nay, nk, ho, bienDong: trong.map(x => x.e), dinhChinh, khongRo: nay.khongRo };
}

/* Bảng ánh xạ ô cộng dồn của CT12: [dòng kỳ trước, cột, loại, tên cột số liệu] */
const CONG_DON = [];
{
  const a = (d, ...ds) => { for (const [c, l, t] of ds) CONG_DON.push([d, c, l, t]); };
  a(14, ['B', 'ho', 'TT'], ['C', 'nk', 'TT'], ['D', 'nk', 'TT.nu'], ['E', 'nk', 'TT.14'],
    ['J', 'ho', 'VNT'], ['K', 'nk', 'VNT'], ['L', 'nk', 'VNT.nu'], ['M', 'nk', 'VNT.14'],
    ['N', 'ho', 'VNX'], ['O', 'nk', 'VNX'], ['P', 'nk', 'VNX.nu'], ['Q', 'nk', 'VNX.14'],
    ['R', 'ho', 'VTX'], ['S', 'nk', 'VTX'], ['T', 'nk', 'VTX.nu'], ['U', 'nk', 'VTX.14']);
  a(24, ['F', 'ho', 'TNT'], ['G', 'nk', 'TNT'], ['I', 'nk', 'TNT.nu'], ['J', 'nk', 'TNT.14'],
    ['K', 'ho', 'TNX'], ['L', 'nk', 'TNX'], ['N', 'nk', 'TNX.nu'], ['O', 'nk', 'TNX.14'],
    ['P', 'ho', 'TTX'], ['Q', 'nk', 'TTX'], ['S', 'ho', 'KB'], ['T', 'nk', 'KB']);
  a(36, ['A', 'ho', 'CDK'], ['B', 'nk', 'CDK'], ['D', 'nk', 'CDK.nu'], ['F', 'nk', 'CDK.14'], ['M', 'nk', 'TV'], ['O', 'nk', 'TV.nu']);
  const c = 'ABCDEFGHIJKLMNOPQRST'; let i = 0;
  for (const k of ['DCNN', 'TON', 'XH', 'TAU', 'BG']) for (const d of ['TT', 'TAM']) { a(48, [c[i++], 'ho', `D${k}.${d}`]); a(48, [c[i++], 'nk', `D${k}.${d}`]); }
}
/* Ô cộng dồn phải nhập tay: kỳ trước tự lấy từ kỳ này của tháng trước */
const TAY_DON = [[36, 'I'], [36, 'J'], [36, 'K'], [36, 'L'], [36, 'R'], [36, 'S'], [36, 'T'], [36, 'U']];
/* Ô nhập tay là số đang có (không phải phát sinh): kỳ sau để trống thì lấy lại số kỳ trước */
const KE_THUA = new RegExp('^(KV8!(A6|A116|[A-Z]+(50|54|60|85)|[MPSVY]11[0-4]|[CGJM]99)|CT12!(A93|[PRT]93)|CV777!(Y|Z|AB|AC|AD)12)$');

const giaTriTay = (S, ky, o) => { const x = S.tay[ky]?.[o]; return x && x[0] !== null && x[0] !== '' ? x[0] : undefined; };
function keThua(S, ky, o) { for (const k of Object.keys(S.tay).filter(k => k < ky).sort().reverse()) { const v = giaTriTay(S, k, o); if (v !== undefined) return v; } return undefined; }
function datTay(S, ky, o, v) { const luc = ++S.t; (S.tay[ky] || (S.tay[ky] = {}))[o] = [v === '' || v === undefined ? null : v, luc]; }

/* Trả về mọi giá trị ô của ba biểu + nguồn của từng ô ('tu' tự tính, 'tay' nhập tay, 'ke' lấy lại kỳ trước) */
function soLieuBieu(S, ky, mau, bc) {
  bc = bc || baoCao(S, ky);
  const o = { CT12: {}, KV8: {}, CV777: {} }, nguon = {}, them = {};
  const dat = (ref, v, n) => { const [s, r] = ref.split('!'); o[s][r] = v; nguon[ref] = n; };
  const sv = soTuSo(S, ky, mau), dong = S.k[ky]?.chot && S.k[ky].so, lech = [];
  const donSo = (k, c) => k === ky ? sv.don[c] : soDon(S, k)[c], coTruoc = (k, d, c) => [0, 1, 2].some(i => Object.keys(S.tay).some(x => x < k && giaTriTay(S, x, `CT12!${c}${d + i}`) !== undefined)) || Object.keys(S.k).some(x => x < k && S.k[x].chot);
  /* Ô cộng dồn không đếm từ danh sách nhân khẩu: [kỳ trước, tăng, giảm]. Số gõ tay được ưu tiên, còn lại theo sổ công việc */
  const cuoi = (k, d, c, sau) => { if (S.k[k]?.chot && S.k[k].so) return S.k[k].so.CT12[c + (d + 3)] || 0; if (sau > 36) return 0; const [a, b, g] = donTay(k, d, c, sau); return a + b - g; };
  const donTay = (k, d, c, sau) => {
    const g = i => giaTriTay(S, k, `CT12!${c}${d + i}`), x = donSo(k, c), a = g(0) ?? (coTruoc(k, d, c) ? cuoi(dichKy(k, -1), d, c, sau + 1) : x ? x.truoc : 0);
    let tang = 0, giam = 0; if (x) { tang = x.nay - x.truoc + x.giam; giam = a + tang - x.nay; if (giam < 0) { tang -= giam; giam = 0; } } // kỳ trước khác sổ thì phần chênh vào giảm, không đủ mới vào tăng
    return [a, g(1) ?? tang, g(2) ?? giam];
  };
  for (const [d, c, l, t] of CONG_DON) {
    dat(`CT12!${c}${d}`, bc.truoc[l][t] || 0, 'tu');
    dat(`CT12!${c}${d + 1}`, bc[l][t]?.tang.length || 0, 'tu');
    dat(`CT12!${c}${d + 2}`, bc[l][t]?.giam.length || 0, 'tu');
  }
  for (const [d, c] of TAY_DON) { const v = dong ? [0, 1, 2].map(i => dong.CT12[c + (d + i)] || 0) : donTay(ky, d, c, 0), n = sv.don[c] ? 'so' : 'nhap'; dat(`CT12!${c}${d}`, v[0], 'tu'); dat(`CT12!${c}${d + 1}`, v[1], n); dat(`CT12!${c}${d + 2}`, v[2], n);
    const x = sv.don[c]; if (x && !dong) for (const [i, y] of [[1, x.nay - x.truoc + x.giam], [2, x.giam]]) { const r = `CT12!${c}${d + i}`, t = giaTriTay(S, ky, r); if (t !== undefined && y && t !== y) lech.push([r, t, y]); } }
  // Mục IV: đếm theo biến động
  const E = bc.bienDong, n = (l, pv) => E.filter(e => e.loai === l && (!pv || e.pv === pv)).reduce((s, e) => s + soNguoi(e), 0);
  const h = (re, pv) => E.filter(e => re.test(e.loai) && (!pv || e.pv === pv)).reduce((s, e) => s + (e.ho || 0), 0);
  const iv = {
    C61: n('TT+SINH'), D61: h(/^TT\+DEN$/, 'NT'), E61: n('TT+DEN', 'NT'), F61: h(/^TT\+DEN$/, 'NX'), G61: n('TT+DEN', 'NX'), H61: h(/^TT\+DEN$/, 'TX'), I61: n('TT+DEN', 'TX'), J61: n('TT+NN'),
    K61: h(/^TACH$/), L61: n('TACH'), M61: h(/^XTT-/), O61: n('XTT-CHET'), P61: n('XTT-12T'), Q61: n('XTT-HUY'), R61: n('XTT-NN'), S61: n('XTT-QT'), T61: n('XTT-CHO'),
    D68: h(/^TAM\+$/, 'NT'), E68: n('TAM+', 'NT'), G68: h(/^TAM\+$/, 'NX'), H68: n('TAM+', 'NX'), J68: h(/^TAM\+$/, 'TX'), K68: n('TAM+', 'TX'),
    L68: h(/^XTAM-/), N68: n('XTAM-CHET'), O68: n('XTAM-6T'), P68: n('XTAM-HUY'), Q68: n('XTAM-DKTT'), R68: n('XTAM-QT'), S68: n('XTAM-CHO'), T68: h(/^GH$/), U68: n('GH'),
    F76: h(/^KBCT$/), G76: n('KBCT'), H76: h(/^DC-/), J76: n('DC-CHU'), K76: n('DC-HT'), L76: n('DC-DG'), Q76: n('TV-a'), R76: n('TV-b'), S76: n('TV-c'), T76: n('TV-d'),
  };
  for (const k in iv) dat('CT12!' + k, iv[k], 'tu');
  dat('KV8!O35', bc.nay.ho.NN || 0, 'tu'); dat('KV8!S40', bc.nay.nk.NN || 0, 'tu'); dat('CV777!Z12', bc.nay.ho.NN || 0, 'tu');
  // Phần mẫu in không có cột: cộng thẳng vào công thức tổng
  const cong = (ref, v) => { if (v) them[ref] = v; };
  for (const [d, x] of [[24, bc.truoc.nk], [27, bc.nay.nk]]) { cong(`CT12!D${d}`, x['TTX.nu']); cong(`CT12!E${d}`, x['TTX.14']); }
  for (const [d, k] of [[25, 'tang'], [26, 'giam']]) { cong(`CT12!D${d}`, bc.nk['TTX.nu']?.[k].length); cong(`CT12!E${d}`, bc.nk['TTX.14']?.[k].length); }
  cong('CT12!N4', bc.nay.nk['KB.nu']); cong('CT12!Q4', bc.nay.nk['KB.14']); cong('KV8!M40', bc.nay.nk['KB.nu']); cong('KV8!P40', bc.nay.nk['KB.14']);
  cong('KV8!U35', bc.nay.nk['NN.nu']); cong('KV8!X35', bc.nay.nk['NN.14']);
  // Ô nhập tay
  for (const [s, r, , khoa] of mau.o) {
    const ref = s + '!' + r, t = giaTriTay(S, ky, ref);
    if (khoa) { nguon[ref] = 'khoa'; continue; }
    const x = sv.o[ref], cu = dong && dong[s] ? dong[s][r] : undefined;
    if (t !== undefined) { dat(ref, t, 'tay'); if (x && x !== t && !dong) lech.push([ref, t, x]); continue; }
    if (nguon[ref]) continue;
    if (x !== undefined && (!dong || cu !== undefined)) { dat(ref, dong ? cu : x, 'so'); continue; }   // kỳ đã chốt thì giữ số lúc chốt
    const k = KE_THUA.test(ref) ? keThua(S, ky, ref) : undefined;
    if (k !== undefined) dat(ref, k, 'ke'); else { nguon[ref] = 'nhap'; if (s !== 'KV8') o[s][r] = 0; }
  }
  // Công thức của mẫu (cho phép ghi đè bằng tay)
  const ct = mau.ct || (mau.ct = docCongThuc(mau)), kq = tinhCongThuc(ct, o, them, (ref) => giaTriTay(S, ky, ref));
  for (const ref in kq.tay) nguon[ref] = 'tay';
  for (const ref in ct) if (!nguon[ref]) nguon[ref] = 'ct';
  return { o, nguon, them, bc, lech, mauO: mau.o, canhBao: doiChieu(S, bc, o) };
}
/* So "kỳ này" theo công thức của mẫu với số đếm thật trong danh sách */
function doiChieu(S, bc, o) {
  const l = [], nhan = { ho: 'hộ', nk: 'nhân khẩu' };
  for (const [d, c, k, t] of CONG_DON) { const a = o.CT12[c + (d + 3)] || 0, b = bc.nay[k][t] || 0; if (a !== b) l.push({ o: c + (d + 3), bieu: a, that: b, loai: nhan[k], cot: t }); }
  return l;
}

/* ───────── Công thức trong mẫu ───────── */
const TRANG = { CT12: 'xl/worksheets/sheet1.xml', KV8: 'xl/worksheets/sheet2.xml', CV777: 'xl/worksheets/sheet3.xml' };
const TEN_TRANG = { 'CT12': 'CT12', 'KV8 (TT89)': 'KV8', 'CV777-TTCT': 'CV777' };
const boMa = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const maHoa = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function docCongThuc(mau) {
  const ct = {};
  for (const s in TRANG) for (const m of mau.tep[TRANG[s]].matchAll(/<c r="([A-Z]+\d+)"[^>]*><f>([^<]*)<\/f>/g)) ct[s + '!' + m[1]] = boMa(m[2]);
  return ct;
}
const cotSo = c => { let n = 0; for (const x of c) n = n * 26 + x.charCodeAt(0) - 64; return n; };
const cotChu = n => { let s = ''; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
function tinhCongThuc(ct, o, them, tay) {
  const xong = {}, dang = new Set(), laTay = {};
  const lay = ref => {
    if (!(ref in ct)) { const [s, r] = ref.split('!'), v = o[s][r]; return typeof v === 'number' ? v : (parseFloat(v) || 0); }
    if (ref in xong) return xong[ref];
    if (dang.has(ref)) return 0;
    dang.add(ref);
    const t = tay(ref); let v;
    if (t !== undefined) { v = +t || 0; laTay[ref] = 1; } else v = tinh(ct[ref], ref.split('!')[0]) + (them[ref] || 0);
    xong[ref] = v; const [s, r] = ref.split('!'); o[s][r] = v; dang.delete(ref); return v;
  };
  function tinh(bt, trang) {
    const tk = bt.match(/'[^']+'!|\$?[A-Z]{1,3}\$?\d+|\d+(?:\.\d+)?|SUM|[()+\-*/,:]/g) || []; let i = 0;
    const ref1 = () => { let s = trang; if (/!$/.test(tk[i])) { s = TEN_TRANG[tk[i].slice(1, -2)]; i++; } return s + '!' + tk[i++].replace(/\$/g, ''); };
    const nhanTu = () => {
      const t = tk[i];
      if (t === '(') { i++; const v = tong(); i++; return v; }
      if (t === '-') { i++; return -nhanTu(); }
      if (t === '+') { i++; return nhanTu(); }
      if (t === 'SUM') {
        i += 2; let v = 0;
        while (tk[i] !== ')') {
          if (tk[i] === ',') { i++; continue; }
          const a = ref1(); if (tk[i] === ':') { i++; const b = ref1(), [s, x] = a.split('!'), y = b.split('!')[1], p = x.match(/([A-Z]+)(\d+)/), q = y.match(/([A-Z]+)(\d+)/); for (let r = +p[2]; r <= +q[2]; r++) for (let c = cotSo(p[1]); c <= cotSo(q[1]); c++) v += lay(s + '!' + cotChu(c) + r); } else v += lay(a);
        }
        i++; return v;
      }
      if (/^\d/.test(t)) { i++; return +t; }
      return lay(ref1());
    };
    const tich = () => { let v = nhanTu(); while (tk[i] === '*' || tk[i] === '/') { const p = tk[i++], w = nhanTu(); v = p === '*' ? v * w : (w ? v / w : 0); } return v; };
    const tong = () => { let v = tich(); while (tk[i] === '+' || tk[i] === '-') { const p = tk[i++], w = tich(); v = p === '+' ? v + w : v - w; } return v; };
    return tong();
  }
  for (const ref in ct) lay(ref);
  return { tay: laTay };
}
/* Chữ thay đổi theo kỳ trên biểu */
function chuTheoKy(S, ky, ngayLap) {
  const cd = S.cd, { tu, den } = khoangKy(ky, cd.ngayChot), [y, m, d] = (ngayLap || homNay()).split('-').map(Number), t = (o) => giaTriTay(S, ky, o);
  const tinh = cd.tinh.replace(/^Thành phố /, 'TP.').toUpperCase(), ngan = cd.tinh.replace(/^Thành phố Hồ Chí Minh$/, 'Tp.HCM').replace(/^Tỉnh /, '');
  const daDe = `CÔNG AN ${tinh}\nCÔNG AN PHƯỜNG ${cd.phuong.toUpperCase()}\nSố:        /BC-CAP`;
  const kv = khoangKy(ky, cd.ngayChot), nn = s => { const [a, b, c] = s.split('-'); return `${c} / ${b} / ${a}`; };
  return {
    CT12: { A1: daDe, F1: `THỐNG KÊ TÌNH HÌNH, KẾT QUẢ ĐĂNG KÝ, QUẢN LÝ CƯ TRÚ\n(Từ ngày ${hienNgay(tu)} đến ngày ${hienNgay(den)})`, S1: cd.mauCT12,
      A95: `${ngan}, ngày ${d} tháng ${m} năm ${y}\nCÁN BỘ THỐNG KÊ\n(Ký, ghi rõ họ tên)\n(Chữ ký số của cán bộ thống kê)${cd.canBo ? '\n\n\n' + cd.canBo : ''}`,
      O95: `${ngan}, ngày ${d} tháng ${m} năm ${y}\nTHỦ TRƯỞNG CƠ QUAN\n(Ký, ghi rõ họ tên và đóng dấu)\n(Chữ ký số của Thủ trưởng cơ quan)${cd.lanhDao ? '\n\n\n' + cd.lanhDao : ''}` },
    KV8: { A1: daDe, A2: `BÁO CÁO TÌNH HÌNH, KẾT QUẢ\n CÔNG TÁC CỦA CẢNH SÁT KHU VỰC\n(Từ ngày ${nn(kv.tu)} đến ngày ${nn(kv.den)})`,
      A4: t('KV8!A4') || 'Tình hình ANCT:                         ; tình hình TTXH:                         .', A6: t('KV8!A6') || keThua(S, ky, 'KV8!A6') || '', A116: t('KV8!A116') || keThua(S, ky, 'KV8!A116') || '',
      Y119: `${cd.phuong}, ngày ${d} tháng ${m} năm ${y}` },
    CV777: { A2: `CÔNG AN PHƯỜNG ${cd.phuong.toUpperCase()}`, A5: `Hộ khẩu, nhân khẩu đang thực tế cư trú tính đến ${hienNgay(den)}`, Y16: `${cd.phuong}, ngày ${d} tháng ${m} năm ${y}`, B12: cd.tenNgan },
  };
}
function chotKy(S, ky, mau) {
  const c = kyDaChot(S);
  if (c && ky !== dichKy(c, 1)) throw new Error(`Phải chốt lần lượt: kỳ tiếp theo là ${tenKy(dichKy(c, 1))}`);
  const s = soLieuBieu(S, ky, mau), luc = ++S.t;
  // Sửa chữa trước lần chốt đầu tiên thuộc số liệu gốc nên không gắn kỳ; từ đây về sau mới gắn
  S.k[ky] = { chot: luc, so: s.o, u: luc };
}
function moKy(S, ky) {
  const c = kyDaChot(S); if (c !== ky) throw new Error(`Chỉ mở lại được kỳ chốt gần nhất (${tenKy(c)})`);
  S.k[ky] = { u: ++S.t };
}

/* ───────── Kiểm tra dữ liệu ───────── */
const LOI = {
  hetHan: ['Tạm trú đã hết hạn', 'Gia hạn hoặc xóa tạm trú cho đúng thực tế', 1],
  sapHan: ['Tạm trú sắp hết hạn', 'Nhắc người dân làm thủ tục gia hạn trước ít nhất 15 ngày', 1],
  tvHet: ['Tạm vắng đã quá ngày hẹn về', 'Xác minh và kết thúc tạm vắng nếu đã về', 1],
  ngoaiKP: ['Địa chỉ không thuộc khu phố', 'Ở đường khác hoặc trước ranh. Bỏ ra thì không còn tính vào số liệu, vẫn đưa lại được', 1],
  trongKP: ['Thuộc khu phố nhưng đang để ngoài', 'Số nhà nằm trong ranh khu phố. Đưa lại thì được tính vào số liệu', 1],
  trungCC: ['Trùng số định danh', 'Hai dòng cùng một số: xóa dòng thừa hoặc sửa số sai', 1],
  saiCC: ['Số định danh không khớp', 'Số không đủ 12 chữ số, hoặc không khớp giới tính, năm sinh', 1],
  thieuCC: ['Chưa có số định danh', 'Bổ sung số định danh cá nhân', 0],
  trungTen: ['Trùng họ tên và ngày sinh', 'Có thể là một người bị nhập hai lần', 1],
  thieuNS: ['Thiếu ngày sinh', 'Không tính được độ tuổi', 1],
  thieuGT: ['Thiếu giới tính', 'Không tính được cột nhân khẩu nữ', 1],
  khongChu: ['Hộ chưa có chủ hộ', 'Chọn chủ hộ trong số thành viên', 1],
  nhieuChu: ['Hộ có nhiều chủ hộ', 'Chỉ giữ một chủ hộ', 1],
  thieuQH: ['Chưa ghi quan hệ với chủ hộ', 'Bổ sung khi rà soát tại hộ', 0],
  thieuNguon: ['Tạm trú chưa rõ nơi thường trú', 'Chưa phân được ngoài tỉnh, ngoài xã hay trong xã nên không vào báo cáo', 1],
  lechPV: ['Phạm vi không khớp địa chỉ', 'Địa chỉ ghi một nơi nhưng phân loại một nơi khác', 1],
  quaDai: ['Thời hạn tạm trú quá 2 năm', 'Luật Cư trú cho phép tối đa 2 năm mỗi lần', 0],
  tuoiCao: ['Trên 100 tuổi', 'Xác minh còn sống hay đã mất', 0],
  chuaRo: ['Số nhà chưa thấy trên bản đồ khu phố', 'Số cũ, ghi nhầm hoặc nhà sát ranh. Xem tại chỗ, đúng thì bấm xác nhận, sai thì bỏ ra', 0],
  raDiaChi: ['Địa chỉ cần rà soát khu phố', 'File gốc ghi chú địa chỉ này trùng danh sách khu phố khác quản lý', 0],
};
function loiSoDinhDanh(p) {
  const c = p.cc; if (!c) return '';
  if (!/^\d{12}$/.test(c)) return /^\d{9}$/.test(c) ? 'số CMND cũ 9 chữ số' : 'không đủ 12 chữ số';
  const g = +c[3], nam = p.ns ? +p.ns.slice(0, 4) : 0;
  if (p.gt && (g % 2 === 1) !== (p.gt === 'Nữ')) return 'chữ số thứ 4 không khớp giới tính';
  if (nam) { if (Math.floor(g / 2) !== Math.floor(nam / 100) - 19) return 'chữ số thứ 4 không khớp thế kỷ sinh'; if (c.slice(4, 6) !== String(nam).slice(2)) return `số ghi năm sinh ${c.slice(4, 6)}, hồ sơ ghi ${nam}`; }
  return '';
}
function kiemTra(S, ngay) {
  /* Nhà có trên bản đồ và số khu phố ghi trong hồ sơ đã gộp vào khu phố này thì không cần rà soát nữa */
  const daRoKP = (p, x) => { const k = ghiKP(p); return !!bd && x === 'trong' && (!k || k === S.cd.soKP || bd.d.kpCu.includes(k)); };
  ngay = ngay || homNay();
  const cm = chiMuc(S), kq = {}; for (const k in LOI) kq[k] = [];
  const cc = new Map(), tn = new Map(), dsO = S.p.filter(p => p.tt === 'o'), bo = (o, k) => (o.bq || []).includes(k);
  const vao = (k, id, gc) => kq[k].push({ id, gc: gc || '' }), ghiNha = new Map(), coGhi = S.p.filter(ghiKP), kh = dc => khongDau(dc.split(',')[0]);
  for (const p of coGhi) { const h = cm.h.get(p.hoId); if (h) ghiNha.set(kh(h.dc), [...new Set([...(ghiNha.get(kh(h.dc)) || []), ghiKP(p)])]); }
  const soat = new Map(S.h.map(h => [h.id, xepHo(h.dc, cm.theoHo.get(h.id) || [], S.cd, ghiNha.get(kh(h.dc)))])), xep = { get: id => soat.get(id)?.kq }; Object.defineProperty(kq, 'soat', { value: soat });
  for (const p of dsO) {
    if (p.cc) { if (!cc.has(p.cc)) cc.set(p.cc, []); cc.get(p.cc).push(p); } else if (!bo(p, 'thieuCC')) vao('thieuCC', p.id);
    const k = khongDau(p.ten) + '|' + p.ns; if (p.ns) { if (!tn.has(k)) tn.set(k, []); tn.get(k).push(p); } else vao('thieuNS', p.id);
    if (!p.gt) vao('thieuGT', p.id);
    const l = loiSoDinhDanh(p); if (l && !bo(p, 'saiCC')) vao('saiCC', p.id, l);
    if (p.dien === 'TAM') {
      if (!p.nguon) vao('thieuNguon', p.id);
      if (p.han) { const c = cachNgay(ngay, p.han); if (c < 0) vao('hetHan', p.id, `hết hạn ${hienNgay(p.han)}, quá ${-c} ngày`); else if (c <= S.cd.nhacHan) vao('sapHan', p.id, `còn ${c} ngày, hạn ${hienNgay(p.han)}`); if (p.tu && p.tu.length === 10 && p.han > congThang(p.tu, 24) && !bo(p, 'quaDai')) vao('quaDai', p.id, `${hienNgay(p.tu)} đến ${hienNgay(p.han)}`); }
      if (p.nguon && p.noTT && !bo(p, 'lechPV')) { const v = phanLoaiNoiO(p.noTT, S.cd); if (v && (v === 'O' ? 'TX' : v) !== p.nguon) vao('lechPV', p.id, `ghi ${PV[p.nguon]}; địa chỉ: ${p.noTT}`); }
    }
    if (p.dien === 'TT') {
      if (!p.qh && !bo(p, 'thieuQH')) vao('thieuQH', p.id);
      if (p.vang && p.noHT && !bo(p, 'lechPV')) { const v = phanLoaiNoiO(p.noHT, S.cd, cm.h.get(p.hoId)?.dc); if (v && v !== p.vang) vao('lechPV', p.id, `ghi ${PV[p.vang]}; địa chỉ: ${p.noHT}`); }
    }
    if (p.tv?.den && p.tv.den < ngay) vao('tvHet', p.id, `hẹn về ${hienNgay(p.tv.den)}`);
    if (p.ns && tuoi(p.ns, ngay) > 100 && !bo(p, 'tuoiCao')) vao('tuoiCao', p.id, `${tuoi(p.ns, ngay)} tuổi`);
    if (xep.get(p.hoId) === 'ngoai' && !bo(p, 'ngoaiKP')) vao('ngoaiKP', p.id, soat.get(p.hoId).gc);
    if (p.rs && !bo(p, 'raDiaChi') && !daRoKP(p, xep.get(p.hoId))) vao('raDiaChi', p.id);
  }
  if (bd) { const co = new Set(dsO.map(p => p.hoId)); for (const x of S.h) if (co.has(x.id) && !xep.get(x.id) && !bo(x, 'chuaRo')) kq.chuaRo.push({ ho: x.id, gc: soat.get(x.id).gc || 'địa chỉ thiếu số nhà hoặc tên đường' }); }
  for (const p of S.p) if (p.tt === 'ngoai' && xep.get(p.hoId) === 'trong' && (boNham(p, cm.h.get(p.hoId).dc) || (!bo(p, 'trongKP') && !traNha(cm.h.get(p.hoId).dc)?.cu)) && !cc.has(p.cc) && !tn.has(khongDau(p.ten) + '|' + p.ns)) vao('trongKP', p.id, bo(p, 'trongKP') ? 'đã bỏ ra, nhưng bản đồ số cũ nhất cho thấy nhà ở trong khu phố' : p.kpKhac); // người đã được tính ở dòng khác thì thôi; chỉ trùng số cũ thì chưa đủ chắc
  for (const a of cc.values()) if (a.length > 1) for (const p of a) if (!bo(p, 'trungCC')) vao('trungCC', p.id, `cùng số với ${a.filter(x => x !== p).map(x => x.ten).join(', ')}`);
  for (const a of tn.values()) if (a.length > 1 && !(a.every(p => p.cc) && new Set(a.map(p => p.cc)).size === 1)) for (const p of a) if (!bo(p, 'trungTen')) vao('trungTen', p.id, `cùng tên, ngày sinh với người ở ${a.filter(x => x !== p).map(x => cm.h.get(x.hoId)?.dc || '?').join('; ')}`);
  for (const h of S.h) {
    const a = (cm.theoHo.get(h.id) || []).filter(p => p.tt === 'o'); if (!a.length || a[0].dien !== 'TT') continue;
    const c = a.filter(p => p.qh === 'Chủ hộ').length;
    if (!c) kq.khongChu.push({ ho: h.id, gc: `${a.length} nhân khẩu` }); if (c > 1) kq.nhieuChu.push({ ho: h.id, gc: `${c} chủ hộ` });
  }
  return kq;
}

/* ───────── Cơ sở kinh doanh ─────────
   S.cs: cơ sở { id, u, ten, dc, nganh, hinhThuc, tt: 'tam' | 'nghi' (trống là đang hoạt động), tu, chu, cc, sdt, ql, sdtQL, so, nguoi, dk: true nếu ngành nghề có điều kiện về an ninh, trật tự, gc }
   S.hc: hồ sơ của cơ sở { id, u, cs, loai, ten, so, ngay, han, noi, nd, kn: true nếu không nhắc hạn nữa, tep: [{ id, ten, kieu, co }] }
   Nội dung tệp đính kèm không nằm trong S mà cất riêng trong kho trên máy (KHO.catTep), để mỗi lần lưu danh sách không phải ghi lại hết ảnh. */
const LOAI_HC = ['Giấy chứng nhận đăng ký kinh doanh', 'Giấy chứng nhận đủ điều kiện về an ninh, trật tự', 'Hồ sơ phòng cháy, chữa cháy', 'Bản cam kết', 'Biên bản kiểm tra', 'Xử phạt vi phạm', 'Hợp đồng thuê mặt bằng', 'Danh sách người làm việc', 'Giấy tờ của chủ cơ sở', 'Khác'];
const HC_THAY = new Set([0, 1, 3, 6, 7].map(i => LOAI_HC[i])); // loại mà bản mới thay bản cũ, chỉ nhắc hạn của bản mới nhất
const TT_CS = { hd: 'Đang hoạt động', tam: 'Tạm ngưng', nghi: 'Đã nghỉ' };
/* Thêm hoặc sửa một mục trong S.cs, S.hc; ô để trống thì bỏ hẳn */
function luuMuc(S, k, id, dat) {
  const a = S[k] || (S[k] = []); let o = id && a.find(x => x.id === id); S.t = Math.max(Date.now(), (S.t || 0) + 1); if (!o) { o = { id: maMoi({ cs: 'c', vc: 'v' }[k] || 's') }; a.push(o); }
  for (const f in dat) if (dat[f] === '' || dat[f] == null || dat[f] === false || (Array.isArray(dat[f]) && !dat[f].length)) delete o[f]; else o[f] = dat[f];
  o.u = S.t; return o;
}
/* Xóa một cơ sở (kèm mọi hồ sơ), một hồ sơ hoặc một việc trong sổ. Trả về hàm hoàn tác */
function xoaMuc(S, k, id) {
  const bo = { cs: (S.cs || []).filter(x => k === 'cs' && x.id === id), hc: (S.hc || []).filter(x => k === 'cs' ? x.cs === id : k === 'hc' && x.id === id), vc: (S.vc || []).filter(x => k === 'vc' && x.id === id) }; S.t = Math.max(Date.now(), (S.t || 0) + 1);
  for (const j of ['cs', 'hc', 'vc']) { const m = new Set(bo[j].map(x => x.id)); S[j] = (S[j] || []).filter(x => !m.has(x.id)); for (const i of m) S.x[i] = S.t; }
  return () => { S.t = Math.max(Date.now(), S.t + 1); for (const j of ['cs', 'hc', 'vc']) for (const x of bo[j]) { delete S.x[x.id]; x.u = S.t; S[j].push(x); } };
}
/* Hồ sơ hết hạn hoặc sắp hết hạn của cơ sở chưa nghỉ: [{ id, cs, con: số ngày còn lại }] */
function hanCS(S, nay) {
  const co = new Set((S.cs || []).filter(c => c.tt !== 'nghi').map(c => c.id)), m = new Map(), luc = x => x.ngay || x.han || '';
  for (const x of S.hc || []) { if (!co.has(x.cs)) continue; const k = HC_THAY.has(x.loai) ? x.cs + '|' + x.loai : x.id, c = m.get(k); if (!c || luc(x) >= luc(c)) m.set(k, x); }
  return [...m.values()].filter(x => x.han && !x.kn).map(x => ({ id: x.id, cs: x.cs, con: cachNgay(nay, x.han) })).filter(x => x.con <= S.cd.nhacHan).sort((a, b) => a.con - b.con);
}
/* Mã các tệp đính kèm đang dùng */
const tepDung = S => new Set((S.hc || []).flatMap(x => (x.tep || []).map(t => t.id)));

/* ───────── Sổ công việc ─────────
   S.vc: { id, u, loai, ngay, ky: kỳ được tính vào, kyR: kỳ kết thúc (khách đi, vụ việc giải quyết xong, tổ chức ngừng), gc, …ô riêng của từng loại }
   tr: các ô của loại đó [tên, nhãn, kiểu, danh sách chọn hoặc số ghi sẵn]. Kiểu: s số nguyên bắt buộc, s0 số nguyên, l0 số lẻ, d ngày bắt buộc, d0 ngày, c chọn, b đánh dấu, t chữ.
   o: việc này cộng vào ô nào của biểu; ket: ô ghi ngày kết thúc; dung: danh sách đang có, không phải việc phát sinh trong kỳ. */
const NOI_LT = { HGD: 'Hộ gia đình', CB: 'Cơ sở chữa bệnh', DL: 'Cơ sở lưu trú du lịch', KH: 'Nơi lưu trú khác' }, COT_LT = { HGD: 'I', CB: 'J', DL: 'K', KH: 'L' };
const LINH_VUC = { tt: 'Trật tự xã hội', ct: 'An ninh chính trị' };
const PL_MT = { Q22: 'Sinh hoạt', T22: 'Đất đai', W22: 'Kinh tế: tín dụng đen', Y22: 'Kinh tế: phường, hụi', AA22: 'Kinh tế khác', AC22: 'Tình ái', AE22: 'Tranh chấp nuôi dưỡng, chăm sóc', AH22: 'Chế độ, chính sách', AK22: 'Dân tộc, tôn giáo', A27: 'Băng, nhóm', D27: 'Giáo dục', G27: 'Y tế', J27: 'Giao thông', M27: 'Môi trường', P27: 'Khác' };
const BP_MT = { W27: 'Xử lý hình sự', Y27: 'Xử lý hành chính', AA27: 'Hòa giải', AC27: 'Biện pháp khác' }, KQ_MT = { chua: 'Chưa giải quyết', dang: 'Đang giải quyết', od: 'Đã giải quyết, ổn định', cod: 'Đã giải quyết, chưa ổn định' };
const LUC_LUONG = { 110: 'Lực lượng tham gia bảo vệ an ninh, trật tự ở cơ sở', 111: 'Tổ tự quản', 112: 'Tổ hòa giải', 113: 'Liên gia tự quản', 114: 'Tổ chức khác' };
const THU_HOI = { A: 'Súng các loại (khẩu)', D: 'Đạn các loại (viên)', G: 'Lựu đạn, bom, mìn, đầu đạn (quả)', L: 'Thuốc nổ (kg)', O: 'Kíp nổ (chiếc)', R: 'Dây cháy chậm (m)', U: 'Tiền chất thuốc nổ (kg)', Y: 'Công cụ hỗ trợ (chiếc)', AC: 'Vũ khí thô sơ (chiếc)', AF: 'Linh kiện lắp ráp vũ khí, công cụ hỗ trợ (chiếc)', AJ: 'Pháo (kg)' };
const DAY = { D93: 'Cơ quan đăng ký cư trú chuyển đến', F93: 'Cảnh sát khu vực, lực lượng khác chuyển đến', H93: 'Cơ quan, tổ chức, cá nhân cung cấp', L93: 'Tra cứu để đăng ký, quản lý cư trú', N93: 'Tra cứu theo yêu cầu nghiệp vụ' };
const doc93 = Object.keys(DAY), kiemTraCS = [['luot', 'Số lượt kiểm tra', 's', 1], ['vp', 'Số vụ vi phạm', 's0'], ['hs', 'Đã xử lý hình sự', 's0'], ['hc', 'Đã xử lý hành chính', 's0'], ['kh', 'Đã xử lý cách khác', 's0'], ['cx', 'Chưa xử lý', 's0']];
const oKT = (d, c) => x => ['luot', 'vp', 'hs', 'hc', 'kh', 'cx'].map((k, i) => [`KV8!${c[i]}${d}`, x[k]]), soVP = x => (x.hs || 0) + (x.hc || 0) + (x.kh || 0) + (x.cx || 0) > (x.vp || 0) && 'Số vụ đã xử lý và chưa xử lý cộng lại nhiều hơn số vụ vi phạm';
const VIEC = {
  LT: { ten: 'Thông báo lưu trú', bh: '🛏️', nhom: 'Cư trú', mo: 'Khách ở lại qua đêm, người ở nhờ ngắn ngày', nhanNgay: 'Đến từ ngày', ket: 'den', tr: [['den', 'Ở đến ngày', 'd'], ['noi', 'Nơi lưu trú', 'c', NOI_LT, 1], ['ng', 'Số người', 's', 1]], o: x => x.noi === 'CB' ? [] : [[`CT12!${{ HGD: 'B', DL: 'D', KH: 'E' }[x.noi]}76`, x.ng]] },
  KT: { ten: 'Kiểm tra cư trú', bh: '🏠', nhom: 'Cư trú', mo: 'Kiểm tra hộ gia đình, nhà trọ, khách sạn', tr: [['noi', 'Nơi kiểm tra', 'c', NOI_LT, 1], ['luot', 'Số lượt kiểm tra', 's', 1], ['nk', 'Số nhân khẩu đã kiểm tra', 's0']], o: x => [[`CT12!${{ HGD: 'B', CB: 'D', DL: 'F', KH: 'H' }[x.noi]}85`, x.luot], ['KV8!AB40', x.luot], ['KV8!AE40', x.nk]] },
  VP: { ten: 'Xử lý vi phạm về cư trú', bh: '⚖️', nhom: 'Cư trú', mo: 'Cảnh cáo, phạt tiền, hủy đăng ký', tr: [['ht', 'Hình thức xử lý', 'c', { L85: 'Cảnh cáo', M85: 'Phạt tiền', P85: 'Hủy đăng ký thường trú', Q85: 'Hủy đăng ký tạm trú' }], ['sl', 'Số trường hợp', 's', 1]], o: x => [['CT12!' + x.ht, x.sl]] },
  XN: { ten: 'Xác nhận thông tin cư trú', bh: '📄', nhom: 'Cư trú', mo: 'Giấy xác nhận đã cấp cho người dân', tr: [['ng', 'Cấp cho người', 'c', { N76: 'Thường trú trên địa bàn', O76: 'Thường trú ở địa bàn khác' }, 1], ['sl', 'Số giấy xác nhận', 's', 1]], o: x => [['CT12!' + x.ng, x.sl]] },
  KN: { ten: 'Khiếu nại, tố cáo về cư trú', bh: '📨', nhom: 'Cư trú', mo: 'Số đơn nhận và số đơn đã giải quyết', tr: [['lo', 'Loại đơn', 'c', { kn: 'Khiếu nại', tc: 'Tố cáo' }, 1], ['nhan', 'Số đơn nhận', 's0'], ['gq', 'Số đơn đã giải quyết', 's0']], o: x => [['CT12!' + (x.lo === 'kn' ? 'R85' : 'T85'), x.nhan], ['CT12!' + (x.lo === 'kn' ? 'S85' : 'U85'), x.gq]] },
  TT: { ten: 'Hồ sơ tàng thư cư trú', bh: '🗄️', nhom: 'Cư trú', mo: 'Hồ sơ đã cập nhật, đã tra cứu', tr: doc93.map(k => [k, DAY[k], 's0']), o: x => doc93.map(k => ['CT12!' + k, x[k]]) },
  TS: { ten: 'Tủ, máy tính, nơi lưu hồ sơ', bh: '🗃️', nhom: 'Cư trú', dung: 1, mo: 'Số đang có. Khai một lần, khi thay đổi thì sửa lại', nhanNgay: 'Tính từ ngày', tr: [['A93', 'Tổng số hồ sơ cư trú đã lập', 's0'], ['P93', 'Số tủ, giá hồ sơ', 's0'], ['Q93', 'Đề xuất thêm tủ, giá', 's0'], ['R93', 'Số máy vi tính', 's0'], ['S93', 'Đề xuất thêm máy vi tính', 's0'], ['T93', 'Diện tích nơi lưu trữ (m²)', 'l0'], ['U93', 'Đề xuất mở rộng (m²)', 'l0']], o: x => ['A', 'P', 'Q', 'R', 'S', 'T', 'U'].map(k => [`CT12!${k}93`, x[k + '93']]) },
  TIN: { ten: 'Tin nắm được', bh: '📡', nhom: 'An ninh, trật tự', mo: 'Tin về an ninh, trật tự và số tin có giá trị', tr: [['lv', 'Lĩnh vực', 'c', LINH_VUC, 1], ['sl', 'Số tin nắm được', 's', 1], ['gt', 'Trong đó, tin có giá trị', 's0']], kiem: x => (x.gt || 0) > x.sl && 'Số tin có giá trị nhiều hơn số tin nắm được', o: x => x.lv === 'ct' ? [['KV8!H14', x.sl], ['KV8!N14', x.gt]] : [['KV8!K14', x.sl], ['KV8!P14', x.gt]] },
  VV: { ten: 'Vụ việc xảy ra', bh: '🚨', nhom: 'An ninh, trật tự', mo: 'Vụ việc trên địa bàn, ghi thêm ngày khi giải quyết xong', nhanNgay: 'Ngày xảy ra', ket: 'gq', tr: [['lv', 'Lĩnh vực', 'c', LINH_VUC, 1], ['sl', 'Số vụ', 's', 1], ['gq', 'Ngày giải quyết xong, nếu đã xong', 'd0']], cac: ['KV8!T14', 'KV8!V14', 'KV8!AG14', 'KV8!AJ14'], o: x => [[x.lv === 'ct' ? 'KV8!T14' : 'KV8!V14', x.sl]], oR: x => [[x.lv === 'ct' ? 'KV8!AG14' : 'KV8!AJ14', x.sl]] },
  KK: { ten: 'Khiếu kiện', bh: '👥', nhom: 'An ninh, trật tự', mo: 'Số vụ và số người khiếu kiện', tr: [['vu', 'Số vụ', 's', 1], ['ng', 'Số người', 's0']], o: x => [['KV8!X14', x.vu], ['KV8!AA14', x.ng]] },
  MT: { ten: 'Mâu thuẫn trong nhân dân', bh: '🤝', nhom: 'An ninh, trật tự', mo: 'Mỗi dòng một vụ, theo dõi đến khi giải quyết xong', nhanNgay: 'Ngày phát sinh', ket: 'gq', tr: [['pl', 'Loại mâu thuẫn', 'c', PL_MT], ['ng', 'Số người liên quan', 's', 2], ['kd', 'Mâu thuẫn kéo dài', 'b'], ['kq', 'Kết quả', 'c', KQ_MT, 1], ['bp', 'Biện pháp giải quyết', 'c0', BP_MT], ['gq', 'Ngày giải quyết xong', 'd0']], kiem: x => /^c?od$/.test(x.kq) !== !!x.gq && (x.gq ? 'Đã ghi ngày giải quyết xong thì chọn kết quả "Đã giải quyết"' : 'Chưa nhập ngày giải quyết xong') },
  DT: { ten: 'Quản lý, giáo dục đối tượng', bh: '👮', nhom: 'Đối tượng', mo: 'Gọi hỏi, răn đe, lập hồ sơ, vận động đầu thú', tr: [['vl', 'Việc đã làm', 'c', 'DT'], ['sl', 'Số lượt, số người', 's', 1]], o: x => [['KV8!' + x.vl, x.sl]] },
  KC: { ten: 'Kiểm tra cơ sở kinh doanh', bh: '🔎', nhom: 'Cơ sở, vũ khí', mo: 'Phối hợp kiểm tra cơ sở có điều kiện về an ninh, trật tự', tr: kiemTraCS, kiem: soVP, o: oKT(90, ['A', 'G', 'O', 'U', 'Y', 'AG']) },
  VK: { ten: 'Đơn vị được trang bị vũ khí, công cụ hỗ trợ', bh: '🛂', nhom: 'Cơ sở, vũ khí', dung: 1, mo: 'Ngân hàng, bảo vệ cơ quan… Khai một lần', nhanNgay: 'Có từ ngày', ket: 'nghi', tr: [['ten', 'Tên cơ quan, tổ chức', 't'], ['vk', 'Số vũ khí', 's0'], ['vl', 'Số vật liệu nổ', 's0'], ['cc', 'Số công cụ hỗ trợ', 's0'], ['nghi', 'Không còn từ ngày', 'd0']], o: x => [['KV8!C99', 1], ['KV8!G99', x.vk], ['KV8!J99', x.vl], ['KV8!M99', x.cc]] },
  KV: { ten: 'Kiểm tra đơn vị được trang bị vũ khí', bh: '🔦', nhom: 'Cơ sở, vũ khí', mo: 'Phối hợp kiểm tra vũ khí, vật liệu nổ, công cụ hỗ trợ', tr: kiemTraCS, kiem: soVP, o: oKT(99, ['P', 'S', 'V', 'Y', 'AC', 'AH']) },
  TH: { ten: 'Vận động giao nộp vũ khí, pháo', bh: '🧨', nhom: 'Cơ sở, vũ khí', mo: 'Vũ khí, vật liệu nổ, công cụ hỗ trợ, pháo thu được', tr: Object.keys(THU_HOI).map(k => [k, THU_HOI[k], 'l0']), o: x => Object.keys(THU_HOI).map(k => [`KV8!${k}103`, x[k]]) },
  LL: { ten: 'Tổ, đội bảo vệ an ninh, trật tự', bh: '🛡️', nhom: 'Phong trào quần chúng', dung: 1, mo: 'Tổ bảo vệ an ninh, tổ tự quản, tổ hòa giải… Khai một lần', nhanNgay: 'Thành lập từ ngày', ket: 'nghi', tr: [['nh', 'Loại lực lượng', 'c', LUC_LUONG, 1], ['ten', 'Tên tổ, đội', 't'], ['tv', 'Số thành viên', 's'], ['xl', 'Xếp loại hoạt động', 'c0', { S: 'Khá', V: 'Trung bình', Y: 'Yếu' }], ['nghi', 'Ngừng hoạt động từ ngày', 'd0']], o: x => [[`KV8!M${x.nh}`, 1], [`KV8!P${x.nh}`, x.tv], ...(x.xl ? [[`KV8!${x.xl}${x.nh}`, x.tv]] : [])], cac: Object.keys(LUC_LUONG).flatMap(d => ['M', 'P', 'S', 'V', 'Y'].map(c => `KV8!${c}${d}`)) },
  BT: { ten: 'Thành viên bị thương, hy sinh', bh: '🎗️', nhom: 'Phong trào quần chúng', mo: 'Khi tham gia bảo vệ an ninh, trật tự', tr: [['nh', 'Loại lực lượng', 'c', LUC_LUONG, 1], ['bt', 'Số người bị thương', 's0'], ['hy', 'Số người hy sinh', 's0']], o: x => [[`KV8!AC${x.nh}`, x.bt], [`KV8!AH${x.nh}`, x.hy]] },
};
/* Mọi ô mà một loại việc cộng vào, để khi đã dùng sổ thì ô không có việc nào ghi 0 */
for (const k in VIEC) { const v = VIEC[k]; if (v.cac || !v.o) continue; let ds = [{}]; for (const [t, , , c] of v.tr) if (c && typeof c === 'object') ds = ds.flatMap(x => Object.keys(c).map(m => ({ ...x, [t]: m }))); v.cac = k === 'DT' ? [] : [...new Set(ds.flatMap(x => v.o(x).map(y => y[0])))]; }
VIEC.MT.cac = ['E22', 'H22', 'K22', 'N22', ...Object.keys(PL_MT), 'S27', 'U27', ...Object.keys(BP_MT), 'AE27', 'AG27', 'AI27', 'AK27'].map(x => 'KV8!' + x);
/* Nhãn của một ô trong mẫu, dùng cho danh sách việc với đối tượng và diện quản lý */
const O_DT = /^[A-Z]+70$/, O_DIEN = /^(?!C50$|A60$)[A-Z]+(50|54|60)$/;
const chuO = s => { s = gon(s).normalize('NFC'); return s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s; };
const dsO = (mau, re) => mau.o.filter(([s, r, , khoa]) => s === 'KV8' && !khoa && re.test(r)).map(([, r, n]) => { const a = n.filter(x => !/^(trong đó|đối tượng (đang )?quản lý.*|biện pháp áp dụng|kết quả quản lý.*)$/i.test(gon(x).normalize('NFC'))).map(chuO); return [r, a.join(': ').replace(/P\. Hợp lập HS/, 'phối hợp lập hồ sơ')]; });
const chonViec = (loai, k, mau) => { const c = VIEC[loai].tr.find(x => x[0] === k)[3]; return c === 'DT' ? Object.fromEntries(dsO(mau, O_DT)) : c; };

/* Thêm hoặc sửa một việc. Ngày đã sang kỳ chốt thì việc tính vào kỳ kế tiếp, giống biến động */
function luuViec(S, loai, id, v) {
  const L = VIEC[loai], cu = id && (S.vc || []).find(x => x.id === id), r = { loai, gc: String(v.gc || '').trim(), ngay: v.ngay || '' }; if (!L) throw new Error('Không có loại việc này'); let co = 0;
  if (!r.ngay && !L.dung) throw new Error(`Chưa nhập ${(L.nhanNgay || 'Ngày làm việc').toLowerCase()}`); if (r.ngay > homNay()) throw new Error(`${L.nhanNgay || 'Ngày làm việc'} đang ở tương lai`);
  for (const [k, nhan, kieu] of L.tr) {
    let x = v[k]; const n = nhan.replace(/,.*/, '').toLowerCase();
    if (kieu[0] === 's' || kieu[0] === 'l') {
      x = String(x ?? '').trim(); const le = kieu[0] === 'l', y = le ? x.replace(/\s/g, '').replace(',', '.') : x.replace(/[.\s]/g, ''); if (y !== '' && !(le ? /^\d+(\.\d+)?$/ : /^\d{1,7}$/).test(y)) throw new Error(`Ô ${n} chỉ nhập chữ số`);
      x = y === '' ? '' : +y; if (kieu === 's' && !x) throw new Error(`Chưa nhập ${n}`); if (x) co = 1; else x = '';
    } else if (kieu === 'b') x = !!x; else { x = gon(x); if (!x && (kieu === 'c' || kieu === 'd' || kieu === 't')) throw new Error(`Chưa ${kieu === 'c' ? 'chọn' : 'nhập'} ${n}`); }
    r[k] = x;
  }
  if (!co && !L.dung) throw new Error('Chưa nhập số nào'); const sai = L.kiem && L.kiem(r); if (sai) throw new Error(sai);
  const ket = L.ket && r[L.ket]; if (ket && r.ngay && ket < r.ngay) throw new Error(`Ngày ở ô "${L.tr.find(x => x[0] === L.ket)[1]}" đang trước ngày đầu`); if (ket && loai !== 'LT' && ket > homNay()) throw new Error(`Ngày ở ô "${L.tr.find(x => x[0] === L.ket)[1]}" đang ở tương lai`);
  r.ky = cu && cu.ngay === (r.ngay || undefined) ? cu.ky : r.ngay ? kyMo(S, r.ngay) : ''; r.kyR = !ket ? '' : cu && cu[L.ket] === ket && cu.kyR ? cu.kyR : kyMo(S, ket); if (r.kyR && r.kyR < r.ky) r.kyR = r.ky;
  return luuMuc(S, 'vc', id, r);
}
/* Việc có mặt trong kỳ: phát sinh trong kỳ, hoặc kỳ trước chuyển sang mà chưa xong */
const viecTrongKy = (x, ky) => VIEC[x.loai] && (VIEC[x.loai].dung ? (x.ky || '') <= ky && (!x.kyR || x.kyR > ky) : VIEC[x.loai].ket ? x.ky <= ky && (!x.kyR || x.kyR >= ky) : x.ky === ky);

/* Đối tượng đang quản lý: người có chọn diện theo biểu KV8 trong hồ sơ (hs.dienKV8 là các ô của biểu) */
const dienDT = p => p.hs && p.hs.tinhTrangDacBiet && p.hs.tinhTrangDacBiet !== 'Không' && Array.isArray(p.hs.dienKV8) ? p.hs.dienKV8 : [];
function kyDT(S, p) { // [kỳ vào diện, '' nếu đã có từ trước; kỳ ra khỏi diện]
  const x = p.hs, k = s => { const d = docNgay(s); return d && d.length === 10 ? kyCua(d, S.cd.ngayChot) : ''; };
  return [k(x.ngayBatDauQuanLy), k(x.ngayDuaRaKhoiDienQuanLy) || (x.tinhTrangQuanLyHienTai === 'Đã kết thúc' || /đã kết thúc/i.test(x.tinhTrangDacBiet) ? '0' : '9')];
}
function conO(S, ky, ds) { const m = new Map(ds.map(p => [p.id, layBC(p)])); for (const e of [...S.e].sort((a, b) => b.t - a.t)) if (e.ky && e.ky > ky) quayLui(m, e); return id => m.get(id)?.tt === 'o'; }
const laTienAn = p => /^Tiền (án|sự)$/.test(p.hs.tinhTrangDacBiet) || +p.hs.soTienAn > 0 || +p.hs.soTienSu > 0;
function soDT(S, ky) {
  const ds = S.p.filter(p => dienDT(p).length), don = {}, o = {}, ai = {}; if (!ds.length) return { don, o, ai };
  const truoc = conO(S, dichKy(ky, -1), ds), nay = conO(S, ky, ds), cot = { R: d => d.some(x => !/60$/.test(x)), S: d => d.some(x => /60$/.test(x)), T: (d, p) => laTienAn(p) };
  for (const p of ds) {
    const d = dienDT(p), [vao, ra] = kyDT(S, p), a = vao < ky && ra >= ky && truoc(p.id), b = vao <= ky && ra > ky && nay(p.id);
    for (const c in cot) if (cot[c](d, p)) { const x = don[c] || (don[c] = { truoc: 0, nay: 0, giam: 0 }); x.truoc += a; x.nay += b; x.giam += (a && !b) || (vao === ky && ra === ky); }
    if (b) for (const x of d) { o['KV8!' + x] = (o['KV8!' + x] || 0) + 1; (ai[x] = ai[x] || []).push(p.id); }
  }
  if (don.R) o['KV8!C50'] = don.R.nay; if (don.S) o['KV8!A60'] = don.S.nay;
  return { don, o, ai };
}
/* Các cột cộng dồn của CT12 có nguồn từ sổ: lưu trú (I đến L), đối tượng quản lý (R, S, T) */
function soDon(S, ky) {
  const { don } = soDT(S, ky), a = (S.vc || []).filter(x => x.loai === 'LT' && x.ky <= ky); if (!a.length) return don;
  for (const c of Object.values(COT_LT)) don[c] = { truoc: 0, nay: 0, giam: 0 };
  for (const x of a) { const d = don[COT_LT[x.noi]]; if (x.ky < ky && x.kyR >= ky) d.truoc += x.ng; if (x.ky <= ky && x.kyR > ky) d.nay += x.ng; if (x.ky <= ky && x.kyR === ky) d.giam += x.ng; }
  return don;
}
/* Nhóm của cơ sở có điều kiện về an ninh, trật tự trên biểu KV8: [ô số cơ sở, ô số người làm, tên nhóm] */
const NHOM_DK = [[/khach san|nha nghi|luu tru|nha tro|phong tro|phong cho thue|homestay/, 'G', 'Y', 'Dịch vụ lưu trú'], [/karaoke/, 'J', 'AA', 'Karaoke'], [/massage|mat xa|xoa bop|xong hoi/, 'M', 'AD', 'Massage'], [/cam do/, 'P', 'AH', 'Cầm đồ'], [/./, 'S', 'AK', 'Khác']];
const nhomDK = c => NHOM_DK.find(x => x[0].test(khongDau(c.nganh) || 'khac'));
/* Số liệu lấy từ sổ công việc, hồ sơ đối tượng và danh sách cơ sở kinh doanh. Chỉ có ô của những phần đã dùng đến;
   mỗi loại việc tính từ kỳ đầu tiên có ghi, các kỳ trước đó vẫn theo số gõ tay */
function soTuSo(S, ky, mau) {
  const o = {}, vc = S.vc || [], loai = new Set(vc.filter(x => (x.ky || '') <= ky).map(x => x.loai)), cong = (r, n) => { if (n) o[r] = Math.round(((o[r] || 0) + n) * 1000) / 1000; }, khong = a => { for (const r of a) o[r] = o[r] || 0; };
  for (const x of vc) {
    const v = VIEC[x.loai]; if (!v) continue;
    if (x.loai === 'MT') {
      if (!viecTrongKy(x, ky)) continue; const K = (r, n) => cong('KV8!' + r, n); K(x.ky < ky ? 'E22' : 'K22', 1); K(x.ky < ky ? 'H22' : 'N22', x.ng); K(x.pl, 1); if (x.kd) { K('S27', 1); K('U27', x.ng); } if (x.bp) K(x.bp, 1);
      K(x.kyR === ky ? (x.kq === 'od' ? 'AE27' : 'AG27') : x.kq === 'chua' ? 'AK27' : 'AI27', 1); continue;
    }
    if (v.dung ? viecTrongKy(x, ky) : x.ky === ky) for (const [r, n] of v.o(x)) cong(r, n);
    if (v.oR && x.kyR === ky) for (const [r, n] of v.oR(x)) cong(r, n);
  }
  for (const l of loai) if (VIEC[l]) khong(l === 'DT' ? dsO(mau, O_DT).map(x => 'KV8!' + x[0]) : VIEC[l].cac);
  const dt = soDT(S, ky), dk = (S.cs || []).filter(c => c.dk), { den } = khoangKy(ky, S.cd.ngayChot);
  Object.assign(o, dt.o); for (const [r] of dsO(mau, O_DIEN)) if (/60$/.test(r) ? dt.don.S : dt.don.R) khong(['KV8!' + r]);
  if (dk.length) { khong(NHOM_DK.flatMap(x => [`KV8!${x[1]}85`, `KV8!${x[2]}85`])); for (const c of dk) if (c.tt !== 'nghi' && !(c.tu > den)) { const x = nhomDK(c); cong(`KV8!${x[1]}85`, 1); cong(`KV8!${x[2]}85`, +c.nguoi || 0); } }
  return { o, don: soDon(S, ky), ai: dt.ai };
}
/* Loại việc chưa có số nào trong kỳ (chưa ghi sổ, cũng chưa gõ tay) nên báo cáo đang ghi 0 */
function viecThieu(S, ky, b) { return Object.keys(VIEC).filter(l => { const v = VIEC[l]; if ((S.vc || []).some(x => x.loai === l && viecTrongKy(x, ky))) return false; return !v.cac.some(r => ['tay', 'ke'].includes(b.nguon[r])) && !(l === 'DT' && Object.keys(b.nguon).some(r => /^KV8![A-Z]+70$/.test(r) && b.nguon[r] === 'tay')); }); }
/* Câu nháp cho phần chữ của KV8, lấy từ số đã ghi. Người dùng đọc lại rồi sửa */
function soanChu(S, b) {
  const v = r => { const [s, c] = r.split('!'); return b.o[s][c] || 0; }, K = r => v('KV8!' + r), ve = (vu, tin) => [vu && `${vu} vụ việc`, tin && `${tin} tin`].filter(Boolean).join(' và ') || 'không ghi nhận vụ việc', ds = [], co = (d, t) => { if (d) ds.push('- ' + t); };
  co(b.bc.bienDong.some(e => LOAI[e.loai].nhom), 'Cập nhật biến động hộ khẩu, nhân khẩu, tạm trú, tạm vắng.'); co(v('CT12!A85') || K('AB40'), 'Kiểm tra cư trú.'); co(v('CT12!A76'), 'Tiếp nhận thông báo lưu trú.'); co(v('CT12!M76'), 'Xác nhận thông tin về cư trú.'); co(v('CT12!J85'), 'Xử lý vi phạm về cư trú.');
  co(K('E14'), 'Nắm tình hình, thu thập tin về an ninh, trật tự.'); co(K('AD14'), 'Giải quyết vụ việc xảy ra trên địa bàn.'); co(K('E22') + K('K22'), 'Tham gia giải quyết mâu thuẫn trong nội bộ nhân dân.'); co(dsO({ o: b.mauO }, O_DT).some(([r]) => K(r)), 'Quản lý, gọi hỏi, giáo dục đối tượng.'); co(K('A90'), 'Phối hợp kiểm tra cơ sở kinh doanh có điều kiện về an ninh, trật tự.'); co(K('P99'), 'Phối hợp kiểm tra đơn vị được trang bị vũ khí, công cụ hỗ trợ.'); co(Object.keys(THU_HOI).some(k => K(k + '103')), 'Vận động giao nộp vũ khí, vật liệu nổ, công cụ hỗ trợ và pháo.');
  return { 'KV8!A4': `Tình hình ANCT: ${ve(K('T14'), K('H14'))}; tình hình TTXH: ${ve(K('V14'), K('K14'))}.`, 'KV8!A6': ds.join('\n') };
}

/* ───────── Gộp dữ liệu hai máy ─────────
   Bản ghi sửa sau thắng; biến động của hai bên cộng lại; cái đã xóa ở một bên thì xóa hẳn. */
function gop(A, B) {
  const S = { v: 1, cd: (B.cd.u || 0) > (A.cd.u || 0) ? B.cd : A.cd, x: { ...A.x }, t: Math.max(A.t || 0, B.t || 0), goi: A.goi || B.goi };
  for (const i in B.x) S.x[i] = Math.max(S.x[i] || 0, B.x[i]);
  const kq = { them: 0, moi: 0 };
  for (const k of ['p', 'h', 'e', 'cs', 'hc', 'vc']) {
    const m = new Map((A[k] || []).map(o => [o.id, o]));
    for (const o of B[k] || []) { const c = m.get(o.id); if (!c) { m.set(o.id, o); if (!S.x[o.id]) kq.them++; } else if ((o.u || 0) > (c.u || 0)) { m.set(o.id, o); kq.moi++; } }
    S[k] = [...m.values()].filter(o => !S.x[o.id]);
  }
  { const co = new Set(S.cs.map(c => c.id)); S.hc = S.hc.filter(x => co.has(x.cs)); } // cơ sở đã xóa ở máy kia thì bỏ luôn hồ sơ
  S.k = { ...A.k }; for (const k in B.k) if (!S.k[k] || (B.k[k].u || 0) > (S.k[k].u || 0)) S.k[k] = B.k[k];
  S.tay = {}; for (const T of [A.tay, B.tay]) for (const k in T) { S.tay[k] = S.tay[k] || {}; for (const o in T[k]) if (!S.tay[k][o] || T[k][o][1] > S.tay[k][o][1]) S.tay[k][o] = T[k][o]; }
  return { S, kq };
}

/* ───────── Mã hóa: AES-256-GCM, khóa rút từ mật khẩu bằng PBKDF2-SHA256 ───────── */
const VONG = 600000, C = () => goc.crypto.subtle;
const ngauNhien = n => goc.crypto.getRandomValues(new Uint8Array(n));
function b64(u) { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function tuB64(s) { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
async function qua(u, luong) { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(luong)).arrayBuffer()); }
const nen = u => qua(u, new CompressionStream('gzip')), giai = u => qua(u, new DecompressionStream('gzip'));
async function khoaTu(mk, muoi, vong) {
  const k = await C().importKey('raw', new TextEncoder().encode(mk.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return C().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: muoi, iterations: vong || VONG }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']);
}
async function dongGoi(khoa, vat) { const iv = ngauNhien(12), ct = await C().encrypt({ name: 'AES-GCM', iv }, khoa, await nen(new TextEncoder().encode(JSON.stringify(vat)))); return { iv, ct: new Uint8Array(ct) }; }
async function moGoi(khoa, g) { return JSON.parse(new TextDecoder().decode(await giai(new Uint8Array(await C().decrypt({ name: 'AES-GCM', iv: g.iv }, khoa, g.ct))))); }
/* Khóa dữ liệu ngẫu nhiên, được bọc bằng mật khẩu: đổi mật khẩu không phải mã hóa lại toàn bộ */
async function taoKhoa(mk) { const dl = await C().generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); return { khoa: dl, boc: await bocKhoa(dl, mk) }; }
async function bocKhoa(dl, mk) { const muoi = ngauNhien(16), iv = ngauNhien(12), kk = await khoaTu(mk, muoi); return { muoi: b64(muoi), iv: b64(iv), vong: VONG, k: b64(await C().wrapKey('raw', dl, kk, { name: 'AES-GCM', iv })) }; }
async function moKhoa(boc, mk) { const kk = await khoaTu(mk, tuB64(boc.muoi), boc.vong); return C().unwrapKey('raw', tuB64(boc.k), kk, { name: 'AES-GCM', iv: tuB64(boc.iv) }, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); }
/* Mã kích hoạt: 20 ký tự từ bảng 31 ký tự không gây nhầm (khoảng 99 bit) */
const BANG_MA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function taoMa() { let s = ''; while (s.length < 20) for (const b of ngauNhien(32)) if (b < 248 && s.length < 20) s += BANG_MA[b % 31]; return s.match(/.{4}/g).join('-'); }
const chuanMa = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');

/* Người từng bị bỏ ra vì bản đồ trước chưa có số cũ nhất, nay thấy nhà ở trong khu phố */
const boNham = (p, dc) => { if (!bd || !(p.bq || []).includes('trongKP') || (p.bq || []).includes('soatLai')) return false; const { so, duong } = tachNha(dc); return !!so && bd.soatLai.has(timDuong(khongDau(duong), bd.ten) + '|' + chuanSo(so)); };
const NK = { khongDau, gon, docNgay, hienNgay, congNgay, congThang, cachNgay, homNay, duTuoi, tuoi, dichKy, kyCua, khoangKy, tenKy, phanLoaiNoiO, tachNha, xepDiaBan, duongKP, datBanDo, traNha, xepHo, tenNha, chuanSo, banDo: () => bd && bd.d, soSanhSo, soSanhNha,
  DIEN, PV, DAC, DIEM_TV, LOAI, LOI, CD_MAC_DINH, trangTrong, chiMuc, chuHo, tenChuHo, kyDaChot, kyMo, kyDinhChinh, ghi, sua, suaHo, lapBienDong, huyBienDong, demHoDoi, soNguoi,
  trangThaiCuoiKy, dem, baoCao, soLieuBieu, CONG_DON, TAY_DON, KE_THUA, giaTriTay, keThua, datTay, chuTheoKy, chotKy, moKy, TRANG, cotSo, cotChu, boMa, maHoa, docCongThuc,
  LOAI_HC, TT_CS, luuMuc, xoaMuc, hanCS, tepDung, VIEC, luuViec, viecTrongKy, viecThieu, chonViec, soTuSo, soanChu, dienDT, laTienAn, dsO, O_DIEN, nhomDK, kiemTra, loiSoDinhDanh, gop, maMoi, b64, tuB64, qua, khoaTu, dongGoi, moGoi, taoKhoa, bocKhoa, moKhoa, taoMa, chuanMa, ngauNhien, VONG };
if (typeof module !== 'undefined' && module.exports) module.exports = NK; else goc.NK = NK;
})(typeof globalThis !== 'undefined' ? globalThis : this);
