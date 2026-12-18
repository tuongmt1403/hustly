# Ma trận kiểm thử cuối trước khi vận hành thật

**Mục tiêu:** chỉ mở production khi các case P0/P1 có bằng chứng chạy trên Firebase staging thật.  
**Quy ước:** `PASS` = đã chạy và đạt; `FAIL` = chạy nhưng không đạt; `NOT RUN` = chưa có môi trường/tài khoản để chạy; `BLOCKED` = không được phép chạy ngoài staging.

## A. Kiểm thử kỹ thuật tự động

| ID | Hạng mục | Cách chạy | Kết quả hiện tại | Điều kiện đạt production |
|---|---|---|---|---|
| AUTO-01 | Unit/domain | `npm test` | PASS — 17/17 | Giữ xanh trên CI |
| AUTO-02 | TypeScript | `npm run typecheck` | PASS | Không có lỗi |
| AUTO-03 | Lint | `npm run lint` | PASS | Chuyển dần khỏi `next lint` deprecated |
| AUTO-04 | Production build | `npm run build` | PASS | Build deploy được |
| AUTO-05 | Dependency audit | `npm audit --omit=dev --audit-level=high` | PASS — 0 lỗi | Chạy mỗi release |
| AUTO-06 | Synthetic data scale | `npm run test:load` | PASS — 3.000 docs | Bổ sung HTTP write load test |
| AUTO-07 | Script pilot syntax | `node --check scripts/create-pilot-accounts.mjs` | PASS | Không commit secret |
| AUTO-08 | Diff/whitespace | `git diff --check` | PASS, chỉ cảnh báo CRLF | Không có diff lỗi |

## B. Thí sinh đã có đội

| ID | Case | Kỳ vọng | Trạng thái hiện tại |
|---|---|---|---|
| C-01 | Signup email hợp lệ | Tạo Firebase user | NOT RUN — cần Firebase staging |
| C-02 | Email chưa verify | Không được registration/submission riêng tư | NOT RUN |
| C-03 | Verify email rồi login | Tạo session hợp lệ | NOT RUN |
| C-04 | Sai password/disabled user | Không login, lỗi không lộ dữ liệu | NOT RUN |
| C-05 | Tạo team hợp lệ | Một team, leader đúng UID | NOT RUN |
| C-06 | Tên team rỗng/quá dài/trùng | 400/409, không bản ghi dở | NOT RUN |
| C-07 | Mời thành viên | Người nhận thấy invitation đúng team | NOT RUN |
| C-08 | Accept invitation hai lần | Chỉ một member, lần hai 409 | NOT RUN |
| C-09 | Thành viên thường accept/remove | 403 | NOT RUN |
| C-10 | Registration Hosted open | Tạo đúng một registration/session | NOT RUN |
| C-11 | Registration External/upcoming/ended | Từ chối đúng lý do | NOT RUN |
| C-12 | Submit đúng Track | Submission gắn đúng competition/team/track | NOT RUN |
| C-13 | Submit Track sai/URL sai/XSS | 400, không lưu payload nguy hiểm | NOT RUN |
| C-14 | Submit thay đội khác | 401/403, không tạo bài | NOT RUN |
| C-15 | Submit sau deadline | 409, không ghi dữ liệu | PASS unit deadline; NOT RUN staging |
| C-16 | Double-click/retry sau timeout | Không duplicate submission | NOT RUN — cần concurrency staging |
| C-17 | Logout rồi gọi API cũ | 401/403 | NOT RUN |

## C. Thí sinh đi một mình/tìm đội

| ID | Case | Kỳ vọng | Trạng thái hiện tại |
|---|---|---|---|
| SOLO-01 | Tạo profile candidate | Gắn đúng Firebase UID | NOT RUN |
| SOLO-02 | Skills/role/tribe sai kiểu | 400, không default âm thầm | NOT RUN |
| SOLO-03 | Tìm đội theo competition | Chỉ trả đội đúng competition | NOT RUN |
| SOLO-04 | Tìm theo role-gap | Ưu tiên đúng vai trò còn thiếu | PASS domain; NOT RUN E2E |
| SOLO-05 | Gửi join request hợp lệ | Pending đúng team | NOT RUN |
| SOLO-06 | Gửi request trùng | 409, một request duy nhất | NOT RUN |
| SOLO-07 | Đội đầy | 409, không thêm member | NOT RUN |
| SOLO-08 | User đã thuộc đội khác | 409, không vào đội thứ hai | PASS domain; NOT RUN E2E |
| SOLO-09 | Leader accept/reject | Roster và request atomic | NOT RUN — cần concurrency |
| SOLO-10 | Reload/đổi browser | Trạng thái không mất | NOT RUN |

## D. Chống clone và tài khoản phá cuộc thi

| ID | Case | Kỳ vọng | Trạng thái hiện tại |
|---|---|---|---|
| CLONE-01 | Cùng canonical email đăng ký hai lần | BLOCKED | PASS unit |
| CLONE-02 | Gmail dot/plus/hoa thường | Canonical cùng identity | PASS unit |
| CLONE-03 | Cùng IP + device, email khác | BLOCKED | PASS unit/domain; NOT RUN E2E |
| CLONE-04 | Cùng Wi-Fi, device khác | SHARED_WIFI_REVIEW, không auto-block | PASS unit/domain; NOT RUN E2E |
| CLONE-05 | Disposable email | Từ chối | PASS unit |
| CLONE-06 | Blocked session cố join | 403, không ghi join | NOT RUN |
| CLONE-07 | Blocked session cố submit | 403, không ghi submission | NOT RUN |
| CLONE-08 | BTC approve một alert shared Wi-Fi | Chỉ alert đó được approve | NOT RUN |
| CLONE-09 | BTC reopen blocked không confirm | Từ chối | NOT RUN |
| CLONE-10 | Đổi `x-forwarded-for` liên tục | Không bypass rate limit | NOT RUN — cần proxy staging |
| CLONE-11 | 20 registration cùng canonical email | Một active record | NOT RUN — cần write concurrency |
| CLONE-12 | Rà soát log | Không có password/token/service key | NOT RUN production logging |

## E. Ban tổ chức

| ID | Case | Kỳ vọng | Trạng thái hiện tại |
|---|---|---|---|
| ORG-01 | Login email allowlist + verified | Mở dashboard | NOT RUN — cần Firebase staging |
| ORG-02 | Email ngoài allowlist | 403 | NOT RUN |
| ORG-03 | User disabled/revoked sau login | API nhạy cảm 401 | Code đã thêm kiểm tra live; NOT RUN staging |
| ORG-04 | Organizer cookie giả/hết hạn | 401 | NOT RUN |
| ORG-05 | Dashboard/summary | Count khớp Firestore | NOT RUN |
| ORG-06 | Invite judge sai/trùng | 400/409 | NOT RUN |
| ORG-07 | Rebalance theo competition | Không ảnh hưởng event khác | PASS domain; NOT RUN E2E |
| ORG-08 | COI cùng trường/mentor | Không assign | PASS domain; NOT RUN E2E |
| ORG-09 | Judge quá capacity | Không assign thêm | PASS domain; NOT RUN E2E |
| ORG-10 | Rebalance manual lock | Giữ lock nếu chưa reset | PASS domain; NOT RUN E2E |
| ORG-11 | Clone alert block/approve | State và session nhất quán | NOT RUN |
| ORG-12 | Reset/simulate production | Luôn bị chặn | NOT RUN production config |
| ORG-13 | Logout rồi gọi API | 401 | NOT RUN |
| ORG-14 | Hai BTC cùng thao tác | Không lost update/duplicate | NOT RUN — cần multi-instance |

## F. Ban giám khảo

| ID | Case | Kỳ vọng | Trạng thái hiện tại |
|---|---|---|---|
| JUDGE-01 | Email không có judge profile | Không vào dashboard | PASS domain auth; NOT RUN E2E |
| JUDGE-02 | Email chưa verify/disabled | Không chấm | NOT RUN |
| JUDGE-03 | Judge assigned mở bài | Chỉ thấy bài assigned | PASS domain; NOT RUN E2E |
| JUDGE-04 | Judge mở bài không assigned | 403/không lộ data | PASS domain; NOT RUN E2E |
| JUDGE-05 | Score 1..10 đủ criteria | Save đúng | PASS unit; NOT RUN E2E |
| JUDGE-06 | Score 0/11/decimal/thiếu criteria | 400 | PASS unit; NOT RUN E2E |
| JUDGE-07 | Comment dài/XSS | 400/escaped | PASS domain; NOT RUN E2E |
| JUDGE-08 | Save hai lần | Upsert một evaluation | PASS domain; NOT RUN E2E |
| JUDGE-09 | Hai judge cùng chấm | Hai evaluation không ghi đè | NOT RUN — cần staging |
| JUDGE-10 | BTC revoke assignment giữa lúc chấm | Judge cũ save bị 403 | NOT RUN |
| JUDGE-11 | Logout/session revoke | API 401 | NOT RUN |
| JUDGE-12 | Mobile/keyboard/screen reader | Không mất form/action | NOT RUN — cần browser matrix |

## G. Dữ liệu, privacy, recovery và tải

| ID | Case | Kỳ vọng | Trạng thái hiện tại |
|---|---|---|---|
| OPS-01 | Public `/api/teams` | Chỉ trả DTO public tối thiểu | CẦN FIX/VERIFY privacy |
| OPS-02 | Public API pagination | Không trả toàn bộ database | CẦN FIX |
| OPS-03 | Firestore unavailable | 503 rõ, không success giả | NOT RUN |
| OPS-04 | Batch write lỗi giữa chừng | Không trạng thái nửa cập nhật | NOT RUN |
| OPS-05 | 20–100 write đồng thời | Không lost update/duplicate | NOT RUN |
| OPS-06 | Backup staging | Có checksum/count | NOT RUN staging |
| OPS-07 | Restore project riêng | Dữ liệu khôi phục đúng | NOT RUN staging |
| OPS-08 | Monitoring | Có request ID/error/latency/rate alert | CẦN BỔ SUNG |
| OPS-09 | Admin MFA | MFA bắt buộc | CẦN BỔ SUNG |
| OPS-10 | Browser matrix | Chrome/Firefox/Safari/mobile | NOT RUN |

## Quyết định release

### Có thể gọi là PASS để mở production chỉ khi

- Tất cả `AUTO-*` pass.
- Tất cả `C-*`, `SOLO-*`, `CLONE-*`, `ORG-*`, `JUDGE-*` mức P0/P1 có bằng chứng staging.
- `OPS-01`, `OPS-02`, `OPS-05`, `OPS-06`, `OPS-07`, `OPS-08` đã đóng.
- Có runbook fallback khi submission lỗi.
- Có người BTC trực trong thời gian mở đăng ký/nộp bài.
- Có backup trước sự kiện.

### Trạng thái hiện tại

**AUTO test:** PASS.  
**Domain/unit:** PASS một phần.  
**Firebase authenticated E2E:** NOT RUN.  
**Concurrency production-like:** NOT RUN.  
**Backup/restore staging:** NOT RUN.  
**Quyết định:** **chưa đủ điều kiện production public; chỉ staging/pilot có kiểm soát.**
