import { Competition } from "@/lib/types";

interface PosterVisualSpec {
  from: string;
  via: string;
  to: string;
  accent: string;
  kicker: string;
  line1: string;
  line2: string;
  thumbLabel: string;
  motif:
    | "orbit"
    | "nodes"
    | "leaf"
    | "bars"
    | "diamond"
    | "chart"
    | "finance"
    | "strategy";
}

const POSTER_SPECS: Record<string, PosterVisualSpec> = {
  "hack-at-hustly-2026": {
    from: "#1E1B4B",
    via: "#3730A3",
    to: "#7C3AED",
    accent: "#A5B4FC",
    kicker: "72H HACKATHON",
    line1: "HACK@",
    line2: "HUSTLY",
    thumbLabel: "HACK",
    motif: "orbit",
  },
  "hustly-ai-sprint-02": {
    from: "#0B1938",
    via: "#1D4ED8",
    to: "#0284C7",
    accent: "#7DD3FC",
    kicker: "SPRINT #02",
    line1: "AI",
    line2: "BUILDER",
    thumbLabel: "AI",
    motif: "nodes",
  },
  "vn-greentech-buildathon": {
    from: "#062A20",
    via: "#047857",
    to: "#10B981",
    accent: "#6EE7B7",
    kicker: "HYBRID 2027",
    line1: "GREEN",
    line2: "TECH",
    thumbLabel: "GRN",
    motif: "leaf",
  },
  "mit-50k-vietnam": {
    from: "#2B0915",
    via: "#9F1239",
    to: "#E11D48",
    accent: "#FDA4AF",
    kicker: "STARTUP $50K",
    line1: "MIT",
    line2: "$50K VN",
    thumbLabel: "MIT",
    motif: "bars",
  },
  "diamond-challenge-2026": {
    from: "#0C1933",
    via: "#1E40AF",
    to: "#0EA5E9",
    accent: "#BAE6FD",
    kicker: "GLOBAL THPT",
    line1: "DIAMOND",
    line2: "2026–27",
    thumbLabel: "DMD",
    motif: "diamond",
  },
  "neu-business-case": {
    from: "#2A1508",
    via: "#B45309",
    to: "#F59E0B",
    accent: "#FDE68A",
    kicker: "CASE 2026",
    line1: "NEU",
    line2: "B-CASE",
    thumbLabel: "NEU",
    motif: "chart",
  },
  "go-finance-2026": {
    from: "#052E24",
    via: "#047857",
    to: "#CA8A04",
    accent: "#FDE68A",
    kicker: "SSC · NEU",
    line1: "GO",
    line2: "FINANCE",
    thumbLabel: "GOF",
    motif: "finance",
  },
  "ptdttc-2026": {
    from: "#0A1B3D",
    via: "#1D4ED8",
    to: "#3B82F6",
    accent: "#93C5FD",
    kicker: "HV TÀI CHÍNH",
    line1: "PTĐTTC",
    line2: "2026",
    thumbLabel: "AOF",
    motif: "chart",
  },
  "csc-2026": {
    from: "#1B1038",
    via: "#5B21B6",
    to: "#6366F1",
    accent: "#DDD6FE",
    kicker: "BSC · APD",
    line1: "CSC",
    line2: "STRATEGY",
    thumbLabel: "CSC",
    motif: "strategy",
  },
};

export interface CompetitionPosterProps {
  comp: Competition;
  size: "card" | "thumb" | "hero";
  idPrefix: string;
}

export function CompetitionPoster({
  comp,
  size,
  idPrefix,
}: CompetitionPosterProps) {
  const spec = POSTER_SPECS[comp.id] ?? {
    from: "#172554",
    via: "#3350C8",
    to: "#6366F1",
    accent: "#C7D2FE",
    kicker: "HUSTLY",
    line1: "COMP",
    line2: "2026",
    thumbLabel: "COMP",
    motif: "orbit" as const,
  };
  const gradId = `poster-${idPrefix}-${comp.id}`;

  const containerClass =
    size === "hero"
      ? "relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-2xl border border-white/15 sm:h-[124px] sm:w-[124px]"
      : size === "card"
        ? "relative h-[88px] w-[88px] shrink-0 overflow-hidden rounded-xl border border-white/10 sm:h-[118px] sm:w-[118px]"
        : "relative h-[42px] w-[42px] shrink-0 overflow-hidden rounded-lg border border-white/10";

  return (
    <div aria-hidden="true" className={containerClass}>
      <svg
        viewBox="0 0 120 120"
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={spec.from} />
            <stop offset="55%" stopColor={spec.via} />
            <stop offset="100%" stopColor={spec.to} />
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill={`url(#${gradId})`} />

        {/* Subtle geometric motif per competition */}
        {spec.motif === "orbit" && (
          <g stroke={spec.accent} strokeOpacity="0.28" fill="none">
            <circle cx="96" cy="24" r="34" strokeWidth="1.5" />
            <circle cx="96" cy="24" r="20" strokeWidth="1.2" />
            <circle cx="24" cy="102" r="26" strokeWidth="1.2" />
            <circle
              cx="96"
              cy="24"
              r="3.5"
              fill={spec.accent}
              fillOpacity="0.7"
            />
          </g>
        )}
        {spec.motif === "nodes" && (
          <g stroke={spec.accent} strokeOpacity="0.32" fill="none">
            <path d="M18 30 L58 18 L98 38 L78 78 L34 68 Z" strokeWidth="1.3" />
            <path d="M58 18 L34 68 M98 38 L34 68" strokeWidth="1" />
            <circle
              cx="58"
              cy="18"
              r="3.5"
              fill={spec.accent}
              fillOpacity="0.8"
            />
            <circle
              cx="98"
              cy="38"
              r="3"
              fill={spec.accent}
              fillOpacity="0.7"
            />
            <circle
              cx="78"
              cy="78"
              r="2.5"
              fill={spec.accent}
              fillOpacity="0.6"
            />
          </g>
        )}
        {spec.motif === "leaf" && (
          <g stroke={spec.accent} strokeOpacity="0.32" fill="none">
            <path
              d="M78 14 C106 16, 110 46, 84 68 C62 86, 40 72, 46 46 C50 28, 64 16, 78 14 Z"
              strokeWidth="1.6"
              fill={spec.accent}
              fillOpacity="0.08"
            />
            <path d="M44 74 L94 24" strokeWidth="1.4" />
            <path d="M62 56 L62 36 M74 44 L88 44" strokeWidth="1.1" />
          </g>
        )}
        {spec.motif === "bars" && (
          <g fill={spec.accent} fillOpacity="0.18">
            <rect x="68" y="16" width="12" height="58" rx="3" />
            <rect x="86" y="28" width="12" height="46" rx="3" />
            <rect x="104" y="40" width="12" height="34" rx="3" />
          </g>
        )}
        {spec.motif === "diamond" && (
          <g stroke={spec.accent} strokeOpacity="0.38" fill="none">
            <polygon
              points="86,14 108,34 86,62 64,34"
              strokeWidth="1.5"
              fill={spec.accent}
              fillOpacity="0.1"
            />
            <path
              d="M64 34 H108 M86 14 L76 34 L86 62 L96 34 Z"
              strokeWidth="1"
            />
          </g>
        )}
        {spec.motif === "chart" && (
          <g stroke={spec.accent} strokeOpacity="0.38" fill="none">
            <path d="M18 82 L44 58 L64 66 L102 24" strokeWidth="2" />
            <path d="M90 24 H102 V36" strokeWidth="2" />
            <circle
              cx="44"
              cy="58"
              r="3"
              fill={spec.accent}
              fillOpacity="0.7"
            />
            <circle
              cx="64"
              cy="66"
              r="3"
              fill={spec.accent}
              fillOpacity="0.7"
            />
          </g>
        )}
        {spec.motif === "finance" && (
          <g stroke={spec.accent} strokeOpacity="0.38" fill="none">
            <line x1="66" y1="22" x2="66" y2="66" strokeWidth="1.2" />
            <rect
              x="61"
              y="34"
              width="10"
              height="20"
              rx="2"
              fill={spec.accent}
              fillOpacity="0.22"
            />
            <line x1="84" y1="16" x2="84" y2="58" strokeWidth="1.2" />
            <rect
              x="79"
              y="24"
              width="10"
              height="22"
              rx="2"
              fill={spec.accent}
              fillOpacity="0.32"
            />
            <line x1="102" y1="12" x2="102" y2="48" strokeWidth="1.2" />
            <rect
              x="97"
              y="18"
              width="10"
              height="18"
              rx="2"
              fill={spec.accent}
              fillOpacity="0.42"
            />
            <path d="M20 72 L52 54 L76 42 L104 20" strokeWidth="1.5" />
          </g>
        )}
        {spec.motif === "strategy" && (
          <g stroke={spec.accent} strokeOpacity="0.34" fill="none">
            <polygon
              points="86,16 106,28 106,52 86,64 66,52 66,28"
              strokeWidth="1.5"
              fill={spec.accent}
              fillOpacity="0.08"
            />
            <polygon points="86,26 98,33 98,47 86,54 74,47 74,33" strokeWidth="1.1" />
            <path d="M86 16 V64 M66 28 L106 52 M106 28 L66 52" strokeWidth="0.9" />
            <circle
              cx="86"
              cy="40"
              r="3"
              fill={spec.accent}
              fillOpacity="0.8"
            />
          </g>
        )}

        {/* Crisp typography inside poster (never clips because square 1:1 viewBox) */}
        {size === "thumb" ? (
          <text
            x="60"
            y="69"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="24"
            fontWeight="800"
            letterSpacing="-0.02em"
            fontFamily="system-ui, sans-serif"
          >
            {spec.thumbLabel}
          </text>
        ) : (
          <g>
            <rect
              x="10"
              y="10"
              width="94"
              height="17"
              rx="8.5"
              fill="#04071A"
              fillOpacity="0.54"
            />
            <text
              x="16"
              y="21.5"
              fill={spec.accent}
              fontSize="6.8"
              fontWeight="700"
              letterSpacing="0.05em"
              fontFamily="system-ui, sans-serif"
            >
              {spec.kicker}
            </text>
            <text
              x="11"
              y="88"
              fill="#FFFFFF"
              fontSize="15.5"
              fontWeight="800"
              letterSpacing="-0.02em"
              fontFamily="system-ui, sans-serif"
            >
              {spec.line1}
            </text>
            <text
              x="11"
              y="106"
              fill="#FFFFFF"
              fillOpacity="0.92"
              fontSize="13.5"
              fontWeight="700"
              letterSpacing="-0.01em"
              fontFamily="system-ui, sans-serif"
            >
              {spec.line2}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
