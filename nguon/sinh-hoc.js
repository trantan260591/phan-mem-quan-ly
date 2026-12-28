/* Mở khóa bằng khuôn mặt, vân tay của máy (WebAuthn, phần mở rộng PRF).
   Phần mềm không chụp và không lưu khuôn mặt. Máy nhận ra chủ máy thì trả về 32 byte bí mật chỉ máy đó tạo được;
   từ đó rút ra khóa để mở bản khóa dữ liệu đã bọc. Không có 32 byte này thì dữ liệu trong máy vẫn là mã hóa.
   Máy không trả được bí mật thì không cho bật, vì khi đó chỉ là hỏi cho có, không bảo vệ được gì. */
(function (goc) {
'use strict';
const N = goc.NK, C = () => goc.crypto.subtle, BOI = 'nhan-ho-khau:mo-bang-khuon-mat:v1';
let dangHoi = null; // chỉ một lần hỏi tại một thời điểm
const dung = () => { dangHoi?.abort(); dangHoi = null; };
const CHUA = 'Máy hoặc trình duyệt này chưa hỗ trợ mở khóa dữ liệu bằng khuôn mặt, vân tay. Bạn vẫn dùng mật khẩu như bình thường';
const iPhone = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/* iPhone chỉ lưu được mã khóa khi mục Mật khẩu của iCloud đang bật và tài khoản Apple có xác thực hai yếu tố */
const CACH_BAT = 'Mở Cài đặt của máy, bấm tên bạn ở trên cùng, vào iCloud, chọn Mật khẩu (có máy ghi Mật khẩu và Chuỗi khóa) rồi bật đồng bộ cho máy này. Tài khoản Apple cũng phải bật xác thực hai yếu tố. Xong quay lại đây bấm lần nữa.';
/* Vì sao chưa bật được trên máy này; chuỗi rỗng là bật được */
async function lyDo() {
  if (!/^https?:$/.test(location.protocol)) return 'Chỉ dùng được khi mở phần mềm từ trang web. Bản đang mở là tệp tải về nên dùng mật khẩu.';
  if (!goc.isSecureContext || !goc.PublicKeyCredential || !navigator.credentials) return 'Trình duyệt này không có chức năng đó. Hãy mở bằng Safari trên iPhone (iOS 18 trở lên) hoặc Chrome, không mở trong Zalo, Facebook.';
  try { const c = await PublicKeyCredential.getClientCapabilities?.(); if (c && c['extension:prf'] === false && !iPhone) return CHUA + '.'; /* bảng khai của Safari hay thiếu, để bước quét thử trả lời */ } catch (e) { /* trình duyệt cũ hơn không cho hỏi trước */ }
  try { if (!await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) return 'Máy này chưa cài khuôn mặt, vân tay hoặc khóa màn hình. Hãy cài trong phần cài đặt của máy rồi quay lại.'; } catch (e) { return CHUA + '.'; }
  return '';
}
async function chay(f) {
  dung(); const a = dangHoi = new AbortController(), t0 = performance.now(), ma = e => `${e.name}, ${((performance.now() - t0) / 1000).toFixed(1).replace('.', ',')} giây`; // mã để tìm nguyên nhân khi người dùng gửi ảnh chụp
  try { return await f(a.signal); } catch (e) {
    if (a.signal.aborted) { const x = new Error('Đã dừng'); x.dung = 1; throw x; }
    if (e.name === 'NotAllowedError') { const x = new Error('Chưa nhận ra bạn, hoặc bạn đã bấm hủy. Thử lại hoặc nhập mật khẩu'); x.huy = 1; x.ma = ma(e); throw x; }
    throw e.name === 'NotSupportedError' || e.name === 'ConstraintError' || e.name === 'SecurityError' ? Object.assign(new Error(CHUA), { ma: ma(e) }) : e;
  } finally { if (dangHoi === a) dangHoi = null; }
}
/* Đăng ký với máy, trả về số hiệu của chìa. Tên hiện trong mục mật khẩu của máy không chứa thông tin gì */
const dangKy = () => chay(async signal => {
  const c = await navigator.credentials.create({ signal, publicKey: { challenge: N.ngauNhien(32), rp: { name: 'Quản lý nhân hộ khẩu' }, user: { id: N.ngauNhien(16), name: 'Mở khóa phần mềm', displayName: 'Mở khóa phần mềm' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, attestation: 'none', timeout: 120000, extensions: { prf: {} } } });
  return N.b64(c.rawId); // máy có trả được bí mật hay không thì lần quét thử ngay sau đó mới biết chắc
});
/* Hỏi khuôn mặt, vân tay; trả về khóa dùng để bọc hoặc mở khóa dữ liệu */
const hoi = (id, muoi) => chay(async signal => {
  const c = await navigator.credentials.get({ signal, publicKey: { challenge: N.ngauNhien(32), allowCredentials: [{ type: 'public-key', id: N.tuB64(id), transports: ['internal'] }], userVerification: 'required', timeout: 120000, extensions: { prf: { eval: { first: N.tuB64(muoi) } } } } });
  const bi = c.getClientExtensionResults?.().prf?.results?.first; if (!bi || bi.byteLength < 32) { const x = new Error(iPhone ? 'Máy nhận ra bạn nhưng không đưa ra khóa để mở dữ liệu. Thường do mã khóa được lưu ở ứng dụng khác (Chrome, Google, 1Password) thay vì ứng dụng Mật khẩu của Apple, hoặc máy chưa lên iOS 18. Bấm Thử lại, khi máy hỏi thì chọn lưu vào Mật khẩu của Apple' : CHUA); x.khongCo = 1; throw x; }
  const g = await C().importKey('raw', bi, 'HKDF', false, ['deriveKey']); return C().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: N.tuB64(muoi), info: new TextEncoder().encode(BOI) }, g, { name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey']);
});
/* Báo cho máy bỏ chìa không dùng nữa (máy nào chưa hỗ trợ thì thôi, chìa thừa không mở được gì) */
const bo = async id => { try { await PublicKeyCredential.signalUnknownCredential?.({ rpId: location.hostname, credentialId: id.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }); } catch (e) { /* không cần */ } };
goc.SH = { iPhone, CACH_BAT, lyDo, dangKy, hoi, dung, bo, dangChay: () => !!dangHoi };
})(globalThis);
