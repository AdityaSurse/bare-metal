import { ASSETS } from "./assets";

export interface ZoneVisual {
  zone: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  id: string;
  name: string;
  subtitle: string;
  depthLabel: string;
  score: number;
  depthNm: number;
  topColor: string;
  bottomColor: string;
  accentColor: string;
  asset: string;
}

export const ZONE_VISUALS: readonly ZoneVisual[] = [
  {
    zone: 1,
    id: "01",
    name: "USER SPACE",
    subtitle: "apps · UI · the stuff everyone sees",
    depthLabel: "10 µm",
    score: 0,
    depthNm: 10000,
    topColor: "#9fd3ff",
    bottomColor: "#4a7fb8",
    accentColor: "#e8f4ff",
    asset: ASSETS.zones[0],
  },
  {
    zone: 2,
    id: "02",
    name: "FRAMEWORK & OS",
    subtitle: "libraries · runtimes · packages",
    depthLabel: "1 µm",
    score: 140,
    depthNm: 1000,
    topColor: "#4a7fb8",
    bottomColor: "#24456e",
    accentColor: "#ffb347",
    asset: ASSETS.zones[1],
  },
  {
    zone: 3,
    id: "03",
    name: "KERNEL & FIRMWARE",
    subtitle: "drivers · bootloaders · syscalls",
    depthLabel: "250 nm",
    score: 224,
    depthNm: 250,
    topColor: "#24456e",
    bottomColor: "#152a47",
    accentColor: "#3ddc84",
    asset: ASSETS.zones[2],
  },
  {
    zone: 4,
    id: "04",
    name: "ASSEMBLY & ISA",
    subtitle: "opcodes · registers · hex",
    depthLabel: "90 nm",
    score: 286,
    depthNm: 90,
    topColor: "#152a47",
    bottomColor: "#0f1f37",
    accentColor: "#ffb347",
    asset: ASSETS.zones[3],
  },
  {
    zone: 5,
    id: "05",
    name: "MICROARCHITECTURE",
    subtitle: "pipelines · caches · branch predictors",
    depthLabel: "22 nm",
    score: 372,
    depthNm: 22,
    topColor: "#0f1f37",
    bottomColor: "#0b1729",
    accentColor: "#9b7bff",
    asset: ASSETS.zones[4],
  },
  {
    zone: 6,
    id: "06",
    name: "RTL & LOGIC",
    subtitle: "gates · flip-flops · clocks",
    depthLabel: "7 nm",
    score: 442,
    depthNm: 7,
    topColor: "#0b1729",
    bottomColor: "#08111f",
    accentColor: "#5ee7ff",
    asset: ASSETS.zones[5],
  },
  {
    zone: 7,
    id: "07",
    name: "THE TRANSISTOR",
    subtitle: "source · gate · drain · oxide",
    depthLabel: "3 nm",
    score: 493,
    depthNm: 3,
    topColor: "#08111f",
    bottomColor: "#060d18",
    accentColor: "#d98a4a",
    asset: ASSETS.zones[6],
  },
  {
    zone: 8,
    id: "08",
    name: "SILICON & DOPING",
    subtitle: "lattice · n-type · p-type",
    depthLabel: "0.5 nm",
    score: 602,
    depthNm: 0.5,
    topColor: "#060d18",
    bottomColor: "#050a14",
    accentColor: "#ff5c8a",
    asset: ASSETS.zones[7],
  },
  {
    zone: 9,
    id: "09",
    name: "BARE METAL",
    subtitle: "electrons · tunnelling · the floor",
    depthLabel: "0.1 nm",
    score: 700,
    depthNm: 0.1,
    topColor: "#050a14",
    bottomColor: "#020408",
    accentColor: "#5ee7ff",
    asset: ASSETS.zones[8],
  },
] as const;
