# English-Lab

<p align="center">
  <img src="assets/logo.png" alt="English-Lab logo" width="96">
</p>

**English-Lab** là một trang web học tiếng Anh trực quan, giúp người học ôn luyện từ vựng, nắm vững ngữ pháp, theo dõi tiến độ và rèn phản xạ qua trò chơi tương tác.

## ✨ Tính năng

### 📖 Học từ vựng
- Tìm kiếm từ và cụm từ theo chủ đề.
- Phát âm từ bằng giọng Anh–Mỹ hoặc Anh–Anh.
- Tạo chủ đề và thêm, sửa, xóa từ cá nhân.
- Học qua flashcard, câu hỏi trắc nghiệm, nghe và bài tập ghép nghĩa.
- Ôn tập theo lịch spaced repetition và đánh dấu từ đã học.

### ✍️ Học ngữ pháp
- Học các chủ điểm ngữ pháp qua phần giải thích ngắn gọn.
- Xem công thức, cách dùng và ví dụ dễ hiểu.
- Làm bài luyện tập sau mỗi bài học.
- Theo dõi số bài đã hoàn thành, điểm cao nhất và câu cần ôn lại.

### 🎮 Word Rush
- Trò chơi ghép từ với nghĩa trong vòng 60 giây.
- Chọn một trong bốn đáp án bằng chuột hoặc bàn phím `1`–`4`.
- Hệ thống điểm, combo, thống kê cá nhân và hiệu ứng âm thanh.
- Lưu điểm cao nhất, số lượt chơi và chuỗi combo tốt nhất.

### 📊 Theo dõi tiến độ
- Tổng hợp tiến độ học từ vựng và ngữ pháp.
- Xem số từ cần ôn, từ đã lên lịch và từ chưa học.
- Theo dõi kết quả từng chủ điểm và thành tích Word Rush.
- Dữ liệu được lưu trực tiếp trên trình duyệt bằng `localStorage`; không cần tài khoản hay máy chủ.

### 🌙 Giao diện thân thiện
- Hỗ trợ chế độ sáng/tối.
- Giao diện đáp ứng trên máy tính, máy tính bảng và điện thoại.
- Có hiệu ứng chuyển động nhẹ, đồng thời tôn trọng chế độ giảm chuyển động của người dùng.

## 📁 Cấu trúc dự án

```text
English-Lab/
├── assets/          # Logo và tài nguyên hình ảnh
├── css/             # Giao diện chung và từng trang
├── data/            # Dữ liệu từ vựng và ngữ pháp
├── js/              # Logic chính của trang và các chức năng học tập
├── pages/           # Trang từ vựng, ngữ pháp, trò chơi và tiến độ
├── index.html       # Trang chủ
├── CHANGELOG.txt    # Lịch sử thay đổi
└── README.md
```

## 🚀 Cách chạy

English-Lab là trang web tĩnh, vì vậy bạn không cần cài đặt framework hay thư viện.

### Cách 1: Mở trực tiếp
Mở file `index.html` bằng trình duyệt.

### Cách 2: Chạy bằng Live Server
1. Mở thư mục dự án trong VS Code.
2. Cài tiện ích **Live Server** nếu chưa có.
3. Nhấn chuột phải vào `index.html`.
4. Chọn **Open with Live Server**.

## 🛠 Công nghệ sử dụng

- HTML5
- CSS3
- JavaScript thuần
- Web Storage API
- Web Audio API
- Web Speech API
- JSON

## 🔒 Lưu trữ dữ liệu

Tiến độ, chủ đề từ vựng cá nhân và tùy chọn giao diện được lưu trong trình duyệt trên thiết bị đang sử dụng. Xóa dữ liệu trang web sẽ làm mất tiến độ đã lưu.

## 🧭 Các trang trong ứng dụng

- `index.html` — Trang chủ và chọn lộ trình học.
- `pages/vocabulary.html` — Học và ôn từ vựng.
- `pages/grammar.html` — Học ngữ pháp và làm bài luyện tập.
- `pages/game.html` — Chơi Word Rush.
- `pages/progress.html` — Xem thống kê và tiến độ học tập.

## 📝 Giấy phép

Xem file `LICENSE` để biết thêm thông tin về giấy phép sử dụng của dự án.
