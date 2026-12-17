import {
  Candidate,
  CompetitionType,
  RolePillar,
  Team,
  TeamMember,
  TribeId,
} from "./types";

export interface RoleBlueprint {
  labelVi: string;
  target: Record<RolePillar, number>;
  essential: RolePillar[];
}

export const ROLE_PILLAR_META: Record<
  RolePillar,
  { labelVi: string; short: string; colorHex: string }
> = {
  tech: { labelVi: "Tech / Lập trình", short: "Tech", colorHex: "#3350C8" },
  design: { labelVi: "Design / UI-UX", short: "Design", colorHex: "#7E22CE" },
  business: { labelVi: "Business / Pitch", short: "Business", colorHex: "#B45309" },
  product: { labelVi: "Product / Research", short: "Product", colorHex: "#047857" },
};

export const COMPETITION_BLUEPRINTS: Record<CompetitionType, RoleBlueprint> = {
  hackathon: {
    labelVi: "Hackathon",
    target: { tech: 2, design: 1, business: 1, product: 1 },
    essential: ["tech", "design", "business"],
  },
  case: {
    labelVi: "Case Competition",
    target: { tech: 0, design: 1, business: 2, product: 1 },
    essential: ["business", "product", "design"],
  },
  pitch: {
    labelVi: "Startup Pitch",
    target: { tech: 1, design: 1, business: 2, product: 1 },
    essential: ["business", "tech", "design"],
  },
  research: {
    labelVi: "Research / Paper",
    target: { tech: 1, design: 0, business: 1, product: 2 },
    essential: ["product", "tech"],
  },
};

export interface TeamGapAnalysis {
  balanceScore: number;
  counts: Record<RolePillar, number>;
  tribeCounts: Record<TribeId, number>;
  criticalGaps: RolePillar[];
  secondaryGaps: RolePillar[];
  status: "balanced" | "warning" | "critical";
  headlineVi: string;
  detailVi: string;
}

const VALID_PILLARS = new Set<RolePillar>([
  "tech",
  "design",
  "business",
  "product",
]);
const VALID_TRIBES = new Set<TribeId>(["ocea", "ferno", "jade", "aura"]);

export function defaultTribeForPillar(pillar: RolePillar): TribeId {
  switch (pillar) {
    case "tech":
      return "ferno";
    case "design":
      return "jade";
    case "business":
      return "aura";
    case "product":
      return "ocea";
  }
}

export function makeInitials(rawName: string): string {
  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HS";
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const lastTwo = parts.slice(-2);
  return `${lastTwo[0][0] ?? ""}${lastTwo[1][0] ?? ""}`.toUpperCase();
}

export function analyzeMembers(
  members: Pick<TeamMember, "rolePillar" | "tribe">[],
  competitionType: CompetitionType
): TeamGapAnalysis {
  const blueprint =
    COMPETITION_BLUEPRINTS[competitionType] ?? COMPETITION_BLUEPRINTS.hackathon;

  const counts: Record<RolePillar, number> = {
    tech: 0,
    design: 0,
    business: 0,
    product: 0,
  };
  const tribeCounts: Record<TribeId, number> = {
    ocea: 0,
    ferno: 0,
    jade: 0,
    aura: 0,
  };

  for (const m of members) {
    if (VALID_PILLARS.has(m.rolePillar)) {
      counts[m.rolePillar] += 1;
    }
    if (VALID_TRIBES.has(m.tribe)) {
      tribeCounts[m.tribe] += 1;
    }
  }

  const allPillars: RolePillar[] = ["tech", "design", "business", "product"];
  const criticalGaps = blueprint.essential.filter((p) => counts[p] === 0);
  const secondaryGaps = allPillars.filter(
    (p) =>
      blueprint.target[p] > 0 &&
      counts[p] < blueprint.target[p] &&
      !criticalGaps.includes(p)
  );

  // Empty team explicitly scores 0% (no artificial 12% floor)
  if (members.length === 0) {
    return {
      balanceScore: 0,
      counts,
      tribeCounts,
      criticalGaps,
      secondaryGaps,
      status: "critical",
      headlineVi: "Đội chưa có thành viên",
      detailVi: `Hãy bắt đầu mời các vị trí cốt lõi cho khung ${blueprint.labelVi}.`,
    };
  }

  let weightedCovered = 0;
  let totalWeight = 0;
  let overstackPenalty = 0;

  for (const p of allPillars) {
    const target = blueprint.target[p];
    if (target > 0) {
      const weight = blueprint.essential.includes(p) ? 28 : 16;
      totalWeight += weight;
      weightedCovered += Math.min(1, counts[p] / target) * weight;
      if (counts[p] > target) {
        overstackPenalty += (counts[p] - target) * 6;
      }
    } else if (counts[p] > 0) {
      // Off-blueprint role skew penalty ensures out-of-blueprint additions never inflate score
      overstackPenalty += counts[p] * 6;
    }
  }

  const roleScore = totalWeight > 0 ? (weightedCovered / totalWeight) * 85 : 0;
  const distinctTribes = (Object.keys(tribeCounts) as TribeId[]).filter(
    (t) => tribeCounts[t] > 0
  ).length;
  const tribeBonus = Math.min(15, distinctTribes * 5);

  const balanceScore = Math.max(
    0,
    Math.min(100, Math.round(roleScore + tribeBonus - overstackPenalty))
  );

  let status: TeamGapAnalysis["status"] = "balanced";
  if (criticalGaps.length >= 2 || balanceScore < 55) {
    status = "critical";
  } else if (criticalGaps.length === 1 || balanceScore < 80) {
    status = "warning";
  }

  const missingLabels = criticalGaps
    .map((p) => ROLE_PILLAR_META[p].short)
    .join(" và ");

  let headlineVi = "Đội hình đã cân bằng đầy đủ các vai trò";
  let detailVi = `Hiện có ${counts.tech} Tech, ${counts.design} Design, ${counts.business} Business, ${counts.product} Product (${distinctTribes}/4 Tribes).`;

  if (criticalGaps.length > 0) {
    headlineVi = `Đội đang thiếu ${missingLabels}`;
    detailVi = `Với khung ${blueprint.labelVi}, bổ sung ${missingLabels} sẽ hoàn thiện cả phần sản phẩm lẫn thuyết trình.`;
  } else if (secondaryGaps.length > 0) {
    const secLabels = secondaryGaps
      .map((p) => ROLE_PILLAR_META[p].short)
      .join(", ");
    headlineVi = `Đội đã đủ vai trò cốt lõi — có thể thêm ${secLabels}`;
    detailVi = `Bổ sung thêm ${secLabels} sẽ đưa đội đạt độ cân bằng tối ưu 100% cho khung ${blueprint.labelVi}.`;
  }

  return {
    balanceScore,
    counts,
    tribeCounts,
    criticalGaps,
    secondaryGaps,
    status,
    headlineVi,
    detailVi,
  };
}

export interface RankedCandidate {
  candidate: Candidate;
  projectedBalanceScore: number;
  balanceDelta: number;
  fillsCriticalGap: boolean;
  fillsSecondaryGap: boolean;
  offBlueprint: boolean;
  reasonVi: string;
  alreadyInOtherTeamName?: string;
}

export function rankCandidatesForTeam(
  team: Team,
  candidates: Candidate[],
  competitionType: CompetitionType,
  allTeams: Team[] = [team]
): RankedCandidate[] {
  const blueprint =
    COMPETITION_BLUEPRINTS[competitionType] ?? COMPETITION_BLUEPRINTS.hackathon;
  const current = analyzeMembers(team.members, competitionType);
  const existingIds = new Set(team.members.map((m) => m.id));

  // Track candidates already belonging to another team (single-team exclusivity)
  const otherTeamByMember = new Map<string, string>();
  for (const other of allTeams) {
    if (other.id === team.id || other.competitionId !== team.competitionId) {
      continue;
    }
    for (const m of other.members) {
      otherTeamByMember.set(m.id, other.name);
    }
  }

  return candidates
    .filter((c) => !existingIds.has(c.id))
    .map((candidate) => {
      const projected = analyzeMembers(
        [...team.members, candidate],
        competitionType
      );
      const offBlueprint = blueprint.target[candidate.rolePillar] === 0;
      const rawDelta = projected.balanceScore - current.balanceScore;
      const balanceDelta = offBlueprint ? Math.min(0, rawDelta) : rawDelta;
      const projectedBalanceScore = offBlueprint
        ? Math.min(current.balanceScore, projected.balanceScore)
        : projected.balanceScore;
      const fillsCriticalGap =
        !offBlueprint && current.criticalGaps.includes(candidate.rolePillar);
      const fillsSecondaryGap =
        !offBlueprint && current.secondaryGaps.includes(candidate.rolePillar);
      const addsNewTribe = current.tribeCounts[candidate.tribe] === 0;
      const alreadyInOtherTeamName = otherTeamByMember.get(candidate.id);

      let reasonVi = `Trùng mảng ${ROLE_PILLAR_META[candidate.rolePillar].short} đã có`;
      if (offBlueprint) {
        reasonVi = "Vai trò ngoài khung ưu tiên của thể loại này";
      } else if (fillsCriticalGap) {
        reasonVi = addsNewTribe
          ? `Bù lỗ hổng ${ROLE_PILLAR_META[candidate.rolePillar].short} · thêm nhóm ${candidate.tribe.toUpperCase()}`
          : `Bù trực tiếp lỗ hổng ${ROLE_PILLAR_META[candidate.rolePillar].short}`;
      } else if (fillsSecondaryGap) {
        reasonVi = addsNewTribe
          ? `Bổ sung mảng ${ROLE_PILLAR_META[candidate.rolePillar].short} · thêm nhóm ${candidate.tribe.toUpperCase()}`
          : `Bổ sung mảng ${ROLE_PILLAR_META[candidate.rolePillar].short}`;
      } else if (addsNewTribe && balanceDelta > 0) {
        reasonVi = `Bổ trợ thêm nhóm ${candidate.tribe.toUpperCase()} cho đội`;
      }

      return {
        candidate,
        projectedBalanceScore,
        balanceDelta,
        fillsCriticalGap,
        fillsSecondaryGap,
        offBlueprint,
        reasonVi,
        alreadyInOtherTeamName,
      };
    })
    .sort(
      (a, b) =>
        Number(Boolean(a.alreadyInOtherTeamName)) -
          Number(Boolean(b.alreadyInOtherTeamName)) ||
        Number(a.offBlueprint) - Number(b.offBlueprint) ||
        Number(b.fillsCriticalGap) - Number(a.fillsCriticalGap) ||
        Number(b.fillsSecondaryGap) - Number(a.fillsSecondaryGap) ||
        b.balanceDelta - a.balanceDelta ||
        b.candidate.pastCompetitions - a.candidate.pastCompetitions ||
        a.candidate.id.localeCompare(b.candidate.id)
    );
}
