# 🏗️ Architecture

Bare Metal splits client presentation from server-side scoring. The browser never receives the answer list.

## 🧱 System overview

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

## 🔄 Guess lifecycle

```mermaid
sequenceDiagram
  participant P as Player
  participant B as Browser
  participant API as POST /api/daily/submit
  participant SE as Scoring engine
  participant DB as DB

  P->>B: Type answer and click SINK
  B->>API: Submit promptId and raw guess
  API->>SE: Validate and normalise guess
  alt Invalid or unmatched guess
    SE-->>API: Rejected status
    API-->>B: Return retry prompt
    B-->>P: Shake input and keep timer running
  else Matched canonical answer
    SE->>DB: Increment pick count
    DB-->>SE: Updated pick counts
    SE-->>API: Return tier, points, and depthNm
    API-->>B: JSON response with tier, points, depthNm
    B->>B: Update Zustand store and localStorage
    B-->>P: Animate Volt sinking deeper
  end
```

## 🗄️ Data boundaries

- **Client state:** Zustand holds the active run, timer state, and revealed tiers; `localStorage` persists completed daily runs.
- **Prompt delivery:** `/api/daily` and `/api/unlimited/[n]` return only prompt text, prompt IDs, and metadata.
- **Server scoring:** `/api/.../submit` runs normalisation, alias resolution, typo tolerance, familiarity lookup, and live pick-rate blending against Prisma Postgres counts (SQLite in local development).
