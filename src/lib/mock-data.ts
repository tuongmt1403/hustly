import {
  Competition,
  HustlyTeamMember,
  TrackDefinition,
  TrackId,
  TribeId,
  TribeInfo,
} from "./types";

/**
 * PUBLIC catalog data ONLY — zero PII (emails, IPs, device IDs, or alerts)
 * is ever exported here or bundled into client JavaScript.
 */
export const TRIBES: Record<TribeId, TribeInfo> = {
  ocea: { id: "ocea", name: "Ocea", titleVi: "Chiến lược", hex: "#0369A1" },
  ferno: { id: "ferno", name: "Ferno", titleVi: "Thực chiến", hex: "#C2410C" },
  jade: { id: "jade", name: "Jade", titleVi: "Thiết kế", hex: "#047857" },
  aura: { id: "aura", name: "Aura", titleVi: "Kết nối", hex: "#7E22CE" },
};

export const HACK_TRACKS: TrackDefinition[] = [
  {
    id: "ai-tech",
    nameVi: "AI & Công cụ lập trình",
    shortLabel: "AI & Tech",
    descriptionVi:
      "Sản phẩm ứng dụng AI thực dụng, tự động hóa hoặc công cụ cho builder.",
    criteriaVi: [
      "Bản demo chạy thật (35%)",
      "Giải quyết đúng bài toán (30%)",
      "Trải nghiệm người dùng (20%)",
      "Pitch 10 slide (15%)",
    ],
  },
  {
    id: "edtech",
    nameVi: "EdTech & Sinh viên",
    shortLabel: "EdTech",
    descriptionVi:
      "Giải pháp cho việc học tập, thi đấu và kết nối cộng đồng sinh viên.",
    criteriaVi: [
      "Mức độ giải quyết nỗi đau sinh viên (35%)",
      "Sản phẩm hoàn chỉnh (30%)",
      "Khả năng lan tỏa (20%)",
      "Trình bày & Q&A (15%)",
    ],
  },
  {
    id: "fintech",
    nameVi: "FinTech & Thương mại",
    shortLabel: "FinTech",
    descriptionVi:
      "Quản lý tài chính cá nhân, quỹ CLB hoặc công cụ vận hành cho SME.",
    criteriaVi: [
      "Tính chính xác nghiệp vụ (35%)",
      "Mô hình kinh doanh (30%)",
      "Giao diện dễ dùng (20%)",
      "Tính khả thi triển khai (15%)",
    ],
  },
  {
    id: "social-impact",
    nameVi: "Tác động xã hội & GreenTech",
    shortLabel: "Social Impact",
    descriptionVi:
      "Công nghệ xanh, bền vững môi trường và hỗ trợ cộng đồng.",
    criteriaVi: [
      "Tác động xã hội rõ ràng (35%)",
      "Khả năng duy trì dài hạn (30%)",
      "Chất lượng sản phẩm mẫu (20%)",
      "Thuyết trình (15%)",
    ],
  },
];

export const TRACK_MAP: Record<TrackId, TrackDefinition> = {
  "ai-tech": HACK_TRACKS[0],
  edtech: HACK_TRACKS[1],
  fintech: HACK_TRACKS[2],
  "social-impact": HACK_TRACKS[3],
};

export const HUSTLY_TEAM: HustlyTeamMember[] = [
  {
    name: "Bach Nhan",
    role: "Founder & Lead",
    initials: "BN",
    bioVi:
      "Định hướng nền tảng tổng hợp cuộc thi cho người trẻ Việt Nam & Đông Nam Á, xây dựng văn hóa làm việc từ xa và ứng dụng AI.",
  },
  {
    name: "Phương Huệ",
    role: "Community & HACK@HUSTLY",
    initials: "PH",
    bioVi:
      "Điều phối sự kiện HACK@HUSTLY (159+ thí sinh, 70+ đội), cộng đồng Discord và đào tạo thực tập sinh nội dung.",
  },
  {
    name: "Sơn Phạm",
    role: "Core Engineering",
    initials: "SP",
    bioVi:
      "Phát triển hệ thống Next.js / TypeScript của hustlyspace.com và vận hành hạ tầng triển khai.",
  },
  {
    name: "Jake Do",
    role: "Frontend & Product",
    initials: "JD",
    bioVi:
      "Xây dựng trải nghiệm cổng cuộc thi và luồng ghép đồng đội trên nền tảng.",
  },
];

export const INITIAL_COMPETITIONS: Competition[] = [
  {
    id: "hack-at-hustly-2026",
    slug: "hack-at-hustly-2026",
    title: "HACK@HUSTLY 2026",
    organizer: "hustly.space",
    hostMode: "hosted",
    type: "hackathon",
    status: "ongoing",
    location: "Hà Nội · Demo Day Discord",
    timeline: "29/11 – 20/12/2026",
    deadline: "19/12/2026",
    prizePool: "3.500.000 VND + Dinner",
    participantsCount: 159,
    summaryVi:
      "Hackathon 72 giờ xây sản phẩm thật do chính đội ngũ hustly.space tổ chức. Đăng ký chống clone theo IP, ghép đội bù kỹ năng và nộp bài theo 4 Track ngay trên cổng này.",
    tracks: HACK_TRACKS,
  },
  {
    id: "hustly-ai-sprint-02",
    slug: "hustly-ai-sprint-02",
    title: "Hustly AI Builder Sprint #02",
    organizer: "hustly.space × AI Youth VN",
    hostMode: "hosted",
    type: "hackathon",
    status: "open",
    location: "Online toàn quốc",
    timeline: "05/01 – 18/01/2027",
    deadline: "12/01/2027",
    prizePool: "10.000.000 VND",
    participantsCount: 94,
    summaryVi:
      "Đấu trường 48 giờ làm công cụ AI giải quyết bài toán vận hành sinh viên. Vận hành trọn gói từ đăng ký đến chia bài chấm trên hustly.space.",
    tracks: [HACK_TRACKS[0], HACK_TRACKS[1], HACK_TRACKS[2]],
  },
  {
    id: "vn-greentech-buildathon",
    slug: "vn-greentech-buildathon",
    title: "VN GreenTech Student Buildathon",
    organizer: "hustly.space × HUST & NEU",
    hostMode: "hosted",
    type: "pitch",
    status: "upcoming",
    location: "Hà Nội (Hybrid)",
    timeline: "02/02 – 22/02/2027",
    deadline: "08/02/2027",
    prizePool: "15.000.000 VND",
    participantsCount: 68,
    summaryVi:
      "Cuộc thi đồng tổ chức cùng mạng lưới Campus Ambassadors. Cổng đăng ký mở từ 02/02/2027, hỗ trợ nộp bài theo Track và chấm chéo 2 giám khảo.",
    tracks: [HACK_TRACKS[3], HACK_TRACKS[1]],
  },
  {
    id: "mit-50k-vietnam",
    slug: "mit-50k-vietnam",
    title: "MIT $50K Vietnam Entrepreneurship Competition",
    organizer: "MIT Vietnam Entrepreneurship Network",
    hostMode: "external",
    type: "pitch",
    status: "open",
    location: "TP.HCM & Hà Nội",
    timeline: "11/2026 – 04/2027",
    deadline: "25/01/2027",
    prizePool: "$50,000",
    participantsCount: 320,
    summaryVi:
      "Cuộc thi khởi nghiệp công nghệ quy mô lớn. Bạn có thể ghép đội trước trên hustly.space rồi nộp hồ sơ tại cổng chính thức của BTC.",
    externalUrl: "https://mit50kvn.org.vn",
    externalSourceLabel: "mit50kvn.org.vn",
  },
  {
    id: "diamond-challenge-2026",
    slug: "diamond-challenge-2026",
    title: "The Diamond Challenge 2026–2027",
    organizer: "University of Delaware",
    hostMode: "external",
    type: "pitch",
    status: "open",
    location: "Quốc tế (THPT)",
    timeline: "10/2026 – 04/2027",
    deadline: "15/01/2027",
    prizePool: "$100,000+",
    participantsCount: 245,
    summaryVi:
      "Cuộc thi khởi nghiệp quốc tế cho học sinh THPT với hai nhánh Business Innovation và Social Innovation.",
    externalUrl: "https://diamondchallenge.org",
    externalSourceLabel: "diamondchallenge.org",
  },
  {
    id: "neu-business-case",
    slug: "neu-business-case-2026",
    title: "NEU Business Case Challenge 2026",
    organizer: "ĐH Kinh tế Quốc dân (NEU)",
    hostMode: "external",
    type: "case",
    status: "open",
    location: "Hà Nội",
    timeline: "12/2026 – 02/2027",
    deadline: "30/12/2026",
    prizePool: "45.000.000 VND",
    participantsCount: 186,
    summaryVi:
      "Cuộc thi giải tình huống kinh doanh thực tế. Đăng ký và nộp vòng loại qua Form riêng của BTC NEU.",
    externalUrl: "https://neu.edu.vn",
    externalSourceLabel: "Cổng BTC NEU",
  },
];

export const UNIVERSITIES_LIST = [
  "ĐH Bách khoa Hà Nội (HUST)",
  "ĐH Kinh tế Quốc dân (NEU)",
  "ĐH Ngoại thương (FTU)",
  "ĐH Công nghệ — ĐHQGHN (UET)",
  "ĐH FPT Hà Nội",
  "ĐH Kinh tế TP.HCM (UEH)",
  "ĐH Bách khoa TP.HCM (HCMUT)",
  "Học viện Ngân hàng (HVNH)",
];
