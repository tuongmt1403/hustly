# Kịch bản nghiệm thu Hustly (staging)

Tài liệu này là bộ kiểm thử thủ công trước pilot cho ba vai trò **thí sinh, giám khảo và ban tổ chức**, kèm các bước Admin và kiểm tra vận hành liên quan. Đây là test plan, không phải bằng chứng các luồng Firebase đã chạy thành công.

## Quy tắc chạy an toàn

- Chỉ chạy trên Firebase project và domain **staging** riêng; không dùng dữ liệu hoặc tài khoản người thật.
- Tạo 2 thí sinh, 1 giám khảo được phân công, 1 giám khảo không được phân công, 1 BTC, 1 Admin; dùng email do nhóm sở hữu.
- Chuẩn bị một cuộc thi Hosted đang mở, một Hosted sắp mở, một Hosted đã kết thúc và một cuộc thi External. Chuẩn bị ít nhất hai đội, một đội gần đầy và một bài nộp giả.
- Ghi lại mã test, thời điểm, tài khoản vai trò, kết quả mong đợi/thực tế và request ID. Không ghi mật khẩu, token, cookie, ID token hay service-account key.
- Không chạy khôi phục backup, reset dữ liệu, migrate, import hoặc stress test trên production. Các thao tác này có thể ghi/xóa dữ liệu hoặc phát sinh chi phí.

## T01 — Thí sinh

| ID | Kiểm tra | Kết quả mong đợi |
|---|---|---|
| P-01 | Tạo tài khoản mới với email hợp lệ, mật khẩu hợp lệ; xác nhận email từ hộp thư. | Firebase tạo một tài khoản; trước khi xác minh, đăng ký đội/nộp bài bị từ chối; sau xác minh và đăng nhập lại, session được tạo. |
| P-02 | Đăng ký lại cùng email; dùng email sai định dạng, mật khẩu sai quy tắc, tài khoản bị disable. | Không tạo bản ghi trùng; lỗi rõ ràng; tài khoản disable không đăng nhập được. |
| P-03 | Đăng nhập sai mật khẩu; yêu cầu reset mật khẩu; mở liên kết reset hết hạn/đã dùng; đặt mật khẩu mới rồi đăng nhập. | Không lộ mật khẩu; lỗi và reset có thông báo phù hợp; liên kết chỉ dùng được theo quy tắc Firebase. |
| P-04 | Đăng xuất rồi thử gọi API cần session; đăng nhập cùng tài khoản ở trình duyệt khác; thu hồi session/tắt user trong Firebase. | Cookie bị xóa khi đăng xuất; API không chấp nhận session đã hết hạn/thu hồi theo hành vi đã thiết kế. |
| P-05 | Tạo đội với tên hợp lệ; bỏ trống tên/email; tên quá dài; tên trùng khác chữ hoa/thường hoặc dấu cách. | Đội hợp lệ được tạo một lần; dữ liệu thiếu/trùng bị từ chối và không để lại bản ghi dở dang. |
| P-06 | Đăng ký Hosted đang mở; thử cuộc thi External, chưa mở, đã kết thúc hoặc chưa công bố. | Chỉ Hosted được công bố và đang nhận đăng ký mới nhận đăng ký trực tiếp; các trường hợp còn lại báo lý do và không ghi dữ liệu. |
| P-07 | Đăng ký lại cùng tài khoản; đổi email Gmail alias; đổi thiết bị; thử dùng lại cùng thiết bị/IP; thử hai thiết bị chung Wi‑Fi. | Một tài khoản chỉ tham gia một đội/cuộc thi; alias bị chuẩn hóa; trùng cứng bị chặn; Wi‑Fi chung được đưa vào duyệt thay vì tự kết luận clone. |
| P-08 | Duyệt cảnh báo clone: xác nhận chặn; duyệt trường hợp Wi‑Fi chung; thử mở lại cảnh báo đã thu hồi mà không gửi xác nhận. | Trạng thái cảnh báo và phiên đăng ký được cập nhật nhất quán; ca chặn cứng không thể duyệt thành Wi‑Fi chung; mở lại cần xác nhận rõ. |
| P-09 | Tạo hồ sơ ứng viên; kiểm tra giới hạn trường, kỹ năng, vai trò; thử email chưa xác minh và gửi lặp nhanh. | Hồ sơ hợp lệ gắn với Firebase UID; dữ liệu sai bị từ chối; có giới hạn tốc độ và không để hồ sơ giả vượt qua xác minh production. |
| P-10 | Tìm đội/ứng viên, lọc theo cuộc thi/vai trò/kỹ năng; thử gợi ý bù lỗ hổng đội hình; kiểm tra thành viên đã ở đội khác hoặc cuộc thi khác. | Kết quả chỉ thuộc phạm vi cuộc thi đang chọn; ứng viên lấp đúng thiếu hụt được ưu tiên; một người không được thêm vào hai đội trong cùng cuộc thi. |
| P-11 | Gửi yêu cầu gia nhập; thử email khác tài khoản, email dùng một lần, đội không tồn tại/đã đầy, gửi trùng, gửi cho nhiều đội. | Email phải khớp tài khoản đã xác minh; đội sai/đầy bị từ chối; yêu cầu có trạng thái rõ; không thể được chấp nhận vào hai đội cùng cuộc thi. |
| P-12 | Trưởng nhóm chấp nhận/từ chối yêu cầu; thử yêu cầu đã xử lý và hai yêu cầu được chấp nhận gần đồng thời. | Một quyết định duy nhất được lưu; thành viên và trạng thái request nhất quán; xung đột đội thứ hai bị từ chối. |
| P-13 | Thành viên thường thử duyệt yêu cầu, mời ứng viên, gỡ thành viên; trưởng nhóm thực hiện các thao tác tương tự. | Thành viên thường nhận 403; trưởng nhóm chỉ quản lý đúng đội mình; BTC có quyền hỗ trợ; không thể gỡ trưởng nhóm. |
| P-14 | Nộp bài vào Hosted: chọn Track đúng/sai, thiếu trường, URL sai, URL HTTP/HTTPS, nộp nhiều lần; thử bài đội khác và External. | Chỉ đội có đăng ký hoạt động và phiên đúng đội/cuộc thi mới nộp; Track phải thuộc sự kiện; dữ liệu sai bị từ chối; không thể nộp thay đội khác. |
| P-15 | Gửi chat tìm đội/tuyển thành viên; nội dung rỗng/quá dài/ký tự lạ; spam; chat sự kiện đã kết thúc. | Nội dung hợp lệ được lọc theo intent; giới hạn tốc độ hoạt động; sự kiện kết thúc chỉ xem lưu trữ; không làm hỏng UI bằng nội dung người dùng. |
| P-16 | Thử đăng ký/nộp bài khi ngày `deadline` đã qua nhưng trạng thái sự kiện vẫn `open`/`ongoing`. | Ghi nhận kết quả thực tế. Nếu deadline là hạn đóng tự động, đây phải là lỗi chặn pilot: server hiện cần được xác nhận có kiểm tra ngày hay chỉ dựa vào `status`. |

## T02 — Giám khảo

| ID | Kiểm tra | Kết quả mong đợi |
|---|---|---|
| J-01 | Đăng nhập email không được gắn vào hồ sơ giám khảo; email chưa xác minh; user Firebase bị disable. | Không mở được dashboard hay API chấm; không được cấp quyền chỉ nhờ biết URL. |
| J-02 | Giám khảo đã xác minh đăng nhập; tải danh sách bài; mở bài được phân công và bài không được phân công. | Chỉ bài thuộc phạm vi phân công được hiển thị/chấm; bài khác bị từ chối ở server. |
| J-03 | Chấm với điểm biên 1 và 10 cho đủ tiêu chí; chọn từng phân loại; nhận xét bình thường. | Phiếu hợp lệ lưu đúng judge/submission; điểm trung bình và trạng thái tổng hợp đúng theo quy tắc sản phẩm. |
| J-04 | Gửi điểm 0, 11, số thập phân, thiếu/thừa tiêu chí, classification lạ, nhận xét quá giới hạn, submission ID giả. | API từ chối dữ liệu sai với 400/404; không tạo evaluation rác hoặc ghi đè phiếu của giám khảo khác. |
| J-05 | Lưu cùng phiếu nhiều lần; sửa phiếu; gửi hai lần gần đồng thời; tải lại trang sau lưu. | Một phiếu cho mỗi cặp submission–judge; bản mới nhất đúng và dữ liệu còn sau khi tải lại. |
| J-06 | BTC phân công lại bài sau khi giám khảo đã mở; giám khảo cũ gửi phiếu; giám khảo mới gửi phiếu. | Server kiểm tra phân công tại thời điểm ghi; người đã bị gỡ không thể tiếp tục chấm. |
| J-07 | Thử truy cập phiên giám khảo ở tab khác, đăng xuất, hết hạn/revoke session; gọi trực tiếp API với cookie cũ. | Phiên đã đăng xuất/hết hạn không còn truy cập được; thông tin nội bộ không bị lộ. |
| J-08 | Thử đánh giá bài thuộc Track khác, bài đã đóng, hoặc cùng trường/được mentor. | Phạm vi tiêu chí đúng Track; xung đột lợi ích được phát hiện/né trước khi phân công; hành vi với bài đã đóng theo chính sách sự kiện. |

## T03 — Ban tổ chức

| ID | Kiểm tra | Kết quả mong đợi |
|---|---|---|
| O-01 | BTC đúng allowlist đăng nhập; người ngoài allowlist và Admin không thuộc allowlist BTC thử đăng nhập. | Chỉ email được cấp quyền mở phiên BTC; Admin chỉ mở quyền BTC khi luồng Admin cho phép. |
| O-02 | Mở dashboard, tải lại, mở tab mới; gọi API dashboard/summary khi chưa đăng nhập và sau logout. | Dữ liệu đội, cảnh báo, giám khảo và điểm chỉ trả cho phiên BTC hợp lệ; logout xóa cookie liên quan. |
| O-03 | Gắn email giám khảo hợp lệ; email sai/trùng; thay đổi email khi hai thao tác đồng thời. | Hồ sơ giám khảo gắn đúng một email; email trùng hoặc race condition bị từ chối; UI nói rõ BTC phải tạo tài khoản Firebase và liên hệ thủ công. |
| O-04 | Chạy tự động phân công, cân bằng lại, bổ sung giám khảo dự phòng; lọc một cuộc thi; reset lock có/không xác nhận. | Phân công chỉ trong cuộc thi/Track phù hợp; bỏ qua COI và giám khảo quá tải; không vượt số giám khảo mục tiêu; khóa thủ công được tôn trọng nếu không reset. |
| O-05 | Thay giám khảo, thêm backup, chọn sai Track, người mentor/cùng trường, người quá tải, người đã ở trong bài. | API từ chối sai điều kiện; không tạo phân công trùng; cập nhật ghi chú/COI minh bạch. |
| O-06 | Duyệt cảnh báo clone: chặn, chấp nhận Wi‑Fi chung, mở lại trạng thái đã chặn, cảnh báo không tồn tại. | Chỉ trạng thái hợp lệ được đổi; phiên đăng ký được revoke/khôi phục đúng; thao tác không hợp lệ giữ nguyên dữ liệu. |
| O-07 | Theo dõi submission và evaluation khi nhiều giám khảo chấm; đối chiếu tổng điểm, bài chưa đủ phiếu, bài có phiếu xung đột. | Dashboard hiển thị đúng trạng thái, không nhầm bài thiếu phiếu thành đã chấm xong. |
| O-08 | Mở công cụ mô phỏng/reset trên local development; lặp lại trên production khi biến demo bỏ trống và khi đặt true. | Demo chỉ được phép ở môi trường phát triển; production luôn từ chối thao tác phá hủy, kể cả khi cấu hình thiếu hoặc đặt nhầm biến. |
| O-09 | BTC thử thêm/sửa/xóa cuộc thi trên endpoint Admin; BTC thử mở inbox tài trợ. | Nhận 401; không có quyền Admin chỉ vì có quyền BTC. |

## T04 — Admin và luồng hợp tác

| ID | Kiểm tra | Kết quả mong đợi |
|---|---|---|
| A-01 | Admin đăng nhập đúng allowlist; tài khoản Firebase khác, email chưa xác minh và user bị disable thử truy cập. | Chỉ Admin đã xác minh trong allowlist xem dashboard và gọi API Admin. |
| A-02 | Tạo cuộc thi Hosted; tạo External; slug trùng, slug sai, deadline sai ngày, Track rỗng, URL external không hợp lệ. | Dữ liệu hợp lệ lưu và xuất hiện trên public listing/detail; dữ liệu sai bị từ chối; External không mở luồng nộp bài nội bộ. |
| A-03 | Publish/unpublish, đổi status, xóa hoặc sửa cuộc thi đang có đội/bài nộp. | Public chỉ thấy cuộc thi đã publish; dữ liệu nghiệp vụ hiện có không bị mất hoặc đổi ID ngoài ý muốn. |
| A-04 | Gửi form tài trợ hợp lệ; consent thiếu; email sai/dùng một lần; honeypot có dữ liệu; vượt rate limit; xem Admin inbox và đổi trạng thái. | Yêu cầu hợp lệ lưu một lần; spam bị hạn chế; chỉ Admin đọc/cập nhật; thông báo không hứa gửi email tự động. |
| A-05 | Đăng xuất Admin rồi mở lại trang/API; gọi API Admin bằng tài khoản BTC/giám khảo. | Cookie/session bị xóa và endpoint trả 401 sau logout. |

## T05 — Kiểm thử vận hành, dữ liệu và giao diện

1. **Persistence:** ghi dữ liệu trên staging, khởi động lại ứng dụng, xác nhận dữ liệu còn; xác nhận `npm run pilot:verify` không báo thiếu schema/role.
2. **Backup/restore:** chạy backup staging, kiểm tra checksum, khôi phục vào project staging riêng rồi đối chiếu số lượng và mẫu dữ liệu; không restore đè production để thử.
3. **Concurrency:** hai người cùng đăng ký vào đội gần đầy; hai BTC cùng gán giám khảo; hai giám khảo cùng lưu; xác nhận không vượt capacity, không mất ghi. Script `test:load` hiện có chỉ tạo HTTP burst đọc một số endpoint, không thay thế test tải ghi đồng thời hay kiểm thử browser end-to-end.
4. **Rate limit:** vượt giới hạn đăng nhập phiên, đăng ký, nộp bài, chat và liên hệ tài trợ; xác nhận 429/503 rõ ràng, có thể thử lại và không ghi một phần dữ liệu.
5. **Responsive/accessibility:** kiểm tra mobile/desktop, bàn phím, focus, label biểu mẫu, thông báo lỗi, tương phản, zoom 200%, trạng thái loading/empty/error; thử Safari/Chrome/Firefox mục tiêu.
6. **Observability:** xác nhận log không chứa mật khẩu, ID token, session cookie, private key hoặc toàn bộ dữ liệu form; lỗi Firebase có request/context đủ để vận hành nhưng không làm lộ PII.
7. **Recovery:** tạm ngắt Firebase staging hoặc dùng cấu hình sai; giao diện phải báo lỗi có hướng xử lý, không hiển thị dữ liệu demo như dữ liệu thật và không trả 200-shaped success cho thao tác thất bại.

## Tiêu chí quyết định mở pilot

- Tất cả P-01–P-15, J-01–J-07, O-01–O-09 và A-01–A-05 đạt trên staging; mọi test thất bại có bug ID, owner và quyết định chấp nhận rủi ro.
- P-16 phải đạt theo chính sách deadline đã chốt; không mở đăng ký nếu hạn đóng chỉ được kiểm soát bằng thao tác thủ công mà BTC chưa có quy trình trực.
- Backup restore và kiểm tra phân quyền phải đạt. Không dùng test unit để thay cho xác nhận Firebase thật.
- Lưu biên bản test đã ẩn thông tin cá nhân; không đưa `.env.local`, email thật, token hoặc service-account vào báo cáo/commit.
