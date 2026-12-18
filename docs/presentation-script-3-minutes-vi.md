# Kịch bản thuyết trình Hustly — 3 phút

## 0:00–0:20 — Mở đầu

“Xin chào Ban giám khảo. Hustly là nền tảng giúp người trẻ tìm đúng cuộc thi, tìm đúng đồng đội và biến ý tưởng thành sản phẩm thật. Chúng em không chỉ xây một trang đăng tin, mà đang xây một lớp vận hành cho các cuộc thi.”

## 0:20–0:55 — Vấn đề

“Hiện nay thông tin cuộc thi nằm rải rác. Một thí sinh đi một mình không biết tìm đội ở đâu; một đội có ý tưởng nhưng thiếu Design, Business hoặc Tech; còn Ban tổ chức phải xử lý thủ công đăng ký, clone account, đội thi, bài nộp và phân công giám khảo.

Khi số lượng người tham gia tăng, vấn đề không còn là có form đăng ký hay không, mà là làm thế nào để dữ liệu công bằng, đúng người và không làm BTC quá tải.”

## 0:55–1:30 — Giải pháp

“Hustly giải quyết theo một luồng liền mạch.

Thí sinh có đội có thể tạo đội, mời bạn, đăng ký cuộc thi và nộp bài theo Track. Thí sinh đi một mình có thể tạo hồ sơ, nhìn thấy đội đang thiếu vai trò nào và gửi yêu cầu gia nhập.

Điểm khác biệt đầu tiên là chống clone: hệ thống chuẩn hóa email, kiểm tra Firebase identity, thiết bị và mạng. Cùng Wi-Fi không bị block tự động; trường hợp đó được đưa vào hàng chờ để BTC review, tránh block nhầm sinh viên trong cùng ký túc xá.

Điểm khác biệt thứ hai là Smart Matching vừa đủ: chúng em không dùng AI để làm mọi thứ, mà tập trung vào một việc có giá trị nhất — tìm đúng người để bù vào lỗ hổng đội hình.

Điểm thứ ba là Hosted Events: với cuộc thi được tổ chức trực tiếp trên Hustly, thí sinh nộp bài theo Track và hệ thống hỗ trợ BTC phân công giám khảo theo chuyên môn, capacity và conflict of interest.”

## 1:30–2:10 — Demo luồng sản phẩm

“Ở phía thí sinh, tôi bắt đầu từ danh sách cuộc thi, chọn một Hosted Event, xem deadline và Track, sau đó vào Matching để tìm đội hoặc tạo đội.

Ở phía BTC, dashboard cho biết số người tham gia, đội, bài nộp và clone alert cần review. BTC có thể approve shared Wi-Fi, block trường hợp trùng thật và rebalance giám khảo.

Ở phía giám khảo, mỗi người chỉ thấy bài được phân công. Họ chấm theo rubric, lưu evaluation độc lập và không thể sửa bài ngoài assignment. BTC có thể tổng hợp các phiếu chấm để tìm ra kết quả cuối cùng.”

## 2:10–2:40 — Khác biệt và tính thực tế

“Hustly được thiết kế theo nguyên tắc tự động hóa phần lặp lại nhưng giữ quyền quyết định cuối cùng cho con người.

Chúng em không nói rằng mọi cuộc thi bên ngoài đều có thể nộp bài trên Hustly. Với External Events, Hustly chỉ là nơi khám phá và dẫn người dùng về kênh chính thức của đối tác. Submission và judge assignment chỉ áp dụng cho Hosted Events — nơi Hustly kiểm soát được quy trình.”

## 2:40–3:00 — Kết thúc

“Trong 6 tháng tới, Hustly tập trung vào ba mục tiêu: tăng số cuộc thi Hosted, giảm thời gian BTC xử lý thủ công và tạo dữ liệu đủ tốt để matching ngày càng chính xác.

Hustly không chỉ giúp một người tìm một cuộc thi. Hustly giúp cả thí sinh, đội thi, BTC và giám khảo cùng hoàn thành cuộc thi trong một quy trình rõ ràng hơn. Xin cảm ơn Ban giám khảo.”

## Ghi chú khi demo

- Không demo tài khoản thật; dùng pilot accounts trên staging.
- Khi nói về clone, nhấn mạnh “shared Wi-Fi là review, không phải auto-block”.
- Khi nói về AI, nhấn mạnh role-gap matching, không quảng cáo AI quá mức.
- Khi nói về nộp bài, luôn nói rõ Hosted Events.
- Nếu bị hỏi production readiness, trả lời trung thực: đã có test unit/build, đang nghiệm thu Firebase staging và concurrency trước khi mở public.
