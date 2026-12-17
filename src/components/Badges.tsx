import { CompetitionHostMode } from "@/lib/types";

export function HostModeBadge({ mode }: { mode: CompetitionHostMode }) {
  return (
    <span
      className={
        mode === "hosted"
          ? "text-xs font-medium text-[#6B21A8]"
          : "text-xs text-[#475569]"
      }
    >
      {mode === "hosted" ? "● hustly buddy" : "Nguồn ngoài"}
    </span>
  );
}
