# Kiểm tra MAD60 HE RGB

Thiết bị hiện tại báo `373B:1054`, HID usage `FF60:0061`, VIA 9. Luma60 kiểm tra đúng collection, sau đó chỉ gửi lệnh đọc và đặt thông số LED. Nút lưu là nơi duy nhất gọi lệnh lưu cấu hình LED.

1. Đóng công cụ cấu hình bàn phím khác. Kết nối USB trong Luma60 và chọn **Đọc từ bàn phím**.
2. Bấm **Hiệu ứng → Kiểm tra RGB**. Quan sát đèn dưới phím tắt, đỏ, xanh lá và xanh lam ở từng lượt. Đây là kiểm tra trực quan, độc lập với dữ liệu USB.
3. Bấm `LUT-01` và kiểm tra Esc đỏ, hàng số cam, cụm chữ xanh thép và Enter xanh ngọc. Bấm `LUT-02` rồi kiểm tra WASD.
4. Chọn **Nhịp thở** hoặc **Dải màu chuyển động**, đổi tốc độ và quan sát chuyển động. Thử hai mức độ sáng. Các thay đổi được gửi tự động khi USB đã kết nối.
5. Sau khi thấy LED đúng, bấm **Lưu vào bàn phím**, rút và cắm lại để kiểm tra tính lưu giữ.
6. Nếu USB đọc lại đúng nhưng đèn sai, thử cùng một màu đỏ và chế độ tắt trong FGG HUB khi đã ngắt Luma60. Kết quả đối chiếu giúp xác định vấn đề nằm ở luồng lệnh hay ở cách bàn phím phát sáng. [FGG HUB](https://hub.fgg.com.cn/)

Bài kiểm thử Chrome dùng thiết bị HID mô phỏng để kiểm tra chọn phím, tô màu, đọc, gửi, lưu, ngắt kết nối và nhập hoặc xuất preset. Kiểm tra qua USB thật xác minh dữ liệu firmware. Cần thêm quan sát bằng mắt trước khi xác nhận màu và chuyển động.

Trong lần kiểm tra MAD60 đang kết nối ngày 01/12/2026, firmware trả lại cả sáu bảng màu và đúng bộ thông số gửi tự động cho hiệu ứng 28, tốc độ 173, độ sáng 106. Cấu hình trước thử nghiệm được phục hồi chính xác và không gọi lệnh lưu. Việc các giá trị khớp qua USB không xác nhận màu LED nhìn bằng mắt.

Với **Nhịp thở đa sắc** do Luma60 tạo, thử nghiệm USB ghi nhận 9 bộ RGB và 10 mức độ sáng khác nhau trong 10 mẫu liên tiếp. Chế độ này cần Luma60 chạy để tiếp tục đổi màu.

Người dùng xác nhận Nhịp thở đa sắc do Luma60 chạy làm LED thật đổi màu. Phép thử từng màu cơ bản lần lượt hiện đúng đỏ, lục và lam. Phép thử tạm thời với cả ba vùng cùng lúc cũng hiện đúng ba màu trên MAD60. Trên bản 0.1.0, cả sáu LUT đều cho màu LED khác bản xem trước, dù firmware đọc lại các bảng màu đã gửi. Riêng LUT-01 chỉ hiện lam và lục.

Trong phép thử màu hỗn hợp theo vùng, `#E9943B` của hàng số LUT-01 hiện thành xanh lá mạ. Khi thử đỏ thuần `#FF0000`, `#FF2000` và `#FF4000` trong ba vùng ở cùng chế độ tùy chỉnh, màu quan sát lần lượt là đỏ, vàng cam và vàng chanh. Các mã này mô tả giá trị gửi qua USB trên mẫu đang thử. Cân bằng màu trong Luma60 cập nhật sơ đồ theo mức chỉnh và giữ nguyên mã đã nhập. Trong lần thử theo đúng bố cục LUT-01, người dùng xác nhận Esc lên đỏ và hàng số 1–0 lên vàng cam khi gửi lần lượt #FF0000 và #FF2000. Hai giá trị này đã được đưa vào LUT-01 trên nhánh phát triển. Các vùng còn lại của LUT-01 tiếp tục được đối chiếu bằng mắt.

Trên LUT-03 thử nghiệm, Esc dùng `#FF0000`, phím 1–5 dùng `#FF2C00` và hàng Q–P dùng `#CA1704`. Người dùng phân biệt được các vùng đỏ, vàng, cam đồng và hàng dưới xanh lục trên MAD60. Các tông ấm đã được cập nhật trong LUT-03 trên nhánh phát triển.

Trên LUT-04 thử nghiệm, người dùng xác nhận thấy các vùng tím ở cụm F và J, lam ở rìa và hồng ở phím cách. Bản phát triển dùng `#FF35BB` cho F và J và `#FF0052` cho phím cách.

Với LUT-06 ở độ sáng 87/210, người dùng xác nhận thấy đủ các vùng cam, đỏ mận, tím và vàng ấm. Tông đỏ mận nhìn hơi ngả hồng. Bản phát triển giữ các mã từ lượt thử này.

Với LUT-02, phép thử đỏ riêng xác nhận đúng bốn vị trí W, A, S và D. Người dùng thấy cả bốn phím nổi rõ khi đổi nền phím chữ sang lam đậm và tăng độ bão hòa xanh non ở WASD.

Với LUT-05, người dùng xác nhận phân biệt được dải lam sang lục, hàng dưới vàng cát và hai điểm gần trắng ở F và J. Các mã xuất USB cho F và J là `#FF4060` trên mẫu đã thử.

Trên v0.1.1, người dùng chọn LUT, bấm **Lưu vào bàn phím**, rút cáp USB rồi cắm lại và xác nhận màu giữ nguyên. Công cụ chỉ đọc bắt được thời điểm bàn phím ngắt và kết nối lại. Dữ liệu chế độ tùy chỉnh, tốc độ 127, độ sáng 160 và toàn bộ 70 vị trí RGB giống hệt trước khi rút cáp.

Trong phép thử Dải màu chuyển động do Luma60 tạo, máy đọc được 145 mẫu màu khác nhau ở hàng số qua USB. Nhiều phím trong cùng mẫu có giá trị RGB khác nhau. Khi chuyển về chế độ firmware, dữ liệu của cả 70 vị trí RGB trở về đúng bảng màu trước thử nghiệm. Phép thử không gửi lệnh lưu flash.
