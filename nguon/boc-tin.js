/* Bóc họ tên, ngày sinh, số định danh, địa chỉ… từ mã QR căn cước hoặc từ chữ đọc được trên giấy tờ.
   Kết quả chỉ là bản nháp để người dùng xem lại, không tự ghi vào danh sách. */
(function (goc) {
'use strict';
const N = typeof require === 'function' && typeof module !== 'undefined' ? require('./loi.js') : goc.NK, { gon, khongDau, docNgay } = N;
/* Bỏ dấu mà giữ nguyên số ký tự, để tìm trên bản không dấu rồi cắt đúng chỗ ở bản gốc */
const phang = s => s.split('').map(c => { const k = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); return k.length === 1 ? k : k[0] || ' '; }).join('');
const HO = Object.fromEntries('NGUYỄN TRẦN LÊ PHẠM HUỲNH HOÀNG PHAN VŨ VÕ ĐẶNG BÙI ĐỖ HỒ NGÔ DƯƠNG LÝ ĐINH TRƯƠNG LƯƠNG TRỊNH ĐOÀN ĐÀO LÂM CHÂU HÀ THÁI TÔ LƯU QUÁCH KIỀU LA TĂNG DIỆP NGHIÊM MAI CAO TẠ PHÙNG TỐNG THẠCH TRIỆU VƯƠNG'.split(' ').map(x => [khongDau(x), x]));
const TINH = 'An Giang,Bà Rịa - Vũng Tàu,Bạc Liêu,Bắc Giang,Bắc Kạn,Bắc Ninh,Bến Tre,Bình Định,Bình Dương,Bình Phước,Bình Thuận,Cà Mau,Cần Thơ,Cao Bằng,Đà Nẵng,Đắk Lắk,Đắk Nông,Điện Biên,Đồng Nai,Đồng Tháp,Gia Lai,Hà Giang,Hà Nam,Hà Nội,Hà Tĩnh,Hải Dương,Hải Phòng,Hậu Giang,Hòa Bình,Hưng Yên,Khánh Hòa,Kiên Giang,Kon Tum,Lai Châu,Lâm Đồng,Lạng Sơn,Lào Cai,Long An,Nam Định,Nghệ An,Ninh Bình,Ninh Thuận,Phú Thọ,Phú Yên,Quảng Bình,Quảng Nam,Quảng Ngãi,Quảng Ninh,Quảng Trị,Sóc Trăng,Sơn La,Tây Ninh,Thái Bình,Thái Nguyên,Thanh Hóa,Thừa Thiên Huế,Huế,Tiền Giang,Trà Vinh,Tuyên Quang,Vĩnh Long,Vĩnh Phúc,Yên Bái,Hồ Chí Minh'.split(',');
const RE_TINH = new RegExp('(?:' + [...TINH.map(phang), 'tp hcm'].map(x => x.replace(/[.\s-]+/g, '[\\s.\\-]*')).join('|') + ')[\\s.;]*$');

/* Máy đọc chữ hay nhầm dấu ở vài chữ cố định: sửa họ, chữ lót, tên đơn vị hành chính */
function suaTen(s) {
  let t = gon(s.replace(/[^\p{L}\s'.-]/gu, ' ')).toUpperCase().replace(/^[\s.'-]+|[\s.'-]+$/g, '').split(' ').filter(Boolean); if (!t.length) return '';
  if (HO[khongDau(t[0])]) t[0] = HO[khongDau(t[0])]; t = t.map((x, i) => i && i < t.length - 1 ? ({ thi: 'THỊ', van: /^V[AĂÂẢÃ]N$/.test(x) ? 'VĂN' : x }[khongDau(x)] || x) : x); return t.join(' ');
}
/* Tên tỉnh ở cuối địa chỉ: máy hay nhầm dấu, chép lại cho đúng */
const LA = /^(ngh?|[ckgpt]h|nh|tr|qu|gi|[bcdghklmnprstvx])?[aeiouy]{1,3}(ch|nh|ng|[cmnpt])?$/; // khung một tiếng Việt đã bỏ dấu
const tiengLa = s => s.split(/[\s-]+/).some(t => t && (!LA.test(phang(t)) || (t.normalize('NFD').match(/[\u0300\u0301\u0303\u0309\u0323]/g) || []).length > 1));
const suaTinh = s => { const m = phang(s).match(/(?:^|[,\s])([a-z]+(?: -)?(?: [a-z]+){1,3})$/); if (!m) return s; for (let c = m[1]; c; c = c.replace(/^\S+\s*/, '')) { const x = TINH.find(t => phang(t) === c); if (x) return s.slice(0, s.length - c.length) + x; } return s; };
const suaDC = s => suaTinh( gon(s.replace(/[¡|[\]_~]+/g, ' ').replace(/\s*\n\s*/g, ' ').replace(/,\s*,/g, ',')).replace(/^[\s:.,;-]+|[\s:;.,-]+$/g, '').replace(/(^|[\s,])t[íiịì]nh(?=\s+\p{Lu})/gu, '$1tỉnh').replace(/(^|[\s,])T[íiịì]nh(?=\s+\p{Lu})/gu, '$1Tỉnh').replace(/(^|[\s,])T[ốôo](?=\s+\d)/g, '$1Tổ').replace(/H[ồỗốôo] Ch[íỉịi] M[iìíị]nh/gi, 'Hồ Chí Minh').replace(/Th[àáa]nh ph[ốôồo](?=\s)/g, 'Thành phố').replace(/Ph[ưu][ờởớợơ]ng(?=\s)/g, 'Phường'));
const soLan = s => s.replace(/[OoQ]/g, '0').replace(/[lI|í!‡]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8');
function timNgay(s) {
  const m = s.match(/([\dOolI|‡]{1,2})\s*[\/.\-⁄ ]\s*([\dOolI|‡]{1,2})\s*[\/.\-⁄ ]\s*([\dOolI|]{4})(?!\d)/); if (m) { const d = docNgay([m[1], m[2], m[3]].map(soLan).join('/')); if (d) return d; }
  const f = phang(s), n = f.match(/ngay\s*(\d{1,2})\s*,?\s*th\S{1,3}g\s*(\d{1,2})\s*,?\s*n\S?m\s*(\d{4})/); if (n) return docNgay(`${n[1]}/${n[2]}/${n[3]}`);
  const y = f.match(/(?:^|\D)((?:19|20)\d\d)(?:\D|$)/); return y ? y[1] : '';
}
/* Số viết trong từng ô kẻ: "0|5|6|…", "0 5 6 …" hoặc mỗi ô một dòng. Vạch kẻ hay bị đọc thành chữ l, dấu gạch nên chỉ nhận khi đếm đúng 12 chữ số */
function soTrongO(s) { const d = s.split('\n').map(gon).filter(Boolean), o = []; for (const x of d) { if (/^\d$/.test(x)) o.push(x); else break; } if (o.length === 12) return o.join(''); const h = (d[0] || '').match(/^\D{0,4}((?:\d ){11}\d)(?!\d)/); if (h) return h[1].replace(/ /g, ''); const v = d[0] || ''; if ((v.match(/[|[\]\/\\]/g) || []).length < 5) return null; const n = v.replace(/[oOQ]/g, '0').replace(/\D/g, ''); return n.length === 12 && n[0] === '0' ? n : ''; }
const timSo = s => { const o = soTrongO(s); if (o !== null) return o; const m = soLan(s.split('\n')[0].replace(/[a-zà-ỹ]{2,}[\s\S]*$/i, '')).match(/\d[\d .]{7,18}/); return m ? m[0].replace(/\D/g, '') : ''; };

/* ── Mã QR trên thẻ căn cước: các mục cách nhau bằng dấu | . Nhận theo nội dung từng mục nên thẻ mẫu cũ, mẫu mới đều đọc được ── */
function docQR(s) {
  const a = String(s || '').split('|').map(gon); if (a.length < 5 || !/^\d{12}$|^\d{9}$/.test(a[0])) return null;
  const r = { cc: a[0] }, ng = x => /^\d{8}$/.test(x) ? (x.startsWith('0000') ? docNgay(x.slice(4)) : docNgay(`${x.slice(0, 2)}/${x.slice(2, 4)}/${x.slice(4)}`)) : /^\d{4}$/.test(x) ? x : ''; const g = a.findIndex((x, i) => i && /^(nam|nữ|nu)$/i.test(x.normalize('NFC')));
  if (/^\d{9}$/.test(a[1])) r.cm = a[1]; const it = a.findIndex((x, i) => i && /\p{L}{2}/u.test(x)); if (it < 0 || it === g) return null; r.ten = a[it].toUpperCase();
  const in_ = a.findIndex((x, i) => i > it && ng(x)); if (in_ > 0) r.ns = ng(a[in_]); if (g > 0) { r.gt = khongDau(a[g]) === 'nam' ? 'Nam' : 'Nữ'; if (a[g + 1] && /\p{L}/u.test(a[g + 1])) r.noTT = a[g + 1]; if (ng(a[g + 2] || '')) r.ngayCap = ng(a[g + 2]); }
  const them = a.slice(g + 3).filter(x => /^[\p{L}\s'.-]{4,40}$/u.test(x) && x.includes(' ')); if (g > 0 && them.length >= 2) { r.cha = them[0].toUpperCase(); r.me = them[1].toUpperCase(); }
  return r;
}

/* ── Nhãn trên giấy tờ. Nhãn dài, rõ nghĩa đứng trước ── */
const D = '(?<![a-z0-9])', DEM = 'ho[ ,.]{0,3}ch\\S{1,2}[ ,.]{0,3}(?:\\S?em)[ ,.]{0,3}(?:va )?\\S{0,2}[ ,.]{0,2}(?:ten|t\\S{1,2}n|r\\S{1,2}n)';
const NHAN = [
  ['ccKhac', 's\\S? (?:dinh danh(?: ca nhan)?|cccd|cmnd|can cuoc)(?:[ /]*cmnd)? (?:cua )?(?:chu ho|cha|me|vo|chong|nguoi \\S+)'], ['chuho', `(?:${DEM}|ho (?:va )?ten|ten) (?:cua )?chu ho`], ['qh', '(?:moi )?quan he (?:voi|voi nguoi|doi voi) (?:chu ho|nguoi duoc)?'], ['qh', '(?:moi )?quan he'],
  ['me', `(?:${DEM}|ho (?:va )?ten|ten) (?:khai sinh )?(?:nguoi )?me`], ['cha', `(?:${DEM}|ho (?:va )?ten|ten) (?:khai sinh )?(?:nguoi )?cha`], ['khac', `(?:${DEM}|ho (?:va )?ten|ten) (?:nguoi )?(?:vo|chong|con|di khai sinh|yeu cau|khai|thuong goi|goi khac)`],
  ['ten', `(?:${DEM}|ho (?:va )?ten)(?: khai sinh)?(?: nguoi (?:chet|duoc khai sinh|dang ky))?(?: ?[/¿|1i]* ?\\S{1,5} ?name)?`], ['ten', 'full name'], ['ten', '(?:ong|ba|anh|chi|ong/ba|ong \\(ba\\)|cong dan|doi tuong|nguoi duoc xac minh) ?(?=:)'],
  ['ns', '(?:ngay[ ,.]+thang[ ,.]+nam[ ,.]+sinh|ngay s\\S{1,3}h|sinh ngay|nam sinh|sinh nam)(?: ?/? ?date \\S{2} \\S{4,6})?'], ['bo', 'ngay[ ,.]+thang[ ,.]+nam[ ,.]+(?:dang ky|cap|chet|mat)|ghi bang chu'], ['gt', 'g\\S{1,2}i t\\S{1,2}nh(?: ?/? ?sex)?'],
  ['cc', '(?:s\\S? )?(?:dinh danh(?: ca nhan)?|cccd|can cuoc cong dan|can cuoc)(?: ?/ ?cmnd| ?/ ?cccd| gan chip)?(?: so)?'], ['cc', 's\\S? (?:cmnd|giay to tuy than|dd?cn)(?: ?/ ?\\S{3,5})?'], ['cc', 'cmnd(?: ?/ ?cccd)?(?: so)?'], ['cc', 's\\S{0,1} ?/? ?n[o0]\\.'],
  ['sdt', 's\\S? (?:dien thoai|dt)(?: lien he)?|dien thoai(?: lien he)?|sdt'], ['bo', 'e-?mail'], ['que', 'que quan(?: ?/? ?place \\S{2} \\S{4,7})?'], ['que', 'nguyen quan'], ['bo', 'noi (?:dang ky khai sinh|sinh|cap|chet|lam viec)'],
  ['noTT', '(?:dang ky )?(?:noi )?(?:dktt|hktt|dkhktt|thuong tru|dang ky thuong tru|dang ky ho khau thuong tru|cu tru)(?: ?/? ?place \\S{2} \\S{5,10})?(?= ?:)|noi thuong tru(?: ?/? ?place \\S{2} \\S{5,10})?|noi dang ky (?:thuong tru|hktt)|noi cu tru|residence'], ['noTam', '(?:dang ky )?tam tru (?:tai|o)|noi tam tru|noi o (?:hien nay|hien tai)|cho o (?:hien nay|hien tai)'],
  ['han', '(?:thoi han|thoi gian)(?: tam tru)?(?: den)?(?: het)?(?: ngay)?|den het ngay'], ['dt', 'dan toc'], ['tg', 'ton giao'], ['qt', 'q\\S{1,3}c t\\S{1,2}ch(?: ?/? ?n\\S{3,8}ty)?'], ['nghe', 'nghe nghiep(?:[, ]+noi lam viec)?'],
  ['bo', 'noi dung de nghi|kinh gui|co gia tri den|date of|ngay cap|dac diem nhan|qua xac minh|ket qua xac minh|noi nhan|y kien|tien an|tien su|tham gia|noi o truoc|trinh do|can cu|ly do'],
].map(([k, r]) => [k, `(?:${r.replace(/(\[[^\]]*\])| (?!\?)/g, (m, c) => c || ' ?')})`]); // máy đọc hay dính chữ: "Giớitính"
const RE_NHAN = new RegExp(D + '(?:' + NHAN.map(([, r]) => `(${r})`).join('|') + ')(?![a-z])', 'g');

function catNhan(chu) {
  const f = phang(chu), ds = []; let m; RE_NHAN.lastIndex = 0;
  while ((m = RE_NHAN.exec(f))) { const i = m.slice(1).findIndex(x => x !== undefined); if (!m[0]) { RE_NHAN.lastIndex++; continue; } ds.push({ k: NHAN[i][0], tu: m.index, den: m.index + m[0].length }); }
  return ds.map((x, i) => ({ ...x, gt: chu.slice(x.den, i + 1 < ds.length ? ds[i + 1].tu : chu.length).replace(/(?:\s\(?\d{1,2}\s*[.)]|\n\s*\d{1,2})\s*$/, '').replace(/^[\s:;.,*\-_=|]*?(?=\n|[^\s:;.,*\-_=|])/, '') }));
}
const dongDau = s => { const d = s.split('\n').map(gon).filter(x => /[\p{L}\d]/u.test(x)); return d[0] || ''; };
function diaChi(s) { const d = s.split('\n').map(gon).filter(Boolean); let r = ''; for (const x of d.slice(0, 3)) { if (r && (/^(qua |ket qua|vay |co gia tri|date of|thoi han)/.test(phang(x)) || x.includes(':') || x.split(' ').length > 11 || (/[.;]$/.test(r) && !/(tp|p|q)\.$/i.test(r)))) break; r = r ? r + (/[,-]$/.test(r) || /^(phố|chí|minh|mình|vấp|định|đồng|nội)/i.test(x) ? ' ' : /\p{Ll}$/u.test(r) && !/^(khu|phường|xã|quận|huyện|tp|tỉnh|thành)/i.test(x) ? ' ' : ', ') + x : x; if (RE_TINH.test(phang(r))) break; } r = suaDC(r.replace(/,?\s*(thời hạn|từ ngày|đến ngày)[\s\S]*$/i, '')); return /\p{L}{2}/u.test(r) && r.length > 5 ? r : ''; }
const chuCai = s => { const t = s.replace(/[;:,\d(].*$/s, ''); return suaTen(t.split(/\s{3,}|\s[-–/|]\s/)[0]); };

function docCuoc(chu, loai) { // các mục về một người; mục sau tên cha, tên mẹ thuộc về cha, mẹ
  const r = {}, phu = { cha: {}, me: {}, khac: {} }; let ai = '';
  const dat = (k, v) => { if (!v) return; const o = ai && ['ns', 'cc', 'dt', 'qt', 'gt', 'nghe', 'noTT', 'que', 'sdt', 'tg'].includes(k) ? phu[ai] : r; if (!o[k]) o[k] = v; };
  for (const { k, gt } of catNhan(chu)) {
    if (k === 'ten') { const t = chuCai(dongDau(gt)); if (t && t.includes(' ')) { if (!r.ten) { r.ten = t; ai = ''; } else if (t !== r.ten) ai = 'khac'; } } else if (k === 'cha' || k === 'me') { const t = chuCai(dongDau(gt)); if (t) { if (!r[k]) r[k] = t; ai = k; } } else if (k === 'khac') ai = 'khac'; else if (k === 'ccKhac') { const n = timSo(gt); if (n.length === 12 && !r.ccChu) r.ccChu = n; } else if (k === 'chuho') { const t = chuCai(dongDau(gt)); if (t) r.chuHo = r.chuHo || t; }
    else if (k === 'ns') dat('ns', timNgay(gt.slice(0, 60))); else if (k === 'gt') { const g = phang(gt).match(/^\W*(nam|nu|n)(?![a-z])/); if (g) dat('gt', g[1] === 'nam' ? 'Nam' : 'Nữ'); } else if (k === 'cc') { const n = timSo(gt); if (n.length === 12 || n.length === 9) dat('cc', n); else if (n.length > 7 && !ai) r.ccLoi = n; }
    else if (k === 'sdt') { const n = timSo(gt); if (/^0\d{8,10}$/.test(n)) dat('sdt', n); } else if (k === 'que' || k === 'noTT' || k === 'noTam') dat(k, diaChi(gt.replace(/^\s*(?:địa chỉ|chỗ ở|số nhà)\s*:?\s*/i, ''))); else if (k === 'han') { const n = timNgay(gt.slice(0, 60)); if (n.length === 10) dat('han', n); }
    else if (k === 'dt') { const t = gon(dongDau(gt).split(/[;,.\d(]/)[0]).split(' ').slice(0, 2).join(' '); if (/^\p{L}[\p{L} ]+$/u.test(t)) dat('dt', t); } else if (k === 'tg') { const t = gon(dongDau(gt).split(/[;,.\d(]/)[0]); if (/^\p{L}[\p{L} ]{2,20}$/u.test(t)) dat('tg', t); } else if (k === 'qt') { const t = gon(dongDau(gt).split(/[;,.\d(]/)[0]); if (/^\p{L}[\p{L} ]{2,20}$/u.test(t) && !/vie?t|nam/.test(phang(t))) dat('qt', t); }
    else if (k === 'nghe') { const t = gon(dongDau(gt).split(/[;]/)[0]); if (t.length > 2) dat('nghe', t); } else if (k === 'qh') { const t = gon(dongDau(gt).split(/[;,.\d(]/)[0]); if (/^\p{L}[\p{L} ]{1,20}$/u.test(t)) r.qh = r.qh || t; }
  }
  if (!r.noTT && loai === 'khaisinh') r.diaChiNha = phu.me.noTT || phu.cha.noTT || ''; else if (!r.noTT) { const t = phu.khac.noTT || ''; if (t) r.noTT = t; }
  return r;
}
/* Ba dòng ký tự máy đọc ở mặt sau thẻ: có số định danh, ngày sinh, giới tính, họ tên không dấu */
function docMRZ(chu) {
  const t = chu.replace(/[ «]/g, m => m === '«' ? '<<' : ''), a = t.match(/[I1]DVNM\d{9}\d(\d{12})/), b = t.match(/(\d{2})(\d{2})(\d{2})\d([MF])\d{6}/); if (!a) return null; const r = { cc: a[1] };
  if (b) { r.gt = b[4] === 'M' ? 'Nam' : 'Nữ'; r.ns = docNgay(`${b[3]}/${b[2]}/${19 + Math.floor(+a[1][3] / 2)}${b[1]}`); } const c = t.split('\n').find(x => /^[A-Z]+<<[A-Z<]+$/.test(x)); if (c) r.tenKD = gon(c.replace(/</g, ' ')); return r;
}

/* ── Văn bản trả lời xác minh của đơn vị khác ── */
const vietHoa = s => s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
function docXacMinh(chu) {
  const dong = chu.split('\n').map(gon).filter(Boolean), f = dong.map(phang), het = f.findIndex(x => /^kinh gui/.test(x)), dau = (het > 0 ? het : 12); let donVi = '', ngay = '', so = '';
  for (let i = 0; i < Math.min(dau, dong.length); i++) { const m = f[i].match(/(?:^|\s)cong an\s+(xa|phuong|thi tran|dac khu|quan|huyen|thi xa|thanh pho|tp\.?|tinh)\s+/); if (m) { let s = dong[i].slice(m.index).trim(), p = phang(s), c = p.search(/\s+(?:cong h\S+ xa|doc \S?ap|d\S? \S?ap)/); if (c > 0) s = s.slice(0, c); if (i && /viet$/.test(f[i - 1])) s = s.replace(/\s+NAM$/, ''); const k = m[1].length + 8, L = { xa: 'xã', phuong: 'phường', 'thi tran': 'thị trấn', 'dac khu': 'đặc khu', quan: 'quận', huyen: 'huyện', 'thi xa': 'thị xã', 'thanh pho': 'thành phố', tp: 'TP.', 'tp.': 'TP.', tinh: 'tỉnh' }[m[1]]; donVi = `Công an ${L} ${vietHoa(s.slice(k).trim())}`; }
    const n = f[i].match(/so\s*:?\s*(\d+\s*\/\s*[a-z0-9\-]+)/); if (n && !so) so = dong[i].slice(f[i].indexOf(n[1]), f[i].indexOf(n[1]) + n[1].length).replace(/\s/g, ''); if (!ngay && /ngay|m\S?ay/.test(f[i])) { const v = timNgay(dong[i]); if (v.length === 10) ngay = v; } }
  if (donVi) { const p = khongDau(donVi), t = chu.replace(/\s+/g, ' '), q = phang(t), hay = {}; for (let i = q.indexOf(p); i >= 0; i = q.indexOf(p, i + 1)) { const v = t.slice(i, i + p.length); if (/^Công an \p{Ll}+ \p{Lu}/u.test(v)) hay[v] = (hay[v] || 0) + 1; } const tot = Object.entries(hay).sort((a, b) => b[1] - a[1])[0]; if (tot) donVi = tot[0]; }
  let nguoi = ''; for (let i = dong.length - 1; i >= 0 && !nguoi; i--) { const m = f[i].match(/(?:dai|thuong|trung|thieu) (?:ta|uy)\s+[a-z]/); if (m) nguoi = dong[i].slice(m.index); }
  let a = f.findIndex(x => /qua (?:xac minh|kiem tra|tra cuu|ra soat)|ket qua xac minh|cung cap thong tin|noi dung xac minh/.test(x)), b = f.findIndex((x, i) => i > a && /^(?:\W*vay |vay,|noi nhan|tran trong|truong cong an|kt\.? ?truong|\S{0,3}noi nhan)/.test(x)); if (a < 0) a = -1;
  const than = a >= 0 ? dong.slice(a, b > a ? b : undefined).join(' ').replace(/(x[áa]c) m[ìíịi]nh/gi, '$1 minh') : ''; return { donVi, ngay, so, nguoi, noiDung: than };
}

const LOAI_GIAY = { qr: 'Mã QR căn cước', cancuoc: 'Thẻ căn cước', khaisinh: 'Giấy khai sinh', khaitu: 'Giấy chứng tử, báo tử', cutru: 'Giấy tờ cư trú', xacminh: 'Văn bản xác minh', khac: 'Văn bản' };
function loaiGiay(chu) { const f = khongDau(chu); return /khai tu|chung tu\b|bao tu/.test(f) && !/chung tu (?:ke toan|goc)/.test(f) ? 'khaitu' : /giay khai sinh|trich luc khai sinh|khai sinh \(ban sao/.test(f) ? 'khaisinh' : /xac minh/.test(f) && /cong an/.test(f) ? 'xacminh' : /thay doi thong tin cu tru|tam tru|thong tin ve cu tru|xac nhan thong tin/.test(f) ? 'cutru' : /can cuoc|full name|date of birth|citizen|place of|idvnm|dac diem nhan d|personal ident/.test(f) ? 'cancuoc' : 'khac'; }

/* ── Tờ khai cư trú (CT01): bảng "Những thành viên trong hộ gia đình cùng thay đổi" ── */
const RE_TV = /(?:\d{1,2} ?[.)]? ?)?(?:nh\S{1,3}g ?)?thanh ?vien ?trong ?ho ?gia ?dinh[^\n]*/, HET_TV = /y ?kien ?cua|nguoi ?k\S ?khai|chu ?thich|xac ?nhan ?cua|ngay ?\d{1,2} ?th\S{1,3}g ?\d/;
const DAU_BANG = /chu dem|va ten|n\S?m ?sinh|dinh ?danh|ca nhan|^\W*nhan(?:\W|$)|quan he|voi chu|ngay ?, ?thang|^\W*(?:tinh|gioi(?: tinh)?|ho|s?tt)\W*$/, NGAY_BANG = /[\dOolI|‡]{1,2}\s*[\/.\-⁄]\s*[\dOolI|‡]{1,2}\s*[\/.\-⁄]\s*[\dOolI|]{4}(?!\d)/;
const RE_QH = /^(?:chu ho|vo|chong|con|cha|bo|me|anh|chi|em|chau|chat|ong|ba|co|chu|bac|di|cau|mo|thim|duong|nguoi|ban|o nho|o thue|khac)(?![a-z])/;
function catBang(chu) { const f = phang(chu), m = f.match(RE_TV); if (!m) return { truoc: chu, bang: '', sau: '' }; const a = m.index + m[0].length, h = f.slice(a).search(HET_TV), b = h < 0 ? chu.length : a + h; return { truoc: chu.slice(0, m.index), bang: chu.slice(a, b), sau: chu.slice(b) }; }
/* Họ tên trong ô bảng: bỏ số thứ tự, vạch kẻ; tách chữ bị dính sau họ */
function tenBang(s) {
  let t = gon(s.replace(/[^\p{L}\s'-]/gu, ' ')).split(' ').filter(Boolean); while (t.length > 1 && t[0].length === 1 && !/^[Yy]$/.test(t[0])) t.shift();
  if (t.length === 1 && t[0].length > 4) { const p = phang(t[0]), ho = Object.keys(HO).map(x => phang(x)).filter(x => p.startsWith(x) && p.length > x.length + 1).sort((a, b) => b.length - a.length)[0]; if (ho) { const c = t[0].slice(ho.length), d = /^(thi|van)[a-z]/.test(phang(c)) ? c.slice(0, 3) + ' ' + c.slice(3) : c; t = [t[0].slice(0, ho.length), ...d.split(' ')]; } }
  return suaTen(t.join(' '));
}
/* Mỗi người neo theo ngày sinh hoặc số định danh. Bảng trong ảnh, PDF thì một người một dòng; trong Word thì mỗi ô một dòng */
function docThanhVien(bang) {
  const ds = [], tu_ = s => gon(s.replace(/^\W*\d{1,2}(?!\d)[^\p{L}]*/u, '')).split(' ').filter(Boolean), laTen = r => s => { const t = tu_(s).filter(x => /\p{L}/u.test(x)); return !/[,:;\d]/.test(tu_(s).join(' ')) && t.length > 1 && t.length < 7 && t.filter(x => r.test(x) && LA.test(phang(x)) && !/^TT$/.test(x)).length >= Math.max(2, t.length - 1); }, hoa = laTen(/^\p{Lu}{2,}$/u), ten_ = laTen(/^\p{Lu}\p{L}*$/u); let cur = null, cho = [], sot = 0;
  const sau = (p, s) => { const g = phang(s).match(/(?:^|[^a-z])(nam|nu)(?![a-z])/); if (g && !p.gt) p.gt = g[1] === 'nam' ? 'Nam' : 'Nữ'; const m = s.replace(/(?<=\d)[oO]|[oO](?=\d)/g, '0').match(/(?:\d[ .]?){9,12}(?!\d)/), n = m ? m[0].replace(/\D/g, '') : ''; if (!p.cc && (n.length === 12 || n.length === 9)) p.cc = n; const c = gon((m ? s.slice(s.search(/\d[\d .oO]{8}/) + m[0].length) : g ? s.slice(phang(s).indexOf(g[1]) + g[1].length) : s).replace(/[^\p{L}\s]/gu, ' ')); if (!p.qh && RE_QH.test(phang(c))) p.qh = c.split(' ').slice(0, 4).join(' '); };
  const them = (truoc, ns, con) => { let ten = tenBang(truoc); if (!ten.includes(' ')) { const t = cho.filter(hoa), c = cho[cho.length - 1] || ''; ten = tenBang([...(t.length ? t.slice(-2) : ten_(c) ? [c] : []), truoc].join(' ')); } else if (cho.some(hoa)) { const c = ds[ds.length - 1], d = cho.filter(hoa); if (c && !c.oRieng) c.ngoTen = 1; sot += c ? 0 : d.length; } cho = []; if (ten.split(' ').length > 6) ten = ''; cur = { ten: ten.includes(' ') ? ten : '', ...(ns ? { ns } : {}) }; if (!ten.includes(' ') || (ns || '').length < 10) cur.ngoTen = 1; cur.oRieng = !/[\p{L}\d]/u.test(con); ds.push(cur); sau(cur, con); };
  for (const x of bang.split('\n').map(gon)) {
    if (!/[\p{L}\d]/u.test(x)) continue; const f = phang(x), m = x.match(NGAY_BANG); if (m) { them(x.slice(0, m.index), timNgay(m[0]), x.slice(m.index + m[0].length)); continue; } if (DAU_BANG.test(f)) continue;
    const so = x.search(/(?:\d[ .]?){12}(?!\d)/); if (cur?.oRieng) { if (/^\W*\d{1,2}\W*$/.test(x)) { cur = null; continue; } if (/^\W*(nam|nu)\W*$/.test(f) || so >= 0 || (!cur.qh && (cur.gt || cur.cc) && RE_QH.test(f) && !hoa(x))) { sau(cur, x); continue; } cur = null; }
    if (so >= 0) { const g = f.slice(0, so).search(/(?:^|[^a-z])(?:nam|nu)[^a-z]*$/), truoc = x.slice(0, g > 0 ? g : so); them(truoc, '', x.slice(g > 0 ? g : so)); continue; }
    if (/\p{L}{2}/u.test(x)) cho.push(x);
  }
  sot += cho.filter(hoa).length; return { ds: ds.filter(p => p.ten || p.cc || p.ns).map(({ oRieng, ...p }) => p), sot };
}
/* Dòng đầu của một tờ giấy mới: quốc hiệu hoặc tên loại giấy */
const RE_DAU = /(?:^|\n)[^a-z\n]{0,6}(?:[^\n]*cong ?h\S{1,3} ?x\S ?h\S{1,2}i ?ch|to ?khai ?thay ?d\S{1,2}i|giay ?khai ?sinh|trich ?luc ?khai|giay ?xac ?nhan|phieu ?(?:khai|xac|de ?nghi|thong ?tin|thu ?thap))/;
const dauTo = chu => { const f = phang(String(chu || '')), c = f.search(/chu ?thich/); return RE_DAU.test((c > 0 ? f.slice(0, c) : f).split('\n').filter(x => x.trim()).slice(0, 24).join('\n')); };
/* Một file chữ có nhiều tờ nối nhau thì cắt ra từng tờ */
function tachTo(chu) {
  const d = chu.split('\n'), f = d.map(phang), tim = r => f.flatMap((x, i) => r.test(x) ? [i] : []); let a = tim(/cong ?hoa ?xa ?hoi ?chu/); if (a.length < 2) a = tim(/^[^a-z]{0,6}to ?khai ?thay ?doi ?thong ?tin ?cu ?tru\W*$/); if (a.length < 2) return [chu];
  return a.map((x, i) => d.slice(i ? x : 0, a[i + 1] ?? d.length).join('\n').trim()).filter(Boolean);
}
const laThe = chu => loaiGiay(chu) === 'cancuoc' && !/y kien cua|chu thich|ke khai|thanh vien trong/.test(phang(chu));
/* Chấm một lần đọc tờ khai: đủ mục, đủ người thì điểm cao. `lai`: còn thiếu nên đáng đọc lại theo cách khác */
function chamTo(chu) {
  const f = phang(chu); if (!RE_TV.test(f) && !/to ?khai ?thay ?d\S{1,2}i/.test(f)) return { diem: 0, lai: false }; const r = docChu(chu), dau = /to ?khai ?thay ?d\S{1,2}i/.test(f), du = p => p.ten && (p.ns || '').length === 10 && p.cc;
  return { diem: ['ten', 'ns', 'cc', 'sdt', 'noTam', 'han', 'chuHo', 'gt'].filter(k => r.ng[k]).length + r.tv.reduce((s, x) => s + (du(x.ng) ? 3 : .5) + (x.ng.qh ? .3 : 0), 0) - r.sot, lai: (dau && !du(r.ng)) || r.sot > 0 || r.tv.some(x => !du(x.ng)) };
}

/* Đọc một đoạn chữ. `yeu`: các từ máy đọc không chắc, để đánh dấu mục cần xem lại */
function docChu(chu, yeu) {
  chu = String(chu || '').normalize('NFC').replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' '); const loai = loaiGiay(chu), { truoc, bang, sau } = catBang(chu), ng = docCuoc(truoc, loai), z = docMRZ(chu), ngo = new Set(), tv = docThanhVien(bang);
  if (z) { for (const k of ['cc', 'ns', 'gt']) if (z[k]) ng[k] = z[k]; if (!ng.ten && z.tenKD) { ng.ten = z.tenKD; ngo.add('ten'); } }
  /* Tờ khai do chính chủ hộ đứng tên: mục nào đọc không ra thì lấy ở mục chủ hộ hoặc phần ký tên */
  if (loai === 'cutru') { const chuHo = /^chu h/.test(phang(ng.qh || '')); if (!ng.ten && ng.chuHo && chuHo) { ng.ten = ng.chuHo; ngo.add('ten'); } if (!ng.cc && ng.ten) { const t = phang(ng.ten), k = [...phang(sau || truoc).matchAll(/ho ?va ?ten ?:? ?([a-z ]+)[^\n]*\n[^\n]{0,4}s\S? ?dinh ?danh ?ca ?nhan ?:? ?(\d{12})(?!\d)/g)].find(m => m[1].trim().startsWith(t)), n = k ? k[2] : chuHo || (ng.chuHo && phang(ng.chuHo) === t) ? ng.ccChu : ''; if (n) { ng.cc = n; ngo.add('cc'); } } }
  delete ng.ccChu; if (!ng.cc) { const m = truoc.match(/(?<!\d)0\d{11}(?!\d)/); if (m && !(ng.sdt || '').includes(m[0])) ng.cc = m[0]; } if (ng.cc) delete ng.ccLoi;
  const loi = soat(ng, ngo, yeu);
  return { loai, ng, ngo: [...ngo], loi, sot: tv.sot, tv: tv.ds.map(({ ngoTen, ...p }) => { const o = new Set(ngoTen ? ['ten', ...(p.ns?.length === 10 ? [] : ['ns'])] : []), l = soat(p, o, yeu); return { ng: p, ngo: [...o], loi: l }; }), xm: loai === 'xacminh' ? docXacMinh(chu) : null, chu };
}
/* Đánh dấu những mục đáng ngờ của một người; trả về lỗi ở số định danh nếu có */
function soat(ng, ngo, yeu) {
  if (/^\d{12}$/.test(ng.cc || '') && !ng.gt) { ng.gt = +ng.cc[3] % 2 ? 'Nữ' : 'Nam'; ngo.add('gt'); } // chữ số thứ 4 chẵn là nam, lẻ là nữ
  const loi = N.loiSoDinhDanh(ng); if (loi) { ngo.add('cc'); if (/năm sinh|thế kỷ/.test(loi)) ngo.add('ns'); if (/giới tính/.test(loi)) ngo.add('gt'); } if (ng.ns && (ng.ns > N.homNay() || ng.ns < '1900')) ngo.add('ns');
  for (const k of ['ten', 'cha', 'me']) if (ng[k] && tiengLa(ng[k])) ngo.add(k); // tên có tiếng không viết được trong tiếng Việt
  if (yeu?.size) for (const k in ng) if (String(k === 'ns' || k === 'han' ? N.hienNgay(ng[k]) : ng[k]).split(/[\s,.;:]+/).some(t => t && yeu.has(khongDau(t)))) ngo.add(k);
  return loi;
}
const B = { docThanhVien, dauTo, tachTo, laThe, chamTo, docQR, docChu, loaiGiay, docMRZ, docXacMinh, suaTen, timNgay, LOAI_GIAY };
if (typeof module !== 'undefined' && module.exports) module.exports = B; else goc.BOC = B;
})(typeof globalThis !== 'undefined' ? globalThis : this);
