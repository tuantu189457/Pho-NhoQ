# Phố Nhỏ · Perf Lab WebGL 2.2

Mở [bộ đo](perf-lab-webgl-v22.html) trên cùng điện thoại, giữ ngang màn hình và để tab ở phía trước. Nút **Xuất JSON** lưu các lượt đã hoàn tất. Tải lại trang để tiếp tục từ lượt đã lưu trong IndexedDB riêng. **Đo lại** xóa checkpoint của lab. Giữ nguyên độ phân giải, mức pin, chế độ tiết kiệm điện và nhiệt độ khởi đầu khi đối chiếu. Nghỉ 15 giây giữa các lượt chỉ giảm bớt ảnh hưởng nhiệt. Trình duyệt không cung cấp nhiệt độ chip trong báo cáo này.

Lab tái sử dụng bộ tạo cảnh của V2.1 tại main 3e8b04f và chặn ghi save trong iframe. Mỗi lượt có một iframe mới. Chạy riêng bằng cách thêm `?world=120&auto=1&houses=934&stress=1&quick=1&sample=1&arm=C&stage=4`. Dùng arm=A cho Canvas. Chỉ dùng thứ tự mặc định khi so sánh.

| Mốc | Thay đổi tích lũy |
|---|---|
| Canvas | Canvas 2D với cùng camera, seed 532, bước mô phỏng 1/60 và kịch bản sửa map |
| P0 | V2.1 tại HEAD, đo thời gian và tách đánh giá từng lượt |
| P1 | Hàng đợi tiến theo lát, nạp trước khi còn chỗ, clamp UV trong shader, giữ cache junction khi dọn theo tuổi |
| P2 | 36 ô texture 512² gồm viền 2 px, LRU, chiếu theo thế giới, chỉ upload ô thiếu hoặc bẩn, cho phép tạo raster bedding khi miss |
| P3 | Bucket hai chiều cho đèn, tái sử dụng mảng, chỉ gửi block instance thay đổi, bỏ một lần copy strip vector |
| P4 | Thêm lượt chuẩn bị sprite đêm trong khung nhìn ban đầu, tối đa 12 s kể từ đầu warmup trước khi ngừng cấp thêm lát. Ghi cả thời gian thực và đỉnh từng lát. Thử mất và khôi phục context sau phép đo |

## Đọc kết quả

- Dùng summary.core cho 105 frame đầu tương ứng log gốc. Toàn lượt có thêm 33 frame chuyển sáng tối, phá, xây và đứng yên. Kiểm tra edits và scene trước khi đối chiếu. Sửa hàng loạt dùng API footprint trên bản đồ thử. Hai lần đổi trạng thái vẫn có thể khiến cache đường chung phải tính lại.
- slowest chứa ba frame chậm nhất mỗi pha. exclusive trừ thời gian con có cùng hệ đo. inclusive và stages có thể chồng nhau. untrackedMs nằm trong đoạn được bọc. outsideCpuMs là sai khác giữa hai đồng hồ đo, gồm chờ trình duyệt và chi phí ngoài loop. Không coi đó là thời gian driver. gpuByFrame có thể thiếu mẫu vì disjoint, hàng đợi hoặc không có extension. Không đợi GPU đồng bộ.
- fullSignalChecks là tích số cảnh báo và đèn, signalChecks đếm số ứng viên đã duyệt. Bộ lọc rừng thuần bị từ chối ở thành phố có vật thể xen kẽ. Giữ thứ tự sâu gốc. Timer veh149 và npc149 bao gồm công việc trong quá trình vẽ từng vật thể. Xem thêm vehiclePainter, npcPainter, vectorCopy và submit.
- storage ước lượng byte atlas, buffer, terrain và hai surface màn hình. GPU có thể dùng thêm bộ nhớ riêng. P2 tăng ngân sách ước lượng GL từ 144 lên 184 MiB. CPU giữ cache nhà tối đa 128 MiB, cùng các canvas trung gian. Kiểm tra cả evictions và chi phí warmup. Miss bắt buộc để hiển thị đúng vẫn có thể vượt ngân sách. Vector động vẫn raster mỗi frame.
- visual so sánh RGB ở 12h và 22h sau đo với Canvas. Sai khác bao gồm khử răng cưa, nội suy và chi tiết cần kiểm tra thủ công. Trạng thái valid chỉ xác nhận tính hợp lệ của phép đo. restoreObserved xác nhận sự kiện trình duyệt, chưa kiểm chứng hình sau restore. Không dùng kết quả máy tính để nghiệm thu Android.
- Kiểm tra tại thư mục gốc bằng `node tools/build-game.cjs --check` và `node tools/check-webgl22.cjs`. Lab không thay đổi index.html.
