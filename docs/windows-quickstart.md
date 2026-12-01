# Luma60 cho MAD60 HE RGB

**Bản thử nghiệm 0.1.1.** Sáu LUT đã được tinh chỉnh trên một MAD60 HE RGB. Màu trên sơ đồ mô tả giá trị RGB gửi đi, còn sắc độ thực tế tùy vào đèn. File .exe chưa ký Authenticode. Đã xác nhận một LUT tùy chỉnh giữ nguyên sau khi lưu, rút cáp và cắm lại.

Giải nén rồi mở `Luma60.exe`. Ứng dụng sử dụng Edge hoặc Chrome trên máy để mở cửa sổ điều khiển. Bạn cũng có thể mở `Luma60.html` trực tiếp trong Edge hoặc Chrome.

1. Cắm MAD60 HE RGB qua USB. Mở **Kết nối bàn phím** và cấp quyền cho MAD60.
2. Chọn LUT, màu từng phím hoặc hiệu ứng. Luma60 tự gửi thay đổi khi đã kết nối.
3. Nếu các màu trên phím thật gần giống nhau, mở **Hiệu ứng → Cân bằng màu LED** rồi giảm kênh đang lấn màu. Thử **Kiểm tra RGB** để xem từng kênh.
4. Bấm **Lưu vào bàn phím** khi muốn giữ cấu hình sau khi rút cáp. Dùng menu **Preset** để mở hoặc xuất tệp JSON.

`SHA256SUMS.txt` chứa mã kiểm tra của `Luma60.exe` và `Luma60.html`. Xem [các bước kiểm tra phần cứng](docs/hardware-check.md) nếu hiệu ứng hoặc màu LED thực tế khác bản xem trước.
