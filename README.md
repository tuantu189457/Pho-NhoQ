# Phố Nhỏ — V149 (project split)

Bản tách từ `Pho_Nho_V149_Cache_Diagnostics.html`. Không thay đổi logic JavaScript, đồ họa, dữ liệu save hoặc cấu hình hiệu năng.

## Chạy
- Đưa toàn bộ nội dung thư mục này lên GitHub, giữ nguyên thư mục `css/` và `js/`.
- Trang vào là `index.html`. Có thể dùng máy chủ tĩnh hoặc GitHub Pages. Chạy trên máy tính: `python -m http.server 8000`, rồi mở `http://localhost:8000`.
- Save dùng localStorage của origin trình duyệt. Nếu chuyển từ file HTML cục bộ sang GitHub Pages, hãy xuất save bằng chức năng của game trước và nhập lại trên trang mới nếu có.

## Cấu trúc
- `index.html`: HTML, SVG tĩnh và thứ tự nạp tài nguyên.
- `css/base.css`: giao diện nền, chuyển cảnh và các bản vá đầu.
- `css/wallet.css`: ví và HUD tiền.
- `css/panels.css`: các bảng giao diện.
- `css/tycoon-hub.css`: hub Hắc Hoá.
- `css/themes-and-stock.css`: giao diện chủ đề, cổ phiếu và phục hồi Hắc Hoá.
- `css/noir-and-bank-patches.css`: các bản vá cuối, bao gồm ngân hàng và GS:ckeek.
- `js/engine.js`: nguyên khối JavaScript chính V149 (mô phỏng, render, cache, công trình, kinh tế, lưu game và profiler).
- `js/splash.js`: màn hình khởi động.
- `js/dialogue.js`: hội thoại giới thiệu, tiếng sủa.

## Lưu ý cho lần sửa sau
Giữ thứ tự tải CSS và script trong index.html. Engine đang dùng một IIFE chung; chưa cắt thành module độc lập để tránh lỗi biến, closure và thứ tự khởi tạo. Không đưa save cá nhân lên repository công khai.
