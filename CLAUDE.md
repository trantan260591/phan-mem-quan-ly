# Ghi chú cho Claude khi làm việc với kho này

- Người dùng đọc **tiếng Việt**, không đọc được tiếng Anh. Mọi chữ gửi người dùng (kể cả câu báo tiến độ ngắn) viết tiếng Việt, xưng "bạn".
- Kho này là bản chính của phần mềm quản lý nhân hộ khẩu khu phố. Đọc `HUONG-DAN.md` trước khi sửa. Thư mục `nhan-ho-khau/` bên kho Khupho là bản cũ, không sửa ở đó nữa.
- Kho **công khai**. Dữ liệu dân cư trong kho đã mã hóa: không đưa mã kích hoạt, dữ liệu chưa mã hóa, ảnh giấy tờ thật, tên hay địa chỉ người thật vào kho hoặc ghi chú commit. Thử bằng dữ liệu bịa.
- Bản đồ số nhà (`nguon/ban-do-ma-hoa.json`) đã mã hóa bằng khóa rút từ mẫu báo cáo. Bản đồ chưa mã hóa cũng không đưa vào kho; tạo lại bằng `cong-cu/tao-ban-do.js`.
- Sửa trong `nguon/`, chạy `node cong-cu/kiem-thu.js` rồi `node cong-cu/dong-goi.js`, không sửa thẳng `index.html`. Không chạy `cong-cu/tao-goi.js` khi chỉ sửa phần mềm, vì nó sinh mã kích hoạt mới.
- Ngày 26/12/2026 người dùng đồng ý cho đưa các bản sửa của phần mềm này thẳng lên nhánh `main` của kho này, không cần hỏi lại mỗi lần. Thử xong mới đưa lên, rồi báo người dùng đã đổi gì. Đồng ý này không áp dụng cho kho khác, việc xóa kho, đổi chế độ công khai hay thay gói dữ liệu.
