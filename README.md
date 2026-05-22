# WebDrop 🚀

[![English](https://img.shields.io/badge/Language-English-blue)](#english-version)
[![Vietnamese](https://img.shields.io/badge/Ngôn_ngữ-Tiếng_Việt-red)](#phiên-bản-tiếng-việt)

---

<a name="english-version"></a>
## 🇺🇸 English Version

**WebDrop** is a fast, secure, and modern tool designed for educators, students, and personal users to easily share HTML files (such as presentations, interactive documents, or mini-sites). With a simple drag-and-drop interface, WebDrop automatically hosts your files via GitHub Pages and generates instant QR codes and short links for effortless sharing.

### ✨ Features
* **Batch Uploading:** Drag and drop multiple HTML files at once. The system handles them sequentially without rate-limiting issues.
* **Automated Free Hosting:** Utilizes the GitHub API to directly create a repository and host your files on your personal GitHub Pages for free.
* **Instant QR Code Generation:** Automatically generates a high-quality QR code for every uploaded file. You can download the QR codes as beautiful PNG cards with a single click.
* **Local History Tracking:** Keeps track of your previously deployed links directly in your browser's local storage so you can retrieve your QR codes anytime.
* **Dark Premium UI:** A sleek, glassmorphism-inspired dark mode interface for the best user experience.
* **100% Client-Side Security:** Your GitHub Personal Access Token is never stored on any external server. It is saved securely in your browser's `localStorage` and sent directly to the GitHub API via a local proxy.

### 🚀 Quick Start

Due to CORS restrictions when communicating directly with the GitHub API from a browser, a lightweight local proxy server is included.

#### Prerequisites
- [Node.js](https://nodejs.org/) installed on your machine.

#### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/webdrop.git
   cd webdrop
   ```
2. Start the local server (no extra dependencies required as it uses built-in Node modules):
   ```bash
   node server.js
   ```
   *(Windows users can simply double-click the `start.bat` file)*
3. Your browser will automatically open at `http://localhost:3000`.

### ⚙️ Configuration (GitHub Token)
To allow WebDrop to upload files to your GitHub account:
1. Go to [GitHub Developer Settings](https://github.com/settings/tokens).
2. Generate a new token (classic) with the `repo` scope (Full control of private repositories).
3. Open WebDrop, click the Settings ⚙️ icon in the top right corner, and paste your token.

---

<a name="phiên-bản-tiếng-việt"></a>
## 🇻🇳 Phiên bản Tiếng Việt

**WebDrop** là một công cụ tiện lợi, an toàn và hiện đại dành cho giáo viên, học sinh và cá nhân để chia sẻ nhanh các file HTML (bài giảng, tài liệu tương tác, v.v.) lên mạng. Chỉ với một thao tác kéo thả, WebDrop sẽ tự động host file của bạn lên GitHub Pages và tạo ngay mã QR cũng như Link trang web để chia sẻ.

### ✨ Tính năng nổi bật
* **Upload hàng loạt (Batch Upload):** Kéo thả nhiều file HTML cùng lúc. Hệ thống sẽ tự động xếp hàng và xử lý tuần tự mà không lo lỗi.
* **Hosting tự động và miễn phí:** Sử dụng GitHub API để khởi tạo repository và host file trực tiếp lên kho chứa GitHub cá nhân của bạn thông qua GitHub Pages.
* **Tạo mã QR tức thì:** Tự động tạo mã QR chất lượng cao cho mỗi trang được upload. Hỗ trợ tải toàn bộ mã QR dưới dạng thẻ ảnh PNG cực đẹp chỉ với một nút bấm.
* **Lưu trữ lịch sử cục bộ:** Lưu trữ lịch sử các link đã deploy ngay trong trình duyệt (`localStorage`) để bạn xem lại hoặc lấy lại mã QR bất cứ lúc nào.
* **Giao diện Dark Premium:** Thiết kế cực kỳ mượt mà, trực quan với hiệu ứng kính (glassmorphism) hiện đại mang lại cảm giác cao cấp.
* **Bảo mật tuyệt đối 100%:** Token GitHub của bạn không bao giờ bị lưu trên bất kỳ máy chủ bên thứ 3 nào. Nó chỉ nằm an toàn trong trình duyệt của bạn.

### 🚀 Hướng dẫn cài đặt và chạy thử

Dự án không yêu cầu cài đặt framework hay thư viện phức tạp. Tuy nhiên, do giới hạn bảo mật (CORS) của trình duyệt khi giao tiếp với API của GitHub, bạn cần chạy một local server nhẹ (proxy) đi kèm.

#### Yêu cầu
- Máy tính đã cài đặt [Node.js](https://nodejs.org/).

#### Cài đặt
1. Clone repository này về máy của bạn:
   ```bash
   git clone https://github.com/your-username/webdrop.git
   cd webdrop
   ```
2. Khởi động server (không cần `npm install` vì server dùng module có sẵn của Node.js):
   ```bash
   node server.js
   ```
   *(Người dùng Windows có thể click đúp trực tiếp vào file `start.bat` để khởi chạy ngay lập tức)*
3. Trình duyệt sẽ tự động mở trang web tại địa chỉ `http://localhost:3000`.

### ⚙️ Cấu hình GitHub Token
Để ứng dụng có quyền đẩy file lên GitHub của bạn, bạn cần cung cấp một Personal Access Token.
1. Truy cập [GitHub Developer Settings](https://github.com/settings/tokens).
2. Nhấn "Generate new token (classic)" và tích chọn quyền `repo` (Full control of private repositories).
3. Mở web WebDrop, bấm vào biểu tượng Cài đặt ⚙️ ở góc phải bên trên và dán Token của bạn vào.

---

## 🤝 Contributing / Đóng góp
Mọi đóng góp (Issue, Pull Request) đều được chào đón nồng nhiệt! Vui lòng đọc `SECURITY.md` trước khi báo cáo các vấn đề liên quan đến bảo mật. 
*Contributions are highly appreciated. Please read `SECURITY.md` before reporting security vulnerabilities.*

## 📄 License / Giấy phép
Dự án được phân phối dưới giấy phép **MIT**. Xem chi tiết tại file [LICENSE](LICENSE). 
*Distributed under the MIT License. See [LICENSE](LICENSE) for more information.*
