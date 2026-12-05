import Link from "next/link";
import { PixelButton, PixelHeading, PixelPanel, Volt } from "@/components/ui";
import { ASSETS } from "@/lib/assets";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-8 px-4 py-10">
      <div className="w-full overflow-hidden border-2 border-bm-line bg-bm-navy">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ASSETS.titleScreen}
          alt="Bare Metal title screen"
          className="pixel block h-auto w-full"
        />
      </div>

      <section className="flex w-full flex-col items-center gap-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <Volt size={96} />
          <PixelHeading
            as="h1"
            aberration
            className="text-4xl sm:text-5xl md:text-6xl"
          >
            BARE METAL
          </PixelHeading>
          <p className="text-sm text-bm-dim sm:text-base">
            7 prompts a day. Rarer answers sink deeper.
          </p>
        </div>

        <PixelButton variant="primary" className="px-8 py-3 text-base">
          ▼ BEGIN TEARDOWN ▼
        </PixelButton>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <PixelButton variant="ghost">ARCHIVE</PixelButton>
          <PixelButton variant="ghost">THEMED PACKS</PixelButton>
          <PixelButton variant="ghost">UNLIMITED</PixelButton>
        </div>
      </section>

      <PixelPanel className="w-full max-w-xl" innerClassName="text-center">
        <p className="text-xs text-bm-dim">
          Design system preview available at{" "}
          <Link
            href="/style-guide"
            className="text-bm-cyan underline underline-offset-4 hover:opacity-80"
          >
            /style-guide
          </Link>
        </p>
      </PixelPanel>
    </main>
  );
}
