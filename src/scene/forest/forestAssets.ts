import { MAP_HEIGHT, MAP_UNIT, mapSurfaceHeight } from "./forestMapLayout";
import { Box3, Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { impactStyle } from "./forestPresentation";
import { hash, random, type ForestMemory, type TreeKind } from "./forestState";

export type Shape =
  "pinkTile" | "tile" | "box" | "trunk" | "cone" | "crown" | "rock" | "leaf" | "cap" | "water";
export type V3 = [number, number, number];
export type Part = {
  intro?: { unit: string; pivot: V3; ground: boolean };
  plantRoot?: V3;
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
  intro = { unit: "ground", pivot: [0, 0, 0] as V3, ground: true };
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
      intro: {
        ...this.intro,
        unit: `${this.id}/${this.intro.unit}`,
        pivot: [...this.intro.pivot],
      },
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
  const oldIntro = b.intro;
  b.intro = { unit: `fern-${x}-${z}`, pivot: [x, y, z], ground: false };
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
  b.intro = oldIntro;
}
/** Local coordinates keep even very distant plots precise after the render-origin shift. */
export function buildPlotParts(r: ForestMemory, detail = true): Part[] {
  if (r.mapVersion) return buildMapPlotParts(r, detail);
  const { w, d } = r.plot,
    influence = impactStyle(r),
    h = influence.height,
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
      b.intro = { unit: `pond-plant-${i}`, pivot: [x, h, z], ground: false };
      b.add("leaf", [x, h + 0.04, z], [0.08, 0.007, 0.07], "#709b71", [
        0,
        rng() * 6,
        0,
      ]);
      if (i === 0)
        b.add("cap", [x, h + 0.058, z], [0.024, 0.025, 0.024], "#e4c1cd");
    }
  }
  b.intro = { unit: "ground", pivot: [0, 0, 0], ground: true };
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
    b.intro = {
      unit: "rock-1",
      pivot: [-w * 0.19, h, -d * 0.23],
      ground: false,
    };
    b.add(
      "rock",
      [-w * 0.19, h + 0.11, -d * 0.23],
      [w * 0.29, 0.19, d * 0.24],
      "#9eaa95",
      [0.1, rng() * 2, 0.08],
    );
    b.intro = { unit: "rock-2", pivot: [w * 0.23, h, d * 0.21], ground: false };
    b.add(
      "rock",
      [w * 0.23, h + 0.06, d * 0.21],
      [0.2, 0.1, 0.17],
      "#cad0b7",
      [0.2, 1, 0.1],
    );
  }
  const makeTree: typeof treeParts = (...args) => {
    const parts = treeParts(...args),
      base = args[2];
    const m = new Matrix4(),
      scale = new Matrix4().makeScale(
        influence.crown,
        influence.tree,
        influence.crown,
      ),
      pos = new Vector3(),
      q = new Quaternion(),
      sz = new Vector3();
    for (const part of parts) {
      m.compose(
        pos.set(part.p[0] - base[0], part.p[1] - base[1], part.p[2] - base[2]),
        q.fromArray(part.q),
        sz.fromArray(part.s),
      ).premultiply(scale);
      m.decompose(pos, q, sz);
      part.intro = {
        unit: `${r.id}/tree-${args[4]}`,
        pivot: [...base],
        ground: false,
      };
      if (args[1] !== "snag") part.plantRoot = [...base];
      part.p = [pos.x + base[0], pos.y + base[1], pos.z + base[2]];
      part.q = q.toArray() as Part["q"];
      part.s = sz.toArray() as V3;
    }
    return parts;
  };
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
    ...makeTree(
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
      ...makeTree(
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
        ...makeTree(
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
      b.intro = {
        unit: `detail-${i}`,
        pivot: [x, h + 0.035, z],
        ground: false,
      };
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
    b.intro = {
      unit: "fallen-wood",
      pivot: [-w * 0.15, h, -d * 0.28],
      ground: false,
    };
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
    b.intro = { unit: "ground", pivot: [0, 0, 0], ground: true };
    if (terrain !== "wetland")
      for (let i = 0; i < 3; i++)
        b.add(
          "crown",
          [(rng() - 0.5) * (w - 0.3), h + 0.012, (rng() - 0.5) * (d - 0.3)],
          [0.16 + rng() * 0.12, 0.022, 0.13 + rng() * 0.1],
          top,
        );
  }
  const leafColor = new Color(influence.leaf);
  for (const part of b.parts) {
    if (part.intro) {
      part.intro.pivot[0] *= influence.footprint;
      part.intro.pivot[2] *= influence.footprint;
    }
    if (part.plantRoot) {
      part.plantRoot[0] *= influence.footprint;
      part.plantRoot[2] *= influence.footprint;
    }
    part.p[0] *= influence.footprint;
    part.p[2] *= influence.footprint;
    part.s[0] *= influence.footprint;
    part.s[2] *= influence.footprint;
    if (part.p[1] > rootY + 0.2) {
      if (["crown", "leaf", "cone"].includes(part.shape)) {
        const tone = new Color(part.color).getHSL({ h: 0, s: 0, l: 0 }).l;
        part.color = leafColor
          .clone()
          .multiplyScalar(0.92 + tone * 0.2)
          .getStyle();
      }
    }
  }
  // Keep complete geometry within its reserved parcel, including rotated crowns.
  const bounds = boundsForParts(b.parts);
  const fx = Math.min(
    1,
    ((w * influence.footprint) / 2 - 0.015) /
      Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x)),
  );
  const fz = Math.min(
    1,
    ((d * influence.footprint) / 2 - 0.015) /
      Math.max(Math.abs(bounds.min.z), Math.abs(bounds.max.z)),
  );
  for (const part of b.parts) {
    if (part.intro) {
      part.intro.pivot[0] *= fx;
      part.intro.pivot[2] *= fz;
    }
    if (part.plantRoot) {
      part.plantRoot[0] *= fx;
      part.plantRoot[2] *= fz;
    }
    part.p[0] *= fx;
    part.s[0] *= fx;
    part.p[2] *= fz;
    part.s[2] *= fz;
  }
  return b.parts;
}

export const HOME_TERRACE_HEIGHT = .56;

/** Personal homepage finish. The original geometry recipes also power standalone previews. */
export function buildHomePlotParts(record: ForestMemory, detail = true): Part[] {
  if (record.mapVersion) return buildMapPlotParts(record, detail);
  const parts = buildPlotParts(record, detail);
  const [base, rim] = parts;
  const pink = hash(record.id) % 9 === 0;
  const topColor = pink ? "#ffd9fc" : "#b1e9e4";
  base.color = "#edf5f3";
  rim.color = "#faffff";
  const surface: Part = {
    ...rim,
    shape: pink ? "pinkTile" : "tile",
    color: topColor,
    p: [rim.p[0], rim.p[1] + rim.s[1] / 2 + .003, rim.p[2]],
    s: [Math.max(.1, rim.s[0] - .035), .007, Math.max(.1, rim.s[2] - .035)],
  };
  for (const part of parts.slice(2)) {
    if (part.plantRoot && ["crown", "cone", "leaf"].includes(part.shape)) {
      const tone = new Color(part.color).getHSL({ h: 0, s: 0, l: 0 }).l;
      part.color = new Color("#74b7a3").lerp(new Color("#c3e7d8"), tone).getStyle();
    } else if (part.shape === "trunk" || (part.plantRoot && part.shape === "box")) {
      part.color = "#d1c4b7";
    } else if (part.shape === "water") {
      part.color = "#a6e2df";
    } else {
      part.color = new Color(part.color).lerp(new Color("#c0dfd3"), .58).getStyle();
    }
  }
  parts.push(surface);
  if (detail) {
    const h = rim.p[1] + rim.s[1] / 2 + .01;
    const x = rim.s[0] * .33, z = rim.s[2] * .31;
    for (let i = 0; i < 3; i++) {
      parts.push({
        ...rim, shape: "rock", color: i === 1 ? "#d7e7e3" : "#a6d4c3",
        p: [x - i * .095, h + .018, z - (i % 2) * .055],
        s: [.037 + .009 * i, .022 + .004 * i, .04],
      });
    }
  }
  const drop = impactStyle(record).height * (1 - HOME_TERRACE_HEIGHT);
  base.p[1] *= HOME_TERRACE_HEIGHT;
  base.s[1] *= HOME_TERRACE_HEIGHT;
  for (const part of parts.slice(1)) part.p[1] -= drop;
  // Intro pivots are shared by a plot's related layers.
  for (const pivot of new Set(parts.flatMap(({ intro }) => intro ? [intro.pivot] : []))) {
    pivot[1] = Math.max(0, pivot[1] - drop);
  }
  for (const part of parts) if (part.plantRoot) part.plantRoot[1] -= drop;
  return parts;
}

export function boundsForParts(parts: Part[]) {
  const box = new Box3(),
    matrix = new Matrix4(),
    pos = new Vector3(),
    q = new Quaternion(),
    scale = new Vector3();
  for (const part of parts) {
    const radius = ["crown", "rock", "leaf"].includes(part.shape) ? 1 : 0.5;
    matrix.compose(
      pos.fromArray(part.p),
      q.fromArray(part.q),
      scale.fromArray(part.s),
    );
    box.union(
      new Box3(
        new Vector3(-radius, -radius, -radius),
        new Vector3(radius, radius, radius),
      ).applyMatrix4(matrix),
    );
  }
  return box;
}
const boundsCache = new WeakMap<ForestMemory, Box3>();
export function plotModelBounds(r: ForestMemory) {
  let box = boundsCache.get(r);
  if (!box) {
    box = boundsForParts(buildPlotParts(r));
    boundsCache.set(r, box);
  }
  return box;
}

const treeBoundsCache = new WeakMap<ForestMemory, Box3>();
export function plotTreeBounds(record: ForestMemory) {
  let bounds = treeBoundsCache.get(record);
  if (!bounds) {
    const parts = buildHomePlotParts(record).filter((part) => part.plantRoot);
    bounds = boundsForParts(parts);
    treeBoundsCache.set(record, bounds);
  }
  return bounds;
}

/** Twelve reserved cells per task keep positions stable when impact changes. */
export function buildMapPlotParts(r: ForestMemory, detail = true): Part[] {
  const b = new Builder(r.id);
  const active = 2 + (r.impact ?? 3) * 2;
  const surface = mapSurfaceHeight(r);
  const rng = random(r.seed);
  const treeX = (rng()-.5)*.28, treeZ=(rng()-.5)*.42;
  const order = [4,7,3,6,5,8,1,10,0,9,2,11];
  for (let z=0; z<4; z++) for(let x=0; x<3; x++) {
    // Trim only exposed corners: shared project borders remain connected.
    const corner = (x===0 || x===2) && (z===0 || z===3);
    const exposed = r.mapEdges?.[x===2 ? 0 : 2] && r.mapEdges?.[z===3 ? 1 : 3];
    if (corner && exposed && (r.seed+x+z)%3===0) continue;
    const px=(x-1)*MAP_UNIT, pz=(z-1.5)*MAP_UNIT;
    const central = x===1 && (z===1 || z===2);
    const height = surface + (central ? 0 : ((r.seed+x+z)%3-1)*.025);
    b.intro = { unit: `cell-${x}-${z}`, pivot: [px,0,pz], ground: true };
    b.add("tile", [px,height/2,pz],
      [MAP_UNIT-.008,height,MAP_UNIT-.008], order.indexOf(z*3+x)<active ? "#91D2C6" : "#B8DED5");
  }
  const treeHeight = .68 + (r.impact ?? 3)*.12;
  const trees = treeParts(r.id, r.recipe.tree, [0, surface, 0], treeHeight, r.seed, r.plot.rotation, detail);
  const color = ["#279E82", "#79AC48", "#C79F3F"][r.seed%3];
  // Limit canopy width so proximity growth never carries it into its neighbor's parcel.
  const bounds = boundsForParts(trees);
  const horizontal = Math.min(1, .62/Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x)), .83/Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z)));
  for (const part of trees) {
    part.p[0]=part.p[0]*horizontal+treeX; part.p[2]=part.p[2]*horizontal+treeZ;
    part.s[0]*=horizontal; part.s[2]*=horizontal;
    part.color = ["crown","cone","leaf"].includes(part.shape) ? color : "#C9BCA9";
    part.plantRoot = [treeX,surface,treeZ];
    part.intro = { unit: `${r.id}/tree`, pivot: [treeX,surface,treeZ], ground: false };
  }
  b.parts.push(...trees.filter(part => !(r.recipe.tree === "snag" && part.shape === "crown")));
  return b.parts;
}
