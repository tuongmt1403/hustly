"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function FooterEmblem() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id="hustly-footer-badge"
          x1="2"
          y1="2"
          x2="26"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#4A6CF7" />
          <stop offset="1" stopColor="#172A82" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7.5"
        fill="url(#hustly-footer-badge)"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
      />
      <path
        d="M8.5 8.5V19.5M19.5 11.5V19.5M8.5 15.2L17.4 10.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.5" cy="8.2" r="1.8" fill="#B7C8FF" />
    </svg>
  );
}

function ExternalArrow() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="opacity-65 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
    >
      <path
        d="M3.5 8.5L8.5 3.5M8.5 3.5H4.25M8.5 3.5V7.75"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Footer() {
  const pathname = usePathname();
  const isDark = pathname !== "/";

  const linkClass = isDark
    ? "text-[#C6CCE0] transition-colors hover:text-[#93B4FF]"
    : "text-[#52596E] transition-colors hover:text-[#3350C8]";

  const headingClass = isDark
    ? "font-sans text-[12px] font-semibold uppercase tracking-[0.08em] text-white"
    : "font-sans text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0B0F1C]";

  const pillClass = isDark
    ? "rounded-full border border-[#2A2F3E] bg-[#171A22] px-2.5 py-1 text-[#C6CCE0]"
    : "rounded-full border border-[#DDE2F0] bg-white px-2.5 py-1 text-[#52596E]";

  return (
    <footer
      className={
        isDark
          ? "dark-surface border-t border-[#262A36] bg-[#101216] text-[#9BA3B8]"
          : "border-t border-[#E4E6EC] bg-[#FAFBFE] text-[#52596E]"
      }
    >
      <div className="mx-auto max-w-[1160px] px-6 py-14">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <Link
              href="/"
              className={
                isDark
                  ? "inline-flex items-center gap-2.5 text-white"
                  : "inline-flex items-center gap-2.5 text-[#0B0F1C]"
              }
            >
              <FooterEmblem />
              <span
                className={
                  isDark
                    ? "font-display text-[19px] font-bold tracking-[-0.025em] text-white"
                    : "font-display text-[19px] font-bold tracking-[-0.025em] text-[#0B0F1C]"
                }
              >
                hustly
                <span className={isDark ? "text-[#8DA2FF]" : "text-[#3350C8]"}>
                  .
                </span>
                space
              </span>
            </Link>
            <p
              className={
                isDark
                  ? "mt-3.5 max-w-[38ch] text-[14.5px] leading-relaxed text-[#9BA3B8]"
                  : "mt-3.5 max-w-[38ch] text-[14.5px] leading-relaxed text-[#52596E]"
              }
            >
              Bệ phóng cho thế hệ trẻ Việt Nam — tập trung cuộc thi, ghép đồng
              đội bù kỹ năng và thi đấu thực chiến tạo sản phẩm thật.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[12.5px] font-medium">
              <span className={`inline-flex items-center gap-1.5 ${pillClass}`}>
                <span
                  className={
                    isDark
                      ? "h-1.5 w-1.5 rounded-full bg-[#8DA2FF]"
                      : "h-1.5 w-1.5 rounded-full bg-[#3350C8]"
                  }
                  aria-hidden="true"
                />
                Hà Nội
              </span>
              <span className={pillClass}>Remote-first</span>
              <span className={pillClass}>AI-native</span>
            </div>
          </div>

          {/* Platform column */}
          <div className="md:col-span-2">
            <h2 className={headingClass}>Nền tảng</h2>
            <ul className="mt-4 space-y-2.5 text-[14.5px]">
              <li>
                <Link href="/" className={linkClass}>
                  Giới thiệu
                </Link>
              </li>
              <li>
                <Link href="/competitions" className={linkClass}>
                  Cuộc thi
                </Link>
              </li>
              <li>
                <Link href="/matching" className={linkClass}>
                  Ghép đội
                </Link>
              </li>
              <li>
                <Link
                  href="/organizer"
                  className={
                    isDark
                      ? "text-[#8E97AE] transition-colors hover:text-[#93B4FF]"
                      : "text-[#5A6278] transition-colors hover:text-[#3350C8]"
                  }
                >
                  Cổng Ban tổ chức
                </Link>
              </li>
            </ul>
          </div>

          {/* Ecosystem column */}
          <div className="md:col-span-2">
            <h2 className={headingClass}>Khám phá</h2>
            <ul className="mt-4 space-y-2.5 text-[14.5px]">
              <li>
                <Link href="/#hanh-trinh" className={linkClass}>
                  Hành trình
                </Link>
              </li>
              <li>
                <Link href="/competitions" className={linkClass}>
                  Khám phá cuộc thi
                </Link>
              </li>
              <li>
                <Link href="/matching" className={linkClass}>
                  Tìm đồng đội
                </Link>
              </li>
              <li>
                <Link href="/#doi-tac" className={linkClass}>
                  Hợp tác cùng Hustly
                </Link>
              </li>
            </ul>
          </div>

          {/* Community & Contact column */}
          <div className="md:col-span-3">
            <h2 className={headingClass}>Kết nối</h2>
            <ul className="mt-4 space-y-2.5 text-[14.5px]">
              <li>
                <a
                  href="https://fb.com/hhhustly.space"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group inline-flex items-center gap-1.5 ${linkClass}`}
                >
                  <span>Fanpage Facebook</span>
                  <ExternalArrow />
                </a>
              </li>
              <li>
                <a
                  href="https://ybox.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group inline-flex items-center gap-1.5 ${linkClass}`}
                >
                  <span>Tuyển dụng trên YBOX</span>
                  <ExternalArrow />
                </a>
              </li>
              <li>
                <a
                  href="https://joywork.vn/companies/hustly-space"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group inline-flex items-center gap-1.5 ${linkClass}`}
                >
                  <span>Tuyển dụng trên JOYWORK</span>
                  <ExternalArrow />
                </a>
              </li>
              <li>
                <a
                  href="mailto:hustly.space@gmail.com"
                  className={
                    isDark
                      ? "inline-flex items-center gap-1.5 font-medium text-white transition-colors hover:text-[#93B4FF]"
                      : "inline-flex items-center gap-1.5 font-medium text-[#0B0F1C] transition-colors hover:text-[#3350C8]"
                  }
                >
                  <span>hustly.space@gmail.com</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright bar */}
        <div
          className={
            isDark
              ? "mt-12 flex flex-col gap-3 border-t border-[#232733] pt-6 text-[13.5px] text-[#8E97AE] sm:flex-row sm:items-center sm:justify-between"
              : "mt-12 flex flex-col gap-3 border-t border-[#E6E9F2] pt-6 text-[13.5px] text-[#52596E] sm:flex-row sm:items-center sm:justify-between"
          }
        >
          <p
            className={
              isDark ? "font-medium text-white" : "font-medium text-[#0B0F1C]"
            }
          >
            © 2026 hustly.space{" "}
            <span
              className={
                isDark
                  ? "font-normal text-[#8E97AE]"
                  : "font-normal text-[#52596E]"
              }
            >
              · Dành cho học sinh, sinh viên Việt Nam.
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/#doi-ngu" className={linkClass}>
              Đội ngũ
            </Link>
            <Link href="/#doi-tac" className={linkClass}>
              Đối tác &amp; Tài trợ
            </Link>
            <Link
              href="/organizer"
              className={
                isDark
                  ? "text-[#8E97AE] transition-colors hover:text-[#93B4FF]"
                  : "text-[#5A6278] transition-colors hover:text-[#3350C8]"
              }
            >
              Cổng Ban tổ chức
            </Link>
            <Link href="/contact/sponsor" className={linkClass}>
              Liên hệ hợp tác
            </Link>
            <Link href="/judge/login" className={linkClass}>
              Cổng giám khảo
            </Link>
            <Link href="/admin/login" className={linkClass}>
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
