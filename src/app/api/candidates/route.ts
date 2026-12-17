import { NextRequest, NextResponse } from "next/server";
import {
  isDisposableEmail,
  isValidEmailSyntax,
  normalizeUniversityId,
} from "@/lib/anti-clone";
import { extractServerIp } from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbWrite } from "@/lib/server-db";
import {
  defaultTribeForPillar,
  makeInitials,
  ROLE_PILLAR_META,
} from "@/lib/smart-matching";
import { Candidate, RolePillar, TribeId } from "@/lib/types";
import { resolveParticipantIdentity } from "@/lib/participant-identity";

const VALID_PILLARS: RolePillar[] = ["tech", "design", "business", "product"];
const VALID_TRIBES: TribeId[] = ["ocea", "ferno", "jade", "aura"];

function normalizeSkills(
  rawSkills: string[] | string | undefined,
  fallback: string
): string[] {
  const list = Array.isArray(rawSkills)
    ? rawSkills
    : typeof rawSkills === "string"
      ? rawSkills.split(",")
      : [];
  const cleaned = list
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter((s) => s.length > 0)
    .slice(0, 6);
  return cleaned.length > 0 ? cleaned : [fallback];
}

function toCandidateSlug(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u00c0-\u1ef9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const rate = await checkRequestRateLimit("candidate-register", ip, 15, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Đăng ký hồ sơ hiện chưa sẵn sàng. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  let body: {
    name?: string;
    email?: string;
    university?: string;
    rolePillar?: RolePillar;
    roleTitle?: string;
    skills?: string[] | string;
    tribe?: TribeId;
    bioVi?: string;
    pastCompetitions?: number;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim();
  if (!name || !email) {
    return NextResponse.json(
      { error: "Vui lòng nhập đầy đủ họ tên và email liên hệ." },
      { status: 400 }
    );
  }
  if (!isValidEmailSyntax(email)) {
    return NextResponse.json(
      { error: "Email không đúng định dạng." },
      { status: 400 }
    );
  }
  if (isDisposableEmail(email)) {
    return NextResponse.json(
      { error: "Vui lòng dùng email thật thay vì email dùng một lần." },
      { status: 400 }
    );
  }

  const identityResult = await resolveParticipantIdentity(email);
  if (identityResult.required && !identityResult.identity) {
    return NextResponse.json(
      { error: identityResult.error },
      { status: identityResult.status }
    );
  }
  const authUserId = identityResult.identity?.userId;

  const university =
    (body.university ?? "").trim() || "Trường đại học / đơn vị khác";
  const rolePillar: RolePillar =
    body.rolePillar && VALID_PILLARS.includes(body.rolePillar)
      ? body.rolePillar
      : "tech";
  const tribe: TribeId =
    body.tribe && VALID_TRIBES.includes(body.tribe)
      ? body.tribe
      : defaultTribeForPillar(rolePillar);
  const roleTitle =
    (body.roleTitle ?? "").trim() || ROLE_PILLAR_META[rolePillar].labelVi;
  const skills = normalizeSkills(
    body.skills,
    ROLE_PILLAR_META[rolePillar].short
  );
  const rawBio = (body.bioVi ?? "").trim().slice(0, 220);
  const bioVi =
    rawBio || "Sẵn sàng ghép đội và đóng góp hết mình cho mùa thi sắp tới.";
  const rawPast = Number(body.pastCompetitions ?? 0);
  const pastCompetitions = Number.isFinite(rawPast)
    ? Math.max(0, Math.min(50, Math.round(rawPast)))
    : 0;

  const outcome = await withDbWrite((db) => {
    const slug = toCandidateSlug(name);
    const normalizedName = name.toLowerCase();
    const universityId = normalizeUniversityId(university);
    const initials = makeInitials(name);

    const existing = db.candidates.find((candidate) =>
      authUserId
        ? db.candidateAuthUserIds[candidate.id] === authUserId
        : candidate.name.trim().toLowerCase() === normalizedName ||
          (slug.length > 0 && candidate.id === `cand-${slug}`)
    );

    if (existing) {
      // Zero-PII: email is validated only and NEVER stored on the public Candidate record
      existing.name = name;
      existing.initials = initials;
      existing.universityId = universityId;
      existing.university = university;
      existing.rolePillar = rolePillar;
      existing.roleTitle = roleTitle;
      existing.skills = skills;
      existing.tribe = tribe;
      existing.bioVi = bioVi;
      existing.pastCompetitions = pastCompetitions;
      if (authUserId) {
        db.candidateAuthUserIds[existing.id] = authUserId;
      }
      return { candidate: existing, candidates: db.candidates };
    }

    const created: Candidate = {
      id: `cand-${db.nextCandidateSeq++}`,
      name,
      initials,
      universityId,
      university,
      rolePillar,
      roleTitle,
      skills,
      tribe,
      bioVi,
      pastCompetitions,
    };
    db.candidates.unshift(created);
    if (authUserId) {
      db.candidateAuthUserIds[created.id] = authUserId;
    }
    return { candidate: created, candidates: db.candidates };
  });

  return NextResponse.json({
    candidate: outcome.candidate,
    candidates: outcome.candidates,
  });
}
