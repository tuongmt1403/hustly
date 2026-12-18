import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateIpRegistration,
  isDisposableEmail,
  isValidEmailSyntax,
  normalizeCanonicalEmail,
  type IpRegistrationInput,
} from "./lib/anti-clone";
import {
  assignJudgesForSubmission,
  hasConflictOfInterest,
  rebalanceAllSubmissions,
} from "./lib/judge-balancer";
import { analyzeMembers, rankCandidatesForTeam } from "./lib/smart-matching";
import {
  isJudgeClassification,
  isJudgeScoreList,
  isSubmissionAssignedToJudge,
} from "./lib/judging";
import {
  buildFullStateCollectionSnapshots,
  computeBackupChecksum,
  computeStateCollectionDiff,
  FIRESTORE_COLLECTIONS,
  type ServerDatabase,
  verifyBackupEnvelope,
} from "./lib/firestore-schema";
import { areDemoToolsEnabled } from "./lib/demo-tools";
import { isParticipantTeamLeader } from "./lib/team-authorization";
import {
  isCompetitionDeadlinePassed,
  parseCompetitionDeadline,
} from "./lib/competition-deadline";
import { DEMO_COMPETITIONS, getCompetitionBySlug } from "./lib/mock-data";
import type {
  Candidate,
  IpSessionRecord,
  Judge,
  Team,
  TrackSubmission,
} from "./lib/types";

test("competition deadlines use the Vietnam end-of-day boundary", () => {
  const deadline = parseCompetitionDeadline("19/12/2026");
  assert.equal(deadline, Date.parse("2026-12-19T16:59:59.999Z"));
  assert.equal(
    isCompetitionDeadlinePassed(
      { deadline: "19/12/2026" },
      Date.parse("2026-12-19T16:59:59.999Z")
    ),
    false
  );
  assert.equal(
    isCompetitionDeadlinePassed(
      { deadline: "19/12/2026" },
      Date.parse("2026-12-19T17:00:00.000Z")
    ),
    true
  );
  assert.equal(parseCompetitionDeadline("31/02/2026"), null);
});

const REGISTRATION_INPUT: IpRegistrationInput = {
  fullName: "Test User",
  email: "new.person@example.com",
  ipAddress: "203.0.113.8",
  networkLabel: "Test network",
  deviceId: "device-new",
  deviceLabel: "Test browser",
  competitionId: "hack-2027",
  competitionTitle: "Test Hackathon",
  targetTeamId: "team-new",
  targetTeamName: "New Team",
  alertId: "alert-test",
  timestampIso: "2026-12-18T00:00:00.000Z",
};

test("demo competitions are clearly marked, complete, and lookupable", () => {
  assert.equal(DEMO_COMPETITIONS.length, 3);
  assert.equal(new Set(DEMO_COMPETITIONS.map((competition) => competition.slug)).size, 3);
  for (const competition of DEMO_COMPETITIONS) {
    assert.equal(competition.isDemo, true);
    assert.equal(competition.hostMode, "hosted");
    assert.ok(competition.summaryVi.length > 40);
    assert.ok(competition.tracks && competition.tracks.length > 0);
    assert.equal(competition.participantsCount, 0);
    assert.equal(getCompetitionBySlug(competition.slug)?.id, competition.id);
  }
});

test("judge evaluations validate rubric scores and honor assignment scope", () => {
  assert.equal(isJudgeClassification("advance"), true);
  assert.equal(isJudgeClassification("unassigned"), false);
  assert.equal(isJudgeScoreList([1, 5, 10], 3), true);
  assert.equal(isJudgeScoreList([0, 5, 10], 3), false);
  assert.equal(isJudgeScoreList([1, 5], 3), false);
  assert.equal(isJudgeScoreList([1, 2.5, 10], 3), false);
  assert.equal(isSubmissionAssignedToJudge(["judge-1", "judge-2"], "judge-1"), true);
  assert.equal(isSubmissionAssignedToJudge(["judge-1", "judge-2"], "judge-3"), false);
});

function priorRegistration(
  overrides: Partial<IpSessionRecord> = {}
): IpSessionRecord {
  return {
    id: "session-prior",
    fullName: "Existing User",
    rawEmail: "person@gmail.com",
    canonicalEmail: "person@gmail.com",
    ipAddress: "203.0.113.8",
    networkLabel: "Test network",
    deviceId: "device-prior",
    deviceLabel: "Existing browser",
    universityId: "hust",
    university: "HUST",
    activeTeamByCompetition: {
      "hack-2027": { teamId: "team-prior", teamName: "Prior Team" },
    },
    registeredAt: "2026-12-17T00:00:00.000Z",
    ...overrides,
  };
}

test("email validation, canonical aliases, and disposable domains", () => {
  assert.equal(isValidEmailSyntax("student@example.edu.vn"), true);
  assert.equal(isValidEmailSyntax("invalid@@example.com"), false);
  assert.equal(
    normalizeCanonicalEmail("First.Last+hack@googlemail.com"),
    "firstlast@gmail.com"
  );
  assert.equal(isDisposableEmail("person@tempmail.com"), true);
  assert.equal(isDisposableEmail("person@mail.tempmail.com"), true);
  assert.equal(isDisposableEmail("person@university.edu.vn"), false);
});

test("registration blocks a repeated canonical email even with a different device", () => {
  const result = evaluateIpRegistration(
    { ...REGISTRATION_INPUT, email: "per.son+second@gmail.com", deviceId: "new-device" },
    [priorRegistration()]
  );
  assert.equal(result.decision, "BLOCKED");
  assert.equal(result.signalCode, "CANONICAL_EMAIL_DUPLICATE");
});

test("registration blocks a verified account from joining a second team", () => {
  const result = evaluateIpRegistration(
    { ...REGISTRATION_INPUT, authUserId: "verified-user-1" },
    [priorRegistration({ authUserId: "verified-user-1" })]
  );
  assert.equal(result.decision, "BLOCKED");
  assert.equal(result.signalCode, "AUTH_ACCOUNT_DUPLICATE");

  const otherCompetition = evaluateIpRegistration(
    {
      ...REGISTRATION_INPUT,
      authUserId: "verified-user-1",
      competitionId: "another-competition",
    },
    [priorRegistration({ authUserId: "verified-user-1" })]
  );
  assert.equal(otherCompetition.decision, "ALLOWED");
});

test("registration blocks the same IP and device but reviews shared Wi-Fi", () => {
  const sameDevice = evaluateIpRegistration(
    { ...REGISTRATION_INPUT, deviceId: "device-prior" },
    [priorRegistration()]
  );
  assert.equal(sameDevice.decision, "BLOCKED");
  assert.equal(sameDevice.signalCode, "SAME_IP_AND_DEVICE");

  const sharedWifi = evaluateIpRegistration(
    { ...REGISTRATION_INPUT, deviceId: "different-device" },
    [priorRegistration()]
  );
  assert.equal(sharedWifi.decision, "SHARED_WIFI_REVIEW");
  assert.equal(sharedWifi.generatedAlert?.status, "PENDING");
});

test("registration permits a revoked prior session and rejects disposable email", () => {
  const revoked = evaluateIpRegistration(
    REGISTRATION_INPUT,
    [priorRegistration({ revoked: true })]
  );
  assert.equal(revoked.decision, "ALLOWED");

  const disposable = evaluateIpRegistration(
    { ...REGISTRATION_INPUT, email: "person@tempmail.com" },
    []
  );
  assert.equal(disposable.decision, "BLOCKED");
  assert.equal(disposable.signalCode, "DISPOSABLE_EMAIL_DOMAIN");
});

function judge(id: string, universityId: string, maxCapacity = 3): Judge {
  return {
    id,
    name: id.toUpperCase(),
    initials: id.slice(0, 2).toUpperCase(),
    title: "Judge",
    organization: "Test Org",
    affiliationUniversityId: universityId,
    affiliationUniversity: universityId,
    tracks: ["ai-tech"],
    mentoredTeamIds: [],
    maxCapacity,
  };
}

function submission(assignedJudgeIds: string[]): TrackSubmission {
  return {
    id: "submission-prior",
    competitionId: "hack-2027",
    teamId: "team-prior",
    teamName: "Prior Team",
    universityId: "neu",
    university: "NEU",
    memberUniversityIds: ["neu"],
    trackId: "ai-tech",
    projectTitle: "Prior Project",
    tagline: "Test",
    pitchDeckUrl: "https://example.com/deck",
    demoUrl: "https://example.com/demo",
    submittedAt: "2026-12-17T00:00:00.000Z",
    assignedJudgeIds,
    coiAvoidedNames: [],
    assignmentNoteVi: "",
  };
}

test("judge assignment avoids mentor/university conflicts and enforces capacity", () => {
  const mentors = judge("mentor", "other");
  mentors.mentoredTeamIds = ["team-new"];
  const schoolConflict = judge("same-school", "neu");
  const fullJudge = judge("full", "other", 1);
  const availableJudge = judge("available", "other", 2);

  assert.equal(
    hasConflictOfInterest(schoolConflict, "team-new", "HUST", ["NEU"])
      .hasCoi,
    true
  );
  const result = assignJudgesForSubmission(
    {
      teamId: "team-new",
      university: "HUST",
      memberUniversityIds: ["NEU"],
      trackId: "ai-tech",
    },
    [mentors, schoolConflict, fullJudge, availableJudge],
    [submission(["full"])],
    2
  );

  assert.deepEqual(result.assignedJudgeIds, ["available"]);
  assert.equal(result.coiAvoidedNames.length, 2);
  assert.equal(result.capacitySkippedNames.length, 1);
});

test("scoped judge rebalance ignores load from other competitions", () => {
  const judges = [judge("judge-1", "other", 1), judge("judge-2", "other", 1)];
  const otherCompetition = submission(["judge-1", "judge-2"]);
  otherCompetition.competitionId = "other-competition";
  const targetCompetition = {
    ...submission([]),
    id: "submission-target",
    teamId: "team-target",
    teamName: "Target Team",
    submittedAt: "2026-12-18T00:00:00.000Z",
  };

  const result = rebalanceAllSubmissions(
    [otherCompetition, targetCompetition],
    judges,
    { competitionId: "hack-2027" }
  );

  assert.deepEqual(result[0].assignedJudgeIds, ["judge-1", "judge-2"]);
  assert.deepEqual(result[1].assignedJudgeIds, ["judge-1", "judge-2"]);
});

test("smart matching prioritizes filling a critical role gap", () => {
  const team: Team = {
    id: "team-gap",
    name: "Gap Team",
    competitionId: "hack-2027",
    competitionType: "hackathon",
    maxSize: 5,
    members: [
      {
        id: "member-tech",
        name: "Tech Member",
        initials: "TM",
        universityId: "hust",
        university: "HUST",
        rolePillar: "tech",
        roleTitle: "Tech",
        skills: ["TypeScript"],
        tribe: "ferno",
      },
    ],
  };
  const candidate = (
    id: string,
    rolePillar: Candidate["rolePillar"]
  ): Candidate => ({
    id,
    name: id,
    initials: id.slice(0, 2).toUpperCase(),
    universityId: "neu",
    university: "NEU",
    rolePillar,
    roleTitle: rolePillar,
    skills: [rolePillar],
    tribe: rolePillar === "design" ? "jade" : "aura",
    bioVi: "",
    pastCompetitions: 0,
  });
  const candidates = [
    candidate("tech-extra", "tech"),
    candidate("design-gap", "design"),
  ];

  const gaps = analyzeMembers(team.members, "hackathon");
  const otherCompetitionTeam: Team = {
    ...team,
    id: "team-other-competition",
    competitionId: "another-competition",
    members: [
      {
        ...team.members[0],
        id: "design-gap",
        rolePillar: "design",
      },
    ],
  };
  const ranked = rankCandidatesForTeam(
    team,
    candidates,
    "hackathon",
    [team, otherCompetitionTeam]
  );

  assert.ok(gaps.criticalGaps.includes("design"));
  assert.equal(ranked[0].candidate.id, "design-gap");
  assert.equal(ranked[0].fillsCriticalGap, true);
  assert.equal(ranked[0].alreadyInOtherTeamName, undefined);
});

test("participant tokens reject tampering and accept an intact session", async () => {
  process.env.SESSION_SECRET = "test-secret-with-more-than-32-bytes-for-auth";
  const auth = await import("./lib/server-auth");
  const session = {
    email: "participant@example.com",
    userId: "verified-user-1",
    fullName: "Test Participant",
    teamId: "team-1",
    teamName: "Test Team",
    competitionId: "hack-2027",
  };
  const token = auth.createParticipantToken(session);
  assert.deepEqual(auth.verifyParticipantToken(token), session);
  assert.equal(auth.verifyParticipantToken(`${token}tampered`), null);
  assert.equal("userId" in auth.toPublicParticipantSession(session), false);
});

function createEmptyTestDb(): ServerDatabase {
  return {
    version: 1,
    nextAlertSeq: 1,
    nextSessionSeq: 1,
    nextSubmissionSeq: 1,
    nextJoinRequestSeq: 1,
    nextSuggestionSeq: 1,
    nextCandidateSeq: 1,
    nextChatSeq: 1,
    ipRecords: [],
    cloneAlerts: [],
    teams: [],
    candidates: [],
    candidateAuthUserIds: {},
    judges: [],
    submissions: [],
    evaluations: [],
    joinRequests: [],
    suggestions: [],
    chatMessages: [],
  };
}

test("demo tools default off in production and remain opt-in there", () => {
  assert.equal(areDemoToolsEnabled("production", undefined), false);
  assert.equal(areDemoToolsEnabled("production", "true"), false);
  assert.equal(areDemoToolsEnabled("development", undefined), true);
  assert.equal(areDemoToolsEnabled("development", "false"), false);
});

test("team management requires the authenticated participant to be its leader", () => {
  const db = createEmptyTestDb();
  db.teams.push({
    id: "team-1",
    name: "Team One",
    competitionId: "hack-2027",
    competitionType: "hackathon",
    maxSize: 5,
    members: [
      {
        id: "M-SES-01",
        name: "Leader",
        initials: "LE",
        universityId: "hust",
        university: "HUST",
        rolePillar: "tech",
        roleTitle: "Engineer",
        skills: ["TypeScript"],
        tribe: "ferno",
        isLeader: true,
      },
      {
        id: "M-JR-01",
        name: "Member",
        initials: "ME",
        universityId: "neu",
        university: "NEU",
        rolePillar: "design",
        roleTitle: "Designer",
        skills: ["Figma"],
        tribe: "jade",
      },
    ],
  });
  db.ipRecords.push({
    id: "SES-01",
    authUserId: "leader-uid",
    fullName: "Leader",
    rawEmail: "leader@example.com",
    canonicalEmail: "leader@example.com",
    ipAddress: "203.0.113.1",
    networkLabel: "Test network",
    deviceId: "leader-device",
    deviceLabel: "Test browser",
    universityId: "hust",
    university: "HUST",
    activeTeamByCompetition: {
      "hack-2027": { teamId: "team-1", teamName: "Team One" },
    },
    registeredAt: "2026-12-18T00:00:00.000Z",
    revoked: false,
  });

  const leaderSession = {
    userId: "leader-uid",
    email: "leader@example.com",
    fullName: "Leader",
    teamId: "team-1",
    teamName: "Team One",
    competitionId: "hack-2027",
  };
  const memberSession = {
    ...leaderSession,
    userId: "member-uid",
    email: "member@example.com",
    fullName: "Member",
  };
  assert.equal(isParticipantTeamLeader(db, leaderSession), true);
  assert.equal(isParticipantTeamLeader(db, memberSession), false);
  assert.equal(
    isParticipantTeamLeader(db, leaderSession, "different-team"),
    false
  );
});

test("multi-collection diff emits only modified/deleted docs and preserves candidate auth links", () => {
  const before = createEmptyTestDb();
  before.candidates.push(
    {
      id: "cand-1",
      name: "Nguyen A",
      initials: "NA",
      universityId: "hust",
      university: "HUST",
      rolePillar: "tech",
      roleTitle: "Backend",
      skills: ["Node.js"],
      tribe: "ferno",
      bioVi: "Builder",
      pastCompetitions: 2,
    },
    {
      id: "cand-2",
      name: "Tran B",
      initials: "TB",
      universityId: "neu",
      university: "NEU",
      rolePillar: "business",
      roleTitle: "Strategy",
      skills: ["GTM"],
      tribe: "ocea",
      bioVi: "Lead",
      pastCompetitions: 1,
    }
  );
  before.candidateAuthUserIds["cand-1"] = "uid-1";

  const after = structuredClone(before);
  after.nextChatSeq = 2;
  after.chatMessages.push({
    id: "MSG-01",
    competitionId: "hack-2027",
    senderName: "Nguyen A",
    senderInitials: "NA",
    university: "HUST",
    rolePillar: "tech",
    intent: "looking-for-team",
    content: "Tim doi thi Hackathon",
    createdAt: "2026-12-18T00:00:00.000Z",
  });
  after.candidates = after.candidates.filter((c) => c.id !== "cand-2");

  const diff = computeStateCollectionDiff(before, after);
  assert.equal(diff.metaChanged, true);

  const chatChange = diff.collectionChanges.find(
    (c) => c.collection === FIRESTORE_COLLECTIONS.chatMessages
  );
  assert.equal(chatChange?.upserts.length, 1);
  assert.equal(chatChange?.upserts[0]?.docId, "MSG-01");
  assert.equal(chatChange?.deletes.length, 0);

  const candChange = diff.collectionChanges.find(
    (c) => c.collection === FIRESTORE_COLLECTIONS.candidates
  );
  assert.deepEqual(candChange?.deletes, ["cand-2"]);
  assert.equal(candChange?.upserts.length, 0);

  // Verify candidate _authUserId round-trip in full snapshot
  const snapshot = buildFullStateCollectionSnapshots(after);
  const candCol = snapshot.collections.find(
    (c) => c.collection === FIRESTORE_COLLECTIONS.candidates
  );
  assert.equal(candCol?.docs[0]?.data._authUserId, "uid-1");
});

test("multi-collection layout scales cleanly past 1.2 MiB without oversized single documents", () => {
  const bigDb = createEmptyTestDb();
  for (let i = 1; i <= 600; i += 1) {
    bigDb.teams.push({
      id: `team-${i}`,
      name: `Team Scale ${i}`,
      competitionId: "hack-2027",
      competitionType: "hackathon",
      maxSize: 5,
      members: [
        {
          id: `M-${i}-1`,
          name: `Member ${i} A`,
          initials: "MA",
          universityId: "hust",
          university: "ĐH Bách khoa Hà Nội (HUST)",
          rolePillar: "tech",
          roleTitle: "Fullstack Engineer",
          skills: ["Next.js", "TypeScript", "Cloud Firestore"],
          tribe: "ferno",
          isLeader: true,
        },
        {
          id: `M-${i}-2`,
          name: `Member ${i} B`,
          initials: "MB",
          universityId: "fpt",
          university: "ĐH FPT Hà Nội",
          rolePillar: "design",
          roleTitle: "UI/UX Designer",
          skills: ["Figma", "Pitch Deck"],
          tribe: "jade",
        },
      ],
    });
  }
  for (let i = 1; i <= 1800; i += 1) {
    bigDb.chatMessages.push({
      id: `MSG-${i}`,
      competitionId: "hack-2027",
      senderName: `Student ${i}`,
      senderInitials: "ST",
      university: "ĐH Kinh tế Quốc dân (NEU)",
      rolePillar: "business",
      intent: "looking-for-team",
      content: `Mình đi một mình tìm đội Hackathon mùa mới (${i}), mạnh GTM và thuyết trình.`,
      createdAt: "2026-12-18T00:00:00.000Z",
    });
  }
  for (let i = 1; i <= 300; i += 1) {
    bigDb.submissions.push({
      id: `SUB-${i}`,
      competitionId: "hack-2027",
      teamId: `team-${i}`,
      teamName: `Team Scale ${i}`,
      universityId: "hust",
      university: "ĐH Bách khoa Hà Nội (HUST)",
      memberUniversityIds: ["hust", "fpt"],
      trackId: "ai-tech",
      projectTitle: `Project ${i}`,
      tagline: "Giải pháp ghép đội và chấm bài tự động",
      pitchDeckUrl: `https://example.com/deck/${i}`,
      demoUrl: `https://example.com/demo/${i}`,
      submittedAt: "2026-12-18T00:00:00.000Z",
      assignedJudgeIds: ["J-02", "J-03"],
      coiAvoidedNames: ["Judge COI"],
      assignmentNoteVi: "Chia 2 GK",
    });
    bigDb.evaluations.push(
      {
        id: `SUB-${i}:J-02`,
        submissionId: `SUB-${i}`,
        judgeId: "J-02",
        scores: [8, 9, 8, 9],
        classification: "advance",
        comment: "Rất tốt",
        updatedAt: "2026-12-18T00:00:00.000Z",
      },
      {
        id: `SUB-${i}:J-03`,
        submissionId: `SUB-${i}`,
        judgeId: "J-03",
        scores: [9, 8, 8, 9],
        classification: "advance",
        comment: "Demo chạy mượt",
        updatedAt: "2026-12-18T00:00:00.000Z",
      }
    );
  }

  const snapshot = buildFullStateCollectionSnapshots(bigDb);
  let totalBytes = 0;
  let maxDocBytes = 0;
  for (const col of snapshot.collections) {
    for (const doc of col.docs) {
      const size = Buffer.byteLength(JSON.stringify(doc.data), "utf8");
      totalBytes += size;
      if (size > maxDocBytes) maxDocBytes = size;
    }
  }
  assert.ok(totalBytes > 1_200_000, `Expected >1.2 MiB combined, got ${totalBytes}`);
  assert.ok(maxDocBytes < 10_240, `Expected single doc <10 KiB, got ${maxDocBytes}`);
});

test("backup checksum verification accepts intact envelopes and rejects tampering", () => {
  const collections: Record<string, Record<string, unknown>> = {
    hustly_meta: {
      counters: { schemaVersion: 2, nextChatSeq: 5 },
    },
    hustly_teams: {
      "team-1": { id: "team-1", name: "OrbitZero" },
    },
  };
  const checksum = computeBackupChecksum(collections);
  const envelope = {
    schemaVersion: 2,
    createdAt: "2026-12-18T00:00:00.000Z",
    counts: { hustly_meta: 1, hustly_teams: 1 },
    collections,
    checksum,
  };

  assert.equal(verifyBackupEnvelope(envelope).valid, true);

  const tampered = structuredClone(envelope);
  (tampered.collections.hustly_teams["team-1"] as Record<string, unknown>).name =
    "Tampered";
  assert.equal(verifyBackupEnvelope(tampered).valid, false);
});
