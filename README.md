<p align="center">
  <img src="docs/assets/title-screen.svg" width="100%" alt="Bare Metal title screen" />
  <br />
  <b>rarer answers sink deeper</b>
</p>

<p align="center">
  <a href="https://github.com/AdityaSurse/bare-metal/actions/workflows/ci.yml"><img src="https://github.com/AdityaSurse/bare-metal/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Next.js_15-5ee7ff?style=for-the-badge&logo=nextdotjs&logoColor=5ee7ff&labelColor=050a14" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/TypeScript-9b7bff?style=for-the-badge&logo=typescript&logoColor=9b7bff&labelColor=050a14" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_v4-3ddc84?style=for-the-badge&logo=tailwindcss&logoColor=3ddc84&labelColor=050a14" alt="Tailwind v4" />
  <img src="https://img.shields.io/badge/Prisma-ffb347?style=for-the-badge&logo=prisma&logoColor=ffb347&labelColor=050a14" alt="Prisma" />
  <img src="https://img.shields.io/badge/Vercel-ff5c8a?style=for-the-badge&logo=vercel&logoColor=ff5c8a&labelColor=050a14" alt="Vercel" />
  <img src="https://img.shields.io/badge/License_MIT-d98a4a?style=for-the-badge&labelColor=050a14" alt="License MIT" />
  <img src="https://img.shields.io/badge/PRs_welcome-5ee7ff?style=for-the-badge&labelColor=050a14" alt="PRs welcome" />
</p>

## ⚡ Meet Volt

<table>
  <tr>
    <td width="180" align="center">
      <img src="docs/assets/mascot-volt-animated.svg" width="160" alt="Volt the pixel electron" />
    </td>
    <td>
      "Bzzt! I'm Volt, and my amber orbit runs hottest below the kernel line.<br />
      Give me seven obscure engineering answers and I'll drop you straight past the silicon.<br />
      Type the obvious stuff and we stay stuck in User Space with everyone else."
    </td>
  </tr>
</table>

## 🔧 How a teardown works

<p align="center">
  <img src="docs/screenshots/run.gif" width="760" alt="Full 7-prompt Bare Metal teardown run" />
</p>

1. Open the daily teardown and hit **BEGIN TEARDOWN**.
2. Read the prompt card as the 25-second timer starts ticking.
3. Type a single valid answer before the clock hits zero.
4. Click **SINK** to lock in your guess and send it to the server.
5. Watch the server score your answer's rarity and assign a tier.
6. Sink down the abstraction stack by the points you earned.
7. Repeat across all 7 prompts—700 points reaches Bare Metal at 0.1 nm—then share your run.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/title.png" width="380" alt="Title screen" /><br /><sub>Title screen &amp; PCB surface</sub></td>
    <td align="center"><img src="docs/screenshots/play.png" width="380" alt="Gameplay prompt screen" /><br /><sub>7-prompt descent HUD</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/results.png" width="380" alt="Teardown results screen" /><br /><sub>Final depth, zone verdict &amp; crowd reveal</sub></td>
    <td align="center"><img src="docs/screenshots/me.png" width="380" alt="My Teardowns stats page" /><br /><sub>Streaks, zone histogram &amp; 30-day calendar</sub></td>
  </tr>
</table>

```mermaid
flowchart LR
  A["Open site"] --> B["Begin Teardown"]
  B --> C["Prompt shown"]
  C --> D["25 s timer"]
  D --> E["Type answer"]
  E --> F["SINK"]
  F --> G["Server scores"]
  G --> H["Reveal tier"]
  H --> I["Sink deeper"]
  I -->|"Prompts 1 to 6"| C
  I -->|"After prompt 7"| J["Results"]
  J --> K["Share"]

  classDef cyan fill:#0e1a2e,stroke:#5ee7ff,color:#5ee7ff,stroke-width:2px
  classDef green fill:#0e1a2e,stroke:#3ddc84,color:#3ddc84,stroke-width:2px
  classDef violet fill:#0e1a2e,stroke:#9b7bff,color:#9b7bff,stroke-width:2px
  classDef pink fill:#0e1a2e,stroke:#ff5c8a,color:#ff5c8a,stroke-width:2px
  classDef amber fill:#0e1a2e,stroke:#ffb347,color:#ffb347,stroke-width:2px

  class A,B,C cyan
  class D,E green
  class F,H,I pink
  class G violet
  class J,K amber
```

## 🏆 The rarity ladder

### How rarity works

Every prompt pairs curated baseline familiarity (`1` = household term, `6` = deep specialist cut) with live crowd pick-rates once a prompt crosses 30 server picks (`totalPicks >= 30`). Your answer resolves to the **less rare** tier between its curated baseline and its live pick share—so an obvious guess stays near the surface while answers that look clever on paper yet get picked by `>= 5%` of players drop into **COPY-PASTED (15 pts)**. Total run points (`0–700`) map logarithmically from `10 µm` down to `0.1 nm` at **Bare Metal**; see [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) for the exact thresholds and depth curve.

<table>
  <tr>
    <th>Tier badge</th>
    <th>Points</th>
    <th>Meaning</th>
  </tr>
  <tr>
    <td><img src="docs/assets/tier-1-hello-world.svg" width="300" alt="HELLO WORLD tier" /></td>
    <td align="center"><b>10</b></td>
    <td>Everyone typed it first.</td>
  </tr>
  <tr>
    <td><img src="docs/assets/tier-2-copy-pasted.svg" width="300" alt="COPY-PASTED tier" /></td>
    <td align="center"><b>15</b></td>
    <td>Felt clever; Stack Overflow had it.</td>
  </tr>
  <tr>
    <td><img src="docs/assets/tier-3-textbook.svg" width="300" alt="TEXTBOOK tier" /></td>
    <td align="center"><b>30</b></td>
    <td>Straight out of the syllabus.</td>
  </tr>
  <tr>
    <td><img src="docs/assets/tier-4-datasheet.svg" width="300" alt="DATASHEET tier" /></td>
    <td align="center"><b>60</b></td>
    <td>Page 47, footnote 3.</td>
  </tr>
  <tr>
    <td><img src="docs/assets/tier-5-errata.svg" width="300" alt="ERRATA tier" /></td>
    <td align="center"><b>85</b></td>
    <td>The bug the vendor admitted to.</td>
  </tr>
  <tr>
    <td><img src="docs/assets/tier-6-bare-metal.svg" width="300" alt="BARE METAL tier" /></td>
    <td align="center"><b>100</b></td>
    <td>One in a billion transistors.</td>
  </tr>
</table>

```mermaid
flowchart TD
  R["Raw input"] --> N["Normalise"]
  N --> M["Alias match or typo match"]
  M -->|"No match"| X["Rejected and retry"]
  X --> R
  M -->|"Valid match"| L["Look up familiarity score and live pick rate"]
  L --> T["Pick tier"]
  T --> T1["HELLO WORLD"]
  T --> T2["COPY-PASTED"]
  T --> T3["TEXTBOOK"]
  T --> T4["DATASHEET"]
  T --> T5["ERRATA"]
  T --> T6["BARE METAL"]
  T1 --> P["Points"]
  T2 --> P
  T3 --> P
  T4 --> P
  T5 --> P
  T6 --> P
  P --> D["Depth"]

  classDef violet fill:#0e1a2e,stroke:#9b7bff,color:#9b7bff,stroke-width:2px
  classDef white fill:#0e1a2e,stroke:#e8f4ff,color:#e8f4ff,stroke-width:2px
  classDef dim fill:#0e1a2e,stroke:#6b8aa8,color:#6b8aa8,stroke-width:2px
  classDef copy fill:#0e1a2e,stroke:#8aa0b8,color:#8aa0b8,stroke-width:2px
  classDef green fill:#0e1a2e,stroke:#3ddc84,color:#3ddc84,stroke-width:2px
  classDef amber fill:#0e1a2e,stroke:#ffb347,color:#ffb347,stroke-width:2px
  classDef pink fill:#0e1a2e,stroke:#ff5c8a,color:#ff5c8a,stroke-width:2px
  classDef cyan fill:#0e1a2e,stroke:#5ee7ff,color:#5ee7ff,stroke-width:2px

  class R,N,M,L,T white
  class X,T1 dim
  class T2 copy
  class T3 green
  class T4 amber
  class T5 pink
  class T6,D cyan
  class P violet
```

## 🕳️ The descent

<table>
  <tr>
    <td align="center">
      <img src="docs/assets/zone-01-user-space.svg" width="260" alt="Zone 01 User Space" /><br />
      <b>01 User Space</b> · 10 µm
    </td>
    <td align="center">
      <img src="docs/assets/zone-02-framework-os.svg" width="260" alt="Zone 02 Framework & OS" /><br />
      <b>02 Framework &amp; OS</b> · 1 µm
    </td>
    <td align="center">
      <img src="docs/assets/zone-03-kernel-firmware.svg" width="260" alt="Zone 03 Kernel & Firmware" /><br />
      <b>03 Kernel &amp; Firmware</b> · 250 nm
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/assets/zone-04-assembly-isa.svg" width="260" alt="Zone 04 Assembly & ISA" /><br />
      <b>04 Assembly &amp; ISA</b> · 90 nm
    </td>
    <td align="center">
      <img src="docs/assets/zone-05-microarchitecture.svg" width="260" alt="Zone 05 Microarchitecture" /><br />
      <b>05 Microarchitecture</b> · 22 nm
    </td>
    <td align="center">
      <img src="docs/assets/zone-06-rtl-logic.svg" width="260" alt="Zone 06 RTL & Logic" /><br />
      <b>06 RTL &amp; Logic</b> · 7 nm
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/assets/zone-07-the-transistor.svg" width="260" alt="Zone 07 The Transistor" /><br />
      <b>07 The Transistor</b> · 3 nm
    </td>
    <td align="center">
      <img src="docs/assets/zone-08-silicon-doping.svg" width="260" alt="Zone 08 Silicon & Doping" /><br />
      <b>08 Silicon &amp; Doping</b> · 0.5 nm
    </td>
    <td align="center">
      <img src="docs/assets/zone-09-bare-metal.svg" width="260" alt="Zone 09 Bare Metal" /><br />
      <b>09 Bare Metal</b> · 0.1 nm
    </td>
  </tr>
</table>

<details>
  <summary>Scroll the whole descent</summary>
  <p align="center">
    <img src="docs/assets/descent-backdrop.svg" width="480" alt="Full 9-zone descent backdrop" />
  </p>
</details>

## 🏗️ Architecture

The browser never receives the answer list.

```mermaid
flowchart LR
  subgraph Browser["Browser"]
    TS["Title screen"]
    DS["Descent scene"]
    HUD["HUD"]
    ZS["Zustand store"]
    LS["localStorage"]
  end

  subgraph Server["Next.js on Vercel"]
    PG["Pages"]
    APID["/api/daily"]
    APIU["/api/unlimited/[n]"]
    APIS["/api/.../submit"]
    SE["Scoring engine"]
  end

  subgraph Data["Data"]
    PACKS["JSON answer packs"]
    DB["Postgres pick counts"]
  end

  PG --> TS
  PG --> DS
  PG --> HUD
  TS --> ZS
  DS --> ZS
  HUD --> ZS
  ZS --> LS
  ZS -->|"Fetch daily prompts"| APID
  ZS -->|"Fetch pack"| APIU
  HUD -->|"POST guess"| APIS
  APID --> PACKS
  APIU --> PACKS
  APIS --> SE
  SE --> PACKS
  SE --> DB

  classDef cyan fill:#0e1a2e,stroke:#5ee7ff,color:#5ee7ff,stroke-width:2px
  classDef violet fill:#0e1a2e,stroke:#9b7bff,color:#9b7bff,stroke-width:2px
  classDef amber fill:#0e1a2e,stroke:#ffb347,color:#ffb347,stroke-width:2px

  class TS,DS,HUD,ZS,LS cyan
  class PG,APID,APIU,APIS,SE violet
  class PACKS,DB amber

  style Browser fill:#0b1628,stroke:#5ee7ff,color:#5ee7ff,stroke-width:2px
  style Server fill:#0b1628,stroke:#9b7bff,color:#9b7bff,stroke-width:2px
  style Data fill:#0b1628,stroke:#ffb347,color:#ffb347,stroke-width:2px
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the guess sequence diagram and [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) for the depth formula and rules.

## 🧩 UI kit

<p align="center">
  <img src="docs/assets/hud-top.svg" width="520" alt="Top HUD bar" /><br /><br />
  <img src="docs/assets/prompt-card.svg" width="520" alt="Prompt card" /><br /><br />
  <img src="docs/assets/answer-reveal.svg" width="420" alt="Answer reveal tag" /><br /><br />
  <img src="docs/assets/input-bar.svg" width="520" alt="Input bar with timer and SINK button" /><br /><br />
  <img src="docs/assets/button-begin-teardown.svg" width="320" alt="BEGIN TEARDOWN button" />
</p>

## 📤 Share card

<p align="center">
  <img src="docs/assets/share-card.svg" width="720" alt="Bare Metal share card" />
</p>

```text
BARE METAL #001 ▼ 0.4 nm
🟦🟧🟥🟩⬜🟥🟧
Silicon & Doping zone
```

## 🎨 Palette

<p align="center">
  <img src="docs/assets/palette.svg" width="720" alt="Bare Metal palette swatches" />
</p>

| Token | Hex | Use |
|---|---|---|
| `bg` | `#050a14` | Page background |
| `navy` | `#0b1628` | Deep zones |
| `panel` | `#0e1a2e` | Cards, HUD panels |
| `line` | `#1e3a5f` | Borders, traces |
| `cyan` | `#5ee7ff` | Primary accent, Volt, BARE METAL tier |
| `pink` | `#ff5c8a` | Secondary accent, ERRATA tier, SINK button |
| `amber` | `#ffb347` | DATASHEET tier, Volt's orbit |
| `green` | `#3ddc84` | TEXTBOOK tier, PCB surface |
| `copper` | `#d98a4a` | Pins, transistor gate |
| `violet` | `#9b7bff` | Microarchitecture, quantum cloud |
| `white` | `#e8f4ff` | Primary text |
| `dim` | `#6b8aa8` | Secondary text, HELLO WORLD tier |

## 🗺️ Roadmap

- [x] Phase 1: README, docs, and SVG asset pack
- [x] Phase 2: Next.js 15, Tailwind v4, Zustand, and Prisma scaffold
- [x] Phase 3: Scoring engine with normalisation, aliases, and live pick rates
- [x] Phase 4: Daily and unlimited API routes
- [x] Phase 5: 9-zone descent scene and Volt animations
- [x] Phase 6: 7-prompt gameplay loop and 25-second timer
- [x] Phase 7: Results summary and share card generator
- [x] Phase 8: Vitest, Playwright, polish, and Vercel deploy

## 🚀 Getting started

```bash
pnpm install
cp .env.example .env
pnpm exec prisma generate
pnpm exec prisma migrate dev
pnpm exec prisma db seed
pnpm dev
```

Run checks and tests locally:

```bash
pnpm lint
pnpm typecheck
pnpm exec tsx scripts/validate-packs.ts
pnpm test:coverage
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

See [docs/ASSET_GUIDE.md](docs/ASSET_GUIDE.md) for SVG regeneration details.

## ☁️ Deploying to Vercel + Neon Postgres

Local development uses SQLite via [`prisma/schema.prisma`](prisma/schema.prisma). Production uses Neon Postgres via [`prisma/schema.postgres.prisma`](prisma/schema.postgres.prisma) and [`prisma/migrations-postgres`](prisma/migrations-postgres):

1. Import `AdityaSurse/bare-metal` in Vercel.
2. Set environment variables (see [`.env.example`](.env.example)):
   - `DATABASE_URL`: Neon Postgres pooled/direct connection string (`postgresql://...?sslmode=require`)
   - `NEXT_PUBLIC_SITE_URL`: your production Vercel URL (e.g. `https://bare-metal.vercel.app`)
   - `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`: optional Upstash Redis REST credentials for distributed rate limiting (falls back to in-memory if unset)
3. Set the Vercel **Build Command** to switch Prisma to Postgres, apply migrations, and build:

```bash
cp prisma/schema.postgres.prisma prisma/schema.prisma && rm -rf prisma/migrations && cp -r prisma/migrations-postgres prisma/migrations && pnpm exec prisma generate && pnpm exec prisma migrate deploy && pnpm build
```

4. Seed the initial announcement against your Postgres database once (`DATABASE_URL="..." pnpm exec prisma db seed`).

## 🤝 Contributing

Prompt packs live as JSON files matching a category prompt, accepted answers, aliases, and baseline familiarity scores.

1. Pick an engineering domain with clear obvious-to-obscure depth.
2. Add canonical answers alongside common aliases and abbreviations.
3. Score familiarity honestly so household names stay near the surface and errata sink deep.
4. Open a pull request with your pack and test cases.

## 🙏 Credits

Inspired by [Krillion](https://krillion.io).

## 📄 License

MIT — see [LICENSE](LICENSE).
