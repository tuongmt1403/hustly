import { normalizeCanonicalEmail } from "@/lib/anti-clone";
import type { ParticipantSession } from "@/lib/server-auth";
import type { ServerDatabase } from "@/lib/server-db";

type TeamAuthorizationDb = Pick<
  ServerDatabase,
  "teams" | "ipRecords" | "joinRequests" | "candidateAuthUserIds"
>;

export const SEEDED_LEADER_EMAILS: Record<string, string> = {
  "M-01": "minhan.dev@gmail.com",
  "M-03": "hoangminh.neu@gmail.com",
};

export function isParticipantTeamLeader(
  db: TeamAuthorizationDb,
  participant: ParticipantSession,
  teamId = participant.teamId
): boolean {
  const team = db.teams.find(
    (candidate) =>
      candidate.id === teamId &&
      candidate.competitionId === participant.competitionId
  );
  const leader = team?.members.find((member) => member.isLeader);
  if (!team || !leader) return false;

  if (
    participant.userId &&
    db.candidateAuthUserIds[leader.id] === participant.userId
  ) {
    return true;
  }

  const email = normalizeCanonicalEmail(participant.email);
  const matchesIdentity = (userId?: string, recordEmail?: string) =>
    participant.userId
      ? userId === participant.userId ||
        (!userId && normalizeCanonicalEmail(recordEmail ?? "") === email)
      : normalizeCanonicalEmail(recordEmail ?? "") === email;

  const registration = db.ipRecords.find(
    (record) =>
      `M-${record.id}` === leader.id &&
      !record.revoked &&
      record.activeTeamByCompetition[team.competitionId]?.teamId === team.id
  );
  if (
    registration &&
    matchesIdentity(registration.authUserId, registration.rawEmail)
  ) {
    return true;
  }

  const acceptedRequest = db.joinRequests.find(
    (request) =>
      `M-${request.id}` === leader.id &&
      request.teamId === team.id &&
      request.competitionId === team.competitionId &&
      request.status === "accepted"
  );
  if (
    acceptedRequest &&
    matchesIdentity(
      acceptedRequest.applicantAuthUserId,
      acceptedRequest.applicantEmail
    )
  ) {
    return true;
  }

  return (
    normalizeCanonicalEmail(SEEDED_LEADER_EMAILS[leader.id] ?? "") === email
  );
}
