import { JudgeClassification } from "./types";

const CLASSIFICATIONS: JudgeClassification[] = ["advance", "consider", "reject"];

export function isJudgeClassification(
  value: unknown
): value is JudgeClassification {
  return (
    typeof value === "string" &&
    CLASSIFICATIONS.includes(value as JudgeClassification)
  );
}

export function isJudgeScoreList(
  value: unknown,
  expectedLength?: number
): value is number[] {
  return (
    Array.isArray(value) &&
    (expectedLength === undefined || value.length === expectedLength) &&
    value.every(
      (score) =>
        typeof score === "number" &&
        Number.isInteger(score) &&
        score >= 1 &&
        score <= 10
    )
  );
}

export function isSubmissionAssignedToJudge(
  assignedJudgeIds: readonly string[],
  judgeId: string
): boolean {
  return assignedJudgeIds.includes(judgeId);
}
