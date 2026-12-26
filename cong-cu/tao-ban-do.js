#!/usr/bin/env node
/* Mã hóa bản đồ số nhà thành nguon/ban-do-ma-hoa.json. Tệp bản đồ chưa mã hóa để ngoài kho.
   mau.json phải là đúng tệp mẫu báo cáo đã dùng khi chạy tao-goi.js, vì khóa của bản đồ rút từ đó.
   Dùng: node tao-ban-do.js ban-do.json mau.json [nơi ghi khác] */
const fs = require('fs'), path = require('path'), g = path.join(__dirname, '..', 'nguon'), B = require(g + '/ban-do.js');
const [, , vao, mau, ra] = process.argv;
(async () => {
  const d = JSON.parse(fs.readFileSync(vao, 'utf8')), m = JSON.parse(fs.readFileSync(mau, 'utf8')), k = await B.khoaLai(d, m), t = ra || g + '/ban-do-ma-hoa.json';
  if (JSON.stringify(await B.mo(k, m)) !== JSON.stringify(d)) throw new Error('Mở lại không khớp');
  fs.writeFileSync(t, JSON.stringify(k)); console.log(`${d.nha.length} nhà trong khu phố, ${d.ngoai.length} số nhà quanh khu phố, ${Math.round(k.ct.length / 1024)} KB`);
})().catch(e => { console.error(e.message); process.exit(1); });
