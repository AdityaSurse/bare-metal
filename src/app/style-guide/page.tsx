import Link from "next/link";
import { PixelButton, PixelHeading, PixelPanel, Volt } from "@/components/ui";
import { ASSETS } from "@/lib/assets";

const COLOR_TOKENS = [
  { name: "--bm-bg", hex: "#050a14", label: "Page background" },
  { name: "--bm-navy", hex: "#0b1628", label: "Deep zones" },
  { name: "--bm-panel", hex: "#0e1a2e", label: "Cards & HUD" },
  { name: "--bm-line", hex: "#1e3a5f", label: "Borders & traces" },
  { name: "--bm-cyan", hex: "#5ee7ff", label: "Primary accent & Volt" },
  { name: "--bm-pink", hex: "#ff5c8a", label: "Secondary accent & SINK" },
  { name: "--bm-amber", hex: "#ffb347", label: "Volt orbit & DATASHEET" },
  { name: "--bm-green", hex: "#3ddc84", label: "PCB & TEXTBOOK" },
  { name: "--bm-copper", hex: "#d98a4a", label: "Pins & gate" },
  { name: "--bm-violet", hex: "#9b7bff", label: "Microarchitecture" },
  { name: "--bm-white", hex: "#e8f4ff", label: "Primary text" },
  { name: "--bm-dim", hex: "#6b8aa8", label: "Secondary text" },
  { name: "--tier-1", hex: "#6b8aa8", label: "HELLO WORLD (10)" },
  { name: "--tier-2", hex: "#8aa0b8", label: "COPY-PASTED (15)" },
  { name: "--tier-3", hex: "#3ddc84", label: "TEXTBOOK (30)" },
  { name: "--tier-4", hex: "#ffb347", label: "DATASHEET (60)" },
  { name: "--tier-5", hex: "#ff5c8a", label: "ERRATA (85)" },
  { name: "--tier-6", hex: "#5ee7ff", label: "BARE METAL (100)" },
] as const;

const TIER_LABELS = [
  "HELLO WORLD · 10",
  "COPY-PASTED · 15",
  "TEXTBOOK · 30",
  "DATASHEET · 60",
  "ERRATA · 85",
  "BARE METAL · 100",
] as const;

const ZONE_LABELS = [
  { name: "01 User Space", depth: "10 µm" },
  { name: "02 Framework & OS", depth: "1 µm" },
  { name: "03 Kernel & Firmware", depth: "250 nm" },
  { name: "04 Assembly & ISA", depth: "90 nm" },
  { name: "05 Microarchitecture", depth: "22 nm" },
  { name: "06 RTL & Logic", depth: "7 nm" },
  { name: "07 The Transistor", depth: "3 nm" },
  { name: "08 Silicon & Doping", depth: "0.5 nm" },
  { name: "09 Bare Metal", depth: "0.1 nm" },
] as const;

export default function StyleGuidePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-bm-line pb-6">
        <div className="flex flex-col gap-2">
          <PixelHeading as="h1" aberration className="text-3xl sm:text-4xl">
            STYLE GUIDE
          </PixelHeading>
          <p className="text-sm text-bm-dim">
            Bare Metal design tokens, typography, components, and pixel SVGs.
          </p>
        </div>
        <Link
          href="/"
          className="text-xs text-bm-cyan uppercase underline underline-offset-4 hover:opacity-80"
        >
          Back to home
        </Link>
      </header>

      <section className="flex flex-col gap-4">
        <PixelHeading as="h2" className="text-xl text-bm-cyan">
          Color Tokens
        </PixelHeading>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {COLOR_TOKENS.map((token) => (
            <PixelPanel
              key={token.name}
              innerClassName="flex flex-col gap-2 p-3"
            >
              <div
                className="h-12 w-full border border-bm-line"
                style={{ backgroundColor: token.hex }}
              />
              <div className="text-xs font-semibold text-bm-white">
                {token.name}
              </div>
              <div className="text-[11px] text-bm-dim">{token.hex}</div>
              <div className="text-[11px] text-bm-dim">{token.label}</div>
            </PixelPanel>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <PixelHeading as="h2" className="text-xl text-bm-cyan">
          Typography
        </PixelHeading>
        <div className="grid gap-4 md:grid-cols-2">
          <PixelPanel innerClassName="flex flex-col gap-3">
            <span className="text-xs text-bm-dim uppercase">
              Display · Silkscreen (--font-pixel)
            </span>
            <PixelHeading as="h3" aberration className="text-3xl">
              BARE METAL
            </PixelHeading>
            <PixelHeading as="h4" className="text-xl text-bm-cyan">
              NAME A TYPE OF BRIDGE
            </PixelHeading>
          </PixelPanel>
          <PixelPanel innerClassName="flex flex-col gap-3">
            <span className="text-xs text-bm-dim uppercase">
              Body · JetBrains Mono (--font-mono)
            </span>
            <p className="text-sm leading-relaxed text-bm-white">
              Every point sinks you deeper; 700 points reaches 0.1 nm at the
              Bare Metal floor.
            </p>
            <p className="text-xs text-bm-dim">
              letter-spacing: 0.04em · 0123456789 · µm / nm
            </p>
          </PixelPanel>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <PixelHeading as="h2" className="text-xl text-bm-cyan">
          Buttons &amp; Mascot
        </PixelHeading>
        <div className="grid gap-4 md:grid-cols-3">
          <PixelPanel
            className="md:col-span-2"
            innerClassName="flex flex-col justify-center gap-4"
          >
            <span className="text-xs text-bm-dim uppercase">
              PixelButton Variants
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <PixelButton variant="primary">▼ BEGIN TEARDOWN ▼</PixelButton>
              <PixelButton variant="danger">SINK</PixelButton>
              <PixelButton variant="ghost">ARCHIVE</PixelButton>
              <PixelButton variant="ghost">THEMED PACKS</PixelButton>
              <PixelButton variant="ghost">UNLIMITED</PixelButton>
            </div>
          </PixelPanel>
          <PixelPanel innerClassName="flex flex-col items-center justify-center gap-2">
            <Volt size={96} />
            <span className="text-xs text-bm-amber">
              Volt · 400 ms idle + 6px bob
            </span>
          </PixelPanel>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <PixelHeading as="h2" className="text-xl text-bm-cyan">
          Rarity Tiers
        </PixelHeading>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ASSETS.tiers.map((src, index) => (
            <PixelPanel
              key={src}
              innerClassName="flex flex-col items-center gap-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={TIER_LABELS[index]}
                className="pixel h-auto w-full max-w-[300px]"
              />
              <span className="text-xs text-bm-dim">{TIER_LABELS[index]}</span>
            </PixelPanel>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <PixelHeading as="h2" className="text-xl text-bm-cyan">
          Descent Zones
        </PixelHeading>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ASSETS.zones.map((src, index) => (
            <PixelPanel
              key={src}
              innerClassName="flex flex-col items-center gap-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={ZONE_LABELS[index].name}
                className="pixel h-auto w-full"
              />
              <div className="flex w-full items-center justify-between text-xs">
                <span className="text-bm-white">{ZONE_LABELS[index].name}</span>
                <span className="text-bm-cyan">{ZONE_LABELS[index].depth}</span>
              </div>
            </PixelPanel>
          ))}
        </div>
      </section>
    </main>
  );
}
