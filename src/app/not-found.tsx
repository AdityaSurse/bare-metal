import Link from "next/link";
import { PixelHeading, PixelPanel, Volt } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <main
      className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-4 py-12 text-center"
      style={{
        background:
          "radial-gradient(circle at 50% 42%, #08111f 0%, #050a14 55%, #020408 100%)",
      }}
    >
      <PixelPanel
        className="relative z-10 w-full max-w-md"
        innerClassName="p-6"
      >
        <div className="flex flex-col items-center gap-4">
          <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
            ZONE 09 · 0.1 NM · CORE DUMPED
          </p>

          <div className="relative flex items-center justify-center py-2">
            <div
              aria-hidden="true"
              className="absolute h-28 w-28 rounded-full bg-bm-cyan/20 blur-xl"
            />
            <Volt size={96} alt="Volt lost deep in Zone 9 Bare Metal" />
          </div>

          <PixelHeading
            as="h1"
            aberration
            className="text-xl text-bm-white sm:text-2xl"
          >
            segfault: page not found
          </PixelHeading>

          <p className="font-mono text-xs leading-relaxed text-bm-dim">
            Volt wandered below the silicon lattice and dereferenced a null
            trace.
          </p>

          <Link
            href="/"
            className="mt-2 inline-flex min-h-[44px] items-center justify-center border-2 border-bm-cyan bg-bm-panel px-6 font-pixel text-xs tracking-wider text-bm-white uppercase transition hover:bg-bm-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
          >
            RETURN TO SURFACE
          </Link>
        </div>
      </PixelPanel>
    </main>
  );
}
