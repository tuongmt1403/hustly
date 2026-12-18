# Kịch bản pilot đa vai trò Hustly

Tài liệu này mô phỏng một mùa thi hoàn chỉnh bằng **5 vai trò**. Chỉ chạy trên Firebase staging với dữ liệu giả.

## Nguyên tắc an toàn

- Không dùng email, IP, thiết bị hoặc dữ liệu cá nhân thật.
- Không tấn công production, không spam dịch vụ bên ngoài, không giả mạo IP trên hạ tầng thật.
- Vai trò “phá cuộc thi” chỉ được mô phỏng bằng payload giả trong staging.
- BTC phải lưu actor, thời gian, alert ID và quyết định xử lý; không lưu password/token vào biên bản.

## Vai trò và tài khoản pilot

| Vai trò | Tài khoản | Mục tiêu |
|---|---|---|
| Trưởng đội | `pilot-candidate-1@example.test` | Tạo đội, mời bạn, đăng ký, nộp bài |
| Thí sinh solo | `pilot-candidate-2@example.test` | Tìm cuộc thi, tìm đội, gửi join request |
| Tài khoản rủi ro | Tài khoản staging riêng | Gửi dữ liệu giả, thử clone, spam và đường dẫn sai |
| BTC | `pilot-organizer@example.test` | Theo dõi, phân loại, xử lý alert, phân công |
| Giám khảo | `pilot-judge-1/2@example.test` | Xem bài được giao, chấm, trao đổi và chốt kết quả |

---

## Luồng 1 — Người đã có đội

### Mục tiêu

Kiểm tra luồng trọn vẹn từ tạo đội → mời thành viên → đăng ký → thực hiện dự án → nộp bài → được chấm.

### Các bước

1. Trưởng đội đăng nhập `/account`.
2. Tạo profile với vai trò `product` hoặc `tech`.
3. Vào `/matching`, tạo đội mới.
4. Gửi lời mời tới một tài khoản pilot khác.
5. Người được mời chấp nhận lời mời.
6. Trưởng đội đăng ký Hosted competition đang mở.
7. Kiểm tra thành viên, Track và trạng thái đăng ký.
8. Tạo dữ liệu dự án giả:
   - Tên dự án.
   - Mô tả.
   - Pitch Deck URL staging.
   - Demo URL staging.
9. Nộp bài đúng Track.
10. Refresh trang và kiểm tra submission vẫn còn.
11. BTC kiểm tra bài xuất hiện trong dashboard.
12. Judge được phân công mở bài và chấm.

### Kỳ vọng

- Đội chỉ được tạo một lần.
- Thành viên được thêm đúng một lần.
- Người ngoài đội không thể nộp thay.
- Submission gắn đúng `competitionId`, `teamId`, `trackId`.
- Bài chỉ xuất hiện với judge được phân công.
- Nộp lại cùng đội bị từ chối hoặc cập nhật theo policy, không tạo duplicate.

---

## Luồng 2 — Người đi một mình, chưa có đội

### Mục tiêu

Kiểm tra một thí sinh chưa biết BTC là ai, không có nhóm và muốn tìm đội phù hợp.

### Các bước

1. Thí sinh đăng nhập `/account`.
2. Tạo profile:
   - Vai trò.
   - Kỹ năng.
   - Trường/đơn vị.
   - Số cuộc thi từng tham gia.
3. Vào `/competitions` để tìm cuộc thi phù hợp.
4. Mở trang chi tiết và đọc:
   - Thể lệ.
   - Deadline.
   - Track.
   - Hosted hay External.
5. Vào `/matching`.
6. Lọc các đội đang thiếu vai trò của mình.
7. Mở thông tin đội.
8. Gửi join request kèm lời nhắn ngắn.
9. Đăng xuất/đăng nhập lại.
10. Kiểm tra trạng thái request.
11. Trưởng đội chấp nhận request.
12. Thí sinh kiểm tra mình đã thuộc đội và có thể tham gia đúng competition.

### Kỳ vọng

- Không cần biết trước BTC vẫn tìm được cuộc thi.
- Không cần tạo team rỗng để bắt đầu.
- Chỉ thấy các đội thuộc competition đang xem.
- Không gửi được request trùng.
- Không vào được hai đội trong cùng một competition.
- Nếu đội đầy, UI phải nói rõ lý do và gợi ý đội khác.
- Nếu competition External, phải hướng sang kênh đối tác thay vì giả vờ cho nộp bài nội bộ.

---

## Luồng 3 — Tài khoản rủi ro / cố phá cuộc thi

### Mục tiêu

Kiểm tra hệ thống phát hiện, giới hạn và đưa dữ liệu nghi ngờ cho BTC xử lý. Đây là **mô phỏng phòng thủ**, không phải hướng dẫn phá hệ thống thật.

### Các kịch bản được phép trên staging

| ID | Mô phỏng | Kỳ vọng |
|---|---|---|
| R-01 | Một email tạo hai registration trong cùng competition | Request thứ hai bị block |
| R-02 | Gmail alias/dấu chấm/hoa thường khác nhau | Canonical về cùng identity |
| R-03 | Cùng browser/device đăng ký nhiều email | Tạo tín hiệu clone, không tạo nhiều active session |
| R-04 | Hai thiết bị khác nhau dùng cùng Wi-Fi | `SHARED_WIFI_REVIEW`, không auto-block |
| R-05 | Email disposable | Bị từ chối trước khi ghi dữ liệu |
| R-06 | Payload tên đội/mô tả quá dài | 400, không làm vỡ UI hoặc Firestore |
| R-07 | URL `javascript:`, `data:` hoặc malformed | 400, không lưu URL |
| R-08 | Chat chứa HTML/script | Hiển thị dạng text, không thực thi |
| R-09 | Gửi request vượt rate limit | 429/503, không ghi thêm message/registration |
| R-10 | Đổi `teamId`, `competitionId`, `judgeId` trong request | Server bỏ qua/kiểm tra lại, trả 403/404 |
| R-11 | Truy cập submission không thuộc user | 403, không lộ nội dung |
| R-12 | Cố submit sau deadline | 409, không tạo submission |

### Quy trình BTC xử lý

1. Mở dashboard BTC.
2. Xem alert và signal code.
3. Phân biệt:
   - Hard duplicate.
   - Shared Wi-Fi hợp lệ.
   - Payload độc hại.
   - Spam.
4. Chặn trường hợp rõ ràng.
5. Đưa trường hợp chưa chắc chắn vào review.
6. Approve riêng alert hợp lệ.
7. Kiểm tra session bị block không thể submit/join.
8. Ghi lại lý do và actor.

### Kỳ vọng

- Một người nhiều email không thể tham gia nhiều đội trong cùng competition.
- Người dùng chung mạng không bị block oan chỉ vì cùng IP.
- Tài khoản rủi ro không thể dùng dữ liệu giả để chiếm quyền người khác.
- BTC có thể giải thích tại sao một alert bị block/approve.
- Không có thông tin nhạy cảm như password, token hoặc service-account trong log.

---

## Luồng 4 — Ban tổ chức

### Mục tiêu

BTC quản lý toàn bộ cuộc thi mà không phải xử lý thủ công từng người.

### Các bước

1. Đăng nhập `/organizer`.
2. Kiểm tra tổng quan:
   - Người tham gia.
   - Đội.
   - Submission.
   - Clone alert.
   - Judge capacity.
3. Kiểm tra alert từ luồng R-01 đến R-12.
4. Phân loại alert.
5. Kiểm tra đội gần đầy/đội thiếu vai trò.
6. Mời và phân công judge.
7. Chạy rebalance.
8. Kiểm tra COI:
   - Cùng trường.
   - Mentor team.
   - Judge đã quá capacity.
9. Kiểm tra judge assigned/unassigned.
10. Theo dõi submission theo Track.
11. Thu hồi session rủi ro.
12. Logout rồi gọi lại API bằng session cũ.

### Kỳ vọng

- BTC chỉ nhìn thấy dữ liệu đúng scope.
- Thao tác nguy hiểm có confirm.
- Rebalance không phá manual lock nếu chưa cho phép reset.
- Judge không bị phân công bài có COI.
- BTC bị logout/disable thì API nhạy cảm trả 401.
- BTC không có quyền Admin nếu không nằm trong allowlist Admin.

---

## Luồng 5 — Ban giám khảo

### Mục tiêu

Judge chỉ xem đúng bài được giao, chấm độc lập, trao đổi nội bộ và giúp BTC tìm người thắng.

### Các bước

1. Judge 1 đăng nhập `/judge/login`.
2. Kiểm tra danh sách bài:
   - Assigned.
   - Pending.
   - Reviewed.
3. Mở bài được phân công.
4. Kiểm tra đúng Track và rubric.
5. Chấm điểm biên 1 và 10.
6. Chọn classification:
   - Advance.
   - Consider.
   - Reject.
7. Viết nhận xét.
8. Save.
9. Reload và kiểm tra dữ liệu còn.
10. Judge 2 chấm độc lập cùng bài.
11. Kiểm tra hai evaluation không ghi đè nhau.
12. Judge truy cập bài không assigned.
13. BTC đổi assignment rồi judge cũ thử save.
14. BTC tổng hợp các evaluation.
15. Judge/BTC thảo luận bằng kênh nội bộ đã được phê duyệt.
16. Chốt danh sách thắng theo rubric và audit trail.

### Kỳ vọng

- Judge chỉ xem bài được phân công.
- Không thể sửa `judgeId` trong request để chấm thay người khác.
- Score ngoài 1–10 bị từ chối.
- Thiếu/thừa criterion bị từ chối.
- Hai judge có evaluation riêng.
- Judge bị gỡ assignment không thể save tiếp.
- Không lộ email/IP/identity riêng tư của thí sinh ngoài policy.
- Kết quả cuối cùng có thể truy ngược về các phiếu chấm.

---

## Tiêu chí pass toàn bộ mùa thi giả lập

- [ ] Luồng trưởng đội hoàn tất từ tạo đội đến submission.
- [ ] Luồng solo tìm được đội và được accept.
- [ ] Toàn bộ R-01 đến R-12 được phát hiện hoặc từ chối đúng.
- [ ] BTC xử lý được clone alert mà không block oan shared Wi-Fi.
- [ ] Judge chỉ truy cập đúng bài được giao.
- [ ] Hai judge chấm cùng bài không ghi đè nhau.
- [ ] BTC tổng hợp được kết quả theo Track.
- [ ] Deadline, logout, revoke session và authorization pass.
- [ ] Không có duplicate team/member/submission/evaluation.
- [ ] Không có secret/token/password trong log hoặc biên bản.
