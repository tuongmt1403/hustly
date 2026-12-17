import {
  Competition,
  HustlyTeamMember,
  TrackDefinition,
  TrackId,
  TribeId,
  TribeInfo,
  VerifiedPartnership,
} from "./types";

/**
 * PUBLIC catalog data ONLY — zero PII (emails, IPs, device IDs, or alerts)
 * is ever exported here or bundled into client JavaScript.
 */
export const TRIBES: Record<TribeId, TribeInfo> = {
  ocea: {
    id: "ocea",
    name: "Ocea",
    titleVi: "Chiến lược",
    hex: "#0369A1",
    descriptionVi:
      "Nhóm chiến lược — phân tích bài toán, dữ liệu và định hướng giải pháp bền vững.",
  },
  ferno: {
    id: "ferno",
    name: "Ferno",
    titleVi: "Thực chiến",
    hex: "#C2410C",
    descriptionVi:
      "Nhóm thực chiến — tốc độ triển khai nhanh, biến ý tưởng thành bản demo chạy thật.",
  },
  jade: {
    id: "jade",
    name: "Jade",
    titleVi: "Thiết kế",
    hex: "#047857",
    descriptionVi:
      "Nhóm thiết kế — chăm chút trải nghiệm người dùng, hình ảnh và câu chuyện sản phẩm.",
  },
  aura: {
    id: "aura",
    name: "Aura",
    titleVi: "Kết nối",
    hex: "#7E22CE",
    descriptionVi:
      "Nhóm kết nối — mạnh thuyết trình, giao tiếp và lan tỏa giá trị đội thi.",
  },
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
      "Phát triển hệ thống Next.js / TypeScript của hustly.space và vận hành hạ tầng triển khai.",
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
      "Hackathon 72 giờ xây sản phẩm thật do chính đội ngũ hustly.space tổ chức. Đăng ký chống tài khoản ảo, ghép đội bù kỹ năng và nộp bài theo 4 Track ngay trên cổng này.",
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
  {
    id: "go-finance-2026",
    slug: "go-finance-2026",
    title: "Go Finance 2026",
    organizer: "CLB Chứng khoán Sinh viên SSC – ĐH Kinh tế Quốc dân",
    hostMode: "external",
    type: "case",
    status: "ended",
    location: "Hà Nội",
    timeline: "01/09 – 30/11/2026",
    deadline: "15/09/2026",
    prizePool: "Giải thưởng SSC NEU",
    participantsCount: 280,
    summaryVi:
      "Cuộc thi học thuật về tài chính và chứng khoán do CLB Chứng khoán Sinh viên SSC – ĐH Kinh tế Quốc dân tổ chức. Mùa thi 2026 đã khép lại; hustly.space đồng hành với vai trò đối tác nền tảng chính thức hỗ trợ lộ trình và ghép đội.",
    externalUrl: "https://www.facebook.com/share/p/1MaSGanxQE/",
    externalSourceLabel: "Fanpage Go Finance",
  },
  {
    id: "ptdttc-2026",
    slug: "phan-tich-dau-tu-tai-chinh-2026",
    title: "Phân tích Đầu tư Tài chính 2026",
    organizer: "Học viện Tài chính (AOF)",
    hostMode: "external",
    type: "research",
    status: "ended",
    location: "Hà Nội",
    timeline: "15/07 – 30/09/2026",
    deadline: "08/08/2026",
    prizePool: "Học bổng & Giải thưởng HVTC",
    participantsCount: 215,
    summaryVi:
      "Cuộc thi Phân tích Đầu tư Tài chính 2026 tại Học viện Tài chính (AOF). Mùa thi 2026 đã kết thúc; diễn đàn học thuật trên hustly.space hỗ trợ thí sinh cập nhật thông tin, tài liệu và tìm đồng đội.",
    externalUrl: "https://www.facebook.com/share/p/1JomFiYcvk/",
    externalSourceLabel: "Fanpage Cuộc thi PTĐTTC",
  },
  {
    id: "csc-2026",
    slug: "corporate-strategy-challenge-2026",
    title: "Corporate Strategy Challenge 2026",
    organizer: "CLB Kỹ Năng Kinh Doanh BSC – HV Chính sách & Phát triển",
    hostMode: "external",
    type: "case",
    status: "ended",
    location: "Hà Nội",
    timeline: "04/2026 – 06/2026",
    deadline: "13/06/2026",
    prizePool: "Giải thưởng #CSC2026",
    participantsCount: 190,
    summaryVi:
      "Cuộc thi giải tình huống chiến lược doanh nghiệp #CSC2026 do CLB Kỹ Năng Kinh Doanh BSC – Học viện Chính sách & Phát triển tổ chức. Mùa thi 2026 đã kết thúc; hustly.space đồng hành với vai trò đối tác truyền thông.",
    externalUrl: "https://www.facebook.com/share/p/1KWLav4aj7/",
    externalSourceLabel: "Fanpage BSC - APD",
  },
];

export const DEMO_COMPETITIONS: Competition[] = [
  {
    id: "demo-campus-ai-impact-jam",
    slug: "demo-campus-ai-impact-jam",
    title: "Campus AI Impact Jam (Mô phỏng)",
    organizer: "Hustly Demo Lab",
    hostMode: "hosted",
    type: "hackathon",
    status: "open",
    location: "Trực tuyến toàn quốc",
    timeline: "10/01 – 24/01/2027",
    deadline: "08/01/2027",
    prizePool: "Giải thưởng mô phỏng 10.000.000 VND",
    participantsCount: 0,
    summaryVi:
      "Cuộc thi giả lập dành cho sinh viên xây dựng sản phẩm AI giải quyết một vấn đề trong học tập hoặc đời sống tại trường. Đây là dữ liệu mẫu để trình diễn luồng khám phá, lập đội và nộp sản phẩm.",
    tracks: [HACK_TRACKS[0], HACK_TRACKS[1]],
    isDemo: true,
  },
  {
    id: "demo-nextgen-case-cup",
    slug: "demo-nextgen-case-cup",
    title: "NextGen Business Case Cup (Mô phỏng)",
    organizer: "Hustly Demo Lab",
    hostMode: "hosted",
    type: "case",
    status: "upcoming",
    location: "Hà Nội · Hybrid",
    timeline: "02/02 – 16/02/2027",
    deadline: "30/01/2027",
    prizePool: "Giải thưởng mô phỏng 8.000.000 VND",
    participantsCount: 0,
    summaryVi:
      "Thử thách phân tích tình huống kinh doanh cho sinh viên, tập trung vào nghiên cứu khách hàng, chiến lược tăng trưởng và khả năng thuyết trình. Lịch thi và giải thưởng chỉ phục vụ demo.",
    tracks: [HACK_TRACKS[2]],
    isDemo: true,
  },
  {
    id: "demo-green-campus-pitch",
    slug: "demo-green-campus-pitch",
    title: "Green Campus Venture Pitch (Mô phỏng)",
    organizer: "Hustly Demo Lab",
    hostMode: "hosted",
    type: "pitch",
    status: "open",
    location: "TP. Hồ Chí Minh · Trực tiếp",
    timeline: "15/02 – 28/02/2027",
    deadline: "10/02/2027",
    prizePool: "Giải thưởng mô phỏng 12.000.000 VND",
    participantsCount: 0,
    summaryVi:
      "Sân chơi giả lập cho ý tưởng khởi nghiệp xanh trong khuôn viên đại học. Đội thi trình bày vấn đề, mô hình tác động và kế hoạch thử nghiệm giải pháp.",
    tracks: [HACK_TRACKS[3], HACK_TRACKS[2]],
    isDemo: true,
  },
];

export const DEMO_CATALOG_ENABLED =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_DEMO_CATALOG === "true";

export function getCompetitionBySlug(slug: string): Competition | undefined {
  const cleaned = slug.trim().toLowerCase();
  return [...INITIAL_COMPETITIONS, ...DEMO_COMPETITIONS].find(
    (c) => c.slug.toLowerCase() === cleaned || c.id.toLowerCase() === cleaned
  );
}

export const VERIFIED_PARTNERSHIPS: VerifiedPartnership[] = [
  {
    id: "hr-sandbox-2026",
    eventName: "HR SANDBOX 2026",
    organizer: "HR Sandbox",
    roleBadgeVi: "Nhà tài trợ đồng hành",
    dateLabel: "09/2026",
    summaryVi:
      "Đồng hành cùng HR SANDBOX 2026 hỗ trợ sinh viên kết nối đồng đội và phát triển thương hiệu cá nhân.",
    proofUrl: "https://www.facebook.com/share/1ARihYReRY/",
  },
  {
    id: "danh-thuc-dam-me-2026",
    eventName: "Đánh Thức Đam Mê 2026",
    organizer: "Đánh Thức Đam Mê (NEU / NBD)",
    roleBadgeVi: "Đơn vị Bảo trợ Nền tảng",
    dateLabel: "10/2026",
    summaryVi:
      "Bảo trợ nền tảng công nghệ cho mùa thi Đánh Thức Đam Mê 2026 (Vòng Chung kết Eternal Glory).",
    proofUrl: "https://www.facebook.com/share/p/18z3J1XDhW/",
    imagePath: "/images/activities/danh-thuc-dam-me-2026.jpg",
  },
  {
    id: "go-finance-2026",
    eventName: "Go Finance 2026",
    organizer: "CLB Chứng khoán Sinh viên SSC – ĐH Kinh tế Quốc dân",
    roleBadgeVi: "Đối tác nền tảng chính thức",
    dateLabel: "09–11/2026",
    summaryVi:
      "Hợp tác cùng SSC – NEU đưa cuộc thi Go Finance 2026 lên nền tảng quản lý lộ trình và ghép đội.",
    proofUrl: "https://www.facebook.com/share/p/1MaSGanxQE/",
    imagePath: "/images/activities/go-finance-2026.jpg",
    competitionSlug: "go-finance-2026",
  },
  {
    id: "ptdttc-2026",
    eventName: "Phân tích Đầu tư Tài chính 2026",
    organizer: "Học viện Tài chính (AOF)",
    roleBadgeVi: "Diễn đàn kết nối & ghép đội",
    dateLabel: "07–08/2026",
    summaryVi:
      "Nền tảng diễn đàn học thuật giúp thí sinh cập nhật thông tin, chia sẻ tài liệu và tìm đồng đội.",
    proofUrl: "https://www.facebook.com/share/p/1JomFiYcvk/",
    imagePath: "/images/activities/phan-tich-dau-tu-tai-chinh-2026.jpg",
    competitionSlug: "phan-tich-dau-tu-tai-chinh-2026",
  },
  {
    id: "csc-2026",
    eventName: "Corporate Strategy Challenge 2026",
    organizer: "CLB Kỹ Năng Kinh Doanh BSC – HV Chính sách & Phát triển",
    roleBadgeVi: "Đối tác Truyền thông",
    dateLabel: "06/2026",
    summaryVi:
      "Đối tác truyền thông và nền tảng kết nối giúp lan tỏa cuộc thi #CSC2026 tới sinh viên toàn quốc.",
    proofUrl: "https://www.facebook.com/share/p/1KWLav4aj7/",
    imagePath: "/images/activities/csc-2026.jpg",
    competitionSlug: "corporate-strategy-challenge-2026",
  },
  {
    id: "180-day-founder",
    eventName: "180-Day: Founder",
    organizer: "YEO Vietnam",
    roleBadgeVi: "Đơn vị Bảo trợ Truyền thông",
    dateLabel: "10/2026",
    summaryVi:
      "Bảo trợ truyền thông chính thức cho chương trình khởi nghiệp 180-Day: Founder (From Scratch to Real Business).",
    proofUrl: "https://www.facebook.com/share/p/1BmJTBfcz1/",
    imagePath: "/images/activities/yeo-180day-founder.jpg",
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
  "Học viện Ngoại giao (DAV)",
  "Học sinh THPT",
  "Trường đại học / đơn vị khác",
];
