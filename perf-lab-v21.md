# Phố Nhỏ · Perf Lab V21

[Chạy 934 nhà](https://tuantu189457.github.io/Pho-NhoQ/perf-lab-v21.html?world=120&auto=1&stress=1&houses=934) · [Sáu mức tải](https://tuantu189457.github.io/Pho-NhoQ/perf-lab-v21.html?suite=1&quick=1) · [Đối chiếu hai phiên bản](https://tuantu189457.github.io/Pho-NhoQ/perf-lab-v21.html?suite=1&quick=1&compare=1)

**Chưa đạt 58–60 FPS.** Đây là thử nghiệm trên Chromium 141 headless Linux x86-64. Chưa có số đo Snapdragon 765G hay 888. Trang thử nghiệm chạy riêng, chặn đọc save thành phố và chặn ghi. Game chính chưa tích hợp V21.

## Điểm đáng chú ý

- Map trống giảm từ 34,89 xuống 32,96 FPS trung bình. Không có cơ sở để bật toàn bộ các thay đổi theo mặc định.
- Với 934 nhà, pan tăng từ 0,62 lên 1,78 FPS, zoom từ 0,685 lên 3,814. Đứng yên giảm từ 10,38 xuống 9,54, ngày đêm từ 2,53 xuống 2,40 và hồi phục từ 8,40 xuống 7,06. Cả 42 khung của V21 đều vượt 50 ms. P95 phần vẽ nút giao khi pan giảm từ 1.070,7 xuống 41,4 ms nhưng lớp nền vẫn mất 455,7 ms ở P95.
- Ở cùng tải, 504 sprite được chuẩn bị trước trên V21. Số lần dựng trong lúc đo lại tăng từ 341 lên 687, tổng thời gian dựng tăng từ 785,3 lên 1.589,2 ms. Trong đó 377 lần trượt cache rơi vào pha ngày đêm của V21. Đối chứng chỉ có 5 lần trượt ở pha này, có thể bỏ lỡ mốc chuyển sáng khi một khung kéo dài quá lâu. Chưa thể kết luận về chi phí hai lần chuyển tương đương.
- Trên full map, V21 chỉ vẽ được 2 khung pan, 1 khung zoom và 2 khung ngày đêm. Pha pan có 1 khung dài 38.912,4 ms trong V20.6, so với tối đa 2.683,7 ms ở V21. Nền P95 khi zoom 2.227,9 ms. Lượt chạy toàn bộ V21 mất khoảng 79 giây từ khi mở trang, kể cả nạp. FPS trong bảng loại thời gian nạp. Cần xử lý dựng nền và phần khởi tạo nút giao trước khi cân nhắc tích hợp.
- Ở 934 nhà, V21 tránh 2.556 lần blit trên canvas đích. Số này bao gồm các cụm chỉ có nhà hoặc chỉ có cây. Trong lượt 300 nhà có cả cụm hỗn hợp.

## Kết quả theo tải

FPS tính từ tổng số khung đã vẽ chia cho tổng thời gian năm pha. Các cột thao tác dùng FPS riêng của V21. Xem bảng chi tiết bên dưới để đối chiếu cùng pha.


| Nhà | Ô đường | V20.6 | V21 | Đứng yên | Pan | Zoom | Ngày → đêm | Hồi phục |
|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 34.892 | 32.958 | 16.472 | 34.835 | 36.462 | 37.558 | 34.688 |
| 100 | 860 | 5.732 | 6.688 | 21.190 | 2.229 | 2.402 | 5.265 | 11.930 |
| 300 | 860 | 3.381 | 7.213 | 13.542 | 2.497 | 4.793 | 6.061 | 18.019 |
| 600 | 860 | 2.837 | 5.516 | 11.581 | 1.606 | 5.675 | 2.020 | 13.966 |
| 934 | 860 | 3.211 | 3.962 | 9.539 | 1.783 | 3.814 | 2.395 | 7.060 |
| 5.998 (full) | 5184 | 0.279 | 2.615 | 14.228 | 0.423 | 0.416 | 0.450 | 10.750 |

## Cách đọc phép đo

- Mốc M532 tại `721f9359196ae78873df8f91b1b7e432d3cc0a26`. Lab độc lập tại `8dd333ee6ba015af80b2b1ad9a4d00108b83abdb`. Hai bên dùng chế độ B của lab gốc, cùng High, 100%, trần 60 FPS, sprite ×1,5, DPR 1,4375 và viewport 1004 × 420. Bản so sánh chỉ thay bộ điều khiển đo, khóa cấu hình và tạo tải.
- Map 120 × 120, camera (0, 2023). Zoom khởi đầu 0,55 ở đô thị, khoảng 0,106 ở map trống. Tải 100–934 dùng vùng 48 × 48 và cùng 860 ô đường. Full dùng lưới đất nhân tạo 100% với 5.184 ô đường, kiểm tra diện tích trống từng ô và bỏ bước kiểm tra điều kiện đặt nhà của gameplay. Chỉ dùng để đo render.
- Bảng dùng một lượt nhanh mỗi cấu hình, seed 442. Map trống và 100 nhà được đo lại qua bộ chạy tự động, mỗi lượt nạp iframe mới. Các tải khác mở trang mới. File JSON xuất từ bốn lượt kiểm tra tự động khớp dữ liệu trong trình duyệt. Làm nóng 1,5 giây khi trống và 3,5 giây khi có nhà. V21 dành tối đa 1,3 giây đầu cho hàng đợi trong màn nạp. Pha đứng yên 1,25 giây, pan 3 giây, zoom 2 giây, đổi ngày đêm 1,25 giây và hồi phục 1,25 giây. CPU bận có thể kéo dài pha. Cùng quỹ đạo theo thời gian nhưng máy chậm có thể bỏ qua một số vị trí hoặc mốc đổi đèn.
- FPS theo pha lấy trực tiếp từ bộ đo. FPS chung tính lại từ số khung và thời gian xuất ra (làm tròn 0,01 giây). P95/P99 lấy theo hạng gần trên, bao gồm khoảng từ đầu khung cuối tới hết pha. Với ít khung hai số thường trùng mức lớn nhất. Một khung không đủ đánh giá độ mượt. Đây là kết quả thăm dò trên máy dùng chung, chưa đủ để khẳng định mức tăng ổn định.
- JSON V20.6 do người chơi gửi dùng Auto mức 0, 934 nhà. Hai lượt B có 597.061 hit, 1.658 miss, 0 eviction và 867 lần dựng nền trong lúc đo. Quét alpha 25.075,7 ms trong tổng 26.714,6 ms dựng sprite. Không lấy FPS máy đó làm mẫu đối chứng cho Chromium.

## Cache và thời gian dựng

Hit, miss, loại bỏ, số lần dựng và thời gian là chênh lệch trong năm pha. Dựng trước là số lần hàng đợi dựng trước pha đầu. MiB là ước tính RGBA từ kích thước canvas, không bao gồm toàn bộ heap, GPU, bộ nhớ native của Path2D hay bản sao tạm.

| Nhà | Bản | Hit | Miss | Hit % | Loại bỏ | Đỉnh nhà MiB | Dựng trước | Dựng khi đo | Dựng ms | Quét main ms | Nhóm cuối MiB | Đỉnh raster giao MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 20.6 | 0 | 0 | — | 0 | 0.0 | 0 | 0 | 0 | 0 | 0.0 | 0.0 |
| 0 | 21 | 0 | 0 | — | 0 | 0.0 | 0 | 0 | 0 | 0 | 3.16 | 0.0 |
| 100 | 20.6 | 1375 | 102 | 93.09 | 0 | 7.86 | 36 | 102 | 414.2 | 231.3 | 0.0 | 6.97 |
| 100 | 21 | 1440 | 27 | 98.16 | 0 | 10.15 | 149 | 27 | 133.9 | 0 | 11.91 | 6.97 |
| 300 | 20.6 | 5385 | 196 | 96.49 | 0 | 15.99 | 1 | 196 | 826.6 | 372.5 | 0.0 | 6.97 |
| 300 | 21 | 8837 | 17 | 99.81 | 0 | 30.81 | 566 | 17 | 75.2 | 0 | 11.87 | 6.97 |
| 600 | 20.6 | 14215 | 496 | 96.63 | 0 | 44.68 | 2 | 496 | 1359.0 | 602.8 | 0.0 | 0.0 |
| 600 | 21 | 21641 | 458 | 97.93 | 0 | 55.05 | 300 | 458 | 1246.8 | 0 | 11.81 | 6.97 |
| 934 | 20.6 | 21209 | 341 | 98.42 | 0 | 45.49 | 1 | 341 | 785.3 | 356.9 | 0.0 | 6.97 |
| 934 | 21 | 24204 | 687 | 97.24 | 0 | 82.42 | 504 | 687 | 1589.2 | 0 | 11.83 | 6.97 |
| 5.998 (full) | 20.6 | 18962 | 989 | 95.04 | 0 | 78.41 | 2 | 989 | 3217.1 | 1486.6 | 0.0 | 0.0 |
| 5.998 (full) | 21 | 23280 | 1329 | 94.6 | 0 | 116.19 | 366 | 1329 | 2439.3 | 0 | 11.89 | 0.0 |

## Tái sử dụng trong V21

Số liệu dưới đây tính trong năm pha. Lệnh tiết kiệm là số lần blit bỏ được trên canvas đích nhờ ghép cụm, chưa trừ chi phí dựng cụm. Cột đường đếm số lớp Path2D dùng lại.

| Nhà | Khung sprite từ hình học | Gửi worker | Trúng thứ tự | Cụm đã vẽ | Cụm nhà + cây | Blit tiết kiệm | Lớp đường | Tra lại điểm cắt | Raster hit | Raster dựng |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 233 | 1617 | 0 | 8085 | 0 | 0 | 0 | 0 |
| 100 | 27 | 0 | 0 | 1587 | 243 | 4140 | 14 | 12076 | 0 | 1 |
| 300 | 17 | 0 | 0 | 1599 | 637 | 4219 | 14 | 12076 | 0 | 1 |
| 600 | 458 | 0 | 0 | 995 | 93 | 3673 | 14 | 12076 | 0 | 1 |
| 934 | 687 | 0 | 0 | 673 | 0 | 2556 | 14 | 12076 | 0 | 1 |
| 5.998 (full) | 1329 | 0 | 0 | 1149 | 0 | 4689 | 28 | 146688 | 0 | 0 |

## Thời gian theo pha

Đơn vị ms trừ FPS và số khung. Cột >50 đếm khung hình, các cột sau P99 là P95 từng công đoạn. Dấu gạch chỉ công đoạn không có mẫu. Các công đoạn có thể lồng nhau.

### 0 nhà

| Bản | Pha | Khung | FPS | >50 | P95 | P99 | CPU | Render | Nền | Nút giao | Hàng đợi | Sort | Sprite | Nhà | Cụm tĩnh | Vẽ | Cảnh báo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20.6 | idle | 27 | 21.285 | 8 | 85.4 | 92.2 | 58.7 | 58.5 | 49.3 | — | 0.4 | 3.1 | — | — | — | 20.8 | 0 |
| 20.6 | pan | 119 | 39.610 | 14 | 74.9 | 97.3 | 55 | 54.9 | 49.9 | — | 0.3 | 3.9 | — | — | — | 6.1 | 0 |
| 20.6 | zoom | 70 | 34.977 | 8 | 67.9 | 257.9 | 48.9 | 48.9 | 46.7 | 0.2 | 0.3 | 4.3 | — | — | — | 2 | 0 |
| 20.6 | day-night | 46 | 36.659 | 8 | 77.2 | 98.8 | 58.4 | 58.3 | 56 | 0.1 | 0.8 | 6.3 | — | — | — | 6.3 | 0 |
| 20.6 | recovery | 44 | 35.063 | 6 | 68.6 | 77.1 | 48.2 | 48.1 | 43.8 | — | 0.4 | 6.4 | — | — | — | 2.8 | 0 |
| 21 | idle | 21 | 16.472 | 11 | 100.8 | 104.7 | 70 | 70 | 54.5 | — | 0.2 | 6.3 | — | — | 16.2 | 22.1 | 0 |
| 21 | pan | 105 | 34.835 | 14 | 85.1 | 92.1 | 63.2 | 63.1 | 55.2 | — | 0.4 | 6.4 | — | — | 12.1 | 6.4 | 0 |
| 21 | zoom | 74 | 36.462 | 7 | 75.3 | 257.3 | 59.9 | 59.9 | 52.9 | 0.2 | 0.3 | 3.9 | — | — | — | 1.8 | 0 |
| 21 | day-night | 47 | 37.558 | 5 | 67.6 | 171.9 | 55.7 | 55.6 | 52.1 | 0 | 0.6 | 3.5 | — | — | — | 4.1 | 0 |
| 21 | recovery | 46 | 34.688 | 5 | 85.7 | 91.6 | 70.5 | 70.4 | 66 | — | 0.4 | 3 | — | — | — | 4.9 | 0 |

### 100 nhà

| Bản | Pha | Khung | FPS | >50 | P95 | P99 | CPU | Render | Nền | Nút giao | Hàng đợi | Sort | Sprite | Nhà | Cụm tĩnh | Vẽ | Cảnh báo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20.6 | idle | 28 | 22.242 | 4 | 138.1 | 185.1 | 116.8 | 116.6 | 101.2 | — | 2.1 | 3.3 | 8.7 | 0.3 | — | 10.2 | 1.5 |
| 20.6 | pan | 3 | 0.755 | 3 | 1350.6 | 1350.6 | 1322.5 | 1322.4 | 1305.4 | 1018.2 | 3.7 | 2.1 | 183.2 | 184.8 | — | 192.8 | 1.6 |
| 20.6 | zoom | 2 | 0.736 | 2 | 1496.8 | 1496.8 | 1461 | 1460.8 | 1209.1 | 996.5 | 5.7 | 2.8 | 74.1 | 79.9 | — | 90.4 | 21.2 |
| 20.6 | day-night | 6 | 3.366 | 3 | 1475.7 | 1475.7 | 1449.5 | 1448.9 | 1431.4 | 1018.2 | 17.8 | 1.7 | 5.3 | 0.2 | — | 7.3 | 12.7 |
| 20.6 | recovery | 24 | 18.981 | 6 | 116.6 | 129.6 | 94.1 | 92.9 | 83.2 | — | 3.1 | 5.1 | 5.8 | 0.5 | — | 10.9 | 2.2 |
| 21 | idle | 27 | 21.190 | 5 | 134 | 134.6 | 102.9 | 102.8 | 93 | — | 1.5 | 2.6 | — | — | 9.8 | 15.5 | 1.4 |
| 21 | pan | 7 | 2.229 | 7 | 613.5 | 613.5 | 583 | 582.8 | 553.6 | 80.4 | 13.2 | 3.7 | 27 | — | 29 | 30.9 | 1.5 |
| 21 | zoom | 5 | 2.402 | 5 | 607.6 | 607.6 | 578.3 | 578 | 448.3 | 207.4 | 11.9 | 3.9 | — | — | 147.6 | 368.6 | 2.8 |
| 21 | day-night | 8 | 5.265 | 4 | 611.9 | 611.9 | 582.5 | 582.2 | 432.2 | 68.9 | 25.6 | 4 | 99.9 | — | 105.8 | 113.9 | 2.4 |
| 21 | recovery | 15 | 11.930 | 11 | 213.7 | 213.7 | 148 | 147.8 | 138.5 | — | 6.2 | 4.2 | — | — | 15.6 | 44.7 | 7.7 |

### 300 nhà

| Bản | Pha | Khung | FPS | >50 | P95 | P99 | CPU | Render | Nền | Nút giao | Hàng đợi | Sort | Sprite | Nhà | Cụm tĩnh | Vẽ | Cảnh báo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20.6 | idle | 16 | 12.300 | 7 | 252.9 | 252.9 | 171.2 | 170.5 | 130.3 | — | 7 | 3.2 | 24.5 | 22.1 | — | 85.6 | 67 |
| 20.6 | pan | 2 | 0.500 | 2 | 2157.9 | 2157.9 | 2116.4 | 2116.2 | 1774.5 | 1381.6 | 12.1 | 4.1 | 288.4 | 299.6 | — | 316.4 | 2.4 |
| 20.6 | zoom | 2 | 0.700 | 2 | 1500.4 | 1500.4 | 1468.1 | 1467.8 | 1363.3 | 985.3 | 9.9 | 6.9 | 153.9 | 156.8 | — | 166.5 | 4.3 |
| 20.6 | day-night | 5 | 3.100 | 4 | 1277.4 | 1277.4 | 1245.7 | 1245.4 | 1227.4 | 913 | 14.4 | 3.6 | 5 | 2.8 | — | 11.1 | 3.2 |
| 20.6 | recovery | 15 | 7.300 | 4 | 1470.8 | 1470.8 | 1436 | 1435.8 | 1401.8 | 1045.3 | 19.4 | 12.3 | 4.7 | 2.3 | — | 9.7 | 14.6 |
| 21 | idle | 17 | 13.542 | 5 | 491.1 | 491.1 | 444.4 | 444 | 406.4 | 28.1 | 22.1 | 2.3 | — | — | 5.2 | 9.3 | 6.5 |
| 21 | pan | 8 | 2.497 | 8 | 615.4 | 615.4 | 575.2 | 574.9 | 522.5 | 53.8 | 15.5 | 11.8 | — | — | 6.8 | 17.6 | 3.3 |
| 21 | zoom | 10 | 4.793 | 9 | 599.1 | 599.1 | 502.1 | 501.8 | 399.1 | 205.5 | 13.9 | 7.6 | — | — | 82.3 | 183.4 | 4.1 |
| 21 | day-night | 8 | 6.061 | 4 | 535.3 | 535.3 | 513.2 | 513 | 367.4 | 99.5 | 39.9 | 12.8 | 75.1 | — | 82.5 | 91.5 | 3.8 |
| 21 | recovery | 23 | 18.019 | 4 | 142.9 | 239.3 | 110.5 | 110 | 95 | — | 2.5 | 2.1 | — | — | 8.2 | 12.1 | 2.4 |

### 600 nhà

| Bản | Pha | Khung | FPS | >50 | P95 | P99 | CPU | Render | Nền | Nút giao | Hàng đợi | Sort | Sprite | Nhà | Cụm tĩnh | Vẽ | Cảnh báo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20.6 | idle | 15 | 11.356 | 14 | 171.7 | 171.7 | 135 | 134.6 | 115.3 | — | 25.1 | 4.8 | 6.9 | 7.9 | — | 18 | 7.9 |
| 20.6 | pan | 3 | 0.732 | 3 | 1463.9 | 1463.9 | 1436.5 | 1436.3 | 1411.4 | 1009.9 | 5.2 | 6.4 | 180 | 190.2 | — | 203.1 | 2.1 |
| 20.6 | zoom | 4 | 1.897 | 4 | 1795.1 | 1795.1 | 1755.7 | 1754.8 | 1711.3 | 1076.6 | 10.5 | 11.9 | 11.7 | 11.8 | — | 17.4 | 6.9 |
| 20.6 | day-night | 9 | 2.454 | 9 | 2837.7 | 2837.7 | 2798 | 2771.2 | 1636.7 | 1284.4 | 22.1 | 8.9 | 1033.9 | 1074.1 | — | 1105.6 | 7.5 |
| 20.6 | recovery | 5 | 3.349 | 3 | 1231.3 | 1231.3 | 1196.3 | 1196 | 1143.2 | 812.2 | 37.1 | 3.6 | — | 4.3 | — | 8.8 | 3.8 |
| 21 | idle | 15 | 11.581 | 15 | 157.9 | 157.9 | 147.1 | 146.7 | 98.8 | — | 9.8 | 6 | — | — | 42.8 | 51.1 | 11.9 |
| 21 | pan | 5 | 1.606 | 5 | 959.8 | 959.8 | 872 | 871 | 531.7 | 53.6 | 4.1 | 8.2 | 313.8 | — | 330.2 | 341.9 | 4.2 |
| 21 | zoom | 12 | 5.675 | 12 | 463.6 | 463.6 | 428.3 | 428.1 | 366.6 | 126.3 | 7.5 | 14.8 | — | — | 30.9 | 39 | 5 |
| 21 | day-night | 4 | 2.020 | 3 | 1306.3 | 1306.3 | 1267.9 | 1267.2 | 397.6 | 70.1 | 27.7 | 4.1 | 787.7 | — | 823.2 | 838.7 | 12 |
| 21 | recovery | 18 | 13.966 | 12 | 172.5 | 172.5 | 153.3 | 152.4 | 75.5 | — | 28.3 | 8 | — | — | 39 | 47.1 | 6.8 |

### 934 nhà

| Bản | Pha | Khung | FPS | >50 | P95 | P99 | CPU | Render | Nền | Nút giao | Hàng đợi | Sort | Sprite | Nhà | Cụm tĩnh | Vẽ | Cảnh báo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20.6 | idle | 14 | 10.383 | 14 | 154.1 | 154.1 | 142.3 | 141.9 | 77.9 | — | 2.8 | 6.5 | 18.4 | 85.4 | — | 94.3 | 15.3 |
| 20.6 | pan | 2 | 0.619 | 2 | 1652.7 | 1652.7 | 1620.1 | 1619.7 | 1446.9 | 1070.7 | 4.1 | 8.6 | 201.9 | 206.6 | — | 214.2 | 4.3 |
| 20.6 | zoom | 2 | 0.685 | 2 | 1619.8 | 1619.8 | 1593.7 | 1593.4 | 1213.9 | 926 | 9.1 | 10.5 | 355 | 397.1 | — | 410.4 | 4.4 |
| 20.6 | day-night | 5 | 2.533 | 5 | 1539.1 | 1539.1 | 1526.4 | 1525.3 | 1450.6 | 1001.4 | 47.3 | 12.7 | 3.1 | 48.4 | — | 59.1 | 8.8 |
| 20.6 | recovery | 12 | 8.399 | 12 | 236.1 | 236.1 | 227 | 226.5 | 141.1 | — | 5.7 | 8.2 | 5 | 151.5 | — | 170.8 | 24.1 |
| 21 | idle | 13 | 9.539 | 13 | 180.9 | 180.9 | 164.6 | 164.2 | 102.1 | — | 10.9 | 8.3 | — | — | 89 | 97.5 | 53.3 |
| 21 | pan | 6 | 1.783 | 6 | 724.8 | 724.8 | 683.4 | 683.1 | 455.7 | 41.4 | 5.4 | 15.6 | 296.3 | — | 309.6 | 313.1 | 7.1 |
| 21 | zoom | 8 | 3.814 | 8 | 564.4 | 564.4 | 544 | 543.9 | 454.7 | 165 | 12.7 | 15.6 | — | — | 41.4 | 56.2 | 11.4 |
| 21 | day-night | 6 | 2.395 | 6 | 1527.7 | 1527.7 | 1506.6 | 1506.2 | 490.5 | 89.3 | 32.2 | 14 | 952.9 | — | 1024.4 | 1041.4 | 6.8 |
| 21 | recovery | 9 | 7.060 | 9 | 539.4 | 539.4 | 524.1 | 523.9 | 404.3 | 26.1 | 59.1 | 5 | — | — | 52.3 | 58 | 4.8 |

### 5.998 (full) nhà

| Bản | Pha | Khung | FPS | >50 | P95 | P99 | CPU | Render | Nền | Nút giao | Hàng đợi | Sort | Sprite | Nhà | Cụm tĩnh | Vẽ | Cảnh báo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20.6 | idle | 10 | 7.592 | 10 | 310.3 | 310.3 | 294.2 | 291.2 | 169.8 | — | 35.4 | 6.1 | 22.2 | 60.5 | — | 83.5 | 15 |
| 20.6 | pan | 1 | 0.026 | 1 | 38912.4 | 38912.4 | 38881.1 | 38880.6 | 37868 | 37347.4 | 8.3 | 7.2 | 959.5 | 981.6 | — | 990.2 | 1.5 |
| 20.6 | zoom | 1 | 0.033 | 1 | 30144.2 | 30144.2 | 30126.4 | 30125.9 | 30042.5 | 29236.9 | 11.9 | 12.8 | 3 | 35.4 | — | 43.8 | 6.6 |
| 20.6 | day-night | 2 | 0.056 | 2 | 35139.5 | 35139.5 | 35097.1 | 35096.2 | 32023.1 | 31099.7 | 718.8 | 2.5 | 2198.7 | 2310.1 | — | 2338.6 | 10.7 |
| 20.6 | recovery | 16 | 12.400 | 15 | 177.8 | 177.8 | 157.1 | 155.7 | 78.3 | — | 27.5 | 3.3 | — | 49.6 | — | 61.9 | 8.8 |
| 21 | idle | 18 | 14.228 | 15 | 124.8 | 124.8 | 112.9 | 112.2 | 66.1 | — | 8.6 | 5 | — | — | 38.1 | 43.2 | 16.7 |
| 21 | pan | 2 | 0.423 | 2 | 2683.7 | 2683.7 | 2658.9 | 2658.7 | 1600.8 | 947.8 | 6.6 | 10.9 | 947.1 | — | 1010.1 | 1023.2 | 12.3 |
| 21 | zoom | 1 | 0.416 | 1 | 2403 | 2403 | 2340.3 | 2339.8 | 2227.9 | 1151.7 | 15.9 | 25.5 | — | — | 49.6 | 58 | 7.3 |
| 21 | day-night | 2 | 0.450 | 2 | 3687.3 | 3687.3 | 3638.8 | 3638.5 | 1916.1 | 1082.2 | 741.9 | 3.1 | 864.3 | — | 953 | 968.1 | 8.8 |
| 21 | recovery | 14 | 10.750 | 11 | 205.3 | 205.3 | 179.6 | 179.2 | 88.8 | — | 35.8 | 3.2 | — | — | 43.3 | 54.9 | 13.4 |

## Phạm vi thay đổi và kiểm tra hình ảnh

- Bắt tọa độ hình học khi vẽ, tính cả ma trận, nét viền, mái và chữ. Hình chưa xác định dùng worker OffscreenCanvas tối đa bốn ảnh đang xử lý. Khi không có worker, giữ canvas gốc. Giới hạn nhà 128 MiB, cụm 12 MiB, raster dùng chung 48 MiB trong đó nút giao tối đa 24 MiB.
- Dự báo thời gian theo từng loại nhà trước khi nhận việc và hoãn khi thiếu ngân sách. Các lượt đô thị không phải dùng worker khi đo. Nhánh dự phòng chưa được kiểm chứng trên Android. Sprite bắt buộc hiện ngay vẫn có thể dựng đồng bộ. Không có bảo đảm mỗi lần dựng sẽ xong trong 16,67 ms.
- Chỉ ghép sprite liên tiếp theo thứ tự đã xử lý che khuất. Khi thay ảnh, tỉ lệ hoặc pha pixel, khóa ghép đổi. Dữ liệu topology và Path2D theo scope đường, phiên bản lưới và kích thước mặt cắt. Tách riêng vật liệu ngày đêm, giữ đường cong ở luồng gốc. Duy trì Canvas 2D và atlas hiện có ở các nhánh phù hợp. Chưa thử chuyển WebGL.
- Lần kiểm tra tách khỏi benchmark đã đối chiếu khung hình học với alpha thực của 431 và 1.453 sprite ở hai tải 300 và 934, không thấy pixel bị cắt. 34 cụm xen nhà và cây trên nền thử, 11.290.356 giá trị kênh, sai lệch tối đa 1/255. Chưa so khớp toàn khung cho mọi góc zoom, cầu, hầm, metro và mọi kiểu nút giao. Chưa đủ điều kiện tích hợp.
- Mã ghép từ manifest khớp SHA blob index của GitHub. Kiểm tra cú pháp 12 tổ hợp trang đo, 64 ca sắp xếp, 5 ca vòng đời cache nút giao và 1.000 ca so sánh điểm cắt vạch. Các phép đo hoàn tất không ghi nhận lỗi render. Để chạy dài hơn, bỏ tham số `quick=1`. Giữ tab ở tiền cảnh, dùng nút Xuất JSON để lấy toàn bộ số liệu.
