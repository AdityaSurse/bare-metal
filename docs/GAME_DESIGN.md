# 🎮 Game design

Bare Metal is the daily teardown: a Krillion-style guessing game for engineers.

## 📜 Rules

1. Each daily teardown consists of **7 prompts** (for example, "Name a type of bridge").
2. Players have **25 seconds** per prompt to enter **one answer**.
3. Unknown or invalid guesses are rejected immediately so the player can retry before the timer runs out.
4. Valid answers are scored on rarity by combining baseline familiarity with live player pick rates.
5. Higher rarity awards more points and sinks Volt deeper down the abstraction stack.
6. Maximum score is **700 points** (7 × 100), reaching the Bare Metal floor at **0.1 nm**.

## 🏆 Rarity tiers

| Tier | Points | Colour | Hex | Meaning |
|---|---|---|---|---|
| **HELLO WORLD** | 10 | dim | `#6b8aa8` | Everyone typed it first |
| **COPY-PASTED** | 15 | grey | `#8aa0b8` | Felt clever; Stack Overflow had it |
| **TEXTBOOK** | 30 | green | `#3ddc84` | Straight out of the syllabus |
| **DATASHEET** | 60 | amber | `#ffb347` | Page 47, footnote 3 |
| **ERRATA** | 85 | pink | `#ff5c8a` | The bug the vendor admitted to |
| **BARE METAL** | 100 | cyan | `#5ee7ff` | One in a billion transistors |

## 📐 Depth formula

Depth maps total score (0 to 700) on a logarithmic scale from **10 µm** (10,000 nm) down to **0.1 nm**:

$$\text{depth\_nm} = 10000 \times \left(\frac{0.1}{10000}\right)^{\text{score} / 700}$$

```text
depth_nm = 10000 * (0.1 / 10000) ** (score / 700)
```

| Score | Depth | Zone |
|---|---|---|
| 0 | 10 µm (10,000 nm) | 01 User Space |
| 100 | 1.93 µm | 02 Framework & OS |
| 200 | 373 nm | 03 Kernel & Firmware |
| 300 | 72 nm | 04 Assembly & ISA |
| 400 | 13.9 nm | 05 Microarchitecture |
| 500 | 2.68 nm | 06 RTL & Logic |
| 600 | 0.52 nm | 08 Silicon & Doping |
| 700 | 0.1 nm | 09 Bare Metal |

## 🕳️ Abstraction zones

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

## ✍️ Copy changes

| Krillion | Bare Metal |
|---|---|
| DIVE | **SINK** |
| BEGIN DESCENT | **BEGIN TEARDOWN** |
| THE DAILY DIVE | **THE DAILY TEARDOWN** |
| DIVE #143 | **TEARDOWN #001** |
| blub! | **bzzt!** |
