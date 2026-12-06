"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TeardownSession } from "@/components/play";
import { PixelPanel } from "@/components/ui";

function UnlimitedRouteInner() {
  const searchParams = useSearchParams();
  const rawSeed = searchParams.get("seed");
  const packId = searchParams.get("pack");
  const rawArchive = searchParams.get("archive");

  const parsedArchive =
    rawArchive &&
    Number.isInteger(Number(rawArchive)) &&
    Number(rawArchive) >= 1
      ? Number(rawArchive)
      : null;

  const parsedSeed =
    rawSeed && Number.isInteger(Number(rawSeed)) && Number(rawSeed) >= 1
      ? rawSeed.trim()
      : "1";

  const runKey = parsedArchive !== null ? String(parsedArchive) : parsedSeed;

  return (
    <TeardownSession
      mode="unlimited"
      runKey={runKey}
      packId={packId}
      archiveDay={parsedArchive}
    />
  );
}

export default function UnlimitedPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center px-4">
          <PixelPanel className="w-full max-w-md text-center">
            <p className="font-mono text-xs tracking-widest text-bm-dim uppercase">
              LOADING ENDLESS TEARDOWN…
            </p>
          </PixelPanel>
        </main>
      }
    >
      <UnlimitedRouteInner />
    </Suspense>
  );
}
