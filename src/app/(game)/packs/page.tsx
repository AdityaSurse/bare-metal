"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PixelButton, PixelHeading, PixelPanel } from "@/components/ui";
import { getPacks } from "@/lib/api/client";
import type { PackInfo } from "@/lib/api/types";

export default function PacksPage() {
  const router = useRouter();
  const [packs, setPacks] = useState<PackInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getPacks()
      .then((res) => {
        if (active) setPacks(res.packs);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load themed packs."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 pt-16 pb-12 sm:px-6">
      <PixelPanel className="mb-6" innerClassName="p-4 sm:p-5">
        <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
          SPECIALIZED STACKS · UNLIMITED RULES
        </p>
        <PixelHeading as="h1" className="mt-1 text-2xl sm:text-3xl">
          THEMED PACKS
        </PixelHeading>
      </PixelPanel>

      {loading && (
        <PixelPanel>
          <p className="font-mono text-xs text-bm-dim">Loading packs…</p>
        </PixelPanel>
      )}

      {error && (
        <PixelPanel>
          <p className="font-mono text-xs text-bm-pink">{error}</p>
        </PixelPanel>
      )}

      {!loading && !error && (
        <div
          data-testid="packs-grid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {packs.map((pack) => (
            <PixelPanel
              key={pack.id}
              className="h-full"
              innerClassName="flex h-full flex-col justify-between gap-4 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <PixelHeading as="h2" className="text-base text-bm-cyan">
                    {pack.name}
                  </PixelHeading>
                  <span className="shrink-0 border border-bm-line bg-bm-navy px-2 py-0.5 font-mono text-[10px] tracking-wider text-bm-dim uppercase">
                    {pack.promptCount} PROMPTS
                  </span>
                </div>
                <p className="mt-2.5 font-mono text-xs leading-relaxed text-bm-white/85">
                  {pack.description}
                </p>
              </div>

              <PixelButton
                variant="primary"
                onClick={() =>
                  router.push(
                    `/unlimited?pack=${encodeURIComponent(pack.id)}&seed=1`
                  )
                }
                className="w-full"
              >
                PLAY PACK →
              </PixelButton>
            </PixelPanel>
          ))}
        </div>
      )}
    </main>
  );
}
