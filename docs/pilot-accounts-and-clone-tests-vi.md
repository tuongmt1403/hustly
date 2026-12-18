# Tài khoản và kịch bản pilot — thí sinh, giám khảo, BTC

Tài liệu này chỉ dùng cho **Firebase staging**. Không dùng email/password pilot ở production.

## 1. Tạo tài khoản test

Đặt biến môi trường ngoài repository hoặc trong `.env.local` staging:

```env
PILOT_ENV=staging
PILOT_TEST_PASSWORD=<mat-khau-test-tu-12-ky-tu>
```

Chạy:

```bash
npm run pilot:accounts -- --confirm-staging
```

Script sẽ tạo hoặc cập nhật:

| Vai trò | Email |
|---|---|
| Admin | `pilot-admin@example.test` |
| BTC | `pilot-organizer@example.test` |
| Giám khảo 1 | `pilot-judge-1@example.test` |
| Giám khảo 2 | `pilot-judge-2@example.test` |
| Thí sinh 1 | `pilot-candidate-1@example.test` |
| Thí sinh 2 | `pilot-candidate-2@example.test` |

Tất cả tài khoản được đánh dấu `emailVerified=true` để test không bị phụ thuộc email thật. Sau đó thêm **chỉ hai email Admin/BTC** vào allowlist staging:

```env
PLATFORM_ADMIN_EMAILS=pilot-admin@example.test
PLATFORM_ORGANIZER_EMAILS=pilot-organizer@example.test
```

Không đưa `PILOT_TEST_PASSWORD`, service account hoặc `.env.local` vào commit/chat. Nếu dùng email domain thật, thay các email mẫu trong script trước khi chạy.

## 2. Luồng test tài khoản

1. `pilot-admin` đăng nhập `/admin/login`, tạo một Hosted competition ở bản nháp và publish.
2. `pilot-organizer` đăng nhập `/organizer`, kiểm tra dashboard và judge assignment.
3. Hai judge đăng nhập `/judge/login`, xác nhận chỉ thấy bài được phân công.
4. Hai candidate đăng nhập `/account`, tạo profile/team và đăng ký competition.
5. Candidate 1 tạo submission; BTC phân công; judge 1 chấm; judge 2 kiểm tra phạm vi không được truy cập nếu không assigned.
6. Admin logout, BTC logout, judge logout; thử gọi lại API bằng browser session cũ.

## 3. Test chống clone bằng cùng IP/thiết bị

Không cần và không nên giả mạo IP thật trên production. Chạy trên staging bằng hai browser profile hoặc hai thiết bị test.

| Case | Thao tác | Kỳ vọng |
|---|---|---|
| CL-01 | Candidate 1 đăng ký bằng email A, thiết bị A, mạng A | `ALLOWED` |
| CL-02 | Cùng thiết bị A đăng ký email B vào đội khác | Bị block hoặc review theo policy; không tạo active session thứ hai |
| CL-03 | Email Gmail viết hoa/dấu chấm/+alias trên cùng thiết bị | Canonical về cùng identity; không tạo lượt tham gia mới |
| CL-04 | Hai candidate khác nhau dùng chung Wi-Fi nhưng thiết bị khác | `SHARED_WIFI_REVIEW`, tạo alert `PENDING`, không tự block oan |
| CL-05 | Cùng email/IP nhưng đổi user-agent | Vẫn phải đối chiếu identity/email; không được bypass chỉ bằng đổi browser |
| CL-06 | Candidate bị block cố submit bài | 403/không tạo submission |
| CL-07 | BTC approve shared Wi-Fi | Chỉ alert đó được khôi phục theo audit; không mở tất cả alert cùng IP |
| CL-08 | BTC block alert | Session liên quan bị revoke; không được register/submit tiếp |
| CL-09 | Gửi request liên tục với header `x-forwarded-for` khác nhau | Rate limit không được bypass chỉ bằng header client giả |
| CL-10 | Hai request register đồng thời cùng email canonical | Chỉ một active registration/session |

## 4. Quy tắc kết luận

- Cùng IP **không đồng nghĩa** cùng một người: Wi-Fi trường/ký túc xá phải vào review.
- Cùng email canonical, cùng device hoặc cùng identity là tín hiệu mạnh hơn.
- Không block theo một tín hiệu đơn lẻ nếu chưa có policy được BTC duyệt.
- Mọi quyết định `BLOCKED`, `SHARED_WIFI_REVIEW`, `APPROVED` phải có timestamp, actor và alert ID.
- Nếu CL-02, CL-03, CL-06 hoặc CL-10 fail thì chưa mở đăng ký thật.
