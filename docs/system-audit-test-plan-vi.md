# Báo cáo rà soát hệ thống và kế hoạch test Hustly

**Ngày rà soát:** 2026-12-18  
**Phạm vi:** mã nguồn hiện tại trong repository, unit test, API, auth/session, Firestore, UI và tài liệu vận hành.  
**Kết luận ngắn:** **NO-GO cho production public.** Có thể dùng cho local/demo; chỉ nên mở staging pilot sau khi đóng các P0 và có bằng chứng E2E trên Firebase staging.

## 1. Kết quả kiểm tra đã chạy

| Kiểm tra | Kết quả | Ý nghĩa |
|---|---:|---|
| `npm test` | **16/16 pass** | Logic/domain có nền tảng tốt; chưa bao phủ browser/API/Firebase thật |
| `npm run typecheck` | **Pass** | Không phát hiện lỗi TypeScript |
| `npm run lint` | **Pass** | Không có warning/error; `next lint` đã deprecated ở Next.js 16 |
| `npm audit --omit=dev --audit-level=high` | **0 vulnerability** | Không thay thế kiểm thử ứng dụng và cấu hình triển khai |
| Browser E2E | **Chưa có** | Chưa có bằng chứng cho luồng người dùng thật |
| Firebase multi-instance write test | **Chưa có** | Chưa chứng minh tính nhất quán khi chạy serverless/replica |

## 2. Đánh giá thẳng thắn theo 4 vai trò

### 2.1. Chuyên gia Front-end

**Điểm tốt:** visual system nhất quán, có loading/error/empty state, skip link, `lang="vi"`, focus ring, responsive cơ bản, nhiều form có label và một số modal đã có focus trap.

**Vấn đề cần xử lý:**

1. Footer có anchor chết `/#hack`, `/#san-pham`, `/#hoi-dap` nhưng homepage không có section tương ứng (`src/components/Footer.tsx`).
2. Modal ở `/matching` chưa trap focus, chưa tự focus, chưa restore focus sau khi đóng; không nhất quán với `CompetitionDetailClient`.
3. `/account` có thể flicker trạng thái đã đăng nhập trước khi xác nhận `emailVerified`.
4. AI chat chưa có `aria-live`; tabs chưa có keyboard pattern đầy đủ; carousel thiếu mô tả vị trí slide.
5. Mobile navbar chưa khóa scroll/backdrop; judge workflow trên mobile phải cuộn qua lại nhiều.
6. Countdown/date parsing không dùng chung utility; timezone chat dựa vào local browser.
7. CSS homepage phụ thuộc nhiều selector `first-child/last-child`, dễ vỡ khi đổi JSX.

### 2.2. Kỹ sư Backend

**Điểm tốt:** Firestore rules deny-by-default, HMAC dùng `timingSafeEqual`, judge evaluation có ID ổn định, Firebase session cookie được verify revoked, có rate limit và anti-clone.

**Rủi ro nghiêm trọng:**

1. `withDbWrite()` là read-modify-write trên snapshot toàn hệ thống; `lockTail` chỉ bảo vệ một process. Nhiều instance có thể lost update, vượt capacity hoặc tạo duplicate (`src/lib/server-db.ts`).
2. `extractServerIp()` tin `cf-connecting-ip`/`x-forwarded-for` nếu proxy không ghi đè; attacker có thể đổi IP để né rate limit (`src/lib/server-auth.ts`).
3. Organizer cookie là bearer token 12 giờ, không gắn chặt với Firebase revocation/allowlist ở mỗi request.
4. Participant token có TTL dài và việc revoke không đồng nhất giữa mọi endpoint.
5. Public `/api/teams` trả nhiều dữ liệu team/candidate, thiếu pagination/DTO public tối thiểu.
6. Nhiều API thiếu schema strict, max length và reject enum; một số input sai bị âm thầm default về `tech`/giá trị khác.
7. Chat cho client tự gửi `senderName`, `university`, `rolePillar`, `teamId`, có thể giả mạo danh tính hiển thị.
8. CSP còn `'unsafe-eval'` và `'unsafe-inline'`.

### 2.3. Tester/QA

16 unit test đang xanh nhưng chưa có:

- Playwright/browser E2E;
- API integration test trên Firebase Emulator/staging;
- concurrency write test nhiều instance;
- accessibility automation/axe và keyboard regression;
- test responsive đa viewport/browser;
- test session revoke/disabled user trên Firebase thật.

Đây là khoảng trống lớn: **test xanh hiện tại không chứng minh hai luồng thí sinh và giám khảo chạy an toàn trong production**.

### 2.4. Người tổng hợp/release owner

| Môi trường | Quyết định |
|---|---|
| Local development | **GO** |
| Internal demo | **GO có điều kiện**, phải phân biệt demo với dữ liệu thật |
| Staging pilot | **Chưa GO** nếu chưa chạy P0 và acceptance trên Firebase riêng |
| Production public | **NO-GO** |

## 3. Blocker phải đóng trước pilot/public

### P0-01 — Enforce deadline ở server

`src/app/api/registrations/route.ts` và `src/app/api/submissions/route.ts` hiện kiểm tra `status` nhưng chưa thấy so sánh thời gian hiện tại với `comp.deadline`. Nếu status còn `open/ongoing`, hệ thống có thể nhận đăng ký/nộp bài sau hạn.

**Tiêu chí đạt:** trước hạn được phép; đúng boundary theo timezone đã chốt được xử lý nhất quán; sau hạn trả 400/409 và không ghi dữ liệu; áp dụng cho cả registration và submission.

### P0-02 — Không dùng organizer cookie độc lập quá lâu

Sau khi cấp cookie organizer, endpoint nhạy cảm chủ yếu kiểm tra chữ ký cookie. User bị disable, revoke Firebase hoặc bị xóa allowlist có thể vẫn thao tác đến khi cookie hết hạn.

**Tiêu chí đạt:** mỗi request nhạy cảm verify session Firebase, hoặc session server-side có UID/role/version/revocation; test disable/revoke/logout-all phải vô hiệu hóa quyền.

### P0-03 — Bảo đảm ghi atomic khi nhiều instance

Không dùng mutex trong process làm cơ chế nhất quán chính. Các nghiệp vụ team capacity, join accept, registration, submission, candidate upsert và judge assignment cần transaction/unique key/version check.

**Tiêu chí đạt:** test 20–100 request đồng thời trên staging không vượt capacity, không duplicate, không lost update, retry sau timeout không tạo bản ghi thứ hai.

### P1-01 — Catalog production chỉ có một nguồn sự thật

Kiểm tra `getPublishedCompetitionById()`/`getPublishedCompetitionBySlug()` và loại bỏ static/demo fallback khỏi nghiệp vụ production. Competition chưa publish hoặc đã thay deadline trên Firestore không được tiếp tục hoạt động nhờ hardcoded data.

### P1-02 — Validation strict và privacy

Bổ sung schema cho mọi route: enum, email, URL, max length, body size; public API chỉ trả field cần thiết; chat không nhận identity đã verified từ client.

### P1-03 — E2E/accessibility/observability

Thêm browser E2E, axe/keyboard, structured request ID, audit log cho BTC/Admin, metric error/latency/rate limit và kiểm tra log không chứa token/password/PII không cần thiết.

## 4. Ma trận test luồng thí sinh

### P0 — bắt buộc pass

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| C-P0-01 | Anonymous gọi API riêng tư | 401/403; không lộ dữ liệu |
| C-P0-02 | Tamper participant cookie (`userId/teamId/competitionId`) | Signature/session bị từ chối |
| C-P0-03 | Dùng session của user A thao tác team B | 403; dữ liệu không đổi |
| C-P0-04 | `status=open` nhưng deadline đã qua | Registration/submission đều bị từ chối |
| C-P0-05 | Hai request submit cùng đội đồng thời | Một submission duy nhất; request còn lại 409 |
| C-P0-06 | Hai người accept chỗ cuối đồng thời | Không vượt `maxSize` |
| C-P0-07 | Firestore lỗi giữa thao tác | Không trả success giả, không ghi nửa chừng |
| C-P0-08 | Dùng `javascript:`, `data:` hoặc URL malformed | 400; không lưu URL nguy hiểm |
| C-P0-09 | Firebase user bị disable/revoke sau khi login | Cookie cũ không còn thao tác được |
| C-P0-10 | Header `x-forwarded-for` giả liên tục | Rate limit không bị bypass chỉ bằng header client |

### P1 — nghiệp vụ chính

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| C-P1-01 | Signup, verify email, login, logout | Trạng thái rõ; cookie bị xóa sau logout |
| C-P1-02 | Email sai, password yếu, email trùng, reset link hết hạn | Lỗi đúng; không lộ account existence không cần thiết |
| C-P1-03 | Tạo team hợp lệ/rỗng/trùng/chuỗi quá dài | Một team đúng; input sai 400/409 |
| C-P1-04 | Đăng ký Hosted open/upcoming/ended/External/unpublished | Chỉ case hợp lệ được ghi |
| C-P1-05 | Gmail alias, disposable email, trùng IP+device, shared Wi-Fi | Canonical hóa; block/review đúng chính sách |
| C-P1-06 | Candidate create/update 20 request đồng thời | Một candidate theo UID, không duplicate |
| C-P1-07 | Join request hợp lệ/trùng/đội đầy/user đã ở đội khác | State pending/409 đúng; không vượt capacity |
| C-P1-08 | Leader accept/reject; member thường cố accept/remove | Leader đúng đội được phép; member thường 403 |
| C-P1-09 | Submit track hợp lệ/sai/thiếu đăng ký/nộp lặp | Chỉ team active và track hợp lệ được nộp |
| C-P1-10 | Chat rỗng, >500, XSS, spam, competition ended | Validate/escape/rate limit; ended chỉ đọc archive |

### P2/P3 — biên, UI và accessibility

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| C-P2-01 | Unicode, emoji, RTL, whitespace, tên/URL cực dài | Normalize đúng, không crash/overflow |
| C-P2-02 | Enum giả, JSON malformed, null/object thay array | 400 strict, không default âm thầm |
| C-P2-03 | Reload, hai tab, đổi browser, timeout sau commit | Session/data nhất quán, retry idempotent |
| C-P3-01 | Viewport 320/375/390/768/1280; zoom 200% | Không horizontal overflow, CTA dùng được |
| C-P3-02 | Keyboard-only và screen reader | Focus visible, modal trap/restore, label/error liên kết |
| C-P3-03 | Offline/429/503/loading | Không success giả, không double submit, retry rõ |
| C-P3-04 | Demo catalog khi API lỗi | Mọi deep link vẫn gắn nhãn demo; production không fallback demo |

## 5. Ma trận test luồng giám khảo và ban tổ chức

### P0 — phân quyền và tính toàn vẹn

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| J/O-P0-01 | User không có judge profile/verify/disabled truy cập judge | 401/redirect; không được cấp quyền |
| J/O-P0-02 | Judge truy cập submission không assigned hoặc sửa `judgeId` | 403; server dùng identity/assignment server-side |
| J/O-P0-03 | Judge A/B cùng chấm một bài | Hai evaluation độc lập, không ghi đè |
| J/O-P0-04 | BTC revoke assignment khi judge đang mở form | Judge cũ save sau revoke bị 403 |
| J/O-P0-05 | BTC ngoài allowlist gọi dashboard/reset/rebalance | 401/403; không thay đổi dữ liệu |
| J/O-P0-06 | BTC cookie còn hạn sau Firebase revoke/disable | Quyền bị thu hồi, không chờ TTL 12 giờ |
| J/O-P0-07 | Hai BTC cùng add backup/swap/rebalance | Không duplicate, không vượt capacity, lock được tôn trọng |
| J/O-P0-08 | Production gọi simulate/reset/demo | Luôn bị từ chối |

### P1 — judge workflow

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| J-P1-01 | Login verified judge; tải list; lọc all/pending/reviewed | Chỉ bài assigned, count đúng |
| J-P1-02 | Mở Track khác nhau | Rubric/criteria đúng Track |
| J-P1-03 | Score 1..10, 0, 11, decimal, thiếu/thừa criteria | Chỉ score hợp lệ lưu |
| J-P1-04 | Classification hợp lệ/sai; comment 0/>2000 ký tự/XSS | Validate, escape, lỗi gắn đúng field |
| J-P1-05 | Save, sửa, double-click, reload | Upsert một evaluation `submissionId:judgeId`; không duplicate |
| J-P1-06 | Judge logout/expired cookie/call direct API | 401; không lộ submission/evaluation |
| J-P1-07 | Submission ended hoặc judge COI/mentor/cùng trường | Hành vi đúng policy; không chấm sai phạm vi |
| J-P1-08 | Mobile 320px với 300 submissions | Không treo; workflow list/detail vẫn dùng được |

### P1 — organizer workflow

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| O-P1-01 | Login allowlist/ngoài allowlist/Admin không phải BTC | Chỉ đúng role được mở dashboard |
| O-P1-02 | Dashboard reload/tab mới/logout | Dữ liệu đúng; logout vô hiệu hóa API |
| O-P1-03 | Invite judge sai/trùng/đồng thời | 400/409 đúng; không duplicate profile |
| O-P1-04 | Rebalance theo competition/track | Không ảnh hưởng event khác; tôn trọng manual lock |
| O-P1-05 | Add backup khi đủ; judge quá tải; COI; cùng submission | Từ chối có lý do, không duplicate |
| O-P1-06 | Fill backups/rebalance/reset lock đồng thời | Kết quả atomic, không vượt mục tiêu |
| O-P1-07 | Clone alert block/approve shared Wi-Fi/reopen thiếu confirm | Chỉ chuyển state hợp lệ; block cứng không được approve |
| O-P1-08 | BTC gọi Admin competitions/sponsor inbox | 401/403; không thừa quyền |

### P2/P3 — vận hành và UI

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| JO-P2-01 | Body score malformed, ID lạ/path traversal, Firebase unavailable | 400/503 an toàn; không crash/leak |
| JO-P2-02 | Batch write fail giữa chừng | Không có trạng thái nửa cập nhật hoặc có runbook phục hồi |
| JO-P2-03 | 20–100 judge/organizer writes đồng thời trên staging | Không lost update, duplicate, vượt capacity |
| JO-P3-01 | Keyboard, screen reader, zoom 200%, high contrast | Focus/status/error đọc được, contrast đạt |
| JO-P3-02 | Save lỗi 400/403/503 | Giữ form, báo lỗi đúng, không success giả |
| JO-P3-03 | Judge/organizer mobile/tablet/browser matrix | Không cắt sidebar, nút nguy hiểm có confirm |

## 6. Cách chạy nghiệm thu an toàn

1. Dùng Firebase project và domain **staging riêng**, không dùng dữ liệu thật.
2. Tạo tối thiểu: 2 thí sinh, 1 leader, 1 member, 1 judge assigned, 1 judge unassigned, 1 BTC, 1 Admin.
3. Chuẩn bị Hosted open, Hosted upcoming, Hosted ended, External, unpublished; đội gần đầy; bài có rubric nhiều track.
4. Ghi ID test, actor, timestamp, expected/actual, request ID. Không ghi password/token/cookie/service account/ID token.
5. Chạy unit/typecheck/lint trước; sau đó chạy API integration, browser E2E, concurrency và accessibility.
6. Mọi test fail phải có bug ID, owner, severity, workaround và quyết định risk acceptance.

## 7. Tiêu chí GO/NO-GO

Chỉ chuyển sang **GO pilot** khi:

- P0-01, P0-02, P0-03 đã sửa và có test evidence;
- toàn bộ P0 của hai luồng pass trên staging;
- P1 nghiệp vụ/authz pass; không còn lỗi data integrity/privacy mở;
- backup/restore rehearsal và revoke-session test pass;
- browser E2E chạy được trên Chrome + Safari/Firefox mục tiêu;
- responsive/accessibility không có blocker;
- monitoring, audit log, rollback/runbook đã được BTC xác nhận.

Nếu deadline vẫn chỉ phụ thuộc BTC đổi `status`, organizer session vẫn sống sau revoke, hoặc concurrency chỉ được bảo vệ bằng mutex local, quyết định phải là **NO-GO**.
