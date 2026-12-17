# Hướng dẫn Firebase và cấu hình Hustly

Hustly dùng Firebase Authentication và Cloud Firestore. Không cần Supabase, Resend, OpenAI hay API AI khác cho các luồng hiện tại. Firebase có gói Spark miễn phí với hạn mức; hãy kiểm tra giá và giới hạn hiện hành trong Firebase Console trước khi mở sự kiện thật.

## 1. Dịch vụ và cấu hình cần có

| Giá trị | Nơi lấy | Bí mật? | Dùng để làm gì |
| --- | --- | --- | --- |
| Firebase Web API key | Firebase Console → Project settings → General → Your apps → Web app config | Không; đây là cấu hình client | Firebase Authentication phía trình duyệt |
| Auth domain | Cùng Web app config | Không | Tên miền Firebase Auth |
| Project ID | Firebase Console → Project settings → General | Không | Chọn Firebase project |
| Web App ID | Cùng Web app config | Không | Khởi tạo Firebase client |
| Service account JSON | Firebase Console → Project settings → Service accounts → Generate new private key | **Có, rất nhạy cảm** | Server xác minh Auth và đọc/ghi Firestore bằng Admin SDK |
| `SESSION_SECRET` | Tạo tự động bởi `npm run setup:firebase` | **Có** | Ký cookie BTC và băm khóa rate-limit |
| `PLATFORM_ADMIN_EMAILS` | Bạn tự chọn | Không | Danh sách email Firebase được quyền Admin |
| `PLATFORM_ORGANIZER_EMAILS` | Bạn tự chọn | Không | Danh sách email được quyền BTC |

`NEXT_PUBLIC_FIREBASE_*` được gửi tới trình duyệt và không phải khóa quyền quản trị. Ngược lại, service account private key tuyệt đối không đặt trong biến `NEXT_PUBLIC_*`, không commit và không gửi qua chat. Firebase Admin SDK bỏ qua Firestore Security Rules, vì vậy các API server trong repo phải luôn kiểm tra quyền trước khi truy cập dữ liệu riêng.

## 2. Tạo Firebase project miễn phí

1. Tạo project tại [Firebase Console](https://console.firebase.google.com/). Chọn **Spark** nếu muốn bắt đầu không cần thêm nhà cung cấp thanh toán.
2. Trong **Project settings → General → Your apps**, thêm ứng dụng Web. Ghi lại `apiKey`, `authDomain`, `projectId` và `appId`.
3. Vào **Authentication → Sign-in method**, bật **Email/Password**.
4. Trong **Authentication → Settings → Authorized domains**, thêm `localhost` để phát triển và domain triển khai của Hustly khi deploy.
5. Vào **Firestore Database**, tạo database ở khu vực gần người dùng. Triển khai rules khóa client bằng Firebase CLI nếu đã cài:

   ```powershell
   firebase deploy --only firestore:rules
   ```

   Rules trong repo từ chối mọi truy cập trực tiếp từ trình duyệt. Ứng dụng đi qua Next.js API và Firebase Admin SDK.
6. Vào **Project settings → Service accounts → Generate new private key**, tải JSON xuống một thư mục riêng ngoài repository. Không đổi tên hoặc chỉnh sửa nội dung file.

Gửi email xác minh tài khoản thí sinh do Firebase Authentication xử lý; không cần Resend/SMTP riêng. Gửi thông báo yêu cầu tài trợ và thư mời giám khảo tự động đã được bỏ: Admin xem yêu cầu trong dashboard và liên hệ thủ công; BTC tạo tài khoản Firebase cho giám khảo theo quy trình được hướng dẫn bên dưới.

## 3. Cấu hình `.env.local` trên Windows

Mở PowerShell tại thư mục repository rồi chạy:

```powershell
npm run setup:firebase
```

Nhập Web app config, đường dẫn tới service-account JSON, URL local (thường là `http://localhost:3001`), email Admin và email BTC. Script chỉ lưu đường dẫn tới private key trên máy bạn, không in hoặc sao chép nội dung key vào `.env.local`. Script giữ lại biến không liên quan, đồng thời gỡ các dòng cấu hình Supabase/Resend cũ khỏi `.env.local`.

Các biến quan trọng được tạo:

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
FIREBASE_PROJECT_ID=
GOOGLE_APPLICATION_CREDENTIALS=
NEXT_PUBLIC_SITE_URL=http://localhost:3001
PLATFORM_ADMIN_EMAILS=
PLATFORM_ORGANIZER_EMAILS=
SESSION_SECRET=
NEXT_PUBLIC_DEMO_CATALOG=false
ALLOW_DEMO_TOOLS=false
```

Khởi động lại Next.js sau khi đổi env. Không dán nội dung service-account JSON hoặc `.env.local` vào chat.

## 4. Khởi tạo dữ liệu Firestore

Tạo state rỗng trên project mới:

```powershell
$env:CONFIRM_INIT_EMPTY_HUSTLY_DB = "true"
npm run db:init-empty
Remove-Item Env:\CONFIRM_INIT_EMPTY_HUSTLY_DB
```

Chỉ chạy một lần. Script từ chối ghi đè state đang có.

Nếu cần giữ dữ liệu demo local, trước tiên kiểm tra `data/hustly-db.json`. File có thể chứa email, IP, ID thiết bị và nội dung do người dùng nhập. Chỉ import dữ liệu đã rà soát:

```powershell
$env:CONFIRM_IMPORT_HUSTLY_JSON = "true"
npm run db:import-json
Remove-Item Env:\CONFIRM_IMPORT_HUSTLY_JSON
```

Hai script trên không tự chuyển dữ liệu đang nằm trong một Supabase project cũ. Không import dữ liệu có thông tin cá nhân nếu chưa có căn cứ, sự đồng ý và mục đích lưu trữ phù hợp.

## 5. Tạo và cấp quyền tài khoản

### Thí sinh

- Thí sinh tự tạo tài khoản tại `/account` bằng email/mật khẩu.
- Firebase gửi email xác minh. Thí sinh cần xác minh trước khi dùng tài khoản đã đăng nhập để đăng ký/gia nhập đội.

### Admin và BTC

1. Tạo user tại **Firebase Console → Authentication → Users → Add user** bằng email do bạn kiểm soát.
2. Người dùng đăng nhập ở `/admin/login` hoặc `/organizer`, nhập mật khẩu được cấp và xác minh email. Nếu email chưa xác minh, màn hình đăng nhập sẽ yêu cầu Firebase gửi email xác minh.
3. Chỉ email nằm trong `PLATFORM_ADMIN_EMAILS` mới có quyền Admin; chỉ email nằm trong `PLATFORM_ORGANIZER_EMAILS` (hoặc Admin) mới mở được công cụ BTC.
4. Không tạo mật khẩu dùng chung hoặc tài khoản Admin công khai. Đổi mật khẩu tạm ngay sau lần đăng nhập đầu.

### Giám khảo

1. BTC gắn email cá nhân với hồ sơ giám khảo trong dashboard.
2. Admin tạo user Firebase đúng email đó trong Authentication.
3. Giám khảo đăng nhập tại `/judge/login`, xác minh email rồi chấm các bài được phân công. Hệ thống đối chiếu email Firebase với danh sách giám khảo; không có quyền chỉ vì biết URL.

## 6. Dữ liệu và giới hạn kiến trúc hiện tại

- Trạng thái đội, ứng viên, bài nộp, phân công/chấm điểm và chat được lưu trong document `hustly_app_state/current`.
- Cuộc thi do Admin tạo ở collection `platform_competitions`; yêu cầu hợp tác ở `sponsor_inquiries`; giới hạn tần suất ở `hustly_rate_limits`.
- API server dùng Firebase Admin SDK. Rules Firestore khóa toàn bộ client access; đừng mở public read/write để “sửa nhanh”.
- Document trạng thái ứng dụng bị giới hạn 1 MiB. Code chủ động chặn ghi khi tiến gần giới hạn này. Lưu toàn bộ trạng thái trong một document cũng tạo điểm nóng ghi đồng thời; phù hợp prototype/pilot nhỏ, **chưa phải kiến trúc production tải lớn**. Trước khi tăng quy mô cần tách teams, submissions, evaluations và chat thành collection riêng, thêm backup/restore và thử tải.
- Lưu ý cấu hình Firestore TTL cho collection `hustly_rate_limits` nếu muốn tự dọn document cũ. TTL có thể có yêu cầu/gói riêng; việc hết hạn logic vẫn được kiểm tra trong transaction.
- Firebase miễn phí có hạn mức và chính sách thay đổi; hosting Next.js (ví dụ Vercel) là dịch vụ riêng với giới hạn riêng. “Gói miễn phí” không đồng nghĩa không giới hạn hoặc đảm bảo uptime.

## 7. Deploy

Trong nền tảng deploy, đặt các biến `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_SITE_URL`, `SESSION_SECRET`, `PLATFORM_ADMIN_EMAILS`, `PLATFORM_ORGANIZER_EMAILS`, `NEXT_PUBLIC_DEMO_CATALOG` và `ALLOW_DEMO_TOOLS`.

Cho server credential:

- Trên server có thể dùng **Application Default Credentials** nếu nền tảng hỗ trợ workload identity.
- Nếu không, lưu toàn bộ service-account JSON dưới dạng secret server-only `FIREBASE_SERVICE_ACCOUNT_JSON` (JSON một dòng; private key giữ các ký tự `\n` escaped như file gốc).
- Không đặt `GOOGLE_APPLICATION_CREDENTIALS` trỏ tới file local trên máy cá nhân khi deploy.
- Nếu dùng Application Default Credentials, đặt `FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS=true` cùng `FIREBASE_PROJECT_ID`.
- Giới hạn quyền service account ở đúng project, chỉ cấp cho runtime cần thiết, và xoay key nếu có nghi ngờ bị lộ.

Sau deploy: tạo state nếu chưa có; kiểm tra signup/email verification, đăng nhập/đăng xuất ở bốn vai trò, phân quyền Admin/BTC/giám khảo, tạo cuộc thi, form tài trợ, đội và bài nộp; sau đó thử backup/restore và kiểm tra log lỗi. Unit tests/build không thay thế rehearsal trên Firebase project thật.
