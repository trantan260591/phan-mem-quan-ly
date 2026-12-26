#!/usr/bin/env node
/* Ghép các tệp trong nguon/ thành một tệp index.html chạy được cả khi không có mạng.
   Dùng: node dong-goi.js [gói mã hóa khác] [nơi ghi khác] [bản đồ mã hóa khác] */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib'), g = path.join(__dirname, '..', 'nguon'), doc = f => fs.readFileSync(path.join(g, f), 'utf8');
const [, , goi, ra, bando] = process.argv, r = path.join(__dirname, '..');
const ma = ['loi.js', 'xlsx.js', 'nhap.js', 'kho.js', 'ban-do.js', 'sinh-hoc.js', 'boc-tin.js', 'doc-giay.js', 'giao-dien.js'].map(doc).join('\n');
if (/<\/script/i.test(ma)) throw new Error('Mã nguồn chứa thẻ đóng script');
const g1 = fs.readFileSync(goi || path.join(g, 'goi-ma-hoa.json'), 'utf8'); JSON.parse(g1);
const g2 = fs.readFileSync(bando || path.join(g, 'ban-do-ma-hoa.json'), 'utf8'); JSON.parse(g2);
/* Bộ đọc ảnh nhúng dạng nén, chỉ giải nén khi bấm quét. Giấy phép từng thư viện: nguon/thu-vien/GIAY-PHEP.md */
const TV = { 'zxing-js': 'thu-vien/zxing-reader.js', zxing: 'thu-vien/zxing_reader.wasm', 'chu-js': 'thu-vien/tesseract-core-simd-lstm.js', core: 'thu-vien/tesseract-core-simd-lstm.wasm', vie: 'thu-vien/vie.traineddata.gz', 'may-js': 'quet-may.js', 'pdf-js': 'thu-vien/pdf.min.js', 'pdf-may': 'thu-vien/pdf.worker.min.js' };
const tv = Object.entries(TV).map(([k, f]) => { const u = fs.readFileSync(path.join(g, f)); return `<script type="text/plain" id="tv-${k}">${(f.endsWith('.gz') ? u : zlib.gzipSync(u, { level: 9 })).toString('base64')}</script>`; }).join('\n') + `\n<script type="text/plain" id="giay-phep">${doc('thu-vien/GIAY-PHEP.md')}\n${doc('thu-vien/zxing-wasm-LICENSE.txt')}</script>`;
const khung = doc('khung.html').replace('/*KIEU*/', () => doc('kieu.css')).replace('/*GOI*/', () => g1).replace('/*BANDO*/', () => g2).replace('/*MA*/', () => ma).replace('<!--THUVIEN-->', () => tv);
const b = crypto.createHash('sha256').update(khung).digest('hex').slice(0, 12), html = khung.replace('/*BAN*/', b); // số bản nằm cả trong trang và trong sw.js để biết khi nào có bản mới
fs.writeFileSync(ra || path.join(r, 'index.html'), html);
if (!ra) { const sw = path.join(r, 'sw.js'); fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const BAN = '[^']*'/, `const BAN = '${b}'`)); console.log('Bản', b); }
console.log(ra || 'index.html', Math.round(html.length / 1024) + ' KB');
