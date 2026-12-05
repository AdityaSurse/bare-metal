import { execFileSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const TEST_DB_URL = "file:./test-api.db";
const TEST_DB_FILE = path.resolve(process.cwd(), "prisma/test-api.db");

function cleanupTestDbFiles(): void {
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    const file = `${TEST_DB_FILE}${suffix}`;
    if (existsSync(file)) {
      unlinkSync(file);
    }
  }
}

describe("Bare Metal API routes integration", () => {
  beforeAll(() => {
    cleanupTestDbFiles();
    process.env.DATABASE_URL = TEST_DB_URL;
    execFileSync(
      path.resolve(process.cwd(), "node_modules/.bin/prisma"),
      ["db", "push", "--skip-generate"],
      {
        env: { ...process.env, DATABASE_URL: TEST_DB_URL },
        stdio: "pipe",
      }
    );
  });

  beforeEach(async () => {
    const { getPrisma } = await import("@/lib/db");
    const { submitRateLimiter } = await import("@/lib/server/rate-limit");
    submitRateLimiter.reset();

    const db = getPrisma();
    await db.guess.deleteMany();
    await db.run.deleteMany();
    await db.player.deleteMany();
    await db.pickStat.deleteMany();
    await db.promptStat.deleteMany();
    await db.announcement.deleteMany();

    await db.announcement.create({
      data: {
        id: "teardown-001",
        message: "Teardown #001 is live. bzzt!",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        endsAt: new Date("2027-01-01T00:00:00.000Z"),
      },
    });
  });

  afterAll(async () => {
    const { getPrisma } = await import("@/lib/db");
    await getPrisma().$disconnect();
    cleanupTestDbFiles();
  });

  it("never exposes answers in GET /api/daily, /api/unlimited/[n], or /api/archive/[n]", async () => {
    const { GET: getDaily } = await import("@/app/api/daily/route");
    const { GET: getUnlimited } = await import("@/app/api/unlimited/[n]/route");
    const { GET: getArchiveDay } = await import("@/app/api/archive/[n]/route");

    const dailyRes = await getDaily();
    expect(dailyRes.status).toBe(200);
    const dailyJson = await dailyRes.json();
    expect(dailyJson.prompts).toHaveLength(7);
    for (const p of dailyJson.prompts) {
      expect(p).not.toHaveProperty("answers");
      expect(Object.keys(p).sort()).toEqual(["category", "id", "slot", "text"]);
    }

    const unlimitedRes = await getUnlimited(
      new Request("http://localhost/api/unlimited/77"),
      { params: Promise.resolve({ n: "77" }) }
    );
    expect(unlimitedRes.status).toBe(200);
    const unlimitedJson = await unlimitedRes.json();
    expect(unlimitedJson.prompts).toHaveLength(7);
    for (const p of unlimitedJson.prompts) {
      expect(p).not.toHaveProperty("answers");
    }

    const archiveRes = await getArchiveDay(
      new Request("http://localhost/api/archive/1"),
      { params: Promise.resolve({ n: "1" }) }
    );
    expect(archiveRes.status).toBe(200);
    const archiveJson = await archiveRes.json();
    expect(archiveJson.prompts).toHaveLength(7);
    for (const p of archiveJson.prompts) {
      expect(p).not.toHaveProperty("answers");
    }
  });

  it("runs a full 7-guess daily flow with retries, timeouts, pick stats, finish, and reveal", async () => {
    const { GET: getDaily } = await import("@/app/api/daily/route");
    const { POST: startDaily } = await import("@/app/api/daily/start/route");
    const { POST: submitDaily } = await import("@/app/api/daily/submit/route");
    const { POST: finishDaily } = await import("@/app/api/daily/finish/route");
    const { GET: getReveal } = await import("@/app/api/daily/[n]/reveal/route");
    const { getDailyPromptSet } = await import("@/lib/server/packs");
    const { getPrisma } = await import("@/lib/db");

    const playerId = "11111111-1111-4111-8111-111111111111";

    const dailyJson = await (await getDaily()).json();
    const dayNum: number = dailyJson.dailyNumber;
    const realPrompts = getDailyPromptSet(dayNum);

    // Reveal must reject before finishing
    const preRevealRes = await getReveal(
      new Request(
        `http://localhost/api/daily/${dayNum}/reveal?playerId=${playerId}`
      ),
      { params: Promise.resolve({ n: String(dayNum) }) }
    );
    expect(preRevealRes.status).toBe(403);

    // Start daily run
    const startRes = await startDaily(
      new Request("http://localhost/api/daily/start", {
        method: "POST",
        body: JSON.stringify({ playerId }),
      })
    );
    expect(startRes.status).toBe(200);
    const startJson = await startRes.json();
    expect(startJson.alreadyPlayed).toBe(false);
    expect(startJson.nextSlot).toBe(0);

    // Invalid guess on slot 0 does NOT save and lets player retry
    const invalidRes = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 0,
          guess: "definitely not a real answer xyzzy",
          clientElapsedMs: 2500,
        }),
      })
    );
    expect(invalidRes.status).toBe(200);
    expect(await invalidRes.json()).toEqual({ status: "invalid" });

    // Out-of-order slot 1 rejected before slot 0 is scored
    const outOfOrderRes = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 1,
          guess: realPrompts[1].answers[0].display,
          clientElapsedMs: 3000,
        }),
      })
    );
    expect(outOfOrderRes.status).toBe(400);

    // Score slot 0 validly
    const slot0Guess =
      realPrompts[0].answers[realPrompts[0].answers.length - 1];
    const score0Res = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 0,
          guess: slot0Guess.display,
          clientElapsedMs: 4200,
        }),
      })
    );
    expect(score0Res.status).toBe(200);
    const score0Json = await score0Res.json();
    expect(score0Json.status).toBe("scored");
    expect(score0Json.points).toBeGreaterThan(0);
    expect(score0Json.pickRatePct).toBeUndefined(); // totalPicks < 30

    // Duplicate slot 0 rejected
    const dupRes = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 0,
          guess: slot0Guess.display,
          clientElapsedMs: 5000,
        }),
      })
    );
    expect(dupRes.status).toBe(409);

    // Slot 1 timeout path (clientElapsedMs > 26000 stores 0 points and "timeout")
    const timeoutRes = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 1,
          guess: realPrompts[1].answers[0].display,
          clientElapsedMs: 26500,
        }),
      })
    );
    expect(timeoutRes.status).toBe(200);
    const timeoutJson = await timeoutRes.json();
    expect(timeoutJson.status).toBe("timeout");
    expect(timeoutJson.points).toBe(0);

    // Complete slots 2..6 (with slot 2 empty -> timeout, slots 3..6 valid)
    const emptyRes = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 2,
          guess: "   ",
          clientElapsedMs: 8000,
        }),
      })
    );
    expect((await emptyRes.json()).status).toBe("timeout");

    for (let slot = 3; slot < 7; slot++) {
      const answer = realPrompts[slot].answers[0];
      const res = await submitDaily(
        new Request("http://localhost/api/daily/submit", {
          method: "POST",
          body: JSON.stringify({
            playerId,
            slot,
            guess: answer.display,
            clientElapsedMs: 5000,
          }),
        })
      );
      expect(res.status).toBe(200);
      expect((await res.json()).status).toBe("scored");
    }

    // Verify PickStat & PromptStat incremented for slot 0
    const db = getPrisma();
    const pStat = await db.promptStat.findUnique({
      where: { promptId: realPrompts[0].id },
    });
    const aStat = await db.pickStat.findUnique({
      where: {
        promptId_answerId: {
          promptId: realPrompts[0].id,
          answerId: slot0Guess.id,
        },
      },
    });
    expect(pStat?.totalPicks).toBe(1);
    expect(aStat?.count).toBe(1);

    // Finish daily run
    const finishRes = await finishDaily(
      new Request("http://localhost/api/daily/finish", {
        method: "POST",
        body: JSON.stringify({ playerId }),
      })
    );
    expect(finishRes.status).toBe(200);
    const finishJson = await finishRes.json();
    expect(finishJson.guesses).toHaveLength(7);
    expect(finishJson.bestAnswer).not.toBeNull();

    // Calling startDaily again returns alreadyPlayed: true with summary
    const replayStartRes = await startDaily(
      new Request("http://localhost/api/daily/start", {
        method: "POST",
        body: JSON.stringify({ playerId }),
      })
    );
    const replayStartJson = await replayStartRes.json();
    expect(replayStartJson.alreadyPlayed).toBe(true);
    expect(replayStartJson.summary.score).toBe(finishJson.score);

    // Reveal now succeeds and includes top answer for slot 0
    const revealRes = await getReveal(
      new Request(
        `http://localhost/api/daily/${dayNum}/reveal?playerId=${playerId}`
      ),
      { params: Promise.resolve({ n: String(dayNum) }) }
    );
    expect(revealRes.status).toBe(200);
    const revealJson = await revealRes.json();
    expect(revealJson.prompts).toHaveLength(7);
    expect(revealJson.prompts[0].topAnswers[0].answerId).toBe(slot0Guess.id);
    expect(revealJson.prompts[0].topAnswers[0].pickPct).toBe(100);
  });

  it("includes pickRatePct once totalPicks >= 30 and enforces rate limit", async () => {
    const { POST: startDaily } = await import("@/app/api/daily/start/route");
    const { POST: submitDaily } = await import("@/app/api/daily/submit/route");
    const { GET: getDaily } = await import("@/app/api/daily/route");
    const { getDailyPromptSet } = await import("@/lib/server/packs");
    const { getPrisma } = await import("@/lib/db");

    const dailyJson = await (await getDaily()).json();
    const prompts = getDailyPromptSet(dailyJson.dailyNumber);
    const firstPrompt = prompts[0];
    const chosenAnswer = firstPrompt.answers[0];

    const db = getPrisma();
    await db.promptStat.create({
      data: { promptId: firstPrompt.id, totalPicks: 29 },
    });
    await db.pickStat.create({
      data: {
        promptId: firstPrompt.id,
        answerId: chosenAnswer.id,
        count: 14,
      },
    });

    const playerId = "22222222-2222-4222-8222-222222222222";
    await startDaily(
      new Request("http://localhost/api/daily/start", {
        method: "POST",
        body: JSON.stringify({ playerId }),
      })
    );

    const submitRes = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 0,
          guess: chosenAnswer.display,
          clientElapsedMs: 3000,
        }),
      })
    );
    const submitJson = await submitRes.json();
    expect(submitJson.status).toBe("scored");
    expect(submitJson.pickRatePct).toBe(50);

    // Exhaust remaining 29 rate-limit tokens for playerId
    for (let i = 0; i < 29; i++) {
      await submitDaily(
        new Request("http://localhost/api/daily/submit", {
          method: "POST",
          body: JSON.stringify({
            playerId,
            slot: 1,
            guess: "invalid guess to burn rate limit",
            clientElapsedMs: 3000,
          }),
        })
      );
    }

    const blockedRes = await submitDaily(
      new Request("http://localhost/api/daily/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 1,
          guess: "anything",
          clientElapsedMs: 3000,
        }),
      })
    );
    expect(blockedRes.status).toBe(429);
  });

  it("supports unlimited seed replay and metadata endpoints (/packs, /archive, /announcements/current)", async () => {
    const { POST: submitUnlimited } =
      await import("@/app/api/unlimited/[n]/submit/route");
    const { GET: getPacks } = await import("@/app/api/packs/route");
    const { GET: getArchive } = await import("@/app/api/archive/route");
    const { GET: getAnnouncement } =
      await import("@/app/api/announcements/current/route");
    const { getUnlimitedPromptSet } = await import("@/lib/server/packs");

    const playerId = "33333333-3333-4333-8333-333333333333";
    const prompts = getUnlimitedPromptSet(123);

    for (let slot = 0; slot < 7; slot++) {
      const res = await submitUnlimited(
        new Request("http://localhost/api/unlimited/123/submit", {
          method: "POST",
          body: JSON.stringify({
            playerId,
            slot,
            guess: prompts[slot].answers[0].display,
            clientElapsedMs: 2500,
          }),
        }),
        { params: Promise.resolve({ n: "123" }) }
      );
      expect(res.status).toBe(200);
      expect((await res.json()).status).toBe("scored");
    }

    // Replaying same seed from slot 0 resets and starts fresh
    const replayRes = await submitUnlimited(
      new Request("http://localhost/api/unlimited/123/submit", {
        method: "POST",
        body: JSON.stringify({
          playerId,
          slot: 0,
          guess: prompts[0].answers[1].display,
          clientElapsedMs: 2500,
        }),
      }),
      { params: Promise.resolve({ n: "123" }) }
    );
    expect(replayRes.status).toBe(200);
    expect((await replayRes.json()).status).toBe("scored");

    const packsJson = await (await getPacks()).json();
    expect(packsJson.packs).toHaveLength(3);

    const archiveJson = await (await getArchive()).json();
    expect(archiveJson.todayDailyNumber).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(archiveJson.archive)).toBe(true);

    const annJson = await (await getAnnouncement()).json();
    expect(annJson.announcement?.message).toBe("Teardown #001 is live. bzzt!");
  });
});
