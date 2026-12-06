export interface DepthMarker {
  pos: number;
  text: string;
  align: "left" | "right";
  depthNm: number;
}

const RAW_MARKERS: ReadonlyArray<readonly [number, string]> = [
  [0, "── the surface. everyone lives here"],
  [0.5, "a human hair is ~70,000 nm wide ──"],
  [1, "── 1971: the Intel 4004 was built at 10 µm"],
  [1.5, "most devs never go below this line ──"],
  [2, "── THE KERNEL ZONE"],
  [2.5, "the bootloader runs before anything you wrote ──"],
  [3, "── visible light can't resolve features this small"],
  [3.5, "every program you've run ends up as these ──"],
  [4, "── THE MICROARCH ZONE"],
  [4.5, "branch predictors guess right most of the time ──"],
  [5, "── billions of these switch every second"],
  [5.5, "EUV lithography light: 13.5 nm ──"],
  [6, "── THE TRANSISTOR ZONE"],
  [6.5, "the gate oxide is only a few atoms thick ──"],
  [7, "── silicon's lattice constant: 0.543 nm"],
  [7.5, "one stray dopant atom changes everything ──"],
  [8, "── THE QUANTUM ZONE. electrons ignore walls here"],
  [8.5, "bare metal — a perfect teardown ends here ──"],
];

export const DEPTH_MARKERS: readonly DepthMarker[] = RAW_MARKERS.map(
  ([pos, text]) => {
    const progress = pos / 8.5;
    const depthNm = 10000 * Math.pow(0.1 / 10000, progress);
    return {
      pos,
      text,
      align: text.endsWith("──") ? "right" : "left",
      depthNm,
    };
  }
);
