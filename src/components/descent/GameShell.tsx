"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { HamburgerMenu } from "@/components/nav/HamburgerMenu";
import { useDescentStore } from "@/lib/stores/descent-store";
import { Descent } from "./Descent";

export function GameShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const depthNm = useDescentStore((s) => s.depthNm);
  const surfaceMode = pathname === "/";

  return (
    <>
      <Descent depthNm={depthNm} surfaceMode={surfaceMode} />
      <HamburgerMenu />
      <div className="relative z-20 min-h-screen">{children}</div>
    </>
  );
}
