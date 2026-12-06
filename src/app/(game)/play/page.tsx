"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TeardownSession } from "@/components/play";
import { PixelPanel } from "@/components/ui";
import type { GameMode } from "@/store/game";

function PlayRouteInner() {
  const searchParams = useSearchParams();
  const rawMode = searchParams.get("mode");
  const mode: GameMode = rawMode === "unlimited" ? "unlimited" : "daily";
  const rawSeed = searchParams.get("seed");
  const packId = searchParams.get("pack");
  const rawArchive = searchParams.get("archive");
  const archiveDay =
    rawArchive && Number.isInteger(Number(rawArchive))
      ? Number(rawArchive)
      : null;

  const [fallbackSeed] = useState<string>(() =>
    String(Math.floor(100000 + Math.random() * 900000))
  );

  const runKey =
    mode === "daily"
      ? "today"
      : archiveDay !== null
        ? String(archiveDay)
        : rawSeed && rawSeed.trim().length > 0
          ? rawSeed.trim()
          : fallbackSeed;

  return (
    <TeardownSession
      mode={mode}
      runKey={runKey}
      packId={packId}
      archiveDay={archiveDay}
    />
  );
}

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center px-4">
          <PixelPanel className="w-full max-w-md text-center">
            <p className="font-mono text-xs tracking-widest text-bm-dim uppercase">
              LOADING TEARDOWN…
            </p>
          </PixelPanel>
        </main>
      }
    >
      <PlayRouteInner />
    </Suspense>
  );
}
