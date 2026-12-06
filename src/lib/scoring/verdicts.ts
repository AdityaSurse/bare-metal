import type { ZoneInfo } from "./depth";

export const ZONE_VERDICTS: Record<ZoneInfo["zone"], string> = {
  1: "Still in user space. Everyone's here.",
  2: "One layer down. Still riding someone else's abstractions.",
  3: "Ring 0 reached. Mind the interrupt handlers.",
  4: "Reading opcodes in the dark. Registers don't lie.",
  5: "You can feel the pipeline.",
  6: "Clock edges and truth tables all the way down.",
  7: "Gate oxide thin. Every switching loss counts.",
  8: "Pure crystal lattice. Parts-per-million impurities only.",
  9: "BARE METAL. Electrons ignore walls here.",
};

/**
 * One-line verdict matching the player's final abstraction zone (1..9).
 */
export function verdictForZone(zone: ZoneInfo["zone"]): string {
  return ZONE_VERDICTS[zone];
}
