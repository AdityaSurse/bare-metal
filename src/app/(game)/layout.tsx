import type { ReactNode } from "react";
import { GameShell } from "@/components/descent";

export default function GameLayout({ children }: { children: ReactNode }) {
  return <GameShell>{children}</GameShell>;
}
