import { notFound } from "next/navigation";
import { DescentDebugClient } from "@/components/descent/DescentDebugClient";

export const dynamic = "force-dynamic";

export default function DevDescentPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DescentDebugClient />;
}
