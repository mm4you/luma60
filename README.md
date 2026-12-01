# Luma60

Ứng dụng Windows để chỉnh LED trên MADLIONS MAD60 HE RGB qua USB. Bản hiện tại dành cho thiết bị `373B:1054` chạy giao thức VIA 9.

## Mở app

Mở `dist/Luma60.exe`. App mở cửa sổ riêng bằng Edge hoặc Chrome, với giao diện đã nhúng sẵn. Có thể mở trực tiếp `dist/Luma60.html` bằng Edge hoặc Chrome. Cả hai chế độ hoạt động tại máy. Luma60 dùng WebHID nên trình duyệt sẽ cần cấp quyền USB cho thiết bị.

- **Bộ màu** có sáu mẫu `LUT-01` đến `LUT-06`. Bấm một mẫu để đổi sơ đồ. Nếu USB đã kết nối, app gửi cấu hình tạm và đọc lại phản hồi.
- **Hiệu ứng** có chế độ có sẵn của firmware. Khi đã kết nối, màu, độ sáng và tốc độ được gửi tự động trong lúc chỉnh. **Gửi lại** hữu ích nếu USB báo lỗi.
- **Nhịp thở đa sắc** mặc định chạy bằng Luma60 để màu và độ sáng thay đổi ngay cả khi chế độ của MAD60 đứng màu. Giữ cửa sổ mở để hiệu ứng tiếp tục. Bỏ chọn **Chạy nhịp thở bằng Luma60** nếu muốn thử hoặc lưu chế độ firmware.
- **Dải màu chuyển động** mặc định chạy bằng Luma60 và dùng tốc độ đã chỉnh. Chọn hiệu ứng khác hoặc ngắt kết nối trong app để khôi phục bảng màu từng phím. Bỏ chọn **Chạy dải màu bằng Luma60** để dùng chế độ firmware.
- **Từng phím** cho phép chọn một hoặc nhiều phím, tô bằng ô màu, bảng chọn màu hoặc mã HEX.
- **Lưu vào bàn phím** gửi cấu hình và yêu cầu firmware lưu đèn. **Mở preset** và **Xuất preset** dùng tệp JSON.
- **Kiểm tra RGB** nằm trong tab **Hiệu ứng**. Bài thử gửi tắt đèn và ba màu đơn rồi gửi lại cấu hình trước đó. Bài thử không yêu cầu lưu flash.
- **Cân bằng màu LED** giảm riêng các kênh đỏ, lục và lam trước khi gửi lên phím. App lưu mức cân bằng trên máy và giữ nguyên mã HEX trong preset.

Tắt hoặc ngắt kết nối FGG HUB khi dùng Luma60 để tránh hai công cụ cùng gửi lệnh. Firmware có thể lượng tử hóa màu trả về. Màu trên sơ đồ biểu diễn màu đã chọn và độ sáng dự kiến, còn màu phát ra phụ thuộc LED, firmware và keycap.

## Mã nguồn

| Thư mục | Nội dung |
| --- | --- |
| `src/device` | Nhận diện model và xử lý gói tin LED |
| `src/web` | Giao diện, trạng thái chỉnh sửa, preset, kết nối và chẩn đoán |
| `src/launcher` | Điểm mở cửa sổ Windows |
| `assets` | Logo, icon, Obel Mono và thông báo giấy phép |
| `presets` | Sáu bảng màu có thể sửa hoặc nhập riêng |
| `scripts` | Build, xem trước, tạo icon và ký phát hành |
| `tests` | Kiểm tra giao diện và giao thức |
| `docs` | Phát hành, kiểm thử và ghi chú mở rộng |

## Build và kiểm tra

```powershell
pwsh -NoProfile -File scripts/Build.ps1
python -m pip install playwright
python tests/browser_test.py
```

Bản build dùng trình biên dịch .NET Framework có trên Windows. Cài Google Chrome để chạy bộ kiểm thử giao diện. Có thể chạy `python scripts/preview.py` để mở giao diện có tự tải lại tại `http://127.0.0.1:46160/`.

Xem [quy trình phát hành](docs/release.md), [kiểm tra phần cứng](docs/hardware-check.md) và [mẫu thiết bị cần khảo sát](docs/device-candidates.md).
