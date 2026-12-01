# Thiết bị để khảo sát sau bản MAD60

Bảng này liệt kê thông tin nhận diện từ mã nguồn tham chiếu. Luma60 hiện kết nối với một model duy nhất là MAD60 HE RGB `373B:1054`.

| Mẫu | USB VID:PID | Bằng chứng |
| --- | --- | --- |
| MAD60 HE, Ultra, V2 | `373B:1053`, `373B:1055`, `373B:1120` | [Bảng thiết bị MAD68 Studio](https://github.com/m3lonxd/mad68-linux/blob/main/src/devices.rs) |
| MAD68 HE, RGB, V2 | `373B:1057`, `373B:1058`, `373B:1123` | [Bảng thiết bị MAD68 Studio](https://github.com/m3lonxd/mad68-linux/blob/main/src/devices.rs) |
| AULA WIN 60 HE MAX | `1CA2:1902` | [Tài liệu phát triển AULA](https://github.com/PrimeBuild-pc/aula-win60he-tool/blob/main/docs/DEVELOPMENT.md) |
| EPOMAKER HE30 | `19F5:FB27`, `19F5:FB4C`, `19F5:FB79` | [Bộ lọc WebHID của HE30](https://github.com/z750sasr/epomaker-he30-alternate-web-driver/blob/main/js/protocol/core.js) |
| Bridge75 HE | `0416:7372` | [Tài liệu giao thức Bridge75 HE](https://github.com/heisannn/open-bridge75-he/blob/main/docs/protocol.md). Mẫu nhóm đó thử không có LED. |
| Fighting68 | `0C45:8030`, `0C45:8051` | [Tài liệu giao thức FCC](https://github.com/shybruh/FightingControlCenter-FCC/blob/main/docs/PROTOCOL.md) |

Ưu tiên trước các model MAD cùng họ DuckBread. Với mỗi model, cần xác nhận ma trận, giao thức, thứ tự kênh màu và khả năng lưu trên phần cứng thật. Mã USB chỉ dùng nhận diện thiết bị. Ứng viên trong bảng chưa được thêm vào bộ lọc ghi của Luma60.
