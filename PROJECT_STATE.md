# PHỐ NHỎ — PROJECT STATE / BÀN GIAO CHAT
Cập nhật 2026-12-30. Đây là hồ sơ điều phối, không phải mô tả đảm bảo mọi tính năng đã hoạt động.

## Bản chính
- Repo: tuantu189457/Pho-NhoQ, nhánh main. Entry: index.html; menu.html chọn map.
- Game: https://tuantu189457.github.io/Pho-NhoQ/
- Mốc mã game mới nhất lúc lập hồ sơ: V474, commit 44418813c125d04a3f3bba602da6bdf3f8bee971.
- V473 (0757083b141e438e7a8c386d2668d08fb29c0d13): sửa đường cong 3 chạm nhẹ bị xoắn ở đầu nút giao.
- V474: thêm chi tiết vật liệu mái nhà và công viên trong đồ họa cache.
- V472: đồng bộ preview map, khóa lưu núi theo kích thước map, nối dãy núi, chia đoạn phố dài, kiểm tra giới hạn map.
- V471: khôi phục dãy núi V467, giảm sắc hoàng hôn; V470: giới hạn viewport và zoom tối thiểu trong mép địa hình.
- BGM: khôi phục Twilight Architecture, loại bỏ nhạc piano tổng hợp cũ.
- Các mốc trên dựa vào lịch sử commit; chưa chứng nhận chạy thực tế trên điện thoại.

## Chia 5 luồng chat (không cần tạo 5 bản game)
Mỗi chat chỉ phụ trách một nhóm; tất cả đọc main mới nhất, không khôi phục nguyên file cũ.
### 1. ĐƯỜNG SÁ / GIAO THÔNG (ROAD)
D-Pad, 3 chạm P0/P1/P2, bo đường và khóa hai đầu, R, nhập làn, cao tốc, đường đôi, cầu/hầm T-1..T3, vạch kẻ, vỉa hè, metro, xe/người, đèn giao thông, trang trí đường.
Ưu tiên kiểm thử: V473 còn xoắn không; báo cáo tự nhập làn ngoài ý muốn ngày 30/12 — chưa xác minh đã sửa. Tôn trọng toggle tự nhập làn, không nhập khi người chơi không yêu cầu; kiểm tra cả đường cong và giao cắt khác tầng. Không làm hỏng nhập làn có chủ đích.
### 2. ĐỒ HỌA / THÀNH PHỐ (ART)
Theme Nắng ấm, pastel isometric vẽ tay, Hắc Hoá (xám + điểm đỏ có chọn lọc), nhà/công viên, vật liệu, bóng đổ, móng, cây đường phố, ánh sáng ngày đêm, cửa sổ, chi tiết rác/giấy. Giữ phong cách hiện tại, chi tiết nhỏ và có chủ đích. Không tự đổi terrain hay thuật toán đường.
### 3. MAP / ĐỊA HÌNH (MAP)
Các kích thước menu, skyline, map nút giao, núi/dãy núi V467/V471, sông cong, bờ cát, rừng/cỏ ngoại vi, ranh giới camera, lưu/tải theo map. Kiểm tra mọi kích thước hiện có, không lộ nền trắng, không trộn save giữa các map; không tạo lại các renderer núi cũ đã bỏ.
### 4. HIỆU NĂNG / QA (PERF)
Mục tiêu 58–60 FPS (không phải kết quả đã đo); ưu tiên Android Chrome Snapdragon 765G, kiểm tra thêm 888. Báo cáo người chơi: zoom liên tục/xa và chuyển sáng-tối có thể drop FPS; chưa xác minh đã hết. Đo FPS/frame time, draw calls và cache; kiểm tra culling, LOD, bóng/ánh sáng, allocation, cache invalidation. Test map lớn có công trình. Không hy sinh đồ họa Nắng ấm hoặc dùng filter nặng để sửa lỗi. Không tuyên bố test máy thật nếu chưa làm.
### 5. HỆ THỐNG / PHÁT HÀNH (CORE)
Menu, HUD, phiên bản, save/load, âm thanh, công cụ build/test, đồng bộ main, kiểm tra hồi quy và link GitHub Pages. Không tự xóa save hoặc tài sản ngoài yêu cầu.

## Quy trình chung cho mọi chat/agent
1. Đọc file này, xem commit mới nhất và file nguồn thực tế trên main. Phiên bản ghi ở đây có thể cũ hơn main.
2. Chỉ đọc các đoạn mã liên quan bằng search/range; không nhét toàn bộ index.html vào ngữ cảnh nhiều lần nếu tránh được.
3. Sửa tối thiểu theo nhóm được yêu cầu; giữ thay đổi mới của nhóm khác. Không rollback nguyên file, không dùng bản test cũ làm main. Nếu có thay đổi đồng thời, đọc lại blob/head trước khi ghi, không force push.
4. Thay đổi lớn hoặc rủi ro: test riêng trước; chỉ tích hợp khi được yêu cầu hoặc đã đủ căn cứ. Fix nhỏ theo yêu cầu có thể commit trực tiếp main. Bump nhãn version khi thay đổi game, không bump chỉ vì sửa tài liệu.
5. Kiểm tra cú pháp, logic liên quan, save compatibility và hồi quy; báo rõ kiểm thử nào đã/chưa làm. Xác nhận commit, phân biệt commit thành công với Pages đã deploy.
6. Cuối mỗi đợt sửa, cập nhật mục bàn giao ngắn dưới đây (phiên bản, commit, nhóm, thay đổi, test, việc còn lại). Không lưu toàn bộ hội thoại. Nếu có nhiều chat đồng thời, không ghi đè bàn giao của nhóm khác.
7. Link chơi: URL game ở trên + ?v=<phiên bản thực tế> để hỗ trợ cache busting; tham số không đảm bảo deploy đã hoàn tất.

## Lệnh mở chat mới
Chỉ cần gửi: "Phố Nhỏ ROAD", "Phố Nhỏ ART", "Phố Nhỏ MAP", "Phố Nhỏ PERF" hoặc "Phố Nhỏ CORE" kèm lỗi/ảnh.
Ý nghĩa: đọc PROJECT_STATE.md trong repo tuantu189457/Pho-NhoQ, tiếp tục từ main mới nhất, chỉ làm nhóm tương ứng và cập nhật bàn giao. Không cần hỏi lại thông tin đã có.

## Bàn giao hiện tại
| Nhóm | Mốc | Trạng thái / việc tiếp |
| --- | --- | --- |
| ROAD | M516 | Bắt cả mặt cắt 2+2/4+4; khóa độc lập cao độ hai đầu; chuyển bề rộng thẳng hàng bằng hình học M509, kiểm tra dốc và khoảng thông; không đổi map/save. 4 script qua cú pháp, 1.104 kiểm tra hình học mô phỏng (không phải test runtime), chưa test Android/Pages. Chuyển bề rộng đường cong và một đầu chưa khóa vẫn chưa hỗ trợ. Commit 94b7f24c3f22f3b738b73e73b9b184a6eb0951ff. |
| ART | V474 | Chi tiết mái/công viên đã commit; kiểm tra hình thực tế. |
| MAP | V472 | Kiểm thử tất cả kích thước, rìa map, núi và save. |
| PERF | Chưa có xác nhận mới | Đo zoom min-max, chuyển ngày/đêm trên 765G và 888. |
| CORE | M511 (918d8e64, f6b30df8) | Chặn tab cũ ghi đè save, đọc dự phòng nếu save chính lỗi, giữ thêm backup, xác nhận reset; recover-city.html liệt kê và khôi phục save cục bộ. 4 script game và script trang cứu map qua kiểm tra cú pháp; chưa test Android/IndexedDB thực tế hoặc Pages deploy. |
