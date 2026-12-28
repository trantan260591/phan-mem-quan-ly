/* Kho dữ liệu trên máy: IndexedDB, mọi thứ cất vào đều đã mã hóa. */
(function (goc) {
'use strict';
const N = goc.NK, TEN = 'nhan-ho-khau';
let db = null, dangMo = null, khoa = null, hen = null, dangGhi = null, choGhi = null, hongGhi = false, layS = null, bao = () => {};
const quen = d => { if (db === d) db = null; }, nghi = ms => new Promise(ok => setTimeout(ok, ms));
const mo = () => db ? Promise.resolve(db) : dangMo || (dangMo = new Promise((ok, loi) => {
  const r = indexedDB.open(TEN, 1); let het = 0; const c = setTimeout(() => { het = 1; loi(new Error('Mở kho quá lâu')); }, 6000);
  r.onupgradeneeded = () => r.result.createObjectStore('k');
  r.onsuccess = () => { const d = r.result; clearTimeout(c); if (het) return d.close(); d.onclose = () => quen(d); ok(db = d); }; r.onerror = () => { clearTimeout(c); loi(r.error); };
}).finally(() => { dangMo = null; }));
/* iPhone hay ngắt kho khi trang chạy nền: lần dùng sau báo "database connection is closing". Gặp lỗi thì mở lại kho rồi làm lại; f chỉ gồm lệnh đọc, ghi, xóa theo khóa nên làm lại vẫn ra cùng kết quả */
async function viec(kieu, f, lan) {
  let d;
  try { d = await mo(); return await new Promise((ok, loi) => { const t = d.transaction('k', kieu); let r; t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = e => loi(t.error || e.target.error || new Error('Kho bị ngắt giữa chừng')); r = f(t.objectStore('k')); }); } catch (e) {
    if (e.name === 'QuotaExceededError') throw e; if (d) { quen(d); d.close(); }
    if (lan === 3) throw Object.assign(new Error('Máy chưa cho mở kho dữ liệu. Chờ vài giây rồi thử lại'), { cause: e });
    await nghi(100 * 3 ** (lan || 0)); return viec(kieu, f, (lan || 0) + 1);
  }
}
const doc = k => viec('readonly', s => s.get(k)), cat = (k, v) => viec('readwrite', s => s.put(v, k)), xoa = k => viec('readwrite', s => s.delete(k)), dsKhoa = () => viec('readonly', s => s.getAllKeys());

/* Nhập sai nhiều lần thì phải chờ, lâu dần từ 30 giây đến 15 phút */
const CHO_MAX = 9e5;
async function thuMK(mk) {
  const s = (await doc('sai')) || { n: 0, den: 0 }, con = Math.min(s.den - Date.now(), CHO_MAX); if (con > 0) { const g = Math.ceil(con / 1000); throw new Error(`Nhập sai nhiều lần. Chờ ${g > 90 ? Math.ceil(g / 60) + ' phút' : g + ' giây'} rồi thử lại`); }
  const boc = await doc('boc'); let k; try { k = await N.moKhoa(boc, mk); } catch (e) { const n = s.n + 1; await cat('sai', { n, den: n >= 5 ? Date.now() + Math.min(CHO_MAX, 3e4 * 2 ** (n - 5)) : 0 }); throw new Error(n === 4 ? 'Mật khẩu không đúng. Sai một lần nữa sẽ phải chờ' : 'Mật khẩu không đúng'); }
  if (s.n) await xoa('sai'); return k;
}
async function moVoi(k) {
  if (choGhi) { await KHO.ghiNgay(); if (choGhi) throw new Error('Còn thay đổi chưa ghi được vào máy. Chờ vài giây rồi mở lại, đừng đóng trang này'); }
  khoa = k; const dl = await doc('dl'), mau = await N.moGoi(khoa, await doc('mau'));
  let S; try { S = await N.moGoi(khoa, dl); } catch (e) { for (const b of (await KHO.banTuDong()).reverse()) { try { S = await N.moGoi(khoa, await doc(b)); break; } catch (_) { /* thử bản cũ hơn */ } } if (!S) throw new Error('Dữ liệu trên máy bị hỏng. Hãy khôi phục từ file sao lưu'); }
  return { S, mau };
}

/* Tệp đính kèm: mã hóa thẳng, không nén vì ảnh và PDF đã nén sẵn */
const AES = iv => ({ name: 'AES-GCM', iv });
/* File sao lưu: dòng đầu là JSON, sau đó là các tệp đính kèm nối nhau. File không có tệp đính kèm thì chỉ có dòng JSON */
const docManh = b => b.arrayBuffer().catch(() => { throw new Error('Không đọc được file này. Hãy chọn lại file'); });
async function docDau(b) {
  const manh = []; let tu = b.size;
  for (let i = 0; i < b.size; i += 4194304) { const u = new Uint8Array(await docManh(b.slice(i, i + 4194304))), k = u.indexOf(10); if (k >= 0) { manh.push(u.subarray(0, k)); tu = i + k + 1; break; } manh.push(u); }
  return { chu: await new Blob(manh).text(), tu };
}

const KHO = {
  coDuLieu: async () => !!(await doc('boc')),
  /* Tạo mới trên máy này với mật khẩu mk */
  async khoiTao(mk, S, mau) {
    const t = await N.taoKhoa(mk), dl = await N.dongGoi(t.khoa, S), m = await N.dongGoi(t.khoa, mau);
    clearTimeout(hen); hen = null; while (dangGhi) await dangGhi.catch(() => {}); choGhi = null;
    await viec('readwrite', s => { s.clear(); s.put(t.boc, 'boc'); s.put(dl, 'dl'); s.put(m, 'mau'); s.put({ tao: Date.now() }, 'tt'); }); khoa = t.khoa;
  },
  async mo(mk) { return moVoi(await thuMK(mk)); },
  /* Mở khóa bằng khuôn mặt, vân tay: một bản khóa dữ liệu thứ hai, bọc bằng khóa rút từ bí mật của máy (xem sinh-hoc.js) */
  coSH: () => doc('sh'),
  async batSH(kk, id, muoi) { const iv = N.ngauNhien(12); await cat('sh', { id, muoi, iv: N.b64(iv), k: N.b64(await crypto.subtle.wrapKey('raw', khoa, kk, { name: 'AES-GCM', iv })), luc: Date.now() }); },
  async moSH(kk) { const b = await doc('sh'); let k; try { k = await crypto.subtle.unwrapKey('raw', N.tuB64(b.k), kk, { name: 'AES-GCM', iv: N.tuB64(b.iv) }, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); } catch (e) { throw new Error('Khóa bằng khuôn mặt, vân tay không còn dùng được. Nhập mật khẩu rồi bật lại'); } await xoa('sai'); return moVoi(k); },
  tatSH: () => xoa('sh'),
  dongKhoa() { khoa = null; },
  theo(f, g) { layS = f; bao = g; },
  /* Ghi có chờ gộp: nhiều thay đổi sát nhau chỉ ghi một lần */
  luu(ngay) { clearTimeout(hen); hen = setTimeout(() => KHO.ghiNgay(), ngay ? 0 : 350); },
  /* Bản đã mã hóa nằm ở choGhi tới khi ghi xong. Ghi hỏng thì thử lại sau vài giây, kể cả khi phần mềm đã khóa */
  async ghiNgay() {
    clearTimeout(hen); hen = null; if (!choGhi && !(khoa && layS && layS())) return;
    while (dangGhi) await dangGhi.catch(() => {});
    dangGhi = (async () => {
      const S = khoa && layS && layS(); if (S) choGhi = await N.dongGoi(khoa, S); const g = choGhi, hn = 'ban:' + N.homNay(); if (!g) return;
      if (!(await doc(hn))) { const cu = await doc('dl'); if (cu) await cat(hn, cu); const ds = await KHO.banTuDong(); for (const b of ds.slice(0, -5)) await xoa(b); }
      await cat('dl', g); choGhi = null;
    })();
    try { await dangGhi; if (hongGhi) { hongGhi = false; bao(null); } } catch (e) { hongGhi = true; if (!hen) hen = setTimeout(() => KHO.ghiNgay(), e.name === 'QuotaExceededError' ? 3e4 : 4000); bao(e); } finally { dangGhi = null; }
  },
  conCho: () => !!hen || !!dangGhi || !!choGhi,
  banTuDong: async () => (await dsKhoa()).filter(k => String(k).startsWith('ban:')).sort(),
  docBan: async k => N.moGoi(khoa, await doc(k)),
  doiMatKhau: async mk => cat('boc', await N.bocKhoa(khoa, mk)),
  /* Kiểm mật khẩu, báo lỗi nếu sai */
  thu: async mk => { await thuMK(mk); return true; },
  tt: async () => (await doc('tt')) || {}, datTt: async v => cat('tt', { ...(await KHO.tt()), ...v }),
  async catTep(id, u) { const iv = N.ngauNhien(12); await cat('tep:' + id, { iv, ct: new Uint8Array(await crypto.subtle.encrypt(AES(iv), khoa, u)) }); },
  async docTep(id) { const g = await doc('tep:' + id); return g ? new Uint8Array(await crypto.subtle.decrypt(AES(g.iv), khoa, g.ct)) : null; },
  dsTep: async () => (await dsKhoa()).filter(k => String(k).startsWith('tep:')).map(k => k.slice(4)),
  /* Tệp không còn hồ sơ nào dùng: giữ thêm 30 ngày để còn quay lại bản cũ được, rồi mới xóa hẳn */
  async donTep(dung) {
    const bo = (await KHO.tt()).boTep || {}, moi = {}; for (const id of await KHO.dsTep()) if (!dung.has(id)) { const t = bo[id] || Date.now(); if (Date.now() - t > 2592e6) await xoa('tep:' + id); else moi[id] = t; }
    if (JSON.stringify(bo) !== JSON.stringify(moi)) await KHO.datTt({ boTep: moi });
  },
  /* File sao lưu: khóa dữ liệu vẫn được bọc bằng mật khẩu của máy này. `dung`: mã các tệp đính kèm cần gửi kèm */
  async saoLuu(S, mau, dung) {
    const boc = await doc('boc'), g = await N.dongGoi(khoa, { S, mau }), dau = { loai: 'nhan-ho-khau', v: 1, ngay: new Date().toISOString(), boc, iv: N.b64(g.iv), ct: N.b64(g.ct) }, tep = [], than = [];
    for (const id of dung || []) { const t = await doc('tep:' + id); if (t) { tep.push([id, N.b64(t.iv), t.ct.length]); than.push(new Blob([t.ct])); } }
    return tep.length ? new Blob([JSON.stringify({ ...dau, v: 2, tep }), '\n', ...than]) : JSON.stringify(dau);
  },
  /* b: file sao lưu (Blob, File) hoặc chữ. Trả { S, mau, tep } với tep dùng cho nhapTep */
  async moSaoLuu(b, mk) {
    if (typeof b === 'string') b = new Blob([b]); const { chu, tu } = await docDau(b); let j; try { j = JSON.parse(chu); } catch (e) { throw new Error('File này không phải file sao lưu của phần mềm'); }
    if (j.loai !== 'nhan-ho-khau') throw new Error('File này không phải file sao lưu của phần mềm');
    let k; try { k = await N.moKhoa(j.boc, mk); } catch (e) { throw new Error('Mật khẩu của file sao lưu không đúng (là mật khẩu của máy đã tạo ra file)'); }
    return { ...await N.moGoi(k, { iv: N.tuB64(j.iv), ct: N.tuB64(j.ct) }), tep: { b, tu, k, ds: j.tep || [] } };
  },
  /* Lấy các tệp đính kèm trong file sao lưu về máy này. Trả { them, hong } */
  async nhapTep({ b, tu, k, ds }, dung) {
    const co = new Set(await KHO.dsTep()), kq = { them: 0, hong: 0 };
    for (const [id, iv, n] of ds) { const u = b.slice(tu, tu + n); tu += n; if (co.has(id) || !dung.has(id)) continue; let r; try { r = new Uint8Array(await crypto.subtle.decrypt(AES(N.tuB64(iv)), k, await u.arrayBuffer())); } catch (e) { kq.hong++; continue; } await KHO.catTep(id, r); kq.them++; }
    return kq;
  },
  async moGoiNhung(goi, ma) {
    const k = await N.khoaTu(N.chuanMa(ma), N.tuB64(goi.muoi), goi.vong);
    try { return await N.moGoi(k, { iv: N.tuB64(goi.iv), ct: N.tuB64(goi.ct) }); } catch (e) { throw new Error('Mã kích hoạt không đúng. Kiểm tra lại từng ký tự'); }
  },
  async xoaHet() { khoa = null; clearTimeout(hen); hen = null; while (dangGhi) await dangGhi.catch(() => {}); clearTimeout(hen); hen = choGhi = null; hongGhi = false; if (db) { db.close(); db = null; } await new Promise((ok, loi) => { const r = indexedDB.deleteDatabase(TEN); r.onsuccess = ok; r.onerror = () => loi(r.error); r.onblocked = ok; }); },
};
goc.KHO = KHO;
})(globalThis);
