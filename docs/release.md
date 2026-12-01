# Phát hành Windows

Quy trình build tạo `Luma60.exe`, `Luma60.html` và `SHA256SUMS.txt` trong `dist/`. App không yêu cầu quyền quản trị, không cài driver và không mở cổng mạng. Công cụ xem trước cho nhà phát triển là tiến trình riêng chỉ lắng nghe loopback.

`pwsh -NoProfile -File scripts/Package.ps1` tạo `Luma60-Windows.zip` và tệp SHA-256 riêng sau khi kiểm tra hai file build. Khi đóng gói để phát hành công khai, thêm `-RequireTrustedSignature` để yêu cầu chữ ký Authenticode hợp lệ và dấu thời gian.

Bản build mặc định chưa ký. Để phát hành dưới tên nhà phát hành đã xác minh, dùng chứng chỉ ký mã trong Windows Certificate Store và SignTool của Windows SDK. Khóa riêng phải ở kho chứng chỉ, phần cứng ký hoặc dịch vụ ký tin cậy.

```powershell
pwsh -NoProfile -File scripts/Sign.ps1 -Thumbprint 'YOUR_CERTIFICATE_THUMBPRINT' -SignTool 'C:/Path/to/signtool.exe'
Get-AuthenticodeSignature dist/Luma60.exe
Get-FileHash dist/Luma60.exe -Algorithm SHA256
```

Script ký vào bản tạm, xác minh Authenticode và dấu thời gian RFC 3161 trước khi thay thế bản build. Nó tính lại SHA-256 sau khi ký. SHA-256 kiểm tra nội dung tệp. Authenticode xác minh thêm nhà phát hành. [Tài liệu SignTool của Microsoft](https://learn.microsoft.com/windows/win32/seccrypto/using-signtool-to-sign-a-file)

Trước khi tạo GitHub Release, kiểm tra ngoại tuyến, kiểm tra LED thật theo tài liệu phần cứng và xác minh chữ ký trên một máy Windows khác. Thư mục `docs/references/` dành cho tài liệu nội bộ và nằm ngoài Git.
