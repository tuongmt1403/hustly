import Link from "next/link";
import { HUSTLY_TEAM } from "@/lib/mock-data";

interface IconProps {
  className?: string;
}

function ArrowRightIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function ArrowUpRightIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

function TrophyIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 5H4v2.5A3.5 3.5 0 0 0 7.5 11" />
      <path d="M17 5h3v2.5A3.5 3.5 0 0 1 16.5 11" />
      <path d="M12 14v6" />
      <path d="M8 20h8" />
    </svg>
  );
}

function UsersIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3 19.5a6 6 0 0 1 12 0" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6" />
      <path d="M17.5 14.3a5.5 5.5 0 0 1 3.5 5.2" />
    </svg>
  );
}

function TerminalIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="m7 10 3 2.5-3 2.5" />
      <path d="M13 15h4" />
    </svg>
  );
}

function ShieldCheckIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3 5 6v5.5c0 4.5 3 8.1 7 9.5 4-1.4 7-5 7-9.5V6l-7-3Z" />
      <path d="m9.2 12.2 2 2 3.8-4" />
    </svg>
  );
}

function LayersIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3 3 8l9 5 9-5-9-5Z" />
      <path d="M3 12.5 12 17.5l9-5" />
      <path d="M3 16.5 12 21.5l9-5" />
    </svg>
  );
}

function MegaphoneIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 11v2a1 1 0 0 0 1 1h2.5l6.5 4V6L6.5 10H4a1 1 0 0 0-1 1Z" />
      <path d="M16.5 9.2a4 4 0 0 1 0 5.6" />
      <path d="M19 6.8a7.5 7.5 0 0 1 0 10.4" />
      <path d="M7.5 14 9 19" />
    </svg>
  );
}

function GraduationCapIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 4 2.5 9 12 14l9.5-5L12 4Z" />
      <path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
      <path d="M21.5 9v5.5" />
    </svg>
  );
}

function PenLineIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
    </svg>
  );
}

function CheckIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12.5 9.5 17 19 7.5" />
    </svg>
  );
}

const HACK_STATS = [
  { value: "29/11–20/12", label: "Lịch trình mùa 2026" },
  { value: "159+ thí sinh", label: "Từ 70+ đội dự thi" },
  { value: "4 Tracks · 2 GK/bài", label: "Chấm chéo chống COI" },
  { value: "3,5 triệu + Dinner", label: "Giải thưởng & gặp mặt" },
];

type ActivityMotifId = "life" | "campus" | "intern";

const ACTIVITIES: {
  tag: string;
  title: string;
  desc: string;
  cta: string;
  motif: ActivityMotifId;
  bg: string;
}[] = [
  {
    tag: "Ấn phẩm đội ngũ",
    title: "Life at hustly.space",
    desc: "Ấn phẩm giới thiệu đội ngũ, cách làm việc từ xa và văn hóa dùng AI.",
    cta: "Đọc trên fanpage",
    motif: "life",
    bg: "linear-gradient(135deg,#1D33A0 0%,#0A1130 100%)",
  },
  {
    tag: "Mạng lưới đại học",
    title: "Campus Ambassadors",
    desc: "Mạng lưới đại sứ tại nhiều trường đại học, đưa cuộc thi đến tận sinh viên.",
    cta: "Khám phá mạng lưới",
    motif: "campus",
    bg: "linear-gradient(135deg,#0A1130 0%,#2A44B4 100%)",
  },
  {
    tag: "Phát triển tài năng",
    title: "Đào tạo thực tập sinh",
    desc: "Thực tập sinh nội dung cùng vận hành fanpage và cộng đồng hustly.space.",
    cta: "Tìm hiểu chương trình",
    motif: "intern",
    bg: "linear-gradient(160deg,#16307F 0%,#04071A 100%)",
  },
];

/* Bespoke editorial motifs — navy-cobalt geometric illustrations for the activity cards */
function ActivityMotif({ id }: { id: ActivityMotifId }) {
  const common = {
    viewBox: "0 0 240 188",
    fill: "none",
    preserveAspectRatio: "xMidYMid meet",
    "aria-hidden": true,
    className: "relative h-full w-full",
  } as const;

  if (id === "life") {
    return (
      <svg {...common}>
        <rect
          x="60"
          y="42"
          width="100"
          height="104"
          rx="12"
          transform="rotate(-9 110 94)"
          fill="rgba(255,255,255,0.05)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        <rect
          x="82"
          y="40"
          width="100"
          height="104"
          rx="12"
          transform="rotate(7 132 92)"
          fill="rgba(255,255,255,0.08)"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1.5"
        />
        <rect
          x="70"
          y="32"
          width="104"
          height="116"
          rx="12"
          fill="#0B143B"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.75"
        />
        <circle cx="90" cy="54" r="8" fill="#8DA2FF" />
        <rect x="104" y="48" width="50" height="5" rx="2.5" fill="rgba(255,255,255,0.85)" />
        <rect x="104" y="58" width="30" height="4" rx="2" fill="rgba(255,255,255,0.4)" />
        <rect x="84" y="76" width="76" height="38" rx="6" fill="rgba(51,80,200,0.75)" />
        <path
          d="m92 104 14-14 12 10 10-8 22 12"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="84" y="124" width="76" height="4" rx="2" fill="rgba(255,255,255,0.45)" />
        <rect x="84" y="133" width="52" height="4" rx="2" fill="rgba(255,255,255,0.25)" />
        <path
          d="M194 30v14M187 37h14"
          stroke="#B7C8FF"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="48" cy="150" r="3" fill="#8DA2FF" opacity="0.8" />
      </svg>
    );
  }

  if (id === "campus") {
    const nodes: [number, number][] = [
      [52, 56],
      [190, 52],
      [34, 112],
      [206, 120],
      [86, 152],
      [160, 154],
    ];
    return (
      <svg {...common}>
        <circle
          cx="120"
          cy="94"
          r="34"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
          strokeDasharray="3 5"
        />
        {nodes.map(([x, y]) => (
          <line
            key={`l-${x}-${y}`}
            x1="120"
            y1="94"
            x2={x}
            y2={y}
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="1.5"
          />
        ))}
        <path
          d="M52 56 34 112M190 52 206 120M86 152 160 154"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.5"
        />
        {nodes.map(([x, y]) => (
          <g key={`n-${x}-${y}`}>
            <circle
              cx={x}
              cy={y}
              r="9"
              fill="#0B143B"
              stroke="#9BB4FF"
              strokeWidth="1.75"
            />
            <circle cx={x} cy={y} r="3" fill="#C9D6FF" />
          </g>
        ))}
        <circle cx="120" cy="94" r="18" fill="#3350C8" stroke="rgba(255,255,255,0.6)" strokeWidth="1.75" />
        <path
          d="M120 85 108 91l12 6 12-6-12-6Z"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M112 95v5c0 1.6 3.6 3 8 3s8-1.4 8-3v-5"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <line x1="44" y1="152" x2="198" y2="152" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
      <rect x="58" y="118" width="28" height="34" rx="5" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      <rect x="94" y="96" width="28" height="56" rx="5" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.34)" strokeWidth="1.5" />
      <rect x="130" y="72" width="28" height="80" rx="5" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.42)" strokeWidth="1.5" />
      <rect x="166" y="46" width="28" height="106" rx="5" fill="rgba(51,80,200,0.8)" stroke="rgba(183,200,255,0.8)" strokeWidth="1.5" />
      <path
        d="M72 106 108 84l36-24 36-22"
        stroke="#B7C8FF"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="2 5"
      />
      <circle cx="72" cy="106" r="4" fill="#0B143B" stroke="#B7C8FF" strokeWidth="1.75" />
      <circle cx="108" cy="84" r="4" fill="#0B143B" stroke="#B7C8FF" strokeWidth="1.75" />
      <circle cx="144" cy="60" r="4" fill="#0B143B" stroke="#B7C8FF" strokeWidth="1.75" />
      <circle cx="180" cy="38" r="5" fill="#FFFFFF" />
      <path
        d="M204 24v12M198 30h12"
        stroke="#B7C8FF"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

const AVATAR_GRADIENTS = [
  "from-[#3350C8] to-[#0A1130]",
  "from-[#2B46B8] to-[#111C4A]",
  "from-[#1F3A9E] to-[#080F28]",
  "from-[#3B59D4] to-[#131F4E]",
];

const CAMPUS_NETWORK = [
  "HUST",
  "NEU",
  "FTU",
  "UET",
  "UEH",
  "FPT",
  "DAV",
  "HCMUT",
];

const SPONSOR_SLOTS = [
  "Nhà tài trợ chiến lược",
  "Nhà tài trợ vàng",
  "Đối tác công nghệ",
  "Đối tác học thuật",
  "Bảo trợ truyền thông",
  "Đối tác cộng đồng",
];

export default function HomePage() {
  return (
    <div className="bg-white text-[#0B0F1C]">
      {/* 1. HERO — Real /images/sky.jpg editorial composition with dark-glass launchpad strip */}
      <section className="dark-surface hero-sky flex min-h-[max(700px,calc(100svh-68px))] flex-col justify-between gap-14 pt-14 text-center text-white sm:pt-20">
        <div className="mx-auto w-full max-w-[1160px] px-6">
          <Link
            href="/competitions"
            className="group inline-flex max-w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-[#050A22]/70 px-3.5 py-1.5 text-[12px] font-medium text-[#E8EDFF] shadow-[0_4px_18px_rgba(4,7,26,0.45)] backdrop-blur-sm transition-all duration-150 hover:border-white/40 hover:bg-[#081036]/85 sm:gap-2.5 sm:text-[13px]"
          >
            <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20" />
            <span className="font-semibold text-white">HACK@HUSTLY 2026</span>
            <span className="h-3 w-px bg-white/25" aria-hidden="true" />
            <span className="text-[#D4DDFB]">159+ thí sinh</span>
            <span
              className="hidden h-3 w-px bg-white/25 sm:inline-block"
              aria-hidden="true"
            />
            <span className="hidden text-[#D4DDFB] sm:inline">70+ đội</span>
            <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-[#B8CAFF] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white" />
          </Link>

          <h1 className="mx-auto mt-7 max-w-[15ch] text-balance text-[clamp(2.35rem,6vw,5.15rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white [text-shadow:0_2px_28px_rgba(4,7,26,0.5)]">
            Bệ phóng cho
            <br />
            thế&nbsp;hệ trẻ Việt&nbsp;Nam
          </h1>

          <p className="mx-auto mt-6 max-w-[50ch] text-[1.0625rem] leading-[1.7] text-[#E3E8FC] sm:text-[1.15rem]">
            hustly.space giúp học sinh, sinh viên tìm cuộc thi, ghép đồng đội bù
            kỹ năng và làm ra sản phẩm thật.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/competitions" className="btn-on-dark group">
              Khám phá cuộc thi
              <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#doi-ngu"
              className="btn-outline-on-dark backdrop-blur-[4px]"
            >
              Gặp đội ngũ
            </a>
          </div>
        </div>

        {/* Bottom 3-pillar launchpad strip — razor-sharp dark-glass cards over the horizon */}
        <div className="mx-auto w-full max-w-[1160px] px-6 pb-8 sm:pb-10">
          <div className="grid gap-3.5 text-left md:grid-cols-3">
            <Link
              href="/competitions"
              className="glass-dark-card group flex items-start gap-3.5 p-4 sm:p-5"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-white/15 bg-white/[0.08] text-[#C4D4FF] transition-colors group-hover:border-white/30 group-hover:text-white">
                <TrophyIcon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <b className="font-display block text-[16px] font-semibold text-white">
                  Cơ hội
                </b>
                <span className="mt-0.5 block text-[14px] leading-[1.5] text-[#D7DEF5]">
                  Cuộc thi tập trung trên một cổng
                </span>
              </div>
              <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0 text-white/40 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-white" />
            </Link>

            <Link
              href="/matching"
              className="glass-dark-card group flex items-start gap-3.5 p-4 sm:p-5"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-white/15 bg-white/[0.08] text-[#C4D4FF] transition-colors group-hover:border-white/30 group-hover:text-white">
                <UsersIcon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <b className="font-display block text-[16px] font-semibold text-white">
                  Đồng đội
                </b>
                <span className="mt-0.5 block text-[14px] leading-[1.5] text-[#D7DEF5]">
                  Ghép người có kỹ năng bổ trợ
                </span>
              </div>
              <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0 text-white/40 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-white" />
            </Link>

            <a
              href="#hack"
              className="glass-dark-card group flex items-start gap-3.5 p-4 sm:p-5"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-white/15 bg-white/[0.08] text-[#C4D4FF] transition-colors group-hover:border-white/30 group-hover:text-white">
                <TerminalIcon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <b className="font-display block text-[16px] font-semibold text-white">
                  Sản phẩm thật
                </b>
                <span className="mt-0.5 block text-[14px] leading-[1.5] text-[#D7DEF5]">
                  Thực chiến tại HACK@HUSTLY
                </span>
              </div>
              <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0 text-white/40 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-white" />
            </a>
          </div>
        </div>
      </section>

      {/* 2. HÀNH TRÌNH 3 BƯỚC — Preserves .step-node timeline + bespoke icons + UI preview vignettes */}
      <section id="hanh-trinh" className="mx-auto max-w-[1160px] px-6 py-24">
        <div className="text-center">
          <p className="eyebrow">Hành trình trên hustly.space</p>
          <h2 className="mx-auto mt-3 max-w-[18ch] text-balance text-[clamp(2rem,4.4vw,3.25rem)] font-bold text-[#0B0F1C]">
            Từ một thông báo đến một sản phẩm
          </h2>
          <p className="mx-auto mt-4 max-w-[54ch] text-[16px] text-[#52596E]">
            Ba chặng liền mạch trên một nền tảng — từ chọn đúng cuộc thi, cân
            bằng đội hình đến nộp bài và chấm điểm minh bạch.
          </p>
        </div>

        <div className="mt-16 grid min-[760px]:grid-cols-3 min-[760px]:gap-9">
          {/* Step 01 */}
          <div className="step-node flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#DCE3F8] bg-[#F2F5FF] text-[#3350C8]">
                <TrophyIcon className="h-[19px] w-[19px]" />
              </span>
              <span className="rounded-full bg-[#F2F5FF] px-2.5 py-0.5 text-[12px] font-semibold tabular-nums tracking-[0.06em] text-[#3350C8]">
                01
              </span>
            </div>

            <h3 className="mt-5 text-[21px] font-semibold text-[#0B0F1C]">
              Gom cơ hội về một chỗ
            </h3>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[#52596E]">
              Lịch, thể lệ và hạn nộp của các cuộc thi Hackathon, Pitching, Case
              Competition và Nghiên cứu khoa học trên một cổng duy nhất — tách
              rõ cuộc thi tổ chức trực tiếp và nguồn ngoài.
            </p>

            {/* Vignette 1: Hosted vs External pill preview */}
            <div
              aria-hidden="true"
              className="mt-6 space-y-2 rounded-[10px] border border-[#E4E6EC] bg-[#F8FAFC] p-3"
            >
              <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#DCE3F8] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(11,15,28,0.04)]">
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-semibold text-[#0B0F1C]">
                    HACK@HUSTLY 2026
                  </div>
                  <div className="text-[11px] text-[#52596E]">
                    Đăng ký &amp; nộp bài trực tiếp
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#3350C8]">
                  hustly buddy
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E4E6EC] bg-white px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-semibold text-[#0B0F1C]">
                    MIT $50K Vietnam
                  </div>
                  <div className="text-[11px] text-[#52596E]">
                    Chuyển tiếp cổng BTC gốc
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                  Nguồn ngoài
                </span>
              </div>
            </div>

            <div className="mt-auto pt-5">
              <Link
                href="/competitions"
                className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#3350C8] transition-colors hover:text-[#23399B]"
              >
                Xem cổng cuộc thi
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {/* Step 02 */}
          <div className="step-node flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#DCE3F8] bg-[#F2F5FF] text-[#3350C8]">
                <UsersIcon className="h-[19px] w-[19px]" />
              </span>
              <span className="rounded-full bg-[#F2F5FF] px-2.5 py-0.5 text-[12px] font-semibold tabular-nums tracking-[0.06em] text-[#3350C8]">
                02
              </span>
            </div>

            <h3 className="mt-5 text-[21px] font-semibold text-[#0B0F1C]">
              Ghép đội đúng người
            </h3>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[#52596E]">
              Cảnh báo lỗ hổng đội hình và đề xuất đồng đội có kỹ năng bổ trợ,
              kết hợp kiểm soát trùng IP khi đăng ký để mọi đội thi đều công
              bằng.
            </p>

            {/* Vignette 2: Role-gap bar mini-preview */}
            <div
              aria-hidden="true"
              className="mt-6 rounded-[10px] border border-[#E4E6EC] bg-[#F8FAFC] p-3"
            >
              <div className="rounded-[8px] border border-[#E4E6EC] bg-white p-3 shadow-[0_1px_2px_rgba(11,15,28,0.04)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#0B0F1C]">
                    Cân bằng đội hình
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-emerald-800">
                    58% → 86%
                  </span>
                </div>

                <div className="mt-2.5 space-y-2">
                  <div className="flex items-center gap-2 text-[10.5px]">
                    <span className="w-14 font-medium text-[#52596E]">
                      Tech
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F7]">
                      <div className="h-full w-full rounded-full bg-[#3350C8]" />
                    </div>
                    <span className="w-11 text-right font-semibold tabular-nums text-[#0B0F1C]">
                      Đủ
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[10.5px]">
                    <span className="w-14 font-medium text-[#52596E]">
                      Design
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-amber-100">
                      <div className="h-full w-1/4 rounded-full bg-amber-500" />
                    </div>
                    <span className="w-11 text-right font-semibold text-amber-800">
                      Thiếu 1
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[10.5px]">
                    <span className="w-14 font-medium text-[#52596E]">
                      Business
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-emerald-100">
                      <div className="h-full w-3/4 rounded-full bg-emerald-600" />
                    </div>
                    <span className="w-11 text-right font-semibold tabular-nums text-emerald-800">
                      +28%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-5">
              <Link
                href="/matching"
                className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#3350C8] transition-colors hover:text-[#23399B]"
              >
                Mở phòng ghép đội
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {/* Step 03 */}
          <div className="step-node flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#DCE3F8] bg-[#F2F5FF] text-[#3350C8]">
                <TerminalIcon className="h-[19px] w-[19px]" />
              </span>
              <span className="rounded-full bg-[#F2F5FF] px-2.5 py-0.5 text-[12px] font-semibold tabular-nums tracking-[0.06em] text-[#3350C8]">
                03
              </span>
            </div>

            <h3 className="mt-5 text-[21px] font-semibold text-[#0B0F1C]">
              Thi đấu thực chiến
            </h3>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[#52596E]">
              Sân chơi HACK@HUSTLY nơi bạn build sản phẩm 72 giờ, nộp bài theo
              Track và được tự động chia đều cho hội đồng giám khảo.
            </p>

            {/* Vignette 3: Track 2-judge split mini-preview */}
            <div
              aria-hidden="true"
              className="mt-6 rounded-[10px] border border-[#E4E6EC] bg-[#F8FAFC] p-3"
            >
              <div className="rounded-[8px] border border-[#E4E6EC] bg-white p-3 shadow-[0_1px_2px_rgba(11,15,28,0.04)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#3350C8]">
                    Track AI &amp; Tech
                  </span>
                  <span className="text-[10.5px] font-medium tabular-nums text-[#52596E]">
                    2 GK / bài
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <div className="flex items-center gap-1.5 rounded-[6px] border border-[#E4E6EC] bg-[#FAFBFD] px-2 py-1.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B0F1C] text-[9px] font-semibold text-white">
                      MT
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-[10.5px] font-semibold text-[#0B0F1C]">
                        Minh Tuấn
                      </div>
                      <div className="text-[9.5px] tabular-nums text-[#52596E]">
                        Tải 2/6
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-[6px] border border-[#E4E6EC] bg-[#FAFBFD] px-2 py-1.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3350C8] text-[9px] font-semibold text-white">
                      LA
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-[10.5px] font-semibold text-[#0B0F1C]">
                        Lan Anh
                      </div>
                      <div className="text-[9.5px] tabular-nums text-[#52596E]">
                        Tải 2/6
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center gap-1.5 border-t border-[#EFF1F6] pt-2 text-[10.5px] font-medium text-emerald-800">
                  <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>Tự động tránh xung đột lợi ích (COI)</span>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-5">
              <Link
                href="/organizer"
                className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#3350C8] transition-colors hover:text-[#23399B]"
              >
                Xem bảng điều phối BTC
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HACK@HUSTLY — Full-bleed flipped sky centerpiece + 4-stat glass bar */}
      <section
        id="hack"
        className="dark-surface hack-sky px-6 pt-24 pb-[max(230px,calc(19vw+80px))] text-center text-white"
      >
        <div className="relative z-10 mx-auto max-w-[1160px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#050A22]/70 px-3.5 py-1.5 text-[13px] font-medium text-[#E4EAFF] shadow-[0_4px_16px_rgba(4,7,26,0.4)] backdrop-blur-sm">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-[#9BB4FF]" />
            <span className="font-semibold text-white">hustly buddy</span>
            <span className="text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="text-[#D4DDFB]">Sự kiện khởi xướng</span>
          </div>

          <h2 className="mx-auto mt-6 text-[clamp(2.35rem,6.2vw,4.75rem)] font-bold leading-[1.06] tracking-[-0.035em] text-white [text-shadow:0_2px_28px_rgba(4,7,26,0.5)]">
            HACK@HUSTLY
          </h2>

          <p className="mx-auto mt-5 max-w-[54ch] text-[1.0625rem] leading-[1.7] text-[#E3E8FC] sm:text-[1.14rem]">
            Sân chơi công nghệ do chính đội ngũ hustly.space khởi xướng và tổ
            chức, dành cho người trẻ mê tạo ra sản phẩm.
          </p>

          {/* 4-stat crisp glass bar */}
          <div className="mx-auto mt-10 grid max-w-[900px] grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-white/20 bg-white/15 shadow-[0_16px_42px_-18px_rgba(0,0,0,0.75)] backdrop-blur-sm md:grid-cols-4">
            {HACK_STATS.map((stat) => (
              <div
                key={stat.value}
                className="bg-[#050A24]/80 px-4 py-4 text-left sm:px-5 sm:py-5 md:text-center"
              >
                <div className="font-display text-[15.5px] font-bold tracking-[-0.015em] text-white tabular-nums sm:text-[17px]">
                  {stat.value}
                </div>
                <div className="mt-1 text-[12.5px] text-[#CBD4F5]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/competitions" className="btn-on-dark group">
              Xem cuộc thi &amp; Nộp bài
              <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
            <a
              href="https://fb.com/hhhustly.space"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-on-dark group backdrop-blur-[4px]"
            >
              Theo dõi trên fanpage
              <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>
      </section>

      {/* 4. HOẠT ĐỘNG NỔI BẬT KHÁC */}
      <section id="hoat-dong" className="mx-auto max-w-[1160px] px-6 py-24">
        <div className="text-center">
          <p className="eyebrow">Hệ sinh thái cộng đồng</p>
          <h2 className="mx-auto mt-3 max-w-[18ch] text-balance text-[clamp(2rem,4.4vw,3.25rem)] font-bold text-[#0B0F1C]">
            Những hoạt động nổi bật khác
          </h2>
          <p className="mx-auto mt-4 max-w-[54ch] text-[16px] text-[#52596E]">
            Ngoài các mùa hackathon, hustly.space duy trì chuỗi ấn phẩm nội bộ,
            mạng lưới đại sứ đại học và chương trình thực tập sinh nội dung.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {ACTIVITIES.map((act) => (
            <a
              key={act.title}
              href="https://fb.com/hhhustly.space"
              target="_blank"
              rel="noopener noreferrer"
              className="light-card-hover group flex flex-col overflow-hidden"
            >
              <div
                className="relative h-[188px] overflow-hidden bg-[#04071A]"
                style={{ backgroundImage: act.bg }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
                    backgroundSize: "28px 28px",
                    backgroundRepeat: "repeat",
                    maskImage:
                      "radial-gradient(75% 85% at 50% 50%, #000 30%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(75% 85% at 50% 50%, #000 30%, transparent 100%)",
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center px-3 pb-2 pt-9 transition-transform duration-500 ease-out group-hover:scale-[1.04]">
                  <ActivityMotif id={act.motif} />
                </div>
                <span className="absolute left-3.5 top-3.5 inline-flex items-center rounded-full border border-white/20 bg-[#050A24]/75 px-2.5 py-1 text-[11px] font-medium tracking-[0.01em] text-[#E6ECFF] backdrop-blur-sm">
                  {act.tag}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[19px] font-semibold text-[#0B0F1C] transition-colors group-hover:text-[#3350C8]">
                    {act.title}
                  </h3>
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E4E6EC] bg-[#F8FAFC] text-[#52596E] transition-all duration-150 group-hover:border-[#3350C8]/30 group-hover:bg-[#EEF2FF] group-hover:text-[#3350C8]">
                    <ArrowUpRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>

                <p className="mt-2.5 flex-1 text-[15px] leading-[1.65] text-[#52596E]">
                  {act.desc}
                </p>

                <div className="mt-5 flex items-center gap-1.5 border-t border-[#EFF1F6] pt-3.5 text-[13px] font-medium text-[#52596E] transition-colors group-hover:text-[#3350C8]">
                  <span>{act.cta}</span>
                  <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 5. ĐỘI NGŨ ĐỨNG SAU HUSTLY.SPACE */}
      <section
        id="doi-ngu"
        className="border-y border-[#E4E6EC] bg-[#F6F7FB] py-24"
      >
        <div className="mx-auto max-w-[1160px] px-6">
          <div className="text-center">
            <p className="eyebrow">Đội ngũ vận hành</p>
            <h2 className="mx-auto mt-3 max-w-[18ch] text-balance text-[clamp(2rem,4.4vw,3.25rem)] font-bold text-[#0B0F1C]">
              Những người đứng sau hustly.space
            </h2>
            <p className="mx-auto mt-4 max-w-[54ch] text-[16px] text-[#52596E]">
              Một đội ngũ trẻ tại Hà Nội làm việc từ xa và dùng AI hằng ngày.
            </p>
          </div>

          <div className="mt-14 grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left: Team member cards */}
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {HUSTLY_TEAM.map((m, idx) => (
                <article
                  key={m.name}
                  className="light-card grid content-start grid-cols-[56px_minmax(0,1fr)] items-center gap-x-4 p-6 transition-shadow duration-150 hover:shadow-[0_10px_28px_-18px_rgba(15,28,86,0.2)]"
                >
                  <div
                    className={`flex h-[56px] w-[56px] items-center justify-center rounded-full bg-gradient-to-br ${AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length]} text-[17px] font-semibold tracking-[-0.01em] text-white ring-[3px] ring-[#E6ECFF]`}
                  >
                    {m.initials}
                  </div>
                  <h3 className="text-[18px] font-semibold text-[#0B0F1C]">
                    {m.name}
                  </h3>
                  <div className="col-span-2 mt-4">
                    <span className="inline-flex max-w-full items-center whitespace-nowrap rounded-md border border-[#DCE3F8] bg-[#F2F5FF] px-2.5 py-1 text-[12px] font-medium leading-none text-[#3350C8]">
                      {m.role}
                    </span>
                  </div>
                  <p className="col-span-2 mt-4 border-t border-[#EFF1F6] pt-4 text-[14.5px] leading-[1.65] text-[#52596E]">
                    {m.bioVi.replaceAll("hustlyspace.com", "hustly.space")}
                  </p>
                </article>
              ))}
            </div>

            {/* Right: Elevated 3-unit organizational card */}
            <div className="light-card overflow-hidden lg:col-span-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#EFF1F6] bg-[#FAFBFD] px-6 py-4">
                <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#52596E]">
                  Cơ cấu 3 mảng cốt lõi
                </span>
                <span className="inline-flex items-center rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#3350C8]">
                  Remote-first
                </span>
              </div>

              <div className="divide-y divide-[#EFF1F6] px-6">
                <div className="flex items-start gap-4 py-6">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#DCE3F8] bg-[#F2F5FF] text-[#3350C8]">
                    <LayersIcon className="h-[19px] w-[19px]" />
                  </span>
                  <div>
                    <h3 className="text-[18px] font-semibold text-[#0B0F1C]">
                      Core Product Team
                    </h3>
                    <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[#52596E]">
                      Phát triển nền tảng hustly.space, hệ thống Team Matching và
                      công cụ tổ chức cuộc thi cho BTC.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 py-6">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#DCE3F8] bg-[#F2F5FF] text-[#3350C8]">
                    <MegaphoneIcon className="h-[19px] w-[19px]" />
                  </span>
                  <div>
                    <h3 className="text-[18px] font-semibold text-[#0B0F1C]">
                      Social Media &amp; Content
                    </h3>
                    <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[#52596E]">
                      Vận hành fanpage, Instagram, Discord và đào tạo thực tập
                      sinh nội dung.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 py-6">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#DCE3F8] bg-[#F2F5FF] text-[#3350C8]">
                    <GraduationCapIcon className="h-[19px] w-[19px]" />
                  </span>
                  <div>
                    <h3 className="text-[18px] font-semibold text-[#0B0F1C]">
                      Campus Ambassadors
                    </h3>
                    <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[#52596E]">
                      Mạng lưới đại sứ tại nhiều trường đại học, đưa cuộc thi
                      đến tận sinh viên.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[#EFF1F6] bg-[#FAFBFD] px-6 py-4 text-[13.5px]">
                <span className="text-[#52596E]">Muốn cùng xây dựng?</span>
                <a
                  href="#tham-gia"
                  className="group inline-flex items-center gap-1 font-semibold text-[#3350C8] hover:text-[#23399B]"
                >
                  Xem vị trí đang mở
                  <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. THAM GIA ĐỘI NGŨ */}
      <section
        id="tham-gia"
        className="dark-surface join-sky px-6 py-24 text-white"
      >
        <div className="mx-auto max-w-[1160px]">
          <div className="text-center">
            <p className="eyebrow">Tuyển thành viên</p>
            <h2 className="mx-auto mt-3 max-w-[18ch] text-balance text-[clamp(2rem,4.4vw,3.25rem)] font-bold text-white">
              Tham gia đội ngũ
            </h2>
            <p className="mx-auto mt-4 max-w-[54ch] text-[16px] text-[#D8DFFF]">
              Hai vị trí đang mở cho sinh viên muốn đồng hành xây dựng cộng đồng
              và sản phẩm thực chiến.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {/* Role 1: Campus Ambassador */}
            <div className="glass-dark-card flex flex-col items-start p-7 hover:border-white/30 sm:p-8">
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-white/15 bg-white/[0.08] text-[#B8CBFF]">
                  <GraduationCapIcon className="h-[19px] w-[19px]" />
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/20 bg-white/[0.08] px-2.5 py-0.5 text-[12px] font-medium text-[#E2E9FF]">
                    Campus
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[12px] font-medium text-[#C8D4FA]">
                    Linh hoạt
                  </span>
                </div>
              </div>

              <h3 className="mt-5 text-[22px] font-semibold text-white">
                Campus Ambassador
              </h3>
              <p className="mt-2.5 flex-1 text-[15.5px] leading-[1.65] text-[#D8DFFF]">
                Đại diện hustly.space tại trường của bạn, kết nối sinh viên với
                cuộc thi và nền tảng.
              </p>

              <ul className="mt-5 space-y-2 text-[14px] text-[#C8D3FA]">
                <li className="flex items-center gap-2">
                  <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#93B4FF]" />
                  <span>Kết nối CLB, khoa và cộng đồng sinh viên tại trường</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#93B4FF]" />
                  <span>Đồng hành truyền thông các mùa HACK@HUSTLY</span>
                </li>
              </ul>

              <a
                href={`mailto:hustly.space@gmail.com?subject=${encodeURIComponent("Ứng tuyển Campus Ambassador")}`}
                className="btn-on-dark group mt-7"
              >
                Ứng tuyển đại sứ
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </a>
            </div>

            {/* Role 2: Social Media / Content Growth */}
            <div className="glass-dark-card flex flex-col items-start p-7 hover:border-white/30 sm:p-8">
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-white/15 bg-white/[0.08] text-[#B8CBFF]">
                  <PenLineIcon className="h-[19px] w-[19px]" />
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/20 bg-white/[0.08] px-2.5 py-0.5 text-[12px] font-medium text-[#E2E9FF]">
                    Remote
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[12px] font-medium text-[#C8D4FA]">
                    Part-time
                  </span>
                </div>
              </div>

              <h3 className="mt-5 text-[22px] font-semibold text-white">
                Social Media / Content Growth
              </h3>
              <p className="mt-2.5 flex-1 text-[15.5px] leading-[1.65] text-[#D8DFFF]">
                Làm nội dung từ xa, đồng hành vận hành cộng đồng hustly.space và
                các mùa HACK@HUSTLY.
              </p>

              <ul className="mt-5 space-y-2 text-[14px] text-[#C8D3FA]">
                <li className="flex items-center gap-2">
                  <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#93B4FF]" />
                  <span>Sản xuất bài viết cuộc thi và ấn phẩm Life at hustly.space</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#93B4FF]" />
                  <span>Làm việc 100% từ xa, ứng dụng AI trong quy trình</span>
                </li>
              </ul>

              <a
                href={`mailto:hustly.space@gmail.com?subject=${encodeURIComponent("Ứng tuyển Social Media Content")}`}
                className="btn-on-dark group mt-7"
              >
                Ứng tuyển ngay
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>

          <p className="mt-8 text-center text-[15px] text-[#D8DFFF]">
            Tin tuyển dụng chính thức được đăng trên{" "}
            <a
              href="https://ybox.vn"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-white underline decoration-white/45 underline-offset-4 transition-colors hover:decoration-white"
            >
              YBOX
            </a>{" "}
            và{" "}
            <a
              href="https://joywork.vn/companies/hustly-space"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-white underline decoration-white/45 underline-offset-4 transition-colors hover:decoration-white"
            >
              JOYWORK
            </a>
            .
          </p>
        </div>
      </section>

      {/* University ecosystem strip — crisp editorial band transitioning into Partners */}
      <div className="border-b border-[#E4E6EC] bg-[#F8FAFC] py-7">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center justify-between gap-4 px-6 lg:flex-row">
          <p className="text-center text-[13px] font-medium text-[#52596E] lg:text-left">
            Thí sinh &amp; mạng lưới đại sứ đến từ các trường đại học
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-2">
            {CAMPUS_NETWORK.map((code) => (
              <li
                key={code}
                className="rounded-[7px] border border-[#E2E6F0] bg-white px-3 py-1 text-[12.5px] font-semibold tracking-[0.06em] text-[#28314A] shadow-[0_1px_2px_rgba(11,15,28,0.03)]"
              >
                {code}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 7. NHÀ TÀI TRỢ VÀ ĐỐI TÁC */}
      <section id="doi-tac" className="mx-auto max-w-[1160px] px-6 py-24">
        <div className="text-center">
          <p className="eyebrow">Đồng hành &amp; Tài trợ</p>
          <h2 className="mx-auto mt-3 max-w-[18ch] text-balance text-[clamp(2rem,4.4vw,3.25rem)] font-bold text-[#0B0F1C]">
            Nhà tài trợ và đối tác
          </h2>
          <p className="mx-auto mt-4 max-w-[54ch] text-[16px] text-[#52596E]">
            Kết nối thương hiệu với cộng đồng học sinh, sinh viên làm sản phẩm
            trên toàn quốc.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <a
            href="https://ybox.vn"
            target="_blank"
            rel="noopener noreferrer"
            className="light-card-hover group flex items-start gap-4 p-7 text-left"
          >
            <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#DCE3F8] bg-[#F2F5FF] text-[15px] font-bold tracking-[-0.02em] text-[#3350C8]">
              YB
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3350C8]">
                  Đối tác tuyển dụng
                </span>
                <ArrowUpRightIcon className="h-4 w-4 text-[#52596E] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#3350C8]" />
              </div>
              <h3 className="mt-1 text-[21px] font-semibold text-[#0B0F1C] transition-colors group-hover:text-[#3350C8]">
                YBOX.vn
              </h3>
              <p className="mt-1.5 text-[15px] leading-[1.6] text-[#52596E]">
                Kênh đăng tin tuyển dụng chính thức của hustly.space.
              </p>
            </div>
          </a>

          <a
            href="https://fb.com/hhhustly.space"
            target="_blank"
            rel="noopener noreferrer"
            className="light-card-hover group flex items-start gap-4 p-7 text-left"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#0B0F1C] text-white">
              <TerminalIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3350C8]">
                  Cộng đồng cốt lõi
                </span>
                <ArrowUpRightIcon className="h-4 w-4 text-[#52596E] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#3350C8]" />
              </div>
              <h3 className="mt-1 text-[21px] font-semibold text-[#0B0F1C] transition-colors group-hover:text-[#3350C8]">
                Cộng đồng HACK@HUSTLY
              </h3>
              <p className="mt-1.5 text-[15px] leading-[1.6] text-[#52596E]">
                Thí sinh, nhóm dự án công nghệ và người trẻ yêu đổi mới sáng
                tạo.
              </p>
            </div>
          </a>
        </div>

        {/* Clean 6-slot sponsor grid */}
        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-[#E4E6EC] bg-[#E4E6EC] sm:grid-cols-3">
          {SPONSOR_SLOTS.map((tier) => (
            <div
              key={tier}
              className="group flex min-h-[132px] flex-col items-center justify-center bg-white p-6 text-center transition-colors hover:bg-[#FAFBFD]"
            >
              <span className="inline-flex items-center rounded-full border border-dashed border-[#CBD3E6] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#52596E] transition-colors group-hover:border-[#3350C8]/50 group-hover:text-[#3350C8]">
                Đang mở
              </span>
              <b className="mt-2.5 text-[15px] font-semibold text-[#0B0F1C]">
                {tier}
              </b>
              <small className="mt-0.5 text-[13px] text-[#52596E]">
                Mùa 2026–2027
              </small>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`mailto:hustly.space@gmail.com?subject=${encodeURIComponent("Đề xuất hợp tác tài trợ hustly.space")}`}
            className="btn-dark group px-7 py-3.5 text-[15px]"
          >
            Trở thành nhà tài trợ
            <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </a>
          <Link
            href="/competitions"
            className="btn-light-outline px-6 py-3.5 text-[15px]"
          >
            Xem các cuộc thi đang mở
          </Link>
        </div>
      </section>
    </div>
  );
}
