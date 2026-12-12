# RPG Farm 2D

Game **Top-Down 2D Action RPG** viết bằng **Vite + TypeScript + HTML5 Canvas** (0 thư viện runtime nặng, nhẹ và dễ mở rộng).

## Tính năng hiện có (MVP)
- **Di chuyển & Chiến đấu real-time:** `WASD` / phím mũi tên, đánh thường bằng `Chuột trái` / `Space` theo hướng con trỏ.
- **4 Kỹ năng chủ động (`Q` / `Shift` hoặc `Chuột phải` / `E` / `R`):**
  - `Q` — **Xoáy Kiếm**: Chém 360° diện rộng, đẩy lùi quái.
  - `Shift` / `Chuột phải` — **Lướt Bóng**: Lướt nhanh xuyên quái, bất tử trong lúc lướt.
  - `E` — **Cầu Lửa**: Bắn cầu lửa nổ lan AOE.
  - `R` — **Bão Kiếm (Ultimate)**: Triệu hồi vòng kiếm xoay quanh người suốt 4.5s, hút máu mỗi đòn trúng.
- **Cày cấp & Cộng điểm tiềm năng (`C`):** Nhận EXP từ quái, lên cấp hồi đầy HP/MP và cộng điểm `STR / VIT / AGI / INT`.
- **Hệ thống quái theo vùng & Săn Boss:** Slime, Goblin, Sói Bóng Đêm, Xương Cung Thủ, Kỵ Sĩ Hắc Ám và **Boss** xuất hiện định kỳ mỗi 15 quái bị hạ.
- **Cửa hàng & Trang bị (`B`):** Mua Vũ khí, Giáp, Nhẫn/Phụ kiện và Bình HP/MP; tự động trang bị và cộng dồn chỉ số.
- **Tự động lưu (`localStorage`)** & hiệu ứng âm thanh tổng hợp bằng Web Audio API.

## Chạy ở máy local

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.
