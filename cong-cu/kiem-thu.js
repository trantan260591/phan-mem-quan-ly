#!/usr/bin/env node
/* Kiểm thử phần lõi bằng dữ liệu bịa. Chạy: node kiem-thu.js [mau.json để thử cả phần biểu mẫu] */
const assert = require('assert'), g = __dirname + '/../nguon/', N = require(g + 'loi.js'), X = require(g + 'xlsx.js'), H = require(g + 'nhap.js');
const { nn, lay, ns, bia } = require('./du-lieu-bia.js')(+process.env.HAT || 7);
let dem = 0; const thu = async (t, f) => { try { await f(); dem++; console.log('  đạt  ' + t); } catch (e) { console.error('  HỎNG ' + t + '\n', e); process.exitCode = 1; } };
const canBang = (S, ky) => { const b = N.baoCao(S, ky); for (const [, , l, c] of N.CONG_DON) { const t = b[l][c]?.tang.length || 0, x = b[l][c]?.giam.length || 0; assert.equal((b.truoc[l][c] || 0) + t - x, b.nay[l][c] || 0, `${ky} ${l} ${c}`); } return b; };
function ngauNhienBD(S, ngay) {
  const o = S.p.filter(p => p.tt === 'o'), TT = o.filter(p => p.dien === 'TT'), TAM = o.filter(p => p.dien === 'TAM'), ho = S.h.filter(h => h.loai === 'TT' && TT.some(p => p.hoId === h.id));
  const moi = () => ({ ten: 'Bịa Thêm ' + nn(9999), ns: ns(), gt: lay(['Nam', 'Nữ']) }), pv = lay(['NT', 'NX', 'TX']);
  if (!TT.length || !ho.length) return null;
  const p1 = lay(TT), cung = TT.filter(p => p.hoId === p1.hoId);
  const v = lay([
    () => ({ loai: 'TT+SINH', hoId: lay(ho).id, moi: [{ ...moi(), ns: ngay }] }), () => ({ loai: 'TT+DEN', pv, hoMoi: { dc: '5 Đường Bịa Năm', so: 'M' + nn(99999) }, moi: [moi(), moi()] }), () => ({ loai: 'TT+DEN', pv, hoId: lay(ho).id, chon: [lay(TAM)?.id].filter(Boolean), moi: TAM.length ? [] : [moi()] }),
    () => ({ loai: 'TT-DI', pv, chon: cung.map(p => p.id) }), () => ({ loai: 'XTT-CHET', chon: [p1.id] }), () => ({ loai: 'TACH', chon: [cung[cung.length - 1].id], chuMoi: cung[cung.length - 1].id, hoMoi: { dc: '9 Đường Bịa Sáu', so: 'T' + nn(99999) } }),
    () => ({ loai: 'KCT+', pv, noi: 'nơi khác', chon: cung.map(p => p.id) }), () => ({ loai: 'KCT-', chon: [(TT.find(p => p.vang) || p1).id] }), () => ({ loai: 'TAM+', pv, han: N.congThang(ngay, 12), hoMoi: { dc: '7 Đường Bịa Bảy', chu: 'CHỦ TRỌ' }, moi: [moi()] }),
    () => TAM.length && ({ loai: 'XTAM-KHAC', chon: [lay(TAM).id] }), () => TAM.length && ({ loai: 'GH', chon: [lay(TAM).id], han: N.congThang(ngay, 20) }), () => ({ loai: 'CDK+', hoMoi: { dc: '1 Đường Bịa Tám' }, moi: [moi()] }), () => ({ loai: 'TV-d', chon: [p1.id], noi: 'xa' }), () => ({ loai: 'DC-CHU', chuMoi: cung[cung.length - 1].id }),
  ])();
  if (!v) return null;
  try { return N.lapBienDong(S, { ngay, ...v }); } catch (e) { if (/đang là chủ hộ|Không có gì thay đổi/.test(e.message)) return null; throw e; }
}
(async () => {
  await thu('ngày tháng và kỳ báo cáo', () => {
    assert.equal(N.docNgay('5/9/1986'), '1986-09-05'); assert.equal(N.docNgay('31/02/2020'), ''); assert.equal(N.docNgay(31660), '1986-09-05'); assert.equal(N.docNgay('1957'), '1957'); assert.equal(N.docNgay('20/05/2026 -'), '2026-05-20');
    assert.deepEqual(N.khoangKy('2026-12', 10), { tu: '2026-11-10', den: '2026-12-09' }); assert.equal(N.kyCua('2026-12-09', 10), '2026-12'); assert.equal(N.kyCua('2026-12-10', 10), '2027-01'); assert.deepEqual(N.khoangKy('2027-01', 10), { tu: '2026-12-10', den: '2027-01-09' }); assert.deepEqual(N.khoangKy('2026-02', 1), { tu: '2026-02-01', den: '2026-02-28' });
    assert.ok(N.duTuoi('2012-12-09', 14, '2026-12-09')); assert.ok(!N.duTuoi('2012-12-10', 14, '2026-12-09')); assert.equal(N.congThang('2026-01-31', 1), '2026-02-28');
  });
  await thu('phân loại địa bàn từ địa chỉ', () => {
    const c = N.CD_MAC_DINH, p = (a, g) => N.phanLoaiNoiO(a, c, g);
    for (const [a, k, g] of [['1 Quang Trung, Khu phố 10', 'O'], ['1 Quang Trung, Khu phố 10, Phường Gò Vấp, TP. Hồ Chí Minh', 'O'], ['1 Quang Trung, Khu phố 9', 'TX'], ['2 QUANG TRUNG', 'TX'], ['3 Phan Văn Trị, PHƯỜNG 10, QUẬN GÒ VẤP, TP. Hồ Chí Minh', 'TX'], ['4 Trần Kế Xương, Khu phố 10, Phường Cầu Kiệu, TP. Hồ Chí Minh', 'NX'], ['5 Nguyễn Công Hoan, Phường Cầu Kiệu, TP. Hồ Chí Minh', 'NX'], ['Ấp 1, Xã Đông Thạnh, TP. Hồ Chí Minh', 'NX'], ['Ấp 2, Xã Phú Lâm, Thành phố Đồng Nai', 'NT'], ['Thôn 1, Xã Than Uyên, Tỉnh Lai Châu', 'NT'], ['MỸ, Hợp chủng quốc Hoa Kỳ', 'NT'], ['7 Quang Trung', 'O', '7 Quang Trung, Khu phố 10'], ['Khu phố 101, Phường Gò Vấp', 'TX'], ['', '']]) assert.equal(p(a, g), k, a);
    assert.equal(N.tachNha('1234/56 đường QUANG TRUNG - Khu phố 10').khoa, N.tachNha('1234/56 Quang Trung, Khu phố 10').khoa); for (const [a, so, d] of [['7/8, Đường Bịa, Khu phố 10', '7/8', 'Đường Bịa'], ['7/8Đ Bịa Một', '7/8Đ', 'Bịa Một'], ['7/8 Bis Bịa Một, Khu phố 10', '7/8 BIS', 'Bịa Một'], ['7/8/2F - Bịa Một - Khu phố 10', '7/8/2F', 'Bịa Một'], ['Địa chỉ 7 Đường Bịa Một Khu phố 10', '7', 'Bịa Một'], ['7/8 đường Bịa Một. Khu phố 10', '7/8', 'Bịa Một'], ['7/8, Khu phố 10', '7/8', '']]) assert.deepEqual([N.tachNha(a).so, N.tachNha(a).duong], [so, d.replace(/^Đường /, '')], a);
    assert.ok(N.soSanhSo('5/2', '6/1') < 0); assert.ok(N.soSanhSo('1234', '1234/1') < 0);
  });
  await thu('kiểm số định danh', () => { assert.equal(N.loiSoDinhDanh({ cc: '079186000001', gt: 'Nữ', ns: '1986-09-05' }), ''); assert.ok(N.loiSoDinhDanh({ cc: '079086000001', gt: 'Nữ', ns: '1986-09-05' })); assert.ok(N.loiSoDinhDanh({ cc: '079387000001', gt: 'Nữ', ns: '1987-01-01' })); assert.equal(N.loiSoDinhDanh({ cc: '079205000001', gt: 'Nam', ns: '2005-01-01' }), ''); });
  await thu('700 biến động ngẫu nhiên qua 8 kỳ: kỳ trước + tăng − giảm = kỳ này, kỳ sau nối đúng kỳ trước', () => {
    const S = bia(120), luc = {}; let ngay = '2026-11-12', cuoi = null;
    for (let k = 0; k < 8; k++) {
      const ky = N.dichKy('2026-12', k), r = N.khoangKy(ky, 10);
      for (let i = 0; i < 88; i++) { ngay = N.congNgay(r.tu, nn(28)); ngauNhienBD(S, ngay); if (i % 20 === 0) { const p = lay(S.p.filter(p => p.tt === 'o')); N.sua(S, p.id, { gt: p.gt === 'Nam' ? 'Nữ' : 'Nam' }); } }
      const b = canBang(S, ky); if (k < 5) { S.k[ky] = { chot: 1, u: 1 }; luc[ky] = b.nay; }
    }
    for (let k = 0; k < 8; k++) {
      const ky = N.dichKy('2026-12', k), b = canBang(S, ky);
      for (const [, , l, c] of N.CONG_DON) {
        if (luc[ky]) assert.equal(b.nay[l][c] || 0, luc[ky][l][c] || 0, `số kỳ đã chốt bị đổi ${ky} ${l} ${c}`);
        if (cuoi) assert.equal(b.truoc[l][c] || 0, cuoi[l][c] || 0, `nối ${ky} ${l} ${c}`);
      }
      cuoi = b.nay;
    }
    assert.ok(S.e.length > 500, 'số biến động ' + S.e.length);
  });
  await thu('hủy biến động trả lại đúng như trước', () => { const S = bia(60), cu = JSON.stringify([S.p, S.h].map(a => a.map(({ u, ...o }) => o))), a = []; for (let i = 0; i < 120; i++) { const e = ngauNhienBD(S, '2026-12-20'); if (e) a.push(e.id); } for (const id of a.reverse()) N.huyBienDong(S, id); assert.equal(JSON.stringify([S.p, S.h].map(b => b.map(({ u, ...o }) => Object.fromEntries(Object.entries(o).sort())))), JSON.stringify(JSON.parse(cu).map(b => b.map(o => Object.fromEntries(Object.entries(o).sort()))))); assert.equal(S.e.length, 0); });
  await thu('kỳ đã chốt: biến động ghi muộn sang kỳ sau, không hủy được', () => { const S = bia(20); const e0 = N.lapBienDong(S, { loai: 'XTT-CHET', ngay: '2026-12-01', chon: [S.p[0].id] }); assert.equal(e0.ky, '2026-12'); S.k['2026-12'] = { chot: 1 }; const e = N.lapBienDong(S, { loai: 'XTT-CHET', ngay: '2026-12-02', chon: [S.p[1].id] }); assert.equal(e.ky, '2027-01'); assert.throws(() => N.huyBienDong(S, e0.id), /đã chốt/); canBang(S, '2027-01'); });
  await thu('sửa dữ liệu trước lần chốt đầu là chỉnh số gốc, sau đó là đính chính', () => { const S = bia(20), p = S.p.find(x => x.gt === 'Nam' && x.dien === 'TT'), n = N.baoCao(S, '2026-12').truoc.nk['TT.nu']; N.sua(S, p.id, { gt: 'Nữ' }); let b = N.baoCao(S, '2026-12'); assert.equal(b.truoc.nk['TT.nu'], n + 1); assert.equal(b.dinhChinh, 0); S.k['2026-12'] = { chot: 1 }; N.sua(S, p.id, { gt: 'Nam' }); b = canBang(S, '2027-01'); assert.equal(b.nk['TT.nu'].giam.length, 1); assert.equal(b.dinhChinh, 1); });
  await thu('tạm trú chuyển thành thường trú ghi đủ hai chiều', () => { const S = bia(20), t = S.p.find(p => p.dien === 'TAM'), dc = S.h.find(h => h.id === t.hoId).dc; N.lapBienDong(S, { loai: 'TT+DEN', ngay: '2026-12-20', pv: 'NT', chon: [t.id], hoMoi: { dc, so: 'Z1' }, quanHe: { [t.id]: 'Chủ hộ' } }); const b = canBang(S, '2027-01'); assert.equal(b.nk.TT.tang.length, 1); assert.equal(b.bienDong.filter(e => e.loai === 'XTAM-DKTT').length, 1); assert.equal(t.dien, 'TT'); N.huyBienDong(S, S.e[0].id); assert.equal(t.dien, 'TAM'); assert.equal(S.e.length, 0); });
  await thu('gộp hai máy', () => { const A = bia(20), B = JSON.parse(JSON.stringify(A)); N.lapBienDong(A, { loai: 'XTT-CHET', ngay: '2026-12-20', chon: [A.p[0].id] }); B.t += 5; N.sua(B, B.p[1].id, { sdt: '0900000000' }); const eB = N.lapBienDong(B, { loai: 'CDK+', ngay: '2026-12-21', hoMoi: { dc: '1 Bịa' }, moi: [{ ten: 'A B', ns: '1990-01-01', gt: 'Nam' }] }); let r = N.gop(A, B).S; assert.equal(r.p.length, A.p.length + 1); assert.equal(r.p.find(p => p.id === A.p[0].id).tt, 'xoa'); assert.equal(r.p.find(p => p.id === A.p[1].id).sdt, '0900000000'); N.huyBienDong(B, eB.id); r = N.gop(r, B).S; assert.equal(r.p.length, A.p.length); canBang(r, '2027-01'); const r2 = N.gop(B, r).S; assert.equal(r2.e.length, r.e.length); });
  await thu('mã hóa: mở đúng mật khẩu, sai thì không mở được', async () => { const t = await N.taoKhoa('mật khẩu thử 1'), g = await N.dongGoi(t.khoa, { a: 'Nguyễn' }); const k = await N.moKhoa(t.boc, 'mật khẩu thử 1'); assert.deepEqual(await N.moGoi(k, g), { a: 'Nguyễn' }); await assert.rejects(N.moKhoa(t.boc, 'mật khẩu thử 2')); assert.match(N.taoMa(), /^([2-9A-HJKMNP-Z]{4}-){4}[2-9A-HJKMNP-Z]{4}$/); });
  await thu('ghi rồi đọc lại Excel, nhập lại không đổi gì', async () => {
    const S = bia(15), cm = N.chiMuc(S), ds = S.p.filter(p => p.dien === 'TT'), u = await X.ghiDanhSach([{ ten: 'Thử <&>', tieuDe: ['TIÊU ĐỀ'], cot: ['STT', 'Họ và tên', 'Ngày sinh', 'Giới tính', 'Số định danh', 'Quan hệ với chủ hộ', 'Số hồ sơ cư trú', 'Nơi thường trú'].map(t => ({ ten: t })), hang: ds.map((p, i) => [i + 1, p.ten, N.hienNgay(p.ns), p.gt, p.cc, p.qh, cm.h.get(p.hoId).so, cm.h.get(p.hoId).dc]) }]);
    const tr = await X.docExcel(u), d = H.doanCot(tr[0].hang), r = H.docBang(tr[0].hang, d.dong, d.cot, 'TT', S.cd); assert.equal(r.length, ds.length); const k = H.soSanh(S, r.map(({ vang, ...o }) => o)); assert.equal(k.moi.length, 0); assert.equal(k.doi.length, 0); assert.equal(k.giu, ds.length);
    r[0].sdt = '0911111111'; r.push({ ...r[1], ten: 'NGƯỜI MỚI', cc: '079099999999', so: 'MOI' }); const k2 = H.soSanh(S, r); assert.equal(k2.doi.length, 1); assert.equal(k2.moi.length, 1); const e = H.apDung(S, k2, { them: true, cach: 'trong' }); assert.equal(e.ng.length, 2); N.huyBienDong(S, e.id); assert.equal(S.p.length, cm.p.size);
  });
  await thu('đọc sổ 18 cột: hai cột ngày sinh, địa chỉ ở dòng của hộ', () => {
    const h = [['DANH SÁCH'], ['TT', 'Họ và tên', 'Quan hệ với chủ hộ', 'Ngày tháng năm sinh', '', 'Quê quán', 'Số định danh cá nhân'], ['', '', '', 'Nam', 'Nữ', '', ''], ['Hộ gia đình     -     Số hồ sơ cư trú: H1     -     Địa chỉ cư trú: 1/2 Đường Bịa, Khu phố 10'], [1, 'BỊA MỘT', 'Chủ hộ', '01/02/1980', '', '', '079080000001'], [2, 'BỊA HAI', 'Vợ', '', '03/04/1981', '', '079181000001'], ['Hộ gia đình     -     Số hồ sơ cư trú: H2     -     Địa chỉ cư trú: 9 Đường Bịa'], [3, 'BỊA BA', 'Chủ hộ', '', '1950', '', '']], d = H.doanCot(h), r = H.docBang(h, d.dong, d.cot, 'TT', N.CD_MAC_DINH);
    assert.deepEqual(r.map(p => [p.ten, p.gt, p.ns, p.so, p.dc]), [['BỊA MỘT', 'Nam', '1980-02-01', 'H1', '1/2 Đường Bịa, Khu phố 10'], ['BỊA HAI', 'Nữ', '1981-04-03', 'H1', '1/2 Đường Bịa, Khu phố 10'], ['BỊA BA', 'Nữ', '1950', 'H2', '9 Đường Bịa']]);
  });
  await thu('bóc tin từ mã QR căn cước', () => {
    const B = require(g + 'boc-tin.js'), a = B.docQR('079190000123|020000123|Nguyễn Thị Bịa Một|05031990|Nữ|256/18 Đường Bịa Một, Phường Bịa, TP. Hồ Chí Minh|12082021');
    assert.deepEqual(a, { cc: '079190000123', cm: '020000123', ten: 'NGUYỄN THỊ BỊA MỘT', ns: '1990-03-05', gt: 'Nữ', noTT: '256/18 Đường Bịa Một, Phường Bịa, TP. Hồ Chí Minh', ngayCap: '2021-08-12' });
    const b = B.docQR('079315000456||Trần Văn Thử|09112015|Nam|12 Đường Mẫu|01082024||Trần Văn Cha|Lê Thị Mẹ|'); assert.equal(b.cha, 'TRẦN VĂN CHA'); assert.equal(b.me, 'LÊ THỊ MẸ'); assert.equal(b.cm, undefined);
    for (const x of ['', 'https://vi-du.vn/a?b=1|2|3|4|5|6', '123|a|b|c|d|e']) assert.equal(B.docQR(x), null);
  });
  await thu('bóc tin từ chữ đọc trên giấy tờ', () => {
    const B = require(g + 'boc-tin.js');
    const c = B.docChu('CĂN CƯỚC CÔNG DÂN\nSố / No.: 079190000123\nHọ và tên / Full name:\nNGUYÊN THỊ BỊA MỘT\nNgày sinh / Date of birth: 05/03/1990\nGiới tính / Sex: Nữ Quốc tịch / Nationality: Việt Nam\nQuê quán / Place of origin:\nXã Giả Định, Huyện Thử, Lâm Đông\nNơi thường trú / Place of residence: 256/18 Đường Bịa Một\nKhu phố 10, Phường Gò Vấp, TP. Hỗ Chí Minh');
    assert.equal(c.loai, 'cancuoc'); assert.deepEqual(c.ng, { cc: '079190000123', ten: 'NGUYỄN THỊ BỊA MỘT', ns: '1990-03-05', gt: 'Nữ', que: 'Xã Giả Định, Huyện Thử, Lâm Đồng', noTT: '256/18 Đường Bịa Một, Khu phố 10, Phường Gò Vấp, TP. Hồ Chí Minh' });
    const k = B.docChu('GIẤY KHAI SINH\nHọ, chữ đệm, tên: LÊ NGỌC BÉ BỊA\nNgày, tháng, năm sinh: 15/11/2026. ghi bằng chữ: Ngày mười lăm\nGiớitính: Nữ Dântộc: Kinh Quốc tịch: Việt Nam\nNơi sinh: Bệnh viện Bịa\nSố định danh cá nhân: 079326000789\nHọ, chữ đệm, tên người mẹ: TRẦN THỊ MẪU\nNăm sinh: 1996 Dân tộc: Hoa\nNơi cư trú: 23/14 Đường Bịa Một, Khu phố 10, Phường Gò Vấp\nHọ, chữ đệm, tên người cha: LÊ VĂN GIẢ\nNăm sinh: 1993');
    assert.equal(k.loai, 'khaisinh'); for (const [t, v] of Object.entries({ ten: 'LÊ NGỌC BÉ BỊA', ns: '2026-11-15', gt: 'Nữ', dt: 'Kinh', cc: '079326000789', me: 'TRẦN THỊ MẪU', cha: 'LÊ VĂN GIẢ', diaChiNha: '23/14 Đường Bịa Một, Khu phố 10, Phường Gò Vấp' })) assert.equal(k.ng[t], v, t); assert.equal(k.ng.noTT, undefined);
    const x = B.docChu('CÔNG AN TỈNH BỊA CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT\nCÔNG AN XÃ GIẢ ĐỊNH NAM\nSố: 125/CAX-QLHC\nGiả Định, ngày 18 tháng 12 năm 2026\nKính gửi: Công an phường Gò Vấp\nPhúc đáp Công văn số 88/CAP ngày 02/12/2026 về việc xác minh\nHọ và tên: PHẠM VĂN THỦỬ; Giới tính: Nam\nSinh ngày: 04/07/1988\nSố CCCD: 068088000321\nQua xác minh, công dân có đăng ký thường trú.\nVậy Công an xã trao đổi.\nNơi nhận:\nTrung tá Nguyễn Văn Mẫu');
    assert.equal(x.loai, 'xacminh'); assert.deepEqual(x.xm, { donVi: 'Công an xã Giả Định', ngay: '2026-12-18', so: '125/CAX-QLHC', nguoi: 'Trung tá Nguyễn Văn Mẫu', noiDung: 'Qua xác minh, công dân có đăng ký thường trú.' }); assert.equal(x.ng.cc, '068088000321'); assert.ok(x.ngo.includes('ten'));
    const s = B.docChu('Họ và tên: Đỗ Thị Dán\nNgày sinh: 1/2/1988\nCCCD: 079288000222'); assert.ok(s.ngo.includes('cc') && /thế kỷ/.test(s.loi)); assert.deepEqual(B.docChu('hôm nay trời đẹp').ng, {});
  });
  await thu('tờ khai cư trú: bảng thành viên, nhiều tờ trong một file', () => {
    const B = require(g + 'boc-tin.js'), dau = 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\nTỜ KHAI THAY ĐỔI THÔNG TIN CƯ TRÚ\n', muc = '1. Họ, chữ đệm và tên: VÕ MINH TẠM\n2. Ngày, tháng, năm sinh: 12/04/1992 3. Giới tính: Nam\n4. Số định danh cá nhân: 0 5 6 0 9 2 0 0 0 1 1 1\n7. Họ, chữ đệm và tên chủ hộ: VÕ MINH TẠM 8. Mối quan hệ với chủ hộ: Chủ hộ\n10. Nội dung đề nghị: Đăng ký tạm trú tại 391/3 Đường Bịa Hai, thời hạn đến ngày 20/12/2028\n', cot = '11. Những thành viên trong hộ gia đình cùng thay đổi:\nTT Họ, chữ đệm và tên Ngày, tháng, năm sinh Giới tính Số định danh cá nhân Mối quan hệ với chủ hộ\n', cuoi = '\nÝ KIẾN CỦA CHỦ HỘ\nHọ và tên: VÕ MINH TẠM\nSố định danh cá nhân: 056092000111', gon = r => r.tv.map(x => [x.ng.ten, x.ng.ns, x.ng.gt, x.ng.cc, x.ng.qh]);
    const can = [['LÊ THỊ GIẢ', '1994-06-05', 'Nữ', '056194000222', 'Vợ'], ['VÕ GIẢ CON', '2020-08-07', 'Nam', '056220000333', 'Con']];
    const a = B.docChu(dau + muc + cot + '1 |LÊTHỊGIẢ 05/06/1994 | Nữ | 056194000222 Vợ\n__2 | VÕ GIẢ CON 07/08/2020. | (Nam. 056220000333 Con' + cuoi); assert.deepEqual(gon(a), can); assert.equal(a.ng.ten, 'VÕ MINH TẠM'); assert.equal(a.ng.cc, '056092000111'); assert.equal(a.sot, 0);
    const w = B.docChu(dau + muc + cot.replace(/ (?=Họ|Ngày|Giới|Số|Mối)/g, '\n') + '1\nLê Thị Giả\n05/06/1994\nNữ\n056194000222\nVợ\n2\nVÕ GIẢ CON\n07/08/2020\nNam\n056220000333\nCon\n' + cuoi); assert.deepEqual(gon(w), can);
    assert.equal(B.docChu(dau + muc + cot + cuoi).tv.length, 0); assert.equal(B.docChu(dau + muc + cot + '1 LÊ THỊ GIẢ 05/06/1994 Nữ 056194000222 Vợ\n2 VÕ GIẢ CON Con' + cuoi).sot, 1);
    const x = B.docChu(dau + muc.replace('VÕ MINH TẠM\n2.', '\n2.').replace('0 5 6 0 9 2 0 0 0 1 1 1', '') + cot + cuoi); assert.equal(x.ng.ten, 'VÕ MINH TẠM'); assert.equal(x.ng.cc, '056092000111'); assert.ok(x.ngo.includes('ten') && x.ngo.includes('cc'));
    const t = dau + muc + cot + cuoi; assert.equal(B.tachTo(t + '\n' + t + '\n' + t).length, 3); assert.equal(B.tachTo(t).length, 1); assert.ok(B.dauTo(t)); assert.ok(!B.dauTo(cot + '1 LÊ THỊ GIẢ 05/06/1994 Nữ 056194000222 Vợ' + cuoi));
  });
  await thu('bản đồ số nhà: tra số cũ, số mới, số ngoài ranh; khóa bằng mẫu báo cáo', async () => {
    const T = require('./du-lieu-bia.js')(6), S = T.bia(40), d = T.banDo(S), B = require('../nguon/ban-do.js');
    const m = { tep: { 'b.xml': 'hai', 'a.xml': 'một' }, o: [] }, g = await B.khoaLai(d, m); assert.deepEqual(await B.mo(g, { tep: { 'a.xml': 'một', 'b.xml': 'hai' } }), d); await assert.rejects(B.mo(g, { tep: { 'a.xml': 'khác', 'b.xml': 'hai' } }));
    assert.equal(N.traNha('1 Bịa Ba'), null); N.datBanDo({ duong: ['Bịa Một', 'Bịa Hai Dài'], kpCu: ['77'], nha: [[0, '12/3', '700/1', 0, 0], [0, '', '702', 0, 0], [1, '', '901', 0, 0], [1, '8', '903', 0, 0]], ngoai: [[0, '45/1', '699', '5', 20, 1], [0, '700/2', '', '', 3, 0], [0, '698', '', '', 9, 1]] });
    try {
      const cd = { ...N.CD_MAC_DINH, duongKP: 'Bịa Một chẵn từ 700, Bịa Hai Dài lẻ từ 900' }, x = a => N.xepDiaBan(a, cd);
      for (const [a, v] of [['700/1 Bịa Một', 'trong'], ['0700/01 Đường Bịa Một', 'trong'], ['12/3A Bịa Một', 'trong'], ['12/03 Bịa Một', 'trong'], ['12/3 Bịa Hai Dài', 'trong'], ['8 Bịa Một', ''], ['901 Bịa Một', ''], ['45/1 Bịa Một', 'ngoai'], ['698 Bịa Một', 'ngoai'], ['700/2 Bịa Một', ''], ['700/9 Bịa Một', 'trong'], ['33/1 Bịa Một', ''], ['700/1 Đường Khác Hẳn', 'ngoai']]) assert.equal(x(a), v, a);
      assert.equal(N.traNha('12/3 Bịa Một').cu, 1); assert.match(N.traNha('45/1 Bịa Một').gc, /gần 699 Bịa Một, thuộc khu phố 5/); assert.match(N.traNha('901 Bịa Một').gc, /đường Bịa Hai Dài/); assert.equal(N.traNha('Bịa Một'), null);
      N.datBanDo(d); const k = N.kiemTra(S), cm = N.chiMuc(S), dem = v => S.h.filter(h => (cm.theoHo.get(h.id) || []).length && N.xepDiaBan(h.dc, S.cd) === v).length; assert.ok(k.ngoaiKP.length > 3 && k.chuaRo.length > 3); assert.equal(k.chuaRo.length, dem('')); assert.equal(new Set(k.ngoaiKP.map(q => cm.p.get(q.id).hoId)).size, dem('ngoai'));
      const h = cm.h.get(k.chuaRo[0].ho); h.bq = ['chuaRo']; assert.equal(N.kiemTra(S).chuaRo.length, k.chuaRo.length - 1);
      const p = S.p.find(q => N.xepDiaBan(cm.h.get(q.hoId).dc, S.cd) === 'trong'); p.rs = 1; const rs = gc => { p.gc = gc; return N.kiemTra(S).raDiaChi.length; }; assert.equal(rs('hệ thống ghi 1 Bịa, Khu phố 77 - cần rà soát'), 0); assert.equal(rs('hệ thống ghi 1 Bịa, Khu phố 5 - cần rà soát'), 1);
    } finally { N.datBanDo(null); }
    assert.equal(N.kiemTra(S).chuaRo.length, 0);
  });
  await thu('cơ sở kinh doanh: thêm, xóa, hoàn tác, nhắc hạn, gộp hai máy', () => {
    const S = require('./du-lieu-bia.js')(9).bia(5), nho = o => JSON.parse(JSON.stringify(o)), a = N.luuMuc(S, 'cs', '', { ten: 'Quán Bịa', dc: '1/2 Bịa Một', dk: false, gc: '' }), b = N.luuMuc(S, 'cs', '', { ten: 'Tiệm Bịa', dc: '3 Bịa Hai', tt: 'tam' });
    assert.deepEqual([Object.keys(a).sort(), S.cs.length], [['dc', 'id', 'ten', 'u'], 2]); N.luuMuc(S, 'cs', b.id, { tt: '' }); assert.ok(!('tt' in b) && S.cs.length === 2);
    const [G, , , , K] = N.LOAI_HC, hs = (cs, loai, ngay, han, tep) => N.luuMuc(S, 'hc', '', { cs: cs.id, loai, ngay, han, tep }), x1 = hs(a, G, '2024-01-01', '2026-01-01', [{ id: 't1' }]), nhac = () => N.hanCS(S, '2026-12-28').map(x => [x.id, x.con]);
    assert.deepEqual(nhac(), [[x1.id, -361]]); hs(a, G, '2026-01-02', '2028-01-01'); assert.deepEqual(nhac(), [], 'giấy mới thay giấy cũ');
    const k1 = hs(b, K, '2026-12-01', '2026-12-30'), k2 = hs(b, K, '2026-12-02', '2027-06-01', [{ id: 't2' }, { id: 't3' }]); assert.deepEqual(nhac(), [[k1.id, 2]]); N.luuMuc(S, 'hc', k1.id, { kn: true }); assert.deepEqual(nhac(), []); N.luuMuc(S, 'hc', k1.id, { kn: '' }); N.luuMuc(S, 'cs', b.id, { tt: 'nghi' }); assert.deepEqual(nhac(), []);
    assert.deepEqual([...N.tepDung(S)].sort(), ['t1', 't2', 't3']);
    const A = nho(S), B = nho(S), lai = N.xoaMuc(A, 'cs', b.id); assert.deepEqual([A.cs.length, A.hc.length], [1, 2]); N.luuMuc(B, 'hc', '', { cs: b.id, loai: K }); const m = N.luuMuc(B, 'hc', '', { cs: a.id, loai: K }); const g = N.gop(A, B).S;
    assert.deepEqual([g.cs.map(c => c.id), g.hc.length, g.hc.some(x => x.id === m.id)], [[a.id], 3, true], 'cơ sở xóa ở máy này thì hồ sơ thêm ở máy kia cũng bỏ'); lai(); assert.deepEqual([A.cs.length, A.hc.length, N.gop(A, B).S.hc.length], [2, 4, 6]);
    const cu = nho(S); delete cu.cs; delete cu.hc; assert.equal(N.gop(cu, S).S.hc.length, 4); assert.equal(N.gop(S, cu).S.cs.length, 2); assert.deepEqual(N.hanCS(cu, '2026-12-28'), []);
  });
  await thu('bản đồ ba đời số: số cũ nhất, số trùng hai bên đường, ghi chú khu phố trong hồ sơ', async () => {
    const nha = [[0, '714/7', '714/9', 0, 0, '834/5', ''], [0, '', '704/2', 0, 0, '836/1', '704'], [1, '9349', '9373', 0, 0, '8119/5', ''], [1, '', '9001', 0, 0, '862 862A', ''], [0, '', '722', 0, 0, '869/5A', '']];
    const ngoai = [[0, '834/5', '8551', '7', 24, 1, '13', 1], [0, '836/1A', '8547/6', '7', 36, 1, '13', 1], [1, '9349', '', '', 9, 1, '18', 0], [0, '3860/10', '', '', 13, 0, '18', 0], [0, '3860/12', '', '', 12, 0, '18', 0], [1, '8126/3', '9325/6', '', 63, 1, '18', 1], [0, '834/9', '8565', '7', 41, 1, '', 1], [1, '862', '9714', '', 32, 1, '', 1]];
    N.datBanDo({ duong: ['Bịa Một', 'Bịa Hai Dài'], kpCu: ['18', '19'], nha, ngoai, soatLai: ['0|834/5'], xacNhan: ['0|3860/10', '1|9349'] });
    try {
      const cd = { ...N.CD_MAC_DINH, duongKP: 'Bịa Một chẵn từ 386, Bịa Hai Dài lẻ từ 9000' }, gc = k => k ? [{ gc: `hệ thống ghi số 1 Bịa Một, Khu phố ${k} - cần rà soát` }] : [{}], x = (a, k, nha) => N.xepHo(a, gc(k), cd, nha).kq;
      assert.deepEqual([N.traNha('834/5 Bịa Một').cu, N.traNha('834/5 Bịa Một').ng.length, N.tenNha(nha[1])], [2, 1, '704/2 Bịa Một']);
      for (const [a, k, v] of [['834/5 Bịa Một', '', 'trong'], ['834/5 Bịa Một', '18', 'trong'], ['834/5 Bịa Một', '13', 'ngoai'], ['834/5 Bịa Một', '5', ''], ['714/9 Bịa Một', '13', 'trong'], ['836/1A Bịa Một', '18', 'trong'], ['836/1A Bịa Một', '13', 'ngoai'], ['836/1A Bịa Một', '', ''],
        ['9349 Bịa Hai Dài', '', 'ngoai'], ['8126/3 Bịa Hai Dài', '', 'ngoai'], ['8126/3 Bịa Hai Dài', '18', 'ngoai'], ['834/9 Bịa Một', '', ''], ['834/9 Bịa Một', '11', 'ngoai'], ['862 Bịa Hai Dài', '', 'trong'], ['862A Bịa Hai Dài', '', 'trong'], ['862 Bịa Một', '', ''], ['869/5 Bịa Một', '18', 'trong'], ['877/1 Bịa Một', '18', ''], ['3860/10 Bịa Một', '18', 'ngoai'], ['3860/10 Bịa Một', '', 'ngoai'], ['3860/12 Bịa Một', '18', '']]) assert.equal(x(a, k), v, `${a} ghi ${k}`);
      assert.equal(x('836/1A Bịa Một', '', ['18']), 'trong'); assert.match(N.xepHo('834/5 Bịa Một', gc('13'), cd).gc, /khu phố 13, khớp với nhà 834\/5 ở gần 8551 Bịa Một, thuộc khu phố 7/); assert.match(N.traNha('9349 Bịa Hai Dài').gc, /nhà mang số mới 9349 nằm ngoài ranh, cách 9 m; đã xác nhận/); N.banDo().xacNhan.pop(); N.datBanDo(N.banDo()); assert.match(N.traNha('9349 Bịa Hai Dài').gc, /số cũ của 9373 Bịa Hai Dài.*cách 9 m/); assert.equal(x('9349 Bịa Hai Dài', ''), '');
      const T = require('./du-lieu-bia.js')(8), S = T.bia(6), cm = N.chiMuc(S), p = S.p[0], h = cm.h.get(p.hoId); S.cd = { ...S.cd, ...cd }; h.dc = '834/5 Bịa Một, Khu phố 10'; for (const q of cm.theoHo.get(h.id)) { q.tt = 'ngoai'; q.bq = ['trongKP']; } const n = cm.theoHo.get(h.id).length;
      const nh = () => N.kiemTra(S).trongKP.filter(q => cm.p.get(q.id).hoId === h.id).length; assert.equal(nh(), n); p.bq = ['trongKP', 'soatLai']; assert.equal(nh(), n - 1); h.dc = '8126/3 Bịa Hai Dài'; assert.equal(nh(), 0);
    } finally { N.datBanDo(null); }
  });
  await thu('soát địa bàn theo số nhà: trước ranh là ngoài, trong ranh mà để ngoài thì nhắc đưa lại', () => {
    const cd = { ...N.CD_MAC_DINH, duongKP: 'Đường Bịa Một chẵn từ 700, Bịa Hai Dài lẻ từ số 900 số cũ từ 880, Bịa Ba Dài' }, x = d => N.xepDiaBan(d, cd);
    for (const [d, v] of [['698 Bịa Một', 'ngoai'], ['700/3A Đường Bịa Một, kp 77', 'trong'], ['701 Bịa Một', ''], ['12/5 Bịa Một', ''], ['885/2 Bịa Hai Dài', ''], ['877 Bịa Hai Dài', 'ngoai'], ['901 Bịa Hai Dài', 'trong'], ['5 Bịa Ba Dài', ''], ['901 Bịa Bốn Năm Sáu', 'ngoai']]) assert.equal(x(d), v, d);
    assert.equal(N.tachNha('701 Đường Bịa Một Khu Phô77').duong, 'Bịa Một'); assert.equal(N.tachNha('702 Bịa Một - KP77').duong, 'Bịa Một');
    assert.equal(N.duongKP({ duongKP: 'Quang Trung, Phan Văn Trị, Thống Nhất' }), N.CD_MAC_DINH.duongKP); assert.equal(N.duongKP({}), N.CD_MAC_DINH.duongKP); assert.equal(N.duongKP({ duongKP: 'Bịa Một' }), 'Bịa Một');
    const S = require('./du-lieu-bia.js')(4).bia(20), [a, b] = S.p.filter(p => p.tt === 'o' && p.cc && p.ns), h = S.h.find(q => q.id === a.hoId); S.cd.duongKP = cd.duongKP; h.dc = '700/3 Đường Bịa Một, kp 77'; a.tt = 'ngoai';
    const k = () => N.kiemTra(S).trongKP.map(q => q.id); assert.deepEqual(k(), [a.id]); a.bq = ['trongKP']; assert.deepEqual(k(), []); a.bq = []; const cu = a.cc; a.cc = b.cc; assert.deepEqual(k(), [], 'đã được tính ở dòng khác'); a.cc = cu;
  });
  await thu('soát địa bàn: chỉ báo địa chỉ chắc chắn ở đường khác, bỏ ra không thành biến động', () => {
    const cd = { ...N.CD_MAC_DINH, duongKP: 'Đường Bịa Một, Bịa Hai Dài' }, ng = d => N.xepDiaBan(d, cd) === 'ngoai';
    for (const d of ['1/2 Đường Bịa Ba, Khu phố 10', '5A Hoàng Giả Lập', '12 Đường số 8']) assert.ok(ng(d), d);
    for (const d of ['1/2 Bịa Một', '3 ĐƯỜNG BỊA MỘT - KP19', '7 Bịa Hai Dai', '7 Bịa Hai Dàii', 'Đường Bịa Ba', 'Khu phố 10', '9, Khu phố 10', '999/9 Nguyễn Văn Lượng', '']) assert.ok(!ng(d), d);
    assert.equal(N.xepDiaBan('1 Đường Bịa Ba', { ...cd, duongKP: '' }), '');
    const S = require('./du-lieu-bia.js')(3).bia(30); S.cd.duongKP = 'Đường Bịa Một, Đường Bịa Hai, Đường Bịa Ba'; const k = N.kiemTra(S).ngoaiKP, can = S.p.filter(p => p.dien === 'CDK').map(p => p.id); assert.deepEqual(k.map(x => x.id).sort(), can.sort());
    const a = N.baoCao(S, '2026-12'), e = N.ghi(S, { loai: 'SUA', ngay: '2026-12-26', pSua: k.map(x => ({ id: x.id, dat: { tt: 'ngoai' } })) }), b = N.baoCao(S, '2026-12'); assert.equal(b.nay.nk.CDK, 0); assert.equal(b.nay.nk.TT, a.nay.nk.TT); assert.equal(b.bienDong.length, a.bienDong.length); assert.equal(N.kiemTra(S).ngoaiKP.length, 0);
    N.huyBienDong(S, e.id); assert.equal(N.baoCao(S, '2026-12').nay.nk.CDK, a.nay.nk.CDK); S.p.find(p => p.id === can[0]).bq = ['ngoaiKP']; assert.equal(N.kiemTra(S).ngoaiKP.length, can.length - 1);
  });
  /* Mẫu bịa: đủ các ô mà sổ công việc cộng vào, công thức chỉ có dòng cộng dồn */
  const mauBia = () => {
    const o = [...new Set(Object.values(N.VIEC).flatMap(v => v.cac))].map(r => [...r.split('!'), ['Ô bịa'], 0]), ct = {};
    for (const r of ['A70', 'AG70', 'C50', 'G50', 'AA54', 'A60', 'G60', 'O60', ...'G J M P S Y AA AD AH AK'.split(' ').map(c => c + 85)]) o.push(['KV8', r, ['Ô bịa ' + r], 0]); o.push(['KV8', 'D65', ['Ô mật'], 1]);
    for (const c of 'IJKLRSTU') { for (const d of [36, 37, 38]) o.push(['CT12', c + d, ['Ô bịa'], 0]); ct[`CT12!${c}39`] = `${c}36+${c}37-${c}38`; } return { o, ct };
  };
  const soBC = (S, ky) => N.soLieuBieu(S, ky, mauBia()), ba = (b, c) => [36, 37, 38, 39].map(d => b.o.CT12[c + d]);
  await thu('sổ công việc: chưa dùng sổ thì mọi ô vẫn chờ nhập như trước', () => {
    const S = bia(20), b = soBC(S, '2026-12'), r = Object.values(N.VIEC).flatMap(v => v.cac); assert.ok(r.every(x => b.nguon[x] === 'nhap')); assert.equal(N.viecThieu(S, '2026-12', b).length, Object.keys(N.VIEC).length); assert.deepEqual(N.soTuSo(S, '2026-12', mauBia()).o, {});
    delete S.vc; assert.ok(soBC(S, '2026-12')); const T = N.gop(S, bia(3)).S; assert.deepEqual(T.vc, []);
  });
  await thu('sổ công việc: mỗi loại việc cộng đúng ô, tháng nào vào tháng đó', () => {
    const S = bia(10), g = (l, v) => N.luuViec(S, l, null, { ngay: '2026-11-15', ...v }), o = () => soBC(S, '2026-12').o;
    g('KT', { noi: 'HGD', luot: '3', nk: '12' }); g('KT', { noi: 'DL', luot: 1 }); g('KT', { noi: 'HGD', luot: 5, nk: 9, ngay: '2026-12-10' }); let b = o(); assert.deepEqual([b.CT12.B85, b.CT12.F85, b.CT12.D85, b.KV8.AB40, b.KV8.AE40], [3, 1, 0, 4, 12]); assert.equal(soBC(S, '2027-01').o.KV8.AE40, 9);
    g('VP', { ht: 'M85', sl: 2 }); g('XN', { ng: 'O76', sl: 4 }); g('KN', { lo: 'tc', nhan: 1 }); g('TT', { D93: 5, N93: 2 }); g('TIN', { lv: 'tt', sl: 6, gt: 2 }); g('KK', { vu: 1, ng: 7 }); g('DT', { vl: 'A70', sl: 3 }); g('KC', { luot: 2, vp: 3, hc: 2, cx: 1 }); g('KV', { luot: 1 }); g('TH', { L: '0,5', AJ: '1,25' }); g('TH', { L: '0,1' }); g('BT', { nh: '110', bt: 1 });
    b = o(); assert.deepEqual([b.CT12.M85, b.CT12.O76, b.CT12.T85, b.CT12.U85, b.CT12.D93, b.CT12.N93], [2, 4, 1, 0, 5, 2]); const k = b.KV8; assert.deepEqual([k.K14, k.P14, k.H14, k.X14, k.AA14, k.A70, k.AG70], [6, 2, 0, 1, 7, 3, 0]); assert.deepEqual([k.A90, k.G90, k.O90, k.U90, k.AG90, k.P99, k.L103, k.AJ103, k.AC110], [2, 3, 0, 2, 1, 1, .6, 1.25, 1]);
    assert.equal(soBC(S, '2027-01').o.KV8.AC110, 0); assert.equal(k.D65, undefined);
  });
  await thu('sổ công việc: ghi thiếu, ghi sai thì báo, không lưu', () => {
    const S = bia(10), sai = (l, v, re) => assert.throws(() => N.luuViec(S, l, null, { ngay: '2026-11-15', ...v }), re);
    sai('KT', { noi: 'HGD', luot: '' }, /số lượt/); sai('KT', { noi: 'HGD', luot: '3 lượt' }, /chỉ nhập chữ số/); sai('KT', { noi: 'HGD', luot: 1, ngay: '' }, /Chưa nhập ngày/); sai('KT', { noi: 'HGD', luot: 1, ngay: '2999-01-01' }, /tương lai/); sai('VP', { sl: 1 }, /Chưa chọn hình thức/);
    sai('LT', { noi: 'HGD', ng: 1, den: '2026-11-14' }, /trước ngày đầu/); sai('TIN', { lv: 'tt', sl: 1, gt: 2 }, /nhiều hơn/); sai('KC', { luot: 1, vp: 1, hc: 2 }, /nhiều hơn/); sai('MT', { pl: 'Q22', ng: 2, kq: 'od' }, /ngày giải quyết/); sai('MT', { pl: 'Q22', ng: 2, kq: 'chua', gq: '2026-11-16' }, /Đã giải quyết/); sai('TT', {}, /Chưa nhập số/); assert.equal(S.vc.length, 0);
  });
  await thu('sổ công việc: lưu trú nối kỳ trước, tăng, giảm; chốt kỳ rồi ghi muộn thì sang kỳ sau', () => {
    const S = bia(10), g = (ngay, den, ng, noi = 'HGD') => N.luuViec(S, 'LT', null, { ngay, den, ng, noi }), m = mauBia();
    g('2026-11-20', '2026-11-22', 2); g('2026-12-08', '2026-12-12', 3); g('2026-12-09', '2027-01-20', 1, 'CB'); g('2026-12-15', '2026-12-16', 4, 'DL');
    let b = soBC(S, '2026-12'); assert.deepEqual(ba(b, 'I'), [0, 5, 2, 3]); assert.deepEqual(ba(b, 'J'), [0, 1, 0, 1]); assert.deepEqual([b.o.CT12.B76, b.o.CT12.D76], [5, 0]);
    let c = soBC(S, '2027-01'); assert.deepEqual(ba(c, 'I'), [3, 0, 3, 0]); assert.deepEqual(ba(c, 'J'), [1, 0, 0, 1]); assert.deepEqual(ba(c, 'K'), [0, 4, 4, 0]); assert.deepEqual(ba(soBC(S, '2027-02'), 'J'), [1, 0, 1, 0]);
    N.chotKy(S, '2026-12', m); const muon = g('2026-12-01', '2026-12-03', 6); assert.equal(muon.ky, '2027-01'); assert.equal(muon.kyR, '2027-01'); assert.deepEqual(ba(soBC(S, '2026-12'), 'I'), [0, 5, 2, 3], 'kỳ đã chốt giữ nguyên số'); assert.deepEqual(ba(soBC(S, '2027-01'), 'I'), [3, 6, 9, 0]);
    N.datTay(S, '2027-01', 'CT12!I36', 10); assert.deepEqual(ba(soBC(S, '2027-01'), 'I'), [10, 6, 16, 0]); N.datTay(S, '2027-01', 'CT12!I37', 2); assert.deepEqual(soBC(S, '2027-01').lech, [['CT12!I37', 2, 6]]);
  });
  await thu('sổ công việc: mâu thuẫn, vụ việc chưa xong tự chuyển kỳ sau, ghi kết quả thì vào đúng kỳ', () => {
    const S = bia(10), x = N.luuViec(S, 'MT', null, { ngay: '2026-11-20', pl: 'T22', ng: 4, kq: 'chua', kd: true }); N.luuViec(S, 'MT', null, { ngay: '2026-11-25', pl: 'Q22', ng: 2, kq: 'od', bp: 'AA27', gq: '2026-11-26' }); const v = N.luuViec(S, 'VV', null, { ngay: '2026-12-01', lv: 'tt', sl: 1 });
    let k = soBC(S, '2026-12').o.KV8; assert.deepEqual([k.E22, k.K22, k.N22, k.Q22, k.T22, k.S27, k.U27, k.AA27, k.AE27, k.AK27, k.V14, k.AJ14], [0, 2, 6, 1, 1, 1, 4, 1, 1, 1, 1, 0]);
    N.luuViec(S, 'MT', x.id, { ...x, kq: 'cod', bp: 'Y27', gq: '2026-12-20' }); N.luuViec(S, 'VV', v.id, { ...v, gq: '2026-12-15' }); k = soBC(S, '2027-01').o.KV8; assert.deepEqual([k.E22, k.H22, k.K22, k.T22, k.Y27, k.AG27, k.AK27, k.V14, k.AJ14], [1, 4, 0, 1, 1, 1, 0, 0, 1]);
    k = soBC(S, '2026-12').o.KV8; assert.deepEqual([k.AI27, k.AG27, k.AJ14], [1, 0, 0]); k = soBC(S, '2027-02').o.KV8; assert.deepEqual([k.E22, k.T22, k.AG27, k.AJ14], [0, 0, 0, 0]);
  });
  await thu('sổ công việc: tổ, đội khai một lần thì tháng nào cũng có, ngừng thì hết', () => {
    const S = bia(10), x = N.luuViec(S, 'LL', null, { nh: '110', ten: 'Tổ bịa 1', tv: 5, xl: 'S' }); N.luuViec(S, 'LL', null, { nh: '112', ten: 'Tổ bịa 2', tv: 3, ngay: '2026-12-15' }); N.luuViec(S, 'TS', null, { P93: 2, T93: '12,5' });
    const l = ky => { const b = soBC(S, ky).o; return [b.KV8.M110, b.KV8.P110, b.KV8.S110, b.KV8.M112, b.CT12.P93, b.CT12.T93]; }; assert.deepEqual(l('2026-12'), [1, 5, 5, 0, 2, 12.5]); assert.deepEqual(l('2027-01'), [1, 5, 5, 1, 2, 12.5]); N.luuViec(S, 'LL', x.id, { ...x, nghi: '2026-12-20' }); assert.deepEqual(l('2027-01'), [0, 0, 0, 1, 2, 12.5]); assert.equal(l('2026-12')[0], 1);
  });
  await thu('đối tượng theo diện KV8 và cơ sở có điều kiện tự vào báo cáo', () => {
    const S = bia(40), a = S.p.filter(p => p.tt === 'o'), hs = (p, x) => { p.hs = { tinhTrangDacBiet: 'Tiền án', ...x }; };
    hs(a[0], { dienKV8: ['G50'] }); hs(a[1], { dienKV8: ['AA54', 'G60'], ngayBatDauQuanLy: '20/11/2026' }); hs(a[2], { dienKV8: ['O60'], tinhTrangDacBiet: 'Diện quản lý nghiệp vụ khác', ngayDuaRaKhoiDienQuanLy: '01/12/2026' }); hs(a[3], { dienKV8: ['O60'], tinhTrangQuanLyHienTai: 'Đã kết thúc' }); hs(a[4], { dienKV8: ['O60'], tinhTrangDacBiet: 'Không' }); hs(a[5], {});
    let b = soBC(S, '2026-12'); assert.deepEqual(ba(b, 'R'), [1, 1, 0, 2]); assert.deepEqual(ba(b, 'S'), [1, 1, 1, 1]); assert.deepEqual(ba(b, 'T'), [1, 1, 0, 2]); const k = b.o.KV8; assert.deepEqual([k.C50, k.G50, k.AA54, k.A60, k.G60, k.O60], [2, 1, 1, 1, 1, 0]);
    N.lapBienDong(S, { loai: 'XTT-CHET', ngay: '2026-12-15', chon: [a.slice(0, 2).find(p => p.dien === 'TT' && p.qh !== 'Chủ hộ')?.id || a[0].id], chuMoi: S.p.find(p => p.hoId === a[0].hoId && p.id !== a[0].id && p.tt === 'o')?.id }); b = soBC(S, '2027-01'); assert.deepEqual(ba(b, 'R'), [2, 0, 1, 1]); assert.equal(soBC(S, '2026-12').o.KV8.C50, 2);
    const T = bia(12), y = T.p.filter(p => p.tt === 'o').slice(0, 3); N.chotKy(T, '2026-12', mauBia()); y.forEach(p => hs(p, { dienKV8: ['G50'] })); assert.deepEqual(ba(soBC(T, '2027-01'), 'R'), [0, 3, 0, 3], 'khai sau khi chốt: kỳ trước giữ số đã chốt, phần thêm vào cột tăng');
    for (const [ten, nganh, nguoi, x] of [['A', 'Khách sạn, nhà nghỉ', '6'], ['B', 'Karaoke', '4'], ['C', 'Cầm đồ', ''], ['D', 'Dịch vụ bảo vệ', '9'], ['E', 'Massage, xông hơi', '3', { tt: 'nghi' }], ['G', 'Karaoke', '8', { dk: '' }], ['H', 'Karaoke', '1', { tu: '2026-12-20' }]]) N.luuMuc(S, 'cs', null, { ten, dc: '1 Đường Bịa', nganh, nguoi, dk: true, ...x });
    const c = soBC(S, '2026-12').o.KV8; assert.deepEqual([c.G85, c.J85, c.M85, c.P85, c.S85, c.Y85, c.AA85, c.AD85, c.AH85, c.AK85], [1, 1, 0, 1, 1, 6, 4, 0, 0, 9]); assert.equal(soBC(S, '2027-01').o.KV8.J85, 2);
  });
  await thu('sổ công việc: số gõ tay được ưu tiên và có nhắc khi khác sổ, gộp hai máy, xóa, hoàn tác', () => {
    const S = bia(10), x = N.luuViec(S, 'TIN', null, { ngay: '2026-11-15', lv: 'tt', sl: 7 }); N.datTay(S, '2026-12', 'KV8!K14', 5); let b = soBC(S, '2026-12'); assert.equal(b.o.KV8.K14, 5); assert.deepEqual(b.lech, [['KV8!K14', 5, 7]]); N.datTay(S, '2026-12', 'KV8!K14', null); b = soBC(S, '2026-12'); assert.equal(b.o.KV8.K14, 7); assert.equal(b.nguon['KV8!K14'], 'so'); assert.ok(!N.viecThieu(S, '2026-12', b).includes('TIN'));
    const T = JSON.parse(JSON.stringify(S)); N.luuViec(T, 'TIN', null, { ngay: '2026-11-16', lv: 'tt', sl: 1 }); let G = N.gop(S, T).S; assert.equal(soBC(G, '2026-12').o.KV8.K14, 8); const lai = N.xoaMuc(T, 'vc', x.id); assert.equal(soBC(T, '2026-12').o.KV8.K14, 1); assert.equal(T.cs.length, S.cs.length); assert.equal(N.gop(S, T).S.vc.length, 1); lai(); assert.equal(soBC(T, '2026-12').o.KV8.K14, 8);
    N.datTay(S, '2026-11', 'KV8!K14', 9); N.datTay(S, '2026-11', 'CT12!I37', 2); N.luuViec(S, 'LT', null, { ngay: '2026-11-20', den: '2026-11-21', noi: 'HGD', ng: 5 }); b = soBC(S, '2026-11'); assert.deepEqual([b.o.KV8.K14, b.lech.length, b.nguon['KV8!H14'], b.nguon['CT12!I38']], [9, 0, 'nhap', 'nhap'], 'kỳ trước khi dùng sổ giữ số gõ tay'); assert.deepEqual(ba(b, 'I'), [0, 2, 0, 2]); assert.deepEqual(ba(soBC(S, '2026-12'), 'I'), [2, 5, 7, 0], 'nối đúng số gõ tay kỳ trước');
    const c = N.soanChu(T, soBC(T, '2026-12')); assert.match(c['KV8!A4'], /TTXH: 8 tin/); 
  });
  if (process.argv[2]) await thu('biểu mẫu: công thức khớp số đếm, chốt kỳ giữ số', async () => {
    const mau = JSON.parse(require('fs').readFileSync(process.argv[2])), S = bia(80); for (let i = 0; i < 60; i++) ngauNhienBD(S, '2026-12-' + (10 + nn(20)));
    N.datTay(S, '2026-12', 'CT12!I37', 9); N.datTay(S, '2026-12', 'CT12!I38', 2); N.datTay(S, '2026-12', 'KV8!G85', 25);
    const b0 = N.soLieuBieu(S, '2026-12', mau); assert.equal(b0.o.CT12.I39, 7); N.chotKy(S, '2026-12', mau);
    const b = N.soLieuBieu(S, '2027-01', mau), o = b.o.CT12, n = b.bc.nay; assert.equal(b.canhBao.length, 0); assert.equal(o.I36, 7); assert.equal(b.o.KV8.G85, 25); assert.equal(b.nguon['KV8!G85'], 'ke');
    const v = n.nk.VNT + n.nk.VNX + n.nk.VTX, tam = n.nk.TNT + n.nk.TNX + n.nk.TTX; assert.equal(o.H4, n.nk.TT - v + tam + n.nk.KB + n.nk.CDK); assert.equal(o.D27, n.nk['TNT.nu'] + n.nk['TNX.nu'] + n.nk['TTX.nu']);
    N.datTay(S, '2027-01', 'CT12!C15', 999); assert.ok(N.soLieuBieu(S, '2027-01', mau).canhBao.some(x => x.o === 'C17'));
    const u = await X.ghiMau(mau, b, N.chuTheoKy(S, '2027-01', '2027-01-10')), t = await X.docExcel(u); assert.equal(t[0].hang[16][2], o.C17); assert.ok(/Từ ngày 10\/12\/2026 đến ngày 09\/01\/2027/.test(t[0].hang[0][5]));
  });
  console.log(process.exitCode ? 'Có mục hỏng' : `Đạt cả ${dem} mục`);
})();
