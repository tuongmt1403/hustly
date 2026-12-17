import Link from "next/link";

export default function NotFound() {
  return (
    <div className="bg-[#F8FAFC]">
      <section className="dark-surface subhero-sky px-6 pb-24 pt-14 text-center text-white">
        <div className="mx-auto max-w-[680px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1 text-[12px] font-semibold tracking-[0.08em] text-[#BAC8FF]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#8DA2FF]"
              aria-hidden="true"
            />
            LỖI 404 · KHÔNG TÌM THẤY TRANG
          </span>
          <h1 className="mt-5 text-[clamp(2rem,4.8vw,3.1rem)] font-bold tracking-[-0.025em] text-white">
            Đường dẫn này nằm ngoài quỹ đạo
          </h1>
          <p className="mx-auto mt-3.5 max-w-[46ch] text-[15.5px] text-[#CDD5F0]">
            Trang bạn tìm có thể đã đổi địa chỉ hoặc không còn tồn tại trên
            hustly.space.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[680px] px-6 pb-16 pt-2">
        <div className="light-card relative z-10 -mt-14 p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#DCE3F8] bg-[#F2F5FF] text-[#3350C8]">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="8.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                />
                <path
                  d="M14.8 9.2L13.1 13.1L9.2 14.8L10.9 10.9L14.8 9.2Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <h2 className="mt-4 text-[22px] font-semibold text-[#0B0F1C]">
              Quay lại hành trình trên hustly.space
            </h2>
            <p className="mt-2 max-w-[44ch] text-[14.5px] text-[#52596E]">
              Chọn một điểm đến bên dưới để khám phá các cuộc thi đang mở, ghép
              đội bù kỹ năng hoặc mở trang giới thiệu.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/" className="btn-cobalt">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12.5 8H3.5M3.5 8L7.5 4M3.5 8L7.5 12"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Về trang chủ</span>
              </Link>
              <Link href="/competitions" className="btn-light-outline">
                Xem cuộc thi
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-3 border-t border-[#EAEDF4] pt-6 sm:grid-cols-2">
            <Link
              href="/matching"
              className="group flex items-center justify-between rounded-xl border border-[#E6E9F2] bg-[#FAFBFD] px-4 py-3 text-left transition-colors hover:border-[#3350C8]/40 hover:bg-[#F5F7FF]"
            >
              <div>
                <div className="text-[14px] font-semibold text-[#0B0F1C] group-hover:text-[#3350C8]">
                  Ghép đội thông minh
                </div>
                <div className="text-[12.5px] text-[#52596E]">
                  Tìm đồng đội bổ trợ Tech · Design · Business
                </div>
              </div>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="shrink-0 text-[#52596E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3350C8]"
              >
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>

            <Link
              href="/organizer"
              className="group flex items-center justify-between rounded-xl border border-[#E6E9F2] bg-[#FAFBFD] px-4 py-3 text-left transition-colors hover:border-[#3350C8]/40 hover:bg-[#F5F7FF]"
            >
              <div>
                <div className="text-[14px] font-semibold text-[#0B0F1C] group-hover:text-[#3350C8]">
                  Cổng BTC
                </div>
                <div className="text-[12.5px] text-[#52596E]">
                  Điều phối giám khảo &amp; kiểm soát chống clone
                </div>
              </div>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="shrink-0 text-[#52596E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3350C8]"
              >
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
