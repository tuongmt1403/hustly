export type TribeId = "ocea" | "ferno" | "jade" | "aura";

export type RolePillar = "tech" | "design" | "business" | "product";

export type CompetitionHostMode = "hosted" | "external";

export type CompetitionType = "hackathon" | "case" | "pitch" | "research";

export type CompetitionStatus = "open" | "ongoing" | "upcoming" | "ended";

export type TrackId = "ai-tech" | "edtech" | "fintech" | "social-impact";

export interface TribeInfo {
  id: TribeId;
  name: string;
  titleVi: string;
  hex: string;
  descriptionVi?: string;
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
  isDemo?: boolean;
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
  authUserId?: string;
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
  | "AUTH_ACCOUNT_DUPLICATE"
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
  email?: string;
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

export type JudgeClassification = "advance" | "consider" | "reject";

export interface JudgeEvaluation {
  id: string;
  submissionId: string;
  judgeId: string;
  scores: number[];
  classification: JudgeClassification;
  comment: string;
  updatedAt: string;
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

export interface JoinRequest {
  id: string;
  applicantAuthUserId?: string;
  teamId: string;
  teamName: string;
  competitionId: string;
  applicantName: string;
  applicantEmail?: string;
  universityId: string;
  university: string;
  rolePillar: RolePillar;
  roleTitle: string;
  skills: string[];
  tribe: TribeId;
  noteVi: string;
  status: "pending" | "accepted" | "rejected" | "revoked";
  createdAt: string;
}

export interface CompetitionSuggestion {
  id: string;
  input: string;
  submittedAt: string;
  status: "pending" | "reviewed";
}

export type ChatIntent = "looking-for-team" | "recruiting" | "general";

export interface CompetitionChatMessage {
  id: string;
  competitionId: string;
  senderName: string;
  senderInitials: string;
  university: string;
  rolePillar: RolePillar;
  intent: ChatIntent;
  teamId?: string;
  teamName?: string;
  lookingForPillars?: RolePillar[];
  content: string;
  createdAt: string;
}

export interface VerifiedPartnership {
  id: string;
  eventName: string;
  organizer: string;
  roleBadgeVi: string;
  dateLabel: string;
  summaryVi: string;
  proofUrl: string;
  imagePath?: string;
  competitionSlug?: string;
}

export type AiChatIntent =
  | "solo_find_team"
  | "leader_find_candidate"
  | "find_competition";

export interface AiRecommendedTeam {
  teamId: string;
  teamName: string;
  competitionId: string;
  competitionSlug: string;
  competitionTitle: string;
  competitionStatus: CompetitionStatus;
  competitionType: CompetitionType;
  leaderName: string;
  currentMembersCount: number;
  maxSize: number;
  currentBalance: number;
  projectedBalance: number;
  balanceDelta: number;
  matchScore: number;
  missingRoles: RolePillar[];
  reasonVi: string;
}

export interface AiRecommendedCandidate {
  id: string;
  name: string;
  initials: string;
  rolePillar: RolePillar;
  roleTitle: string;
  university: string;
  skills: string[];
  tribe: TribeId;
  bioVi: string;
  pastCompetitions: number;
  matchScore: number;
  reasonVi: string;
}

export interface AiRecommendedCompetition {
  id: string;
  slug: string;
  title: string;
  organizer: string;
  status: CompetitionStatus;
  hostMode: CompetitionHostMode;
  type: CompetitionType;
  deadline: string;
  prizePool: string;
  reasonVi: string;
}

export interface AiMatchResponse {
  replyVi: string;
  detectedProfile: {
    intent: AiChatIntent;
    rolePillars: RolePillar[];
    skills: string[];
    university?: string;
    competitionType?: CompetitionType;
    competitionId?: string;
    isHighSchool?: boolean;
  };
  recommendedTeams: AiRecommendedTeam[];
  recommendedCandidates: AiRecommendedCandidate[];
  recommendedCompetitions: AiRecommendedCompetition[];
  followUpSuggestions: string[];
}
