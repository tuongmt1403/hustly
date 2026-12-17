export type TribeId = "ocea" | "ferno" | "jade" | "aura";

export type RolePillar = "tech" | "design" | "business" | "product";

export type CompetitionHostMode = "hosted" | "external";

export type CompetitionType = "hackathon" | "case" | "pitch" | "research";

export type CompetitionStatus = "open" | "ongoing" | "upcoming";

export type TrackId = "ai-tech" | "edtech" | "fintech" | "social-impact";

export interface TribeInfo {
  id: TribeId;
  name: string;
  titleVi: string;
  hex: string;
}

export interface TrackDefinition {
  id: TrackId;
  nameVi: string;
  shortLabel: string;
  descriptionVi: string;
  criteriaVi: string[];
}

export interface Competition {
  id: string;
  slug: string;
  title: string;
  organizer: string;
  hostMode: CompetitionHostMode;
  type: CompetitionType;
  status: CompetitionStatus;
  location: string;
  timeline: string;
  deadline: string;
  prizePool: string;
  participantsCount: number;
  summaryVi: string;
  tracks?: TrackDefinition[];
  externalUrl?: string;
  externalSourceLabel?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  universityId: string;
  university: string;
  rolePillar: RolePillar;
  roleTitle: string;
  skills: string[];
  tribe: TribeId;
  isLeader?: boolean;
}

export interface Candidate {
  id: string;
  name: string;
  initials: string;
  universityId: string;
  university: string;
  rolePillar: RolePillar;
  roleTitle: string;
  skills: string[];
  tribe: TribeId;
  bioVi: string;
  pastCompetitions: number;
}

export interface Team {
  id: string;
  name: string;
  competitionId: string;
  competitionType: CompetitionType;
  maxSize: number;
  members: TeamMember[];
}

export interface IpSessionRecord {
  id: string;
  fullName: string;
  rawEmail: string;
  canonicalEmail: string;
  ipAddress: string;
  networkLabel: string;
  deviceId: string;
  deviceLabel: string;
  universityId: string;
  university: string;
  activeTeamByCompetition: Record<string, { teamId: string; teamName: string }>;
  registeredAt: string;
  revoked?: boolean;
}

export type CloneDecision =
  | "ALLOWED"
  | "BLOCKED"
  | "SHARED_WIFI_REVIEW"
  | "INVALID_INPUT";

export type CloneSignalCode =
  | "INVALID_EMAIL_SYNTAX"
  | "SAME_IP_AND_DEVICE"
  | "CANONICAL_EMAIL_DUPLICATE"
  | "SHARED_IP_DIFFERENT_DEVICE"
  | "DISPOSABLE_EMAIL_DOMAIN"
  | "ALREADY_IN_TEAM";

export type AlertStatus =
  | "PENDING"
  | "BLOCKED_CONFIRMED"
  | "APPROVED_SHARED_WIFI";

export interface CloneAlert {
  id: string;
  createdAt: string;
  competitionId: string;
  competitionTitle: string;
  suspectName: string;
  suspectEmail: string;
  targetTeamId: string;
  targetTeamName: string;
  ipAddress: string;
  networkLabel: string;
  deviceLabel: string;
  matchedOriginalName: string;
  matchedOriginalTeam: string;
  matchedDeviceLabel: string;
  decision: "BLOCKED" | "SHARED_WIFI_REVIEW";
  signalCode: CloneSignalCode;
  reasonVi: string;
  status: AlertStatus;
  sessionRecordId?: string;
  /** Number of identical BLOCKED attempts folded into this alert (defaults to 1). */
  attemptsCount?: number;
}

export interface Judge {
  id: string;
  name: string;
  initials: string;
  title: string;
  organization: string;
  affiliationUniversityId: string;
  affiliationUniversity: string;
  tracks: TrackId[];
  mentoredTeamIds: string[];
  maxCapacity: number;
}

export interface TrackSubmission {
  id: string;
  competitionId: string;
  teamId: string;
  teamName: string;
  universityId: string;
  university: string;
  memberUniversityIds: string[];
  trackId: TrackId;
  projectTitle: string;
  tagline: string;
  pitchDeckUrl: string;
  demoUrl: string;
  submittedAt: string;
  assignedJudgeIds: string[];
  coiAvoidedNames: string[];
  assignmentNoteVi: string;
  isManualLocked?: boolean;
}

export interface HustlyTeamMember {
  name: string;
  role: string;
  initials: string;
  bioVi: string;
}

export interface PublicJudgeSummary {
  id: string;
  name: string;
  organization: string;
  affiliationUniversity: string;
}
