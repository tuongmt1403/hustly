import Image from "next/image";
import Link from "next/link";
import ActivityCarousel from "@/components/ActivityCarousel";
import { HUSTLY_TEAM, VERIFIED_PARTNERSHIPS } from "@/lib/mock-data";

function ArrowRight({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 20 20"
    >
      <path
        d="M3.5 10h13m0 0-5.5-5.5M16.5 10 11 15.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="m12 2 1.8 7.2L21 11l-7.2 1.8L12 20l-1.8-7.2L3 11l7.2-1.8L12 2Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
      <path
        d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CompassIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2 5.2-2.4Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M3.5 19a5.5 5.5 0 0 1 11 0m1-12.5a3 3 0 0 1 0 5.8m1.3 2.3a5 5 0 0 1 4.2 4.4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="m12 3 7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6l7-3Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
      <path
        d="m9 12 2 2 4-4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.5 1.6-1.5h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V21h3.3Z" />
    </svg>
  );
}

function SpaceshipIllustration() {
  return (
    <Image
      alt=""
      aria-hidden="true"
      className="h-auto w-full drop-shadow-[0_24px_42px_rgba(66,111,190,0.16)]"
      height={360}
      priority
      src="/images/hustly-shuttle.svg"
      width={800}
    />
  );
}

const FLOW = [
  {
    number: "01",
    title: "Tìm đúng sân chơi",
    description:
      "Khám phá cuộc thi theo lĩnh vực, hình thức và thời hạn. Mỗi trang cuộc thi tập trung thông tin cần để bạn quyết định bước tiếp theo.",
    href: "/competitions",
    link: "Khám phá cuộc thi",
    icon: CompassIcon,
    tone: "blue",
  },
  {
    number: "02",
    title: "Tìm người cùng làm",
    description:
      "Tạo hồ sơ năng lực, cho biết vai trò bạn muốn đảm nhận và tìm những đội đang cần kỹ năng bổ trợ.",
    href: "/matching",
    link: "Trải nghiệm ghép đội",
    icon: UsersIcon,
    tone: "violet",
  },
  {
    number: "03",
    title: "Biến ý tưởng thành sản phẩm",
    description:
      "Đăng ký theo đội, theo dõi các mốc tham gia và gửi sản phẩm theo yêu cầu của cuộc thi.",
    href: "/competitions",
    link: "Xem quy trình tham gia",
    icon: SparkIcon,
    tone: "mint",
  },
];

const ORGANIZER_TOOLS = [
  {
    title: "Một nơi quản lý cuộc thi",
    description:
      "Đăng và cập nhật thông tin cuộc thi để thí sinh khám phá trên cùng một nền tảng.",
    icon: CompassIcon,
  },
  {
    title: "Luồng tham gia rõ ràng",
    description:
      "Theo dõi đăng ký, đội thi và bài nộp theo từng chặng của chương trình.",
    icon: UsersIcon,
  },
  {
    title: "Hỗ trợ vận hành công bằng",
    description:
      "Công cụ phân công giám khảo có xét chuyên môn, tải chấm và xung đột lợi ích.",
    icon: ShieldIcon,
  },
];

const CORE_CAPABILITIES = [
  {
    number: "02",
    eyebrow: "Đăng ký công bằng",
    title: "Chống clone tài khoản",
    description:
      "Phát hiện một người dùng nhiều email để vào nhiều đội mà không biến trải nghiệm đăng ký thành một bài kiểm tra khó chịu.",
    detail:
      "Hustly đối chiếu email chuẩn hóa, thiết bị, IP và tín hiệu mạng. Trường hợp Wi‑Fi chung được đưa vào hàng chờ để BTC xem xét, không tự động kết luận oan.",
    icon: ShieldIcon,
    tone: "blue",
    badge: "Email · Thiết bị · Mạng",
  },
  {
    number: "03",
    eyebrow: "Ghép đội có mục tiêu",
    title: "Smart Matching vừa đủ",
    description:
      "Không dùng AI để làm mọi thứ. Hệ thống chỉ tập trung tìm đúng người có thể bù vào lỗ hổng đội hình.",
    detail:
      "Khi đội đang thiếu Business, Design hoặc Tech, Hustly ưu tiên ứng viên phù hợp vai trò, kỹ năng và cuộc thi thay vì đưa ra một danh sách gợi ý chung chung.",
    icon: SparkIcon,
    tone: "violet",
    badge: "Thiếu vai trò · Độ phù hợp",
  },
  {
    number: "04",
    eyebrow: "Dành cho Hosted Events",
    title: "Nộp bài theo Track",
    description:
      "Biến Hustly từ bảng tin cuộc thi thành không gian vận hành trọn vẹn cho những chương trình được host trực tiếp.",
    detail:
      "Thí sinh chọn Track, nộp bài theo một biểu mẫu thống nhất; BTC theo dõi tiến độ và tự động chia bài cho giám khảo theo chuyên môn, tải chấm và xung đột lợi ích.",
    icon: CompassIcon,
    tone: "mint",
    badge: "Track · Submission · Judge",
  },
];

const TEAM_FOCUS: Record<string, string[]> = {
  "Bach Nhan": ["Định hướng sản phẩm", "Chiến lược"],
  "Phương Huệ": ["Cộng đồng", "Sự kiện"],
  "Sơn Phạm": ["Kỹ thuật", "Hạ tầng"],
  "Jake Do": ["Trải nghiệm", "Sản phẩm"],
};

export default function HomePage() {
  return (
    <div className="home-landing overflow-hidden bg-[#070A19] text-[#F4F6FF]">
      <section className="home-hero relative isolate border-b border-[#E8EAF2] bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -right-36 -top-56 h-[620px] w-[760px] rounded-full bg-[#ECF0FF] blur-3xl" />
          <div className="absolute -left-48 top-64 h-[420px] w-[540px] rounded-full bg-[#F5F1FF] blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(18,30,74,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(18,30,74,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_78%)]" />
        </div>

        <div className="mx-auto grid min-h-[650px] max-w-[1200px] items-center gap-14 px-6 pb-20 pt-16 lg:grid-cols-[1.03fr_0.97fr] lg:gap-10 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DDE3F8] bg-white/80 px-3.5 py-2 text-[12px] font-semibold tracking-[0.02em] text-[#344BA8] shadow-[0_3px_12px_rgba(27,45,103,0.06)] backdrop-blur">
              <span className="flex h-2 w-2 rounded-full bg-[#657CF3] ring-4 ring-[#657CF3]/10" />
              NỀN TẢNG TRẢI NGHIỆM CUỘC THI CHO NGƯỜI TRẺ
            </div>

            <h1 className="mt-7 max-w-[760px] text-[clamp(2.8rem,6.1vw,5.25rem)] font-bold leading-[1.03] tracking-[-0.055em] text-[#11152B]">
              Bứt khỏi
              <br />
              vùng an toàn.
              <br />
              <span className="relative whitespace-nowrap text-[#445DDB]">
                Chạm tới vũ trụ mới.
                <svg
                  aria-hidden="true"
                  className="absolute -bottom-2 left-0 w-full"
                  fill="none"
                  viewBox="0 0 240 12"
                >
                  <path
                    d="M3 8.5C67 2 157 2 237 7"
                    stroke="#98A8FF"
                    strokeLinecap="round"
                    strokeWidth="5"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-7 max-w-[580px] text-[17px] leading-[1.8] text-[#5D6378] sm:text-[18px]">
              Hustly là bệ phóng để người trẻ Việt Nam bước khỏi vùng an toàn:
              tìm đúng cuộc thi, gặp đúng đồng đội và biến ý tưởng thành sản
              phẩm thật.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#4058D6] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(58,78,194,0.65)] transition hover:-translate-y-0.5 hover:bg-[#3349C2]"
                href="/competitions"
              >
                Chọn nhiệm vụ đầu tiên
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#DDE1EC] bg-white/80 px-5 py-3 text-[14px] font-semibold text-[#282E48] transition hover:border-[#BFC8EA] hover:bg-white"
                href="#hanh-trinh"
              >
                Khám phá hành trình
                <span aria-hidden="true" className="text-[#68718F]">
                  ↓
                </span>
              </a>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-medium text-[#7A8094]">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#526BDD]" />
                Dành cho thí sinh
              </span>
              <span className="hidden h-4 w-px bg-[#DDE1EC] sm:block" />
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8C69D6]" />
                Hỗ trợ Ban tổ chức
              </span>
            </div>
          </div>

          <div className="home-hero-art relative mx-auto w-full max-w-[560px] lg:ml-auto">
            <div className="absolute -left-8 top-12 h-32 w-32 rounded-full bg-[#A9B6FF]/30 blur-3xl" />
            <div className="absolute -bottom-8 right-4 h-40 w-40 rounded-full bg-[#C7AEFF]/30 blur-3xl" />
            <div className="home-spaceship pointer-events-none absolute inset-x-0 top-0 z-0">
              <SpaceshipIllustration />
            </div>

            <div className="home-product-preview relative z-10 rounded-[26px] border border-white bg-white/85 p-2.5 shadow-[0_32px_90px_-36px_rgba(29,40,101,0.38)] ring-1 ring-[#E9EBF4] backdrop-blur">
              <div className="overflow-hidden rounded-[19px] border border-[#E8EAF2] bg-[#F8F9FC]">
                <div className="flex items-center justify-between border-b border-[#E9EBF2] bg-white px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#4058D6] text-[13px] font-bold text-white">
                      h.
                    </span>
                    <div>
                      <p className="text-[12px] font-bold text-[#202641]">
                        Không gian dự án
                      </p>
                      <p className="text-[10px] text-[#8B90A2]">
                        Từ cơ hội đến đội ngũ
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#E3E7F5] bg-[#F5F7FF] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#566AC4]">
                    Product preview
                  </span>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-[1.15fr_0.85fr] sm:p-5">
                  <div className="rounded-[15px] border border-[#E4E7F0] bg-white p-4 shadow-[0_3px_12px_rgba(28,38,78,0.04)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9298AA]">
                        Cuộc thi phù hợp
                      </span>
                      <CompassIcon />
                    </div>
                    <div className="mt-4 rounded-[12px] bg-[#F1F4FF] p-3.5">
                      <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-[9px] font-semibold text-[#445BC9]">
                        HACKATHON · CÔNG NGHỆ
                      </span>
                      <p className="mt-3 text-[15px] font-bold leading-snug text-[#1E2542]">
                        Một ý tưởng.
                        <br />
                        Nhiều góc nhìn.
                      </p>
                      <p className="mt-1.5 text-[10px] leading-relaxed text-[#747B93]">
                        Tìm cuộc thi, xem thể lệ và khám phá hành trình tham gia.
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#EEF0F5] pt-3">
                      <span className="text-[10px] font-medium text-[#737A8F]">
                        Khám phá cơ hội mới
                      </span>
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4058D6] text-white">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="rounded-[15px] border border-[#E4E7F0] bg-white p-4 shadow-[0_3px_12px_rgba(28,38,78,0.04)]">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9298AA]">
                          Nhóm bổ trợ
                        </span>
                        <UsersIcon />
                      </div>
                      <div className="mt-4 flex -space-x-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#DBE4FF] text-[9px] font-bold text-[#4359B8]">
                          P
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#E9DFFF] text-[9px] font-bold text-[#7251B5]">
                          D
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#D8F2E8] text-[9px] font-bold text-[#347A5A]">
                          T
                        </span>
                        <span className="ml-2 flex items-center text-[10px] font-medium text-[#777E92]">
                          Product · Design · Tech
                        </span>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-[#68718A]">
                        <SparkIcon />
                        Tìm kỹ năng còn thiếu
                      </div>
                    </div>

                    <div className="flex-1 rounded-[15px] bg-[#182042] p-4 text-white shadow-[0_12px_28px_-18px_rgba(15,23,61,0.7)]">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#AEB7E5]">
                          Hành trình
                        </span>
                        <span className="h-2 w-2 rounded-full bg-[#8AE0B6] ring-4 ring-[#8AE0B6]/10" />
                      </div>
                      <div className="mt-3 space-y-2.5">
                        {["Khám phá", "Kết nối", "Thực hiện"].map(
                          (step, index) => (
                            <div
                              className="flex items-center gap-2.5"
                              key={step}
                            >
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold ${
                                  index === 0
                                    ? "bg-[#8AE0B6] text-[#173928]"
                                    : "border border-white/20 text-[#CFD4EE]"
                                }`}
                              >
                                {index === 0 ? "✓" : `0${index + 1}`}
                              </span>
                              <span
                                className={`text-[11px] ${
                                  index === 0
                                    ? "font-semibold text-white"
                                    : "text-[#CFD4EE]"
                                }`}
                              >
                                {step}
                              </span>
                              {index < 2 && (
                                <span className="ml-auto h-px flex-1 bg-white/10" />
                              )}
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 border-t border-[#E9EBF2] bg-white px-4 py-3 text-[10px] font-medium text-[#858B9D]">
                  <SparkIcon />
                  Minh họa hành trình trải nghiệm trên hustly.space
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-xl border border-white bg-white px-3.5 py-2.5 text-[11px] font-semibold text-[#3A4262] shadow-[0_10px_34px_-14px_rgba(24,37,93,0.3)] sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7F0] text-[#2E8A60]">
                <ShieldIcon />
              </span>
              Công cụ cho cả thí sinh &amp; BTC
            </div>
          </div>
        </div>

        <div className="border-t border-[#ECEEF4] bg-white/75">
          <div className="mx-auto grid max-w-[1200px] gap-0 px-6 py-5 sm:grid-cols-3 lg:px-8">
            {[
              "Tìm cơ hội phù hợp",
              "Kết nối đội ngũ bổ trợ",
              "Vận hành cuộc thi minh bạch",
            ].map((item, index) => (
              <div
                className={`flex items-center gap-3 py-2 text-[12px] font-semibold text-[#596078] sm:justify-center ${
                  index > 0 ? "sm:border-l sm:border-[#E9EBF2]" : ""
                }`}
                key={item}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EEF1FF] text-[10px] font-bold text-[#465CCB]">
                  0{index + 1}
                </span>
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-problem px-6 py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px]">
          <div className="max-w-[720px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5369D5]">
              Bài toán chúng tôi chọn giải
            </p>
            <h2 className="mt-4 text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.1] tracking-[-0.045em] text-[#151A33]">
              Tiềm năng không có giới hạn.
              <br className="hidden sm:block" /> Cơ hội cần một bệ phóng.
            </h2>
            <p className="mt-4 max-w-[620px] text-[15px] leading-7 text-[#697086]">
              Người trẻ có khát vọng nhưng thường thiếu thông tin, đồng đội và
              một lộ trình rõ ràng để dám bắt đầu.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                id: "01",
                title: "Khó tìm cơ hội",
                body: "Thông tin cuộc thi phân tán khiến người học khó so sánh, chọn đúng sân chơi và nắm mốc tham gia.",
                color: "bg-[#EEF2FF] text-[#4C62D1]",
              },
              {
                id: "02",
                title: "Đội ngũ thiếu mảnh ghép",
                body: "Có ý tưởng nhưng chưa có đủ kỹ năng trong đội — đặc biệt với người lần đầu tham gia.",
                color: "bg-[#F2ECFF] text-[#8054C7]",
              },
              {
                id: "03",
                title: "Vận hành nhiều đầu việc",
                body: "Đăng ký, bài nộp và phân công đánh giá cần một luồng rõ ràng, dễ theo dõi hơn.",
                color: "bg-[#EAF7F0] text-[#37815D]",
              },
            ].map((item) => (
              <article
                className="rounded-[18px] border border-[#E8EAF1] bg-white p-6 shadow-[0_8px_28px_-22px_rgba(20,30,72,0.26)] transition hover:-translate-y-1 hover:shadow-[0_16px_34px_-22px_rgba(20,30,72,0.3)]"
                key={item.id}
              >
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-[13px] text-[11px] font-bold ${item.color}`}
                >
                  {item.id}
                </span>
                <h3 className="mt-5 text-[18px] font-bold tracking-[-0.02em] text-[#202541]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.8] text-[#737A8F]">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="relative overflow-hidden border-y border-[#252E56] bg-[#111832] px-6 py-20 text-white sm:py-24"
        id="nang-luc"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-[-180px] h-[520px] w-[520px] rounded-full border border-[#9BAAFF]/10" />
        <div aria-hidden="true" className="pointer-events-none absolute left-[-160px] bottom-[-230px] h-[480px] w-[480px] rounded-full bg-[#526BDD]/10 blur-3xl" />
        <div className="relative mx-auto max-w-[1120px]">
          <div className="max-w-[760px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#AEBBFF]">
              Năng lực tạo khác biệt
            </p>
            <h2 className="mt-4 text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.08] tracking-[-0.045em]">
              Không chỉ đẹp ở giao diện.
              <br />
              Hustly giải quyết việc thật.
            </h2>
            <p className="mt-5 max-w-[670px] text-[14px] leading-7 text-[#C2C9E0]">
              Ba lớp năng lực được thiết kế để giảm việc lọc tay cho BTC, giúp
              thí sinh tìm đúng người và giữ toàn bộ quy trình Hosted Event ở một
              nơi. Cuộc thi bên ngoài vẫn dẫn người dùng về kênh nộp bài chính
              thức của đối tác — Hustly không nhận vơ phần vận hành đó.
            </p>
          </div>

          <div className="mt-11 grid gap-4 lg:grid-cols-3">
            {CORE_CAPABILITIES.map((capability) => {
              const Icon = capability.icon;
              const iconClass =
                capability.tone === "violet"
                  ? "bg-[#8E6BEA]/15 text-[#D5C5FF]"
                  : capability.tone === "mint"
                    ? "bg-[#6BD7A3]/15 text-[#A8F0C7]"
                    : "bg-[#7E96FF]/15 text-[#C5D0FF]";

              return (
                <article
                  className="group flex min-h-[355px] flex-col rounded-[22px] border border-white/[0.11] bg-white/[0.055] p-6 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.09] sm:p-7"
                  key={capability.number}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-[15px] ${iconClass}`}>
                      <Icon />
                    </span>
                    <span className="font-display text-[12px] font-bold tracking-[0.15em] text-[#8995C5]">
                      {capability.number}
                    </span>
                  </div>
                  <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9FAADB]">
                    {capability.eyebrow}
                  </p>
                  <h3 className="mt-3 text-[22px] font-bold tracking-[-0.03em] text-white">
                    {capability.title}
                  </h3>
                  <p className="mt-3 text-[13px] leading-7 text-[#C3C9DE]">
                    {capability.description}
                  </p>
                  <div className="mt-auto border-t border-white/[0.1] pt-5">
                    <p className="text-[12px] leading-6 text-[#9FA9C8]">
                      {capability.detail}
                    </p>
                    <span className="mt-4 inline-flex rounded-full border border-white/[0.12] bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold tracking-[0.03em] text-[#D8DEFF]">
                      {capability.badge}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-7 flex flex-col gap-4 rounded-[18px] border border-[#8EA1FF]/20 bg-[#667BEA]/10 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <p className="text-[13px] font-bold text-white">Một nguyên tắc vận hành</p>
              <p className="mt-1 text-[12px] leading-6 text-[#C2C9E0]">
                Tự động hóa phần lặp lại, giữ quyền quyết định cuối cùng cho BTC.
              </p>
            </div>
            <Link className="group inline-flex shrink-0 items-center gap-2 text-[12px] font-bold text-[#D5DDFF] hover:text-white" href="/organizer">
              Xem không gian BTC
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      <section
        className="home-flow border-y border-[#E8EAF2] bg-white px-6 py-20 sm:py-24"
        id="hanh-trinh"
      >
        <div className="mx-auto max-w-[1120px]">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5369D5]">
                Một hành trình liền mạch
              </p>
              <h2 className="mt-4 max-w-[650px] text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[1.1] tracking-[-0.045em] text-[#151A33]">
                Từ “mình muốn thử”
                <br className="hidden sm:block" /> đến “đội mình đã làm được”.
              </h2>
            </div>
            <p className="max-w-[390px] text-[14px] leading-7 text-[#737A8F]">
              Thí sinh có thể bắt đầu ở bất kỳ bước nào — tìm một cuộc thi, tìm
              đồng đội hoặc xem cách một sân chơi được vận hành.
            </p>
          </div>

          <div className="relative mt-11 grid gap-4 lg:grid-cols-3">
            <div
              aria-hidden="true"
              className="absolute left-[16%] right-[16%] top-8 hidden h-px border-t border-dashed border-[#CDD3EA] lg:block"
            />
            {FLOW.map((step) => {
              const Icon = step.icon;
              const iconTone =
                step.tone === "violet"
                  ? "bg-[#F2ECFF] text-[#8054C7]"
                  : step.tone === "mint"
                    ? "bg-[#EAF7F0] text-[#37815D]"
                    : "bg-[#EEF2FF] text-[#4C62D1]";

              return (
                <article
                  className="relative rounded-[19px] border border-[#E7EAF2] bg-[#FBFCFE] p-6 sm:p-7"
                  key={step.number}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-[15px] ${iconTone}`}
                    >
                      <Icon />
                    </span>
                    <span className="font-display text-[12px] font-bold tracking-[0.15em] text-[#A5AABC]">
                      STEP {step.number}
                    </span>
                  </div>
                  <h3 className="mt-6 text-[19px] font-bold tracking-[-0.025em] text-[#202541]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 min-h-[82px] text-[13px] leading-[1.8] text-[#737A8F]">
                    {step.description}
                  </p>
                  <Link
                    className="group mt-5 inline-flex items-center gap-2 text-[12px] font-bold text-[#465CCB] hover:text-[#3147B7]"
                    href={step.href}
                  >
                    {step.link}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="home-organizer px-6 py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1120px] gap-11 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5369D5]">
              Không chỉ dành cho thí sinh
            </p>
            <h2 className="mt-4 text-[clamp(2rem,4vw,3.15rem)] font-bold leading-[1.1] tracking-[-0.045em] text-[#151A33]">
              Một nền tảng.
              <br />
              Hai phía cùng tiến.
            </h2>
            <p className="mt-5 max-w-[470px] text-[14px] leading-7 text-[#737A8F]">
              hustly.space kết nối nhu cầu của người tham gia với công cụ vận
              hành cho Ban tổ chức — để trải nghiệm cuộc thi rõ ràng hơn từ lúc
              khám phá đến lúc đánh giá.
            </p>
            <Link
              className="group mt-7 inline-flex items-center gap-2 rounded-xl bg-[#182042] px-4 py-3 text-[13px] font-semibold text-white transition hover:bg-[#252F59]"
              href="/organizer"
            >
              Xem không gian Ban tổ chức
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-[22px] border border-[#252E56] bg-[#151B38] p-5 text-white shadow-[0_24px_70px_-38px_rgba(15,23,61,0.65)] sm:p-7">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#A7B2E8]">
                  Dành cho Ban tổ chức
                </p>
                <h3 className="mt-1.5 text-[19px] font-bold tracking-[-0.025em]">
                  Tổ chức có quy trình
                </h3>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-[13px] border border-white/10 bg-white/[0.06] text-[#BFC9FF]">
                <ShieldIcon />
              </span>
            </div>

            <div className="divide-y divide-white/[0.09]">
              {ORGANIZER_TOOLS.map((tool, index) => {
                const Icon = tool.icon;
                return (
                  <div className="flex gap-4 py-5" key={tool.title}>
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-white/[0.08] text-[#BCC7FF]">
                      <Icon />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h4 className="text-[13px] font-bold text-white">
                          {tool.title}
                        </h4>
                        <span className="text-[9px] font-bold tracking-[0.12em] text-[#8D99D0]">
                          0{index + 1}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-[1.7] text-[#B2B9D5]">
                        {tool.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-[12px] border border-[#7586E6]/20 bg-[#6579E9]/10 px-4 py-3 text-[10px] leading-relaxed text-[#CAD2FF]">
              Thiết kế vận hành hướng tới rõ luồng, cân bằng phân công và có
              xét xung đột lợi ích.
            </div>
          </div>
        </div>
      </section>

      <section
        className="relative overflow-hidden bg-[#121832] px-6 py-20 text-white sm:py-24"
        id="doi-tac"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-36 -top-32 h-[440px] w-[440px] rounded-full border border-white/[0.07]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-12 h-[280px] w-[280px] rounded-full bg-[#566FE9]/10 blur-3xl"
        />
        <div className="relative mx-auto max-w-[1120px]">
          <div className="flex flex-col justify-between gap-6 border-b border-white/[0.1] pb-8 md:flex-row md:items-end">
            <div className="max-w-[720px]">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#AEBBFF]">
                Hoạt động &amp; dấu ấn đồng hành
              </p>
              <h2 className="mt-4 text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[1.08] tracking-[-0.045em]">
                Bạn muốn xem Hustly
                <br className="hidden sm:block" /> đã đồng hành ở đâu?
              </h2>
              <p className="mt-4 max-w-[650px] text-[14px] leading-7 text-[#C2C9E0]">
                Lướt qua các dấu ấn cùng cộng đồng người trẻ. Chạm vào hình để
                mở bài đăng gốc trên Facebook.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/[0.12] bg-white/[0.05] px-4 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#586FE5]/20 text-[#BFC9FF]">
                <FacebookIcon />
              </span>
              <div>
                <p className="text-[18px] font-bold leading-none">
                  {VERIFIED_PARTNERSHIPS.length.toString().padStart(2, "0")}
                </p>
                <p className="mt-1 text-[10px] font-medium text-[#AEB6D1]">
                  nguồn công bố được dẫn
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7">
            <ActivityCarousel items={VERIFIED_PARTNERSHIPS} />
          </div>

          <div className="mt-7 flex flex-col gap-5 rounded-[18px] border border-[#B1BCFF]/20 bg-[linear-gradient(110deg,rgba(102,121,225,0.16),rgba(255,255,255,0.035))] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <p className="text-[14px] font-bold text-white">
                Cùng tạo nên mùa thi tiếp theo
              </p>
              <p className="mt-1 text-[12px] leading-6 text-[#C2C9E0]">
                Kết nối với Hustly về nền tảng, truyền thông, cộng đồng hoặc
                đồng hành chương trình.
              </p>
            </div>
            <Link
              className="group inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-[12px] font-bold text-[#182042] transition hover:-translate-y-0.5 hover:bg-[#EEF1FF]"
              href="/contact/sponsor"
            >
              Đề xuất hợp tác
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      <section
        className="home-team relative overflow-hidden border-y border-[#E8EAF2] bg-white px-6 py-20 sm:py-24"
        id="doi-ngu"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-20 h-[400px] w-[400px] rounded-full bg-[#EDF0FF] blur-3xl"
        />
        <div className="relative mx-auto max-w-[1120px]">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5369D5]">
                Đội ngũ cốt lõi
              </p>
              <h2 className="mt-4 text-[clamp(2rem,4vw,3.15rem)] font-bold leading-[1.1] tracking-[-0.045em] text-[#151A33]">
                Phi hành đoàn đứng sau
                <br className="hidden sm:block" /> mỗi hành trình.
              </h2>
            </div>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <p className="max-w-[500px] text-[14px] leading-7 text-[#737A8F]">
                Sản phẩm được phát triển bởi một đội ngũ đa chức năng — kết hợp
                định hướng, cộng đồng, kỹ thuật và trải nghiệm người dùng.
              </p>
              <Link
                className="group inline-flex shrink-0 items-center gap-2 text-[12px] font-bold text-[#465CCB] hover:text-[#3147B7]"
                href="/contact/sponsor"
              >
                Kết nối với đội ngũ
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {HUSTLY_TEAM.map((member, index) => (
              <article
                className={`group relative overflow-hidden rounded-[20px] border p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_45px_-30px_rgba(26,39,95,0.35)] sm:p-6 ${
                  index === 0
                    ? "border-[#D9DFF8] bg-[linear-gradient(135deg,#F0F3FF_0%,#FFFFFF_72%)]"
                    : "border-[#E8EAF1] bg-white hover:border-[#D9DFF8]"
                }`}
                key={member.name}
              >
                {index === 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute right-0 top-0 h-28 w-28 rounded-bl-full bg-[#DDE4FF]/55 transition-transform duration-300 group-hover:scale-110"
                  />
                )}
                <div className="relative flex items-start gap-4">
                  <div
                    className={`flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-[18px] text-[15px] font-bold tracking-[0.03em] text-white shadow-[0_8px_18px_-10px_rgba(40,56,143,0.7)] ${
                      index === 0
                        ? "bg-[linear-gradient(145deg,#6279E8,#293FAD)]"
                        : index === 1
                          ? "bg-[linear-gradient(145deg,#B37AE8,#7446B2)]"
                          : index === 2
                            ? "bg-[linear-gradient(145deg,#47A9B2,#237080)]"
                            : "bg-[linear-gradient(145deg,#7080A7,#424D76)]"
                    }`}
                  >
                    {member.initials}
                  </div>
                  <div className="relative min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="text-[17px] font-bold tracking-[-0.02em] text-[#202541]">
                        {member.name}
                      </h3>
                      {index === 0 && (
                        <span className="rounded-full border border-[#D5DDFC] bg-white/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#5369D5]">
                          Founder
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[#5369D5]">
                      {member.role}
                    </p>
                  </div>
                  <span className="relative hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E7EAF2] bg-white text-[#8D94A8] sm:flex">
                    <ArrowRight className="h-4 w-4 -rotate-45" />
                  </span>
                </div>

                <p className="relative mt-5 min-h-[58px] text-[12px] leading-[1.8] text-[#687087]">
                  {member.bioVi}
                </p>

                <div className="relative mt-4 flex flex-wrap gap-2 border-t border-[#E8EAF1] pt-4">
                  {(TEAM_FOCUS[member.name] ?? []).map((focus) => (
                    <span
                      className="rounded-full bg-[#F0F2F8] px-2.5 py-1 text-[10px] font-medium text-[#5D657B]"
                      key={focus}
                    >
                      {focus}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-cta px-6 pb-20 sm:pb-24">
        <div className="mx-auto max-w-[1120px]">
          <div className="relative overflow-hidden rounded-[26px] bg-[#182042] px-6 py-12 text-white sm:px-10 sm:py-14 lg:px-14">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-32 h-80 w-80 rounded-full border border-white/[0.08]"
            />
            <div
              aria-hidden="true"
              className="absolute -right-5 -top-20 h-60 w-60 rounded-full border border-white/[0.08]"
            />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#AEBBFF]">
                  Mọi hành trình lớn đều có điểm khởi hành
                </p>
                <h2 className="mt-4 max-w-[700px] text-[clamp(2rem,4.4vw,3.45rem)] font-bold leading-[1.08] tracking-[-0.045em]">
                  Việt Nam trong bạn. Vũ trụ phía trước.
                </h2>
                <p className="mt-4 max-w-[560px] text-[14px] leading-7 text-[#C8CEE4]">
                  Rời quỹ đạo quen thuộc, gặp những người cùng chí hướng và
                  tạo nên điều bạn chưa từng nghĩ mình làm được.
                </p>
              </div>
              <Link
                className="group inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-[13px] font-bold text-[#182042] transition hover:-translate-y-0.5 hover:bg-[#EEF1FF] lg:self-end"
                href="/competitions"
              >
                Khám phá hustly.space
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
