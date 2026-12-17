import { normalizeUniversityId } from "./anti-clone";
import { Judge, TrackId, TrackSubmission } from "./types";

export interface AssignmentResult {
  assignedJudgeIds: string[];
  coiAvoidedNames: string[];
  capacitySkippedNames: string[];
  assignmentNoteVi: string;
}

export function shortSchoolLabel(uni: string): string {
  const match = uni.match(/\(([^)]+)\)/);
  if (match) return match[1];
  const id = normalizeUniversityId(uni);
  return id.length <= 5 ? id.toUpperCase() : uni;
}

/**
 * Checks mentor COI and canonical university ID COI across ALL team member universities.
 */
export function hasConflictOfInterest(
  judge: Judge,
  teamId: string,
  teamUniversity: string,
  memberUniversityIds: string[] = []
): { hasCoi: boolean; reasonVi?: string } {
  if (judge.mentoredTeamIds.includes(teamId)) {
    return {
      hasCoi: true,
      reasonVi: "Cố vấn của đội",
    };
  }

  const judgeUniId =
    judge.affiliationUniversityId ||
    normalizeUniversityId(judge.affiliationUniversity);

  const teamUniIds = new Set<string>([
    normalizeUniversityId(teamUniversity),
    ...memberUniversityIds.map((u) => normalizeUniversityId(u)),
  ]);
  teamUniIds.delete("unknown");

  if (judgeUniId !== "unknown" && teamUniIds.has(judgeUniId)) {
    return {
      hasCoi: true,
      reasonVi: `cùng trường ${shortSchoolLabel(judge.affiliationUniversity)}`,
    };
  }

  return { hasCoi: false };
}

export function getJudgeLoadMap(
  judges: Judge[],
  submissions: TrackSubmission[]
): Record<string, number> {
  const loads: Record<string, number> = {};
  for (const j of judges) {
    loads[j.id] = 0;
  }
  for (const sub of submissions) {
    for (const jid of sub.assignedJudgeIds) {
      loads[jid] = (loads[jid] ?? 0) + 1;
    }
  }
  return loads;
}

/**
 * COI-Aware + Max-Capacity-Enforced Balanced Round-Robin Assignment:
 * - Restricts pool to judges specialized in the submission's Track.
 * - Filters out COI judges (mentor or same canonical university across all team members).
 * - Strictly enforces `currentLoad < judge.maxCapacity`.
 * - Sorts by lowest load -> lowest load/capacity ratio -> deterministic judge ID.
 */
export function assignJudgesForSubmission(
  input: {
    teamId: string;
    university: string;
    memberUniversityIds?: string[];
    trackId: TrackId;
  },
  judges: Judge[],
  existingSubmissions: TrackSubmission[],
  judgesPerSubmission = 2
): AssignmentResult {
  const loads = getJudgeLoadMap(judges, existingSubmissions);
  const trackPool = judges.filter((j) => j.tracks.includes(input.trackId));

  const eligible: Judge[] = [];
  const coiAvoidedNames: string[] = [];
  const capacitySkippedNames: string[] = [];

  for (const judge of trackPool) {
    const coi = hasConflictOfInterest(
      judge,
      input.teamId,
      input.university,
      input.memberUniversityIds
    );
    if (coi.hasCoi) {
      coiAvoidedNames.push(`${judge.name} · ${coi.reasonVi}`);
      continue;
    }
    const currentLoad = loads[judge.id] ?? 0;
    if (currentLoad >= judge.maxCapacity) {
      capacitySkippedNames.push(`${judge.name} (${currentLoad}/${judge.maxCapacity})`);
      continue;
    }
    eligible.push(judge);
  }

  eligible.sort((a, b) => {
    const loadA = loads[a.id] ?? 0;
    const loadB = loads[b.id] ?? 0;
    if (loadA !== loadB) return loadA - loadB;
    const ratioA = loadA / Math.max(1, a.maxCapacity);
    const ratioB = loadB / Math.max(1, b.maxCapacity);
    if (ratioA !== ratioB) return ratioA - ratioB;
    return a.id.localeCompare(b.id);
  });

  const chosen = eligible.slice(0, judgesPerSubmission);
  const assignedJudgeIds = chosen.map((j) => j.id);
  const chosenNames = chosen.map((j) => j.name).join(" & ");

  const notes: string[] = [];
  if (chosen.length >= judgesPerSubmission) {
    notes.push(`Tự động chia cho ${chosen.length} giám khảo cùng Track (${chosenNames})`);
  } else {
    notes.push(
      `Thiếu giám khảo khả dụng trong Track: mới phân được ${chosen.length}/${judgesPerSubmission}${chosenNames ? ` (${chosenNames})` : ""} — cần bổ sung giám khảo dự phòng`
    );
  }

  if (coiAvoidedNames.length > 0) {
    notes.push(`Đã tránh trùng trường hoặc cố vấn: ${coiAvoidedNames.join(", ")}`);
  }
  if (capacitySkippedNames.length > 0) {
    notes.push(`Đạt trần tải: ${capacitySkippedNames.join(", ")}`);
  }

  return {
    assignedJudgeIds,
    coiAvoidedNames,
    capacitySkippedNames,
    assignmentNoteVi: `${notes.join(" · ")}.`,
  };
}

/**
 * Rebalances submissions scoped cleanly by competitionId (or all if omitted),
 * preserving manually locked assignments unless `resetLocks` is true.
 */
export function rebalanceAllSubmissions(
  submissions: TrackSubmission[],
  judges: Judge[],
  options?: { competitionId?: string; resetLocks?: boolean }
): TrackSubmission[] {
  const scopeCompId = options?.competitionId;
  const resetLocks = options?.resetLocks ?? false;

  const untouched = submissions.filter(
    (s) =>
      (scopeCompId && s.competitionId !== scopeCompId) ||
      (!resetLocks && s.isManualLocked)
  );
  const toRebalance = submissions.filter(
    (s) =>
      (!scopeCompId || s.competitionId === scopeCompId) &&
      (resetLocks || !s.isManualLocked)
  );

  // Process oldest first (most constrained / chronological order)
  const chronological = [...toRebalance].reverse();
  const accumulated: TrackSubmission[] = untouched.filter(
    (s) => !scopeCompId || s.competitionId === scopeCompId
  );
  const updatedById = new Map<string, TrackSubmission>();

  for (const sub of chronological) {
    const result = assignJudgesForSubmission(
      {
        teamId: sub.teamId,
        university: sub.university,
        memberUniversityIds: sub.memberUniversityIds,
        trackId: sub.trackId,
      },
      judges,
      accumulated,
      2
    );
    const updated: TrackSubmission = {
      ...sub,
      assignedJudgeIds: result.assignedJudgeIds,
      coiAvoidedNames: result.coiAvoidedNames,
      assignmentNoteVi: result.assignmentNoteVi,
      isManualLocked: false,
    };
    accumulated.push(updated);
    updatedById.set(sub.id, updated);
  }

  return submissions.map((s) => updatedById.get(s.id) ?? s);
}

export interface FillBackupJudgesResult {
  filledCount: number;
  remainingUnderstaffed: number;
  submissions: TrackSubmission[];
}

/**
 * Fills missing judge slots (up to `judgesPerSubmission`, default 2) for every
 * understaffed submission in scope using lowest-load COI-free judges across ALL
 * tracks who still have `load < maxCapacity`.
 */
export function fillBackupJudgesForUnderstaffed(
  submissions: TrackSubmission[],
  judges: Judge[],
  options?: { competitionId?: string; judgesPerSubmission?: number }
): FillBackupJudgesResult {
  const scopeCompId =
    options?.competitionId && options.competitionId !== "all"
      ? options.competitionId
      : undefined;
  const targetCount = options?.judgesPerSubmission ?? 2;

  const scopedSubmissions = scopeCompId
    ? submissions.filter((s) => s.competitionId === scopeCompId)
    : submissions;
  const loads = getJudgeLoadMap(judges, scopedSubmissions);
  const updatedById = new Map<string, TrackSubmission>();

  // Process oldest in-scope understaffed submissions first for deterministic fairness
  const chronologicalInScope = [...scopedSubmissions].reverse();

  let filledCount = 0;

  for (const sub of chronologicalInScope) {
    if (sub.assignedJudgeIds.length >= targetCount) continue;

    const nextAssigned = [...sub.assignedJudgeIds];
    const addedJudges: Judge[] = [];

    while (nextAssigned.length < targetCount) {
      const eligible = judges.filter((j) => {
        if (nextAssigned.includes(j.id)) return false;
        const currentLoad = loads[j.id] ?? 0;
        if (currentLoad >= j.maxCapacity) return false;
        const coi = hasConflictOfInterest(
          j,
          sub.teamId,
          sub.university,
          sub.memberUniversityIds
        );
        return !coi.hasCoi;
      });

      if (eligible.length === 0) break;

      eligible.sort((a, b) => {
        const loadA = loads[a.id] ?? 0;
        const loadB = loads[b.id] ?? 0;
        if (loadA !== loadB) return loadA - loadB;
        const ratioA = loadA / Math.max(1, a.maxCapacity);
        const ratioB = loadB / Math.max(1, b.maxCapacity);
        if (ratioA !== ratioB) return ratioA - ratioB;
        const inTrackA = a.tracks.includes(sub.trackId) ? 1 : 0;
        const inTrackB = b.tracks.includes(sub.trackId) ? 1 : 0;
        if (inTrackA !== inTrackB) return inTrackB - inTrackA;
        return a.id.localeCompare(b.id);
      });

      const chosen = eligible[0];
      nextAssigned.push(chosen.id);
      addedJudges.push(chosen);
      loads[chosen.id] = (loads[chosen.id] ?? 0) + 1;
    }

    if (addedJudges.length > 0) {
      filledCount += 1;
      const addedLabels = addedJudges.map((j) =>
        j.tracks.includes(sub.trackId)
          ? j.name
          : `${j.name} (dự phòng liên Track)`
      );
      const notes: string[] = [];
      if (nextAssigned.length >= targetCount) {
        notes.push(
          `Đã tự động bổ sung GK dự phòng (${addedLabels.join(" & ")}) — đủ ${nextAssigned.length}/${targetCount} giám khảo`
        );
      } else {
        notes.push(
          `Đã tự động bổ sung GK dự phòng (${addedLabels.join(" & ")}), hiện có ${nextAssigned.length}/${targetCount} giám khảo — vẫn thiếu GK khả dụng`
        );
      }
      if (sub.coiAvoidedNames.length > 0) {
        notes.push(
          `Đã tránh trùng trường hoặc cố vấn: ${sub.coiAvoidedNames.join(", ")}`
        );
      }
      updatedById.set(sub.id, {
        ...sub,
        assignedJudgeIds: nextAssigned,
        assignmentNoteVi: `${notes.join(" · ")}.`,
      });
    }
  }

  const nextSubmissions = submissions.map((s) => updatedById.get(s.id) ?? s);
  const remainingUnderstaffed = nextSubmissions.filter(
    (s) =>
      (!scopeCompId || s.competitionId === scopeCompId) &&
      s.assignedJudgeIds.length < targetCount
  ).length;

  return {
    filledCount,
    remainingUnderstaffed,
    submissions: nextSubmissions,
  };
}

export interface JudgeMetricsSummary {
  totalSubmissions: number;
  totalAssignments: number;
  minLoad: number;
  maxLoad: number;
  loadSpread: number;
  totalCoiAvoided: number;
  understaffedCount: number;
  perTrackCounts: Record<TrackId, number>;
}

export function computeJudgeMetrics(
  judges: Judge[],
  submissions: TrackSubmission[]
): JudgeMetricsSummary {
  const loads = getJudgeLoadMap(judges, submissions);
  const values = judges.map((j) => loads[j.id] ?? 0);
  const minLoad = values.length > 0 ? Math.min(...values) : 0;
  const maxLoad = values.length > 0 ? Math.max(...values) : 0;

  const perTrackCounts: Record<TrackId, number> = {
    "ai-tech": 0,
    edtech: 0,
    fintech: 0,
    "social-impact": 0,
  };

  let totalCoiAvoided = 0;
  let totalAssignments = 0;
  let understaffedCount = 0;

  for (const sub of submissions) {
    perTrackCounts[sub.trackId] = (perTrackCounts[sub.trackId] ?? 0) + 1;
    totalCoiAvoided += sub.coiAvoidedNames.length;
    totalAssignments += sub.assignedJudgeIds.length;
    if (sub.assignedJudgeIds.length < 2) {
      understaffedCount += 1;
    }
  }

  return {
    totalSubmissions: submissions.length,
    totalAssignments,
    minLoad,
    maxLoad,
    loadSpread: maxLoad - minLoad,
    totalCoiAvoided,
    understaffedCount,
    perTrackCounts,
  };
}
