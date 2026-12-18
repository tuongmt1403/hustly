import crypto from "node:crypto";
import { performance } from "node:perf_hooks";

const targetUrl = (process.env.TARGET_URL ?? "").trim().replace(/\/$/, "");
const concurrency = Math.max(1, Number(process.env.CONCURRENCY ?? 25));
const iterations = Math.max(1, Number(process.env.ITERATIONS ?? 4));

function percentile(sortedValues, pct) {
  if (sortedValues.length === 0) return 0;
  const idx = Math.min(
    sortedValues.length - 1,
    Math.floor((pct / 100) * sortedValues.length)
  );
  return sortedValues[idx];
}

async function runHttpBurstTest(baseUrl) {
  const endpoints = [
    `${baseUrl}/api/teams`,
    `${baseUrl}/api/competitions/hack-at-hustly-2026/chat`,
  ];

  console.log(
    `Running HTTP concurrency burst against ${baseUrl} (concurrency=${concurrency}, iterations=${iterations})...`
  );

  for (const url of endpoints) {
    const latencies = [];
    let okCount = 0;
    let errCount = 0;

    for (let round = 0; round < iterations; round += 1) {
      const results = await Promise.all(
        Array.from({ length: concurrency }, async () => {
          const started = performance.now();
          try {
            const res = await fetch(url, { cache: "no-store" });
            const elapsed = performance.now() - started;
            latencies.push(elapsed);
            if (res.ok) okCount += 1;
            else errCount += 1;
          } catch {
            latencies.push(performance.now() - started);
            errCount += 1;
          }
        })
      );
      void results;
    }

    latencies.sort((a, b) => a - b);
    const total = okCount + errCount;
    console.log(
      `[HTTP] ${url} -> ${okCount}/${total} OK (err=${errCount}) | p50=${percentile(
        latencies,
        50
      ).toFixed(1)}ms | p95=${percentile(latencies, 95).toFixed(1)}ms | max=${(
        latencies[latencies.length - 1] ?? 0
      ).toFixed(1)}ms`
    );
    if (errCount > 0) {
      process.exitCode = 1;
    }
  }
}

function runSyntheticScaleBenchmark() {
  const teamCount = 600;
  const chatCount = 1500;
  const submissionCount = 300;
  const evaluationCount = 600;

  const docs = [];
  for (let i = 1; i <= teamCount; i += 1) {
    docs.push({
      col: "hustly_teams",
      id: `team-scale-${i}`,
      data: {
        id: `team-scale-${i}`,
        name: `ScaleTeam ${i}`,
        competitionId: "hack-at-hustly-2026",
        competitionType: "hackathon",
        maxSize: 5,
        members: [
          {
            id: `M-${i}-1`,
            name: `Thành viên ${i}`,
            initials: "TV",
            universityId: "hust",
            university: "ĐH Bách khoa Hà Nội (HUST)",
            rolePillar: "tech",
            roleTitle: "Fullstack Engineer",
            skills: ["Next.js", "TypeScript", "Firestore"],
            tribe: "ferno",
            isLeader: true,
          },
          {
            id: `M-${i}-2`,
            name: `Thiết kế ${i}`,
            initials: "TK",
            universityId: "fpt",
            university: "ĐH FPT Hà Nội",
            rolePillar: "design",
            roleTitle: "UI/UX Designer",
            skills: ["Figma", "Deck"],
            tribe: "jade",
          },
        ],
      },
    });
  }

  for (let i = 1; i <= chatCount; i += 1) {
    docs.push({
      col: "hustly_chat_messages",
      id: `MSG-${i}`,
      data: {
        id: `MSG-${i}`,
        competitionId: "hack-at-hustly-2026",
        senderName: `Thí sinh ${i}`,
        senderInitials: "TS",
        university: "ĐH Bách khoa Hà Nội (HUST)",
        rolePillar: "tech",
        intent: "looking-for-team",
        content: `Mình đi một mình làm backend Next.js & Firestore, muốn tìm đội tham gia HACK@HUSTLY (#${i}).`,
        createdAt: new Date(1797500000000 + i * 1000).toISOString(),
      },
    });
  }

  for (let i = 1; i <= submissionCount; i += 1) {
    docs.push({
      col: "hustly_submissions",
      id: `SUB-${i}`,
      data: {
        id: `SUB-${i}`,
        competitionId: "hack-at-hustly-2026",
        teamId: `team-scale-${i}`,
        teamName: `ScaleTeam ${i}`,
        universityId: "hust",
        university: "ĐH Bách khoa Hà Nội (HUST)",
        memberUniversityIds: ["hust", "fpt"],
        trackId: "ai-tech",
        projectTitle: `Hustly Project Scale ${i}`,
        tagline: "Giải pháp thực chiến ghép đội và vận hành hackathon.",
        pitchDeckUrl: `https://example.com/deck/${i}`,
        demoUrl: `https://example.com/demo/${i}`,
        submittedAt: new Date(1797600000000 + i * 1000).toISOString(),
        assignedJudgeIds: ["J-02", "J-03"],
        coiAvoidedNames: ["Nguyễn Hoàng Nam · cùng trường HUST"],
        assignmentNoteVi: "Tự động chia cho 2 giám khảo cùng Track.",
      },
    });
  }

  for (let i = 1; i <= evaluationCount; i += 1) {
    docs.push({
      col: "hustly_evaluations",
      id: `SUB-${Math.ceil(i / 2)}:J-0${(i % 2) + 2}`,
      data: {
        id: `SUB-${Math.ceil(i / 2)}:J-0${(i % 2) + 2}`,
        submissionId: `SUB-${Math.ceil(i / 2)}`,
        judgeId: `J-0${(i % 2) + 2}`,
        scores: [8, 9, 8, 9],
        classification: "advance",
        comment: "Sản phẩm hoàn thiện tốt và giải quyết đúng bài toán thực tế.",
        updatedAt: new Date(1797700000000 + i * 1000).toISOString(),
      },
    });
  }

  const started = performance.now();
  let totalBytes = 0;
  let maxDocBytes = 0;
  const hasher = crypto.createHash("sha256");

  for (const item of docs) {
    const json = JSON.stringify(item.data);
    const bytes = Buffer.byteLength(json, "utf8");
    totalBytes += bytes;
    if (bytes > maxDocBytes) maxDocBytes = bytes;
    hasher.update(json);
  }
  const digest = hasher.digest("hex");
  const elapsed = performance.now() - started;

  console.log(
    `[SYNTHETIC V2 BENCHMARK] docs=${docs.length} | combinedBytes=${totalBytes} (${(
      totalBytes /
      (1024 * 1024)
    ).toFixed(2)} MiB > 1 MiB single-doc limit) | maxSingleDocBytes=${maxDocBytes} (< 1 MiB!) | time=${elapsed.toFixed(
      1
    )}ms | digest=${digest.slice(0, 12)}`
  );

  if (totalBytes <= 1_048_576 || maxDocBytes >= 16_384) {
    throw new Error("Synthetic multi-collection scale threshold check failed.");
  }
}

runSyntheticScaleBenchmark();
if (targetUrl) {
  await runHttpBurstTest(targetUrl);
}
