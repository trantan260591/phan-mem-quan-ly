# Quản lý nhân hộ khẩu khu phố

Phần mềm một tệp (`index.html`), chạy trên điện thoại và máy tính, không cần mạng sau lần mở đầu. Dữ liệu chỉ nằm trên máy người dùng, luôn ở dạng mã hóa.

## Màn hình

Giao diện làm theo phần mềm cũ của người dùng (màu xanh than, thẻ hộ bấm mở, nút **+** vàng, tấm trượt từ dưới lên). Giữ đúng kiểu này khi sửa.

- **Trang chính**: các ô thống kê, ô tìm, nút lọc theo diện, danh sách hộ. Bấm vào hộ để xem từng người, cạnh mỗi người có 👁️ chi tiết, ✏️ sửa, 🗑️ xóa.
- **Đầu trang**: 💾 sao lưu, 📊 xuất nhập Excel, 📄 báo cáo CT12, KV8, CV777, 🔑 mật khẩu, khuôn mặt, tự khóa, 🔒 khóa ngay.
- **Hàng nút dưới ô tìm**: ⚠️ Đối tượng chú ý, 🔍 Đã xác minh (bật tắt để lọc), 🗺️ Bản đồ, 📒 Sổ công việc, 🏪 Cơ sở kinh doanh, 🔄 Biến động, 🧾 Kiểm tra dữ liệu, ⚙️ Cài đặt, 📖 Hướng dẫn.

## Dùng hằng ngày

1. **Lần đầu trên mỗi máy**: nhập mã kích hoạt, đặt mật khẩu riêng cho máy. Mã kích hoạt không có trong kho này.
2. **Có thay đổi** (sinh, mất, chuyển đến, chuyển đi, tạm trú, gia hạn, tạm vắng, tách hộ, đổi chủ hộ…): bấm nút **+** rồi chọn Thêm hộ mới, Thêm 1 nhân khẩu hoặc Ghi biến động. Người đi hẳn, qua đời thì bấm 🗑️ và chọn lý do. Ghi nhầm thì vào 🔄 Biến động, mở dòng đó và bấm Hủy biến động này.
3. **Sửa chỗ ghi sai**: bấm ✏️ cạnh tên người. Địa chỉ, số HSCT sửa ở 🏠 Chi tiết hộ.
4. **Làm việc gì thì ghi vào 📒 Sổ công việc** (kiểm tra cư trú, lưu trú, vi phạm, tin, vụ việc, mâu thuẫn, gọi hỏi đối tượng…). Báo cáo tự cộng.
5. **Cuối kỳ**: trang chính hiện dòng nhắc lập báo cáo. Bấm 📄, xử lý các dòng cảnh báo, xem các mục chưa ghi gì, bấm vào số tăng, giảm để kiểm tên từng người, soạn phần chữ của KV8, 📊 Xuất file, rồi Chốt kỳ.
6. **Hai máy**: bấm 💾. Tạo file ở máy này, chọn file đó ở máy kia để gộp. Hai máy không tự nối với nhau.
7. **Đối tượng chú ý, xác minh từ đơn vị khác**: bấm ✏️ ở người đó, cuối biểu mẫu. Tên trường giữ như phần mềm cũ (`p.hs`, `p.xm`). Phần này lưu mã hóa cùng dữ liệu, không ghi vào file Excel xuất ra.
8. **Quét giấy tờ**: nút **+**, chọn 📷 Quét giấy tờ. Xem mục dưới.

## Quét giấy tờ

- **Nhận**: mã QR trên căn cước (camera hoặc ảnh), ảnh chụp giấy tờ, PDF, Word `.docx`, `.txt`, chữ dán vào. Quét được nhiều thẻ một lần (cả hộ), nhiều tờ khai một lần (mỗi tờ một hộ).
- **Có nút ở**: tấm Thêm mới, tấm chọn loại khi thêm người, từng người mới trong biểu mẫu biến động, màn hình ✏️ sửa, màn hình bổ sung người sót, mục xác minh.
- **Kết quả luôn là bản nháp**: hiện màn hình soát, đối chiếu với người đã có (số định danh, CMND cũ, họ tên và ngày sinh), rồi điền vào biểu mẫu. Chỉ khi người dùng bấm Lưu ở biểu mẫu mới ghi. Giữ đúng nguyên tắc này khi sửa.
- **Tờ khai cư trú CT01**: lấy người đứng khai và mọi người trong bảng "Những thành viên trong hộ gia đình cùng thay đổi" (họ tên, ngày sinh, giới tính, số định danh, quan hệ). Bảng còn dòng đọc không ra thì báo số dòng thiếu.
- **Nhiều tờ một lần**: chia tờ theo quốc hiệu, tên loại giấy, đầu mỗi file PDF, Word; trang không có các dấu hiệu đó là trang tiếp của tờ trước. Tờ nào đọc không ra vẫn hiện là "chưa đọc được", không bỏ im lặng. Lưu xong một tờ thì đánh dấu ✅ và chuyển sang tờ kế tiếp; đóng giữa chừng thì nhắc còn mấy tờ, bấm Mở lại để làm tiếp. Các tờ của cùng một hộ thì bấm 🔗 gộp lại. File PDF đọc tối đa 20 trang, dài hơn thì báo.
- **Độ tin cậy**: mã QR đúng từng chữ. Đọc chữ từ ảnh có thể sai dấu, sai số; ô nghi sai có ⚠️. Số định danh được đối chiếu với năm sinh, giới tính. Chữ viết tay, ảnh nhòe đọc kém.
- **Riêng tư**: mọi thứ chạy trên máy, không gửi ảnh đi đâu. Ảnh căn cước không được lưu. Ảnh văn bản xác minh chỉ lưu khi để dấu tích đính kèm.
- **Máy cũ**: đọc chữ cần Chrome từ bản 91, Safari từ 16.4. Camera quét QR cần mở phần mềm từ trang web (https); mở từ tệp đã tải về trên điện thoại thì dùng nút chụp ảnh.

## Bản đồ số nhà

- **🗺️ Bản đồ**: ranh khu phố, thửa đất, số mới (đỏ), số cũ (đen), số cũ nhất (nâu), số không đổi (xanh). Ba nút **Số mới**, **Số cũ**, **Số cũ nhất** bật tắt từng loại. Chấm xanh là nhà có người trong danh sách. Kéo một ngón, phóng to hai ngón, bấm vào số nhà để xem các hộ ở đó.
- **Tìm bằng số mới, số cũ hay số cũ nhất đều được**, trên bản đồ và ở ô tìm ngoài trang chính. Số cũ nhất viết kiểu tổ/số nhà, như 12/3. Tìm bằng số cũ nhất thì lớp chữ nâu tự bật. Số nằm ngoài khu phố thì bản đồ chỉ nó ở gần đâu. Chi tiết hộ có dòng **Theo bản đồ** ghi đủ các đời số.
- Nguồn: bản đồ cấp số nhà Phường 10 cũ (2012) ghép với bản đồ phân chia khu phố (ranh mới) và bản đồ địa chính cả phường cũ (số cũ nhất). Khu phố 10 mới gồm phần lớn khu phố 19 cũ và một phần khu phố 18 cũ, nên hồ sơ ghi "Khu phố 18", "Khu phố 19" vẫn có thể là Khu phố 10.
- Bản đồ được mã hóa bằng khóa rút từ các tệp mẫu báo cáo trong gói dữ liệu, máy đã kích hoạt thì tự mở. Bản chưa mã hóa để ngoài kho.

## Cơ sở kinh doanh

- Mở bằng thẻ **🏪 Cơ sở kinh doanh** gần đầu trang chính, nút cùng tên dưới ô tìm, hoặc nút **+** rồi **🏪 Thêm cơ sở kinh doanh**. Cũng thêm được từ chi tiết một hộ hay từ một số nhà trên bản đồ, khi đó địa chỉ điền sẵn.
- **Mỗi cơ sở gắn với một địa chỉ.** Chỉ bắt buộc tên và địa chỉ. Gõ địa chỉ thì phần mềm báo ngay nhà nằm ở đâu trên bản đồ, ngoài ranh hay chưa thấy. Số cũ hay số mới của cùng một nhà đều nối được với nhau, nên mở cơ sở thấy hộ ở cùng địa chỉ, mở hộ thấy cơ sở ở đó, và trên bản đồ nhà có cơ sở hiện ô màu cam.
- **Mỗi cơ sở có hồ sơ riêng.** Mở cơ sở, bấm **➕ Thêm hồ sơ**, chọn loại (giấy đăng ký kinh doanh, giấy đủ điều kiện về an ninh trật tự, hồ sơ phòng cháy, bản cam kết, biên bản kiểm tra, xử phạt…), ghi số, ngày, nội dung và đính kèm ảnh chụp, PDF, Word, Excel. Mỗi tệp tối đa 25 MB; ảnh được thu nhỏ còn cạnh dài 2000 điểm. Ảnh và PDF xem ngay trong phần mềm.
- Hồ sơ có **Có giá trị đến ngày** thì được nhắc trước theo số ngày đặt ở ⚙️ Cài đặt. Giấy cùng loại nộp lại thì chỉ xét bản mới nhất. Cơ sở **Đã nghỉ** thì thôi nhắc.
- Danh sách tìm được theo tên, địa chỉ, chủ cơ sở, số giấy tờ; **📊 Xuất Excel** ra hai trang: cơ sở và hồ sơ.
- Ảnh, tệp đính kèm được mã hóa, cất riêng trên máy và có trong file sao lưu. Tệp đã bỏ được giữ thêm 30 ngày rồi mới xóa hẳn khỏi máy.

## Sổ công việc

- Mở bằng thẻ **📒 Sổ công việc** ở trang chính, nút cùng tên dưới ô tìm, hoặc nút **+** rồi **📒 Ghi việc đã làm**. Mỗi loại việc một dòng, bấm ➕ để ghi, bấm vào dòng để xem, sửa, xóa.
- **Ghi theo ngày, tự vào đúng kỳ.** Kỳ đã chốt thì việc ghi muộn tính vào kỳ đang mở sớm nhất, giống biến động.
- **Theo dõi đến khi xong**: thông báo lưu trú (nối kỳ trước, tăng, giảm), mâu thuẫn, vụ việc. Chưa xong thì tự chuyển sang kỳ sau; giải quyết xong thì mở dòng đó ghi ngày và kết quả.
- **Khai một lần, kỳ nào cũng lấy lại**: tổ, đội bảo vệ an ninh; đơn vị được trang bị vũ khí; tủ, máy tính, nơi lưu hồ sơ.
- **Đối tượng quản lý** không ghi ở sổ mà chọn **Diện quản lý theo biểu KV8** trong hồ sơ của người đó (✏️, Tình trạng đặc biệt). Ngày bắt đầu để trống là đã quản lý từ trước. Người chết, chuyển đi thì tự giảm.
- **Cơ sở có điều kiện** lấy từ 🏪, cơ sở có đánh dấu *Ngành nghề kinh doanh có điều kiện*. Nhóm lưu trú, karaoke, massage, cầm đồ, khác xét theo chữ ở ô ngành nghề.
- **Số gõ tay ở Nhập số khác luôn được ưu tiên.** Khác với sổ thì báo cáo nhắc và có nút **Dùng số của sổ**. Loại việc chưa từng ghi sổ thì ô của nó vẫn như trước: chờ gõ tay hoặc lấy lại kỳ trước.
- **Còn phải gõ tay**: tổng số đối tượng truy nã (CT12) và 8 ô riêng của CV777. Mục sưu tra, nghiệp vụ cơ bản của KV8 phần mềm không lưu.
- **Soạn nháp** viết phần chữ I, II của KV8 từ số đã ghi. Chỉ là nháp, cán bộ phải đọc và sửa.
- Bảng `VIEC` trong `nguon/loi.js` khai từng loại việc: các ô nhập và ô nào của biểu được cộng. Thêm loại việc thì thêm vào bảng này, thêm dòng tổng ở `GOM` trong `giao-dien.js`.

## Soát địa bàn

- **Có bản đồ thì xét theo bản đồ trước**: số nhà nằm trong ranh là thuộc khu phố, kể cả ghi bằng số cũ; số nằm ngoài ranh thì báo, kèm nơi nó nằm. Không thấy trên bản đồ mới xét theo số bắt đầu của đường.
- **Số trùng**: số cũ nhất đánh theo tổ nên cùng một số có thể nằm ở hai nơi, một trong và một ngoài khu phố. Phần mềm xét thêm ghi chú "hệ thống ghi … Khu phố N" của người trong hộ; ghi chú không giúp được thì để ở mục chưa rõ, không tự xếp ra ngoài.
- Người đã bị bỏ ra vì bản đồ trước chưa có số cũ nhất, nay thấy nhà ở trong khu phố, thì hiện lại ở dòng vàng để đưa về.
- Số nhà cán bộ đã xác nhận không thuộc khu phố thì ghi vào mục `xacNhan` của bản đồ trước khi mã hóa, phần mềm xếp thẳng ra ngoài.
- **Số nhà chưa thấy trên bản đồ khu phố** (trong 🧾 Kiểm tra dữ liệu): số cũ không có trên bản đồ, số ghi nhầm đường, nhà sát ngoài ranh cùng hẻm với nhà trong khu phố. Mở hộ, bấm **✅ Đúng là thuộc khu phố** hoặc **🚫 Bỏ cả hộ**.
- Ghi chú "hệ thống ghi Khu phố 18, 19" không còn bị nhắc rà soát nếu số nhà có trên bản đồ.

- Ranh khu phố ghi ở ⚙️ Cài đặt, ô **Các đường thuộc khu phố**: tên từng đường, có thể kèm bên chẵn lẻ, số bắt đầu và số cũ bắt đầu. Ví dụ: `Quang Trung chẵn từ 386, Phan Văn Trị lẻ từ 1351 số cũ từ 1329, Thống Nhất`.
- **Địa chỉ không thuộc khu phố**: người đang được tính mà nhà ở đường khác, hoặc số nhà ngay trước ranh. Trang chính hiện dòng đỏ, bấm vào là tới nút bỏ cả nhóm.
- **Thuộc khu phố nhưng đang để ngoài**: người ở nhóm Ngoài khu phố mà số nhà nằm trong ranh, trừ người đã được tính ở dòng khác. Trang chính hiện dòng vàng, bấm vào là tới nút đưa lại cả nhóm; địa chỉ được ghi lại tên khu phố cho đúng.
- Cả hai việc không thành biến động tăng, giảm, và hoàn tác được. Người đã tự tay bỏ ra thì không bị nhắc đưa lại.
- Chỗ không chắc thì phần mềm không báo, phải tự xem: số cũ theo hẻm, số cũ trên Phan Văn Trị (số cũ nhỏ hơn số mới 24 ở đoạn này, nên 1329 đến 1350 có thể là số cũ của nhà trong ranh), đường Nguyễn Văn Lượng (giấy tờ cũ ghi lẫn với Thống Nhất), số nhà quá ranh ở đầu kia.
- Muốn bỏ một hộ bất kỳ: mở hộ, bấm **🚫 Bỏ cả hộ ra khỏi khu phố**. Xem lại ở mục **Ngoài khu phố**, đưa lại được.
- Nhập từ file quản lý Excel thì dòng có địa chỉ ngoài ranh tự vào nhóm Ngoài khu phố.

## Nhận bản mới

- Cài từ trang web thì phần mềm tự nhận bản mới khi có mạng. Đang mở sẵn mà có bản mới thì hiện lời nhắc **Mở bản mới**; bấm vào là tải lại, dữ liệu giữ nguyên, phải mở khóa lại.
- Số bản xem ở ⚙️ Cài đặt, góc phải khối Địa bàn và báo cáo.
- Mở bằng tệp tải về thì không tự cập nhật.

## Khóa phần mềm

- **Mật khẩu**: bắt buộc trên mỗi máy, ít nhất 8 ký tự. Sai 5 lần thì chờ 30 giây, mỗi lần sai tiếp chờ gấp đôi, lâu nhất 15 phút. Mở được thì đếm lại từ đầu.
- **Khuôn mặt, vân tay**: bật ở 🔑, theo ba bước (nhập mật khẩu, đăng ký với máy, quét thử). Mật khẩu luôn dùng được.
  - Dùng chức năng khóa đăng nhập của máy (WebAuthn, phần mở rộng PRF). Máy nhận ra chủ thì trả về một bí mật; bí mật đó mở bản khóa dữ liệu thứ hai (`sh` trong kho trên máy). Không có bí mật thì dữ liệu vẫn là mã hóa, nên đây là khóa thật, không chỉ là màn hình che.
  - iPhone cần iOS 18 trở lên, bật Mật khẩu trong iCloud và xác thực hai yếu tố, và lưu mã khóa vào Mật khẩu của Apple. Cài không được thì lỗi nằm lại trong tấm kèm mã lỗi để chụp gửi. Trên iPhone, Safari và biểu tượng ngoài màn hình chính là hai nơi lưu riêng nên phải bật riêng.
  - Máy không trả được bí mật thì phần mềm không cho bật. Giữ đúng nguyên tắc này khi sửa.
  - Phần mềm không chụp, không lưu khuôn mặt. Người biết mã PIN mở màn hình máy cũng mở được.
  - Chỉ chạy khi mở từ trang web (https). Mở từ tệp tải về hoặc mở trong Zalo, Facebook thì dùng mật khẩu.
  - Cần iPhone iOS 18 trở lên, Android có Chrome mới, hoặc Windows 11 bản cập nhật 2026 có Windows Hello. Chưa thử trên máy thật.
- **Tự khóa**: sau số phút không dùng (Cài đặt, mặc định 10). Mục 🔑 có thêm "Khóa ngay khi rời phần mềm", mặc định tắt; không khóa lúc đang chụp ảnh, chọn tệp hoặc in.

## Cách tính báo cáo

- Kỳ tháng tính từ ngày 10 tháng trước đến hết ngày 9 tháng này (đổi được trong Cài đặt trước lần chốt đầu tiên).
- Kỳ trước + Tăng − Giảm = Kỳ này. Tăng, giảm suy ra từ các biến động đã ghi, nên bấm vào số nào cũng ra đúng danh sách người.
- Người đủ 14 tuổi trong kỳ được tính vào cột tăng của dòng "từ đủ 14 tuổi".
- Hộ không cư trú tại nơi thường trú: mặc định chỉ đếm hộ mà cả hộ đã đi. Cài đặt có lựa chọn đếm như file Excel cũ (hộ có ít nhất một người đi).
- Sửa dữ liệu trước lần chốt đầu tiên là chỉnh số liệu gốc. Từ lần chốt sau, sửa chữa làm đổi số sẽ hiện là "Đính chính dữ liệu".
- Kỳ đã chốt giữ nguyên số. Biến động ghi muộn tính sang kỳ đang mở sớm nhất.
- So với mẫu gốc, đã thêm vào công thức: nữ và người từ đủ 14 tuổi của tạm trú trong xã và của diện khai báo thông tin cư trú; ô L35 (KV8) và Q12 (CV777) cộng thêm diện khai báo thông tin cư trú; ô Y12 (CV777) cộng AA12 và AC12.
- Mục sưu tra và nghiệp vụ cơ bản của KV8 (dòng 65, 78): phần mềm không lưu, điền trực tiếp vào file Excel sau khi xuất.

## An toàn dữ liệu

- `nguon/goi-ma-hoa.json` và `index.html` chứa dữ liệu đã mã hóa (AES-256-GCM, khóa sinh từ mã kích hoạt 20 ký tự ngẫu nhiên qua PBKDF2-SHA256 600.000 vòng). Không có mã thì không mở được.
- **Không ghi mã kích hoạt, dữ liệu chưa mã hóa, hay tên và địa chỉ người thật vào kho**, kể cả trong ghi chú commit. Kho này công khai; tệp đã đưa lên thì coi như có người đã tải về.
- Lộ mã kích hoạt thì phải tạo gói mới với mã mới. Bản cũ vẫn nằm trong lịch sử kho.

## Dành cho người sửa phần mềm

| Tệp | Việc |
|---|---|
| `nguon/loi.js` | Ngày tháng, địa bàn, biến động, sổ công việc, báo cáo, kiểm tra dữ liệu, gộp máy, mã hóa |
| `nguon/xlsx.js` | Đọc, ghi Excel; điền mẫu CT12, KV8, CV777 |
| `nguon/nhap.js` | Đọc file quản lý của khu phố hoặc danh sách bất kỳ, so với dữ liệu đang có |
| `nguon/kho.js` | Cất dữ liệu đã mã hóa trên máy, mở khóa, chờ khi sai mật khẩu, sao lưu. iPhone hay ngắt kho khi trang chạy nền nên mọi lệnh đi qua `viec()` để tự mở lại, ghi hỏng thì tự ghi lại |
| `nguon/sinh-hoc.js` | Hỏi khuôn mặt, vân tay của máy và rút khóa từ bí mật máy trả về |
| `nguon/ban-do.js` | Mở gói bản đồ và vẽ lên màn hình; phần tra số nhà nằm trong `loi.js` (`traNha`) |
| `nguon/boc-tin.js` | Tách họ tên, ngày sinh, số định danh, địa chỉ… từ mã QR hoặc từ chữ |
| `nguon/doc-giay.js` | Mở ảnh, PDF, Word; gọi bộ đọc; gom các trang thành từng người |
| `nguon/quet-may.js` | Chạy ở luồng phụ: cân sáng, xoay thẳng, đọc chữ, đọc mã QR |
| `nguon/thu-vien/` | Bộ đọc của bên khác, giấy phép ở `GIAY-PHEP.md` |
| `nguon/giao-dien.js`, `kieu.css`, `khung.html` | Màn hình |

```
node cong-cu/dong-goi.js                       # ghép nguon/ thành index.html, đổi số bản trong sw.js
node cong-cu/kiem-thu.js [mau.json]            # kiểm thử bằng dữ liệu bịa
python3 -I cong-cu/lam-sach-mau.py mau-goc.xlsx mau.json     # làm sạch mẫu báo cáo, mau.json để ngoài kho
node cong-cu/tao-goi.js danh-sach.xlsx mau.json 2026-12 /ngoai/kho/ma.txt    # mã hóa dữ liệu mới, sinh mã kích hoạt mới
node cong-cu/tao-ban-do.js ban-do.json mau.json    # mã hóa bản đồ, không đổi mã kích hoạt; cả hai tệp để ngoài kho
```

`index.html` nặng khoảng 5 MB vì có sẵn bộ đọc giấy tờ, nên mỗi lần đóng gói lại làm kho nặng thêm vài MB: gom sửa đổi rồi đóng gói một lần. Ảnh giấy tờ thật không được đưa vào kho, kể cả để thử.

Sửa giao diện không cần mã kích hoạt: `dong-goi.js` dùng lại gói đã mã hóa. Máy đã kích hoạt giữ dữ liệu của máy, bản phần mềm mới không ghi đè.
