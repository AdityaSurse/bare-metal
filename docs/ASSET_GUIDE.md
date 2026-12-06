# BARE METAL — asset pack

*The daily teardown.* A Krillion-style guessing game for engineers of every branch: 7 prompts a day, 25 seconds each, and rarer answers sink you deeper down the abstraction stack, from user space to bare metal.

All assets are pixel-art SVGs (`shape-rendering="crispEdges"`), so they scale to any size without blurring.

## Files

| File | What it is | Replaces in Krillion |
|---|---|---|
| `title-screen.svg` | Hero / landing screen (1200×760) | Sky, sun, boat on the water |
| `logo.svg`, `logo-transparent.svg` | Glitchy pink/cyan wordmark | KRILLION logo |
| `icon-chip.svg` | Favicon / app icon | — |
| `mascot-volt-frame1.svg`, `-frame2.svg` | Volt the electron, 2-frame idle | The krill |
| `mascot-volt-animated.svg` | Self-animating Volt (blink + bob) | — |
| `descent-backdrop.svg` | Full 9-zone scroll background with depth markers (480×3240) | The sea column |
| `zone-01 … zone-09-*.svg` | Individual zone tiles (480×270) | Ocean zones |
| `tier-1 … tier-6-*.svg` | Rarity badges with blurb | PLANKTON … ONE IN A KRILLION |
| `tag-1 … tag-6-*.svg` | Small inline tier tags ("DATASHEET · 60") | "RARE · 60" line tag |
| `hud-top.svg` | DEPTH / SCORE panels + 7-prompt progress | Same |
| `prompt-card.svg` | Prompt card ("Name a type of bridge") | Same |
| `input-bar.svg` | Timer ring + answer box + SINK button | DIVE button |
| `answer-reveal.svg` | Answer bubble on the depth line ("Bascule") | Same |
| `button-begin-teardown.svg` | Start button | ▼ BEGIN DESCENT ▼ |
| `share-card.svg` | 1200×630 social share image | — |
| `palette.svg` | Colour swatches | — |

## Palette

| Token | Hex | Use |
|---|---|---|
| bg | `#050a14` | Page background (same as Krillion) |
| navy | `#0b1628` | Deep zones |
| panel | `#0e1a2e` | Cards, HUD panels |
| line | `#1e3a5f` | Borders, traces |
| cyan | `#5ee7ff` | Primary accent, Volt, BARE METAL tier |
| pink | `#ff5c8a` | Secondary accent, ERRATA tier, SINK button |
| amber | `#ffb347` | DATASHEET tier, Volt's orbit |
| green | `#3ddc84` | TEXTBOOK tier, PCB surface |
| copper | `#d98a4a` | Pins, transistor gate |
| violet | `#9b7bff` | Microarchitecture, quantum cloud |
| white | `#e8f4ff` | Text |
| dim | `#6b8aa8` | Secondary text |

**Fonts:** headings use the built-in 5×7 pixel font (drawn as shapes, no font file needed). For live UI text use **Silkscreen** or **Press Start 2P** for headings and **JetBrains Mono** for body text (both on Google Fonts).

## Rarity tiers

| Krillion | Bare Metal | Points | Colour | Meaning |
|---|---|---|---|---|
| PLANKTON | HELLO WORLD | 10 | dim | Everyone typed it first |
| TOO CLEVER | COPY-PASTED | 15 | grey | Felt clever; everyone else thought of it too |
| SCHOOLER | TEXTBOOK | 30 | green | Straight out of the syllabus |
| RARE | DATASHEET | 60 | amber | Page 47, footnote 3 |
| DEEP CUT | ERRATA | 85 | pink | The bug the vendor admitted to |
| ONE IN A KRILLION | BARE METAL | 100 | cyan | One in a billion transistors |

## Depth model

Every point sinks you deeper; 700 points (7 × 100) reaches the floor. The meter counts **down in nanometres** (process-node style) instead of up in metres:

| Zone | Name | Depth label |
|---|---|---|
| 01 | User Space | 10 µm |
| 02 | Framework & OS | 1 µm |
| 03 | Kernel & Firmware | 250 nm |
| 04 | Assembly & ISA | 90 nm |
| 05 | Microarchitecture | 22 nm |
| 06 | RTL & Logic | 7 nm |
| 07 | The Transistor | 3 nm |
| 08 | Silicon & Doping | 0.5 nm |
| 09 | Bare Metal | 0.1 nm |

The zones are the visual theme only. The questions cover all engineering branches (mechanical, civil, electrical, chemical, aerospace, computer).

Suggested mapping: `depth_nm = 10000 * (0.1/10000) ** (score/700)` (log scale from 10 µm down to 0.1 nm).

## Copy changes

- DIVE → **SINK**
- ▼ BEGIN DESCENT ▼ → **▼ BEGIN TEARDOWN ▼**
- THE DAILY DIVE → **THE DAILY TEARDOWN**
- DIVE #143 → **TEARDOWN #001**
- "blub!" → **"bzzt!"**

## Share text format

```
BARE METAL #001 ▼ 0.4 nm
🟦🟧🟥🟩⬜🟥🟧
Silicon & Doping zone
```
