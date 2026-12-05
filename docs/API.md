# 🔌 API Reference

All routes accept and return JSON, validate inputs with Zod, and return `{ error }` with an HTTP error status on failure. Answers and aliases never leave the server except via `/api/daily/[n]/reveal` after a player finishes day `n`.

| Method | Path | Body / Query | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/daily` | — | `{ dailyNumber, prompts: [{ slot, id, text, category }] }` | `500` server error |
| `POST` | `/api/daily/start` | `{ playerId }` (UUID) | `{ alreadyPlayed: false, runId, dailyNumber, score, nextSlot, guesses }` or `{ alreadyPlayed: true, summary }` | `400` invalid JSON or UUID |
| `POST` | `/api/daily/submit` | `{ playerId, slot, guess, clientElapsedMs }` | `{ status: "scored", display, tierIndex, tierName, points, runScore, depthNm, zone, pickRatePct? }`, `{ status: "timeout", ... }`, or `{ status: "invalid" \| "ambiguous" }` | `400` out-of-order slot / bad body, `404` run not started, `409` duplicate slot / finished run, `429` rate limit (>30/min) |
| `POST` | `/api/daily/finish` | `{ playerId }` | `{ dailyNumber, score, depthNm, depthFormatted, zone, guesses, bestAnswer }` | `400` incomplete run / bad body, `404` run not found |
| `GET` | `/api/daily/[n]/reveal` | `?playerId=<uuid>` | `{ dailyNumber, prompts: [{ slot, promptId, promptText, totalPicks, topAnswers: [{ answerId, display, count, pickPct }] }] }` | `400` bad day or UUID, `403` run not finished, `404` future day |
| `GET` | `/api/unlimited/[n]` | — | `{ seed, prompts: [{ slot, id, text, category }] }` | `400` invalid seed |
| `POST` | `/api/unlimited/[n]/submit` | `{ playerId, slot, guess, clientElapsedMs, archive? }` | Same contract as `POST /api/daily/submit`; submitting `slot: 0` on a finished run starts a replay | `400` bad body/seed/slot, `409` duplicate slot / finished run, `429` rate limit |
| `GET` | `/api/archive` | — | `{ todayDailyNumber, archive: [{ dailyNumber, date }] }` | `500` server error |
| `GET` | `/api/archive/[n]` | — | `{ dailyNumber, date, mode: "unlimited", prompts }` | `400` invalid day, `404` future day |
| `GET` | `/api/packs` | — | `{ packs: [{ id, name, description, promptCount }] }` | `500` server error |
| `GET` | `/api/announcements/current` | — | `{ announcement: { id, message, startsAt, endsAt } \| null }` | `500` server error |
