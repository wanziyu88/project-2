import { Euler, Quaternion, Vector3 } from "three";
import { random, type ForestMemory, type TreeKind } from "./forestState";

export type Shape =
  "box" | "trunk" | "cone" | "crown" | "rock" | "leaf" | "cap" | "water";
export type V3 = [number, number, number];
export type Part = {
  shape: Shape;
  p: V3;
  s: V3;
  q: [number, number, number, number];
  color: string;
  id: string;
};
export const LEAVES = [
  "#4e7561",
  "#6c9371",
  "#81aa87",
  "#a6c293",
  "#bdd1a2",
  "#8eaf7a",
];
const Y = new Vector3(0, 1, 0);
class Builder {
  parts: Part[] = [];
  constructor(
    public id: string,
    public origin: V3 = [0, 0, 0],
    public scale = 1,
    public yaw = 0,
  ) {}
  add(shape: Shape, p: V3, s: V3, color: string, r: V3 = [0, 0, 0]) {
    const q = new Quaternion().setFromEuler(new Euler(...r));
    q.premultiply(new Quaternion().setFromAxisAngle(Y, this.yaw));
    const x = p[0] * Math.cos(this.yaw) + p[2] * Math.sin(this.yaw),
      z = -p[0] * Math.sin(this.yaw) + p[2] * Math.cos(this.yaw);
    this.parts.push({
      id: this.id,
      shape,
      p: [
        this.origin[0] + x * this.scale,
        this.origin[1] + p[1] * this.scale,
        this.origin[2] + z * this.scale,
      ],
      s: s.map((v) => v * this.scale) as V3,
      q: q.toArray() as Part["q"],
      color,
    });
  }
  branch(a: V3, b: V3, r: number, color = "#97795c") {
    const va = new Vector3(...a),
      vb = new Vector3(...b),
      delta = vb.clone().sub(va);
    const q = new Quaternion().setFromUnitVectors(Y, delta.clone().normalize());
    const e = new Euler().setFromQuaternion(q);
    this.add(
      "trunk",
      va.add(vb).multiplyScalar(0.5).toArray() as V3,
      [r * 2, delta.length(), r * 1.65],
      color,
      [e.x, e.y, e.z],
    );
  }
}
function treeParts(
  id: string,
  kind: TreeKind,
  origin: V3,
  scale: number,
  seed: number,
  yaw: number,
  detail: boolean,
) {
  const b = new Builder(id, origin, scale, yaw),
    rng = random(seed);
  const leaf = (pos: V3, size: V3, tone = 0) =>
    b.add(
      "crown",
      pos,
      size,
      LEAVES[(tone + Math.floor(rng() * 3)) % LEAVES.length],
      [rng() * 0.3, rng() * 6, 0.12],
    );
  if (kind === "ancient" || kind === "broadleaf") {
    const old = kind === "ancient",
      trunk = old ? 0.145 : 0.075;
    b.branch([0, 0, 0], [0.025, 0.95, 0], trunk, old ? "#8d775c" : "#9e8565");
    for (let i = 0; i < (old ? 6 : 4); i++) {
      const a = (i * Math.PI * 2) / (old ? 6 : 4),
        x = Math.cos(a),
        z = Math.sin(a);
      if (detail)
        b.branch(
          [x * 0.3, 0.015, z * 0.3],
          [x * 0.05, 0.27, z * 0.05],
          old ? 0.043 : 0.022,
        );
      b.branch(
        [0, 0.52, 0],
        [x * 0.37, 1.14 + rng() * 0.18, z * 0.32],
        old ? 0.052 : 0.032,
      );
      leaf(
        [x * 0.32, 1.2 + rng() * 0.2, z * 0.3],
        [0.32 + rng() * 0.1, 0.28 + rng() * 0.1, 0.3 + rng() * 0.08],
        old ? 0 : 2,
      );
    }
    leaf([0.04, 1.48, 0], [0.4, 0.3, 0.34], old ? 1 : 2);
    if (old && detail) {
      b.add("rock", [0.12, 0.38, 0.07], [0.065, 0.08, 0.08], "#c3c69c");
      b.add(
        "cap",
        [-0.1, 0.42, 0.065],
        [0.09, 0.045, 0.07],
        "#c4aa80",
        [0, 0, 0.3],
      );
      b.add(
        "cap",
        [-0.11, 0.55, 0.04],
        [0.065, 0.035, 0.055],
        "#d0b68e",
        [0, 0, 0.3],
      );
    }
  } else if (kind === "pine") {
    b.branch([0, 0, 0], [0.06, 1.45, 0], 0.055, "#987b59");
    for (let i = 0; i < 3; i++) {
      const a = i * 2.2,
        x = Math.cos(a) * 0.22,
        z = Math.sin(a) * 0.22,
        y = 0.68 + i * 0.29;
      b.branch([0, y - 0.19, 0], [x, y, z], 0.025);
      leaf([x, y, z], [0.34 - i * 0.045, 0.16, 0.27 - i * 0.025], i);
      if (detail)
        leaf([x * 0.7 + 0.07, y + 0.08, z * 0.7], [0.2, 0.12, 0.17], i + 1);
    }
    leaf([0.04, 1.45, 0], [0.22, 0.15, 0.22], 1);
  } else if (kind === "fir") {
    b.branch([0, 0, 0], [0, 1.45, 0], 0.045, "#8f7961");
    for (let i = 0; i < 5; i++)
      b.add(
        "cone",
        [0, 0.42 + i * 0.235, 0],
        [0.77 - i * 0.13, 0.55, 0.77 - i * 0.13],
        LEAVES[i % 3],
        [0, i * 0.52, 0],
      );
  } else if (kind === "birch") {
    b.branch([0, 0, 0], [0.03, 1.3, 0], 0.043, "#eee7d3");
    b.branch([0, 0.44, 0], [-0.25, 1.14, 0.1], 0.022, "#e1dfc8");
    b.branch([0, 0.75, 0], [0.28, 1.26, -0.05], 0.018, "#e1dfc8");
    if (detail)
      for (let i = 0; i < 7; i++)
        b.add(
          "box",
          [0.005 + i * 0.003, 0.14 + i * 0.14, 0.04],
          [0.05 - (i % 2) * 0.014, 0.021, 0.012],
          "#847a68",
          [0, i * 0.4, 0],
        );
    leaf([0, 1.43, 0], [0.24, 0.35, 0.23], 3);
    leaf([-0.24, 1.23, 0.08], [0.22, 0.26, 0.2], 3);
    leaf([0.24, 1.32, -0.05], [0.2, 0.29, 0.21], 4);
  } else if (kind === "fern") {
    b.branch([0, 0, 0], [0, 0.56, 0], 0.058, "#947955");
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      b.branch(
        [0, 0.56, 0],
        [Math.cos(a) * 0.42, 0.44, Math.sin(a) * 0.42],
        0.009,
        "#658553",
      );
      for (let j = 0; j < (detail ? 4 : 2); j++) {
        const d = 0.09 + j * 0.09;
        for (const side of [-1, 1])
          b.add(
            "leaf",
            [
              Math.cos(a) * d + Math.sin(a) * side * 0.045,
              0.58 - j * 0.034,
              Math.sin(a) * d - Math.cos(a) * side * 0.045,
            ],
            [0.18 - j * 0.024, 0.012, 0.08],
            LEAVES[((i + j) % 4) + 1],
            [0.13, a + side * 0.6, 0.2],
          );
      }
    }
  } else if (kind === "sapling") {
    b.branch([0, 0, 0], [0, 0.7, 0], 0.024, "#b1976a");
    b.branch([0, 0.28, 0], [-0.16, 0.5, 0], 0.014);
    leaf([0, 0.73, 0], [0.2, 0.28, 0.19], 3);
    leaf([-0.15, 0.55, 0], [0.15, 0.17, 0.15], 4);
  } else {
    b.branch([0, 0, 0], [0.09, 0.83, 0], 0.1, "#8d7a62");
    b.branch([0.05, 0.42, 0], [-0.22, 0.73, 0.04], 0.044, "#9d8769");
    b.branch([0.07, 0.61, 0], [0.28, 0.91, -0.04], 0.036, "#8b775e");
    b.add("rock", [0.08, 0.84, 0], [0.09, 0.055, 0.08], "#d5c4a0");
    b.add("crown", [0.07, 0.14, 0.09], [0.14, 0.075, 0.14], "#819560");
    if (detail)
      for (let i = 0; i < 3; i++)
        b.add(
          "cap",
          [-0.06, 0.25 + i * 0.12, 0.08],
          [0.1 - i * 0.018, 0.03, 0.08],
          "#c9a77e",
        );
  }
  return b.parts;
}
function fern(
  b: Builder,
  x: number,
  y: number,
  z: number,
  s: number,
  angle: number,
) {
  for (let i = 0; i < 5; i++)
    b.add(
      "leaf",
      [
        x + Math.cos(i * 1.26 + angle) * s * 0.35,
        y + s * 0.16,
        z + Math.sin(i * 1.26 + angle) * s * 0.35,
      ],
      [s * 0.65, s * 0.12, s * 0.2],
      LEAVES[1 + (i % 3)],
      [0, -i * 1.26 - angle, -0.25],
    );
}
/** Local coordinates keep even very distant plots precise after the render-origin shift. */
export function buildPlotParts(r: ForestMemory, detail = true): Part[] {
  const { w, d, height: h } = r.plot,
    terrain = r.recipe.terrain,
    rng = random(r.seed),
    b = new Builder(r.id);
  const top = (
    terrain === "rock"
      ? ["#b6c0a4", "#c5c9ae"]
      : terrain === "humus"
        ? ["#aaad86", "#b8b28c"]
        : terrain === "meadow"
          ? ["#cad8a6", "#c3d2a7"]
          : terrain === "wetland"
            ? ["#a3ba92", "#aec7a3"]
            : ["#b9ce9e", "#c5d4ad"]
  )[r.recipe.variant];
  b.add("box", [0, h / 2, 0], [w - 0.065, h, d - 0.065], "#c4ba9c");
  b.add("box", [0, h - 0.025, 0], [w - 0.055, 0.065, d - 0.055], top);
  // A subtle soil seam makes each square terrace readable without a giant scene plinth.
  if (detail)
    b.add("box", [0, h - 0.065, 0], [w - 0.06, 0.024, d - 0.06], "#d3c7aa");
  const treeX = terrain === "wetland" ? w * 0.24 : 0,
    treeZ = terrain === "wetland" ? d * 0.2 : 0;
  if (terrain === "wetland") {
    b.add(
      "box",
      [-w * 0.17, h + 0.006, -d * 0.16],
      [w * 0.47, 0.018, d * 0.5],
      "#799f8d",
    );
    b.add(
      "water",
      [-w * 0.17, h + 0.021, -d * 0.16],
      [w * 0.4, 0.022, d * 0.43],
      "#a5d4c3",
    );
    b.add(
      "box",
      [-w * 0.17, h + 0.035, -d * 0.16 - d * 0.22],
      [w * 0.47, 0.035, 0.038],
      "#c6cfaa",
    );
    b.add(
      "box",
      [-w * 0.17, h + 0.035, -d * 0.16 + d * 0.22],
      [w * 0.47, 0.035, 0.038],
      "#c6cfaa",
    );
    for (let i = 0; i < 4; i++) {
      const x = -w * 0.17 + (rng() - 0.5) * w * 0.3,
        z = -d * 0.16 + (rng() - 0.5) * d * 0.32;
      b.add("leaf", [x, h + 0.04, z], [0.08, 0.007, 0.07], "#709b71", [
        0,
        rng() * 6,
        0,
      ]);
      if (i === 0)
        b.add("cap", [x, h + 0.058, z], [0.024, 0.025, 0.024], "#e4c1cd");
    }
  }
  if (terrain === "terrace") {
    b.add("box", [0, h + 0.06, 0], [w * 0.63, 0.12, d * 0.63], "#adb88f");
    b.add("box", [0, h + 0.13, 0], [w * 0.63, 0.025, d * 0.63], "#ced9b0");
    for (let i = 0; i < 3; i++)
      b.add(
        "box",
        [w * 0.32 + i * 0.045, h + 0.105 - i * 0.035, 0],
        [0.12, 0.035, 0.31],
        "#d4d4ac",
      );
  }
  if (terrain === "rock") {
    b.add(
      "rock",
      [-w * 0.19, h + 0.11, -d * 0.23],
      [w * 0.29, 0.19, d * 0.24],
      "#9eaa95",
      [0.1, rng() * 2, 0.08],
    );
    b.add(
      "rock",
      [w * 0.23, h + 0.06, d * 0.21],
      [0.2, 0.1, 0.17],
      "#cad0b7",
      [0.2, 1, 0.1],
    );
  }
  const rootY = h + (terrain === "terrace" ? 0.15 : 0.035);
  let treeScale =
    r.recipe.tree === "ancient"
      ? 1.28
      : r.recipe.tree === "sapling"
        ? 0.92
        : r.recipe.tree === "fern"
          ? 1.28
          : 0.83 + rng() * 0.19;
  if (w === 1) treeScale = Math.min(0.83, treeScale);
  b.parts.push(
    ...treeParts(
      r.id,
      r.recipe.tree,
      [treeX, rootY, treeZ],
      treeScale,
      r.seed,
      (r.plot.rotation * Math.PI) / 2,
      detail,
    ),
  );
  if (w * d >= 4 && terrain !== "wetland") {
    b.parts.push(
      ...treeParts(
        r.id,
        r.recipe.tree === "ancient" ? "sapling" : r.recipe.tree,
        [-0.62, rootY, -0.56],
        0.48,
        r.seed + 53,
        1.2,
        detail,
      ),
    );
    if (r.recipe.tree !== "ancient")
      b.parts.push(
        ...treeParts(
          r.id,
          "sapling",
          [0.57, h + 0.035, 0.51],
          0.55,
          r.seed + 23,
          2,
          detail,
        ),
      );
  }
  if (detail) {
    // Keep decorative objects on the perimeter, away from tree roots and water.
    for (let i = 0; i < 6 + w * d * 2; i++) {
      const side = i % 4,
        offset = rng() - 0.5;
      const x =
        side < 2 ? (side === 0 ? -1 : 1) * (w / 2 - 0.13) : offset * (w - 0.3);
      const z =
        side >= 2 ? (side === 2 ? -1 : 1) * (d / 2 - 0.13) : offset * (d - 0.3);
      const n = i % 6;
      if (n === 0) fern(b, x, h + 0.035, z, 0.2 + rng() * 0.08, rng() * 6);
      if (n === 1)
        b.add(
          "crown",
          [x, h + 0.09, z],
          [0.1, 0.08, 0.09],
          LEAVES[3 + (i % 3)],
          [0, rng() * 6, 0],
        );
      if (n === 2)
        b.add("rock", [x, h + 0.035, z], [0.07, 0.05, 0.06], "#b5bba4", [
          0,
          rng() * 5,
          0.2,
        ]);
      if (n === 3) {
        b.add("trunk", [x, h + 0.08, z], [0.016, 0.08, 0.016], "#eadcc0");
        b.add(
          "cap",
          [x, h + 0.12, z],
          [0.04, 0.025, 0.04],
          i % 2 ? "#dcabb6" : "#c7a479",
        );
        b.add(
          "trunk",
          [x + 0.06, h + 0.06, z + 0.025],
          [0.012, 0.05, 0.012],
          "#eadcc0",
        );
        b.add(
          "cap",
          [x + 0.06, h + 0.085, z + 0.025],
          [0.028, 0.02, 0.028],
          "#ddc5a0",
        );
      }
      if (n === 4)
        b.add("leaf", [x, h + 0.04, z], [0.1, 0.012, 0.042], "#b3b06f", [
          0,
          rng() * 6,
          0,
        ]);
      if (n === 5)
        for (let j = 0; j < 3; j++)
          b.add(
            "cone",
            [x + j * 0.028, h + 0.09, z],
            [0.016, 0.13 + rng() * 0.05, 0.022],
            "#89a576",
            [0, rng() * 6, (rng() - 0.5) * 0.4],
          );
    }
    if (terrain === "humus") {
      b.add(
        "trunk",
        [-w * 0.15, h + 0.09, d * 0.28],
        [0.15, 0.55, 0.16],
        "#a58a66",
        [0, 0, Math.PI / 2],
      );
      b.add(
        "trunk",
        [-w * 0.15 - 0.28, h + 0.09, d * 0.28],
        [0.12, 0.006, 0.12],
        "#dbcc9f",
        [0, 0, Math.PI / 2],
      );
      fern(b, -w * 0.15, h + 0.16, d * 0.28, 0.2, 0.5);
    }
    // Very low patches add relief without losing the square top surface.
    if (terrain !== "wetland")
      for (let i = 0; i < 3; i++)
        b.add(
          "crown",
          [(rng() - 0.5) * (w - 0.3), h + 0.012, (rng() - 0.5) * (d - 0.3)],
          [0.16 + rng() * 0.12, 0.022, 0.13 + rng() * 0.1],
          top,
        );
  }
  return b.parts;
}
