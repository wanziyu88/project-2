import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  DECK_Y,
  forestTrees,
  groundHeight,
  LANDING,
  mainCrowns,
  stairSteps,
  STAIR_THICKNESS,
  STAIR_WIDTH,
  TERRAIN_X,
  TERRAIN_Z,
  TERRAIN_BOTTOM,
  terrainOutline,
} from "./cabinLayout";
import {
  resolveCabin,
  type CabinPalette,
  type CabinProgress,
} from "./cabinState";

type V = [number, number, number];
export type CabinBatch = {
  geometry: BufferGeometry;
  color: string;
  glow: boolean;
};
export class Builder {
  constructor(
    private readonly batchPaint = false,
    private readonly buildInLayers = false,
  ) {}
  private groups = new Map<string, BufferGeometry[]>();
  add(
    geometry: BufferGeometry,
    color: string,
    at: V = [0, 0, 0],
    rotation: V = [0, 0, 0],
    scale: V = [1, 1, 1],
    glow = false,
  ) {
    geometry.scale(...scale);
    geometry.rotateX(rotation[0]);
    geometry.rotateY(rotation[1]);
    geometry.rotateZ(rotation[2]);
    geometry.translate(...at);
    // The batches need matching attributes; every primitive here supplies normal + position.
    geometry.deleteAttribute("uv");
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    // Share a draw call within a module, preserving separate emissive materials.
    if (this.batchPaint && !glow) {
      const tint = new Color(color);
      const colors = new Float32Array(flat.getAttribute("position").count * 3);
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
      flat.setAttribute("color", new Float32BufferAttribute(colors, 3));
      color = "#ffffff";
    }
    let layer = 0;
    if (this.buildInLayers) {
      flat.computeBoundingBox();
      const bounds = flat.boundingBox!;
      layer = Math.floor((bounds.min.y + bounds.max.y) / 1.3);
    }
    const key = `${color}|${glow}|${layer}`;
    const group = this.groups.get(key) ?? [];
    group.push(flat);
    this.groups.set(key, group);
  }
  box(at: V, size: V, color: string, rotation: V = [0, 0, 0]) {
    this.add(new BoxGeometry(...size), color, at, rotation);
  }
  ball(at: V, scale: V, color: string, detail = 0) {
    this.add(
      new IcosahedronGeometry(1, detail),
      color,
      at,
      [0, 0.24, 0.1],
      scale,
    );
  }
  cylinder(
    at: V,
    top: number,
    bottom: number,
    height: number,
    color: string,
    segments = 8,
  ) {
    this.add(new CylinderGeometry(top, bottom, height, segments), color, at);
  }
  beam(a: V, b: V, radius: number, color: string, round = false) {
    const start = new Vector3(...a),
      end = new Vector3(...b),
      dir = end.clone().sub(start);
    const g = round
      ? new CylinderGeometry(radius * 0.78, radius, dir.length(), 7)
      : new BoxGeometry(radius * 2, dir.length(), radius * 2);
    g.applyMatrix4(
      new Matrix4().compose(
        start.add(end).multiplyScalar(0.5),
        new Quaternion().setFromUnitVectors(
          new Vector3(0, 1, 0),
          dir.normalize(),
        ),
        new Vector3(1, 1, 1),
      ),
    );
    this.add(g, color);
  }
  finish(): CabinBatch[] {
    return [...this.groups]
      .sort(([a], [b]) => Number(a.split("|")[2]) - Number(b.split("|")[2]))
      .map(([key, parts]) => {
      const geometry = mergeGeometries(parts)!;
      parts.forEach((g) => g.dispose());
      geometry.computeBoundingSphere();
      const [color, glow] = key.split("|");
      return { geometry, color, glow: glow === "true" };
    });
  }
}

function terrain(b: Builder, p: CabinPalette) {
  const n = 80,
    rings = 24,
    positions: number[] = [],
    colors: number[] = [];
  function point(r: number, i: number): V {
    const angle = (i / n) * Math.PI * 2;
    const irregular = terrainOutline(angle);
    const x = Math.cos(angle) * TERRAIN_X * r * irregular,
      z = Math.sin(angle) * TERRAIN_Z * r * irregular;
    return [x, groundHeight(x, z), z];
  }
  function tri(a: V, c: V, d: V, color: string, tint = 0) {
    const col = new Color(color).offsetHSL(0, 0, tint);
    for (const v of [a, c, d]) {
      positions.push(...v);
      colors.push(col.r, col.g, col.b);
    }
  }
  for (let r = 0; r < rings; r++)
    for (let i = 0; i < n; i++) {
      const a = point(r / rings, i),
        c = point(r / rings, i + 1),
        d = point((r + 1) / rings, i),
        e = point((r + 1) / rings, i + 1);
      const color = r / rings > 0.78 ? p.soil : p.ground;
      if (r > 0) tri(a, c, d, color, Math.sin(i * 7 + r) * 0.009);
      tri(c, e, d, color, Math.cos(i * 3 + r) * 0.009);
      if (r === rings - 1) {
        tri([0, TERRAIN_BOTTOM, 0], d, e, p.soil);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  // Terrain has vertex colors and is kept separate from the solid-color batches.
  b.add(g, "#ffffff");
}

function trunk(b: Builder, p: CabinPalette) {
  b.beam(
    [0, groundHeight(0, -0.36) - 0.04, -0.36],
    [0.08, 1.3, -0.48],
    0.34,
    p.bark,
    true,
  );
  b.beam([0.08, 1.3, -0.48], [0.1, 1.82, -1.42], 0.28, p.bark, true);
  b.beam([0.1, 1.82, -1.42], [0.2, 3.6, -1.92], 0.25, p.bark, true);
  b.beam([0.2, 3.6, -1.92], [0, 5.45, -2.02], 0.19, p.bark, true);
  for (const [i, crown] of mainCrowns.entries()) {
    b.beam(
      [0.18, 3.35 + i * 0.12, -1.88],
      [crown.at[0], crown.at[1] - 0.35, crown.at[2]],
      0.12,
      p.bark,
      true,
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.beam(
      [0.02, 0.55, -0.37],
      [
        Math.sin(a) * 0.74,
        groundHeight(Math.sin(a) * 0.74, Math.cos(a) * 0.65 - 0.37),
        Math.cos(a) * 0.65 - 0.37,
      ],
      0.12,
      p.bark,
      true,
    );
  }
  for (let i = 0; i < 5; i++)
    b.beam(
      [
        Math.sin(i * 1.2) * 0.25,
        groundHeight(
          Math.sin(i * 1.2) * 0.25,
          -0.36 + Math.cos(i * 1.2) * 0.25,
        ) + 0.06,
        -0.36 + Math.cos(i * 1.2) * 0.25,
      ],
      [Math.sin(i * 1.2) * 0.22, 1.2, -0.46 + Math.cos(i * 1.2) * 0.22],
      0.012,
      p.barkLight,
    );
}

export type CabinTree = {
  parts: CabinBatch[];
  origin: V;
  height: number;
  main: boolean;
};
function forest(b: Builder, node: number, p: CabinPalette): CabinTree[] {
  if (node === 0) {
    forestTrees.forEach((t) => {
      b.cylinder(
        [t.x, groundHeight(t.x, t.z) + 0.015, t.z],
        0.12,
        0.12,
        0.025,
        p.moss,
      );
    });
    return [];
  }
  const trees: CabinTree[] = [];
  const main = new Builder();
  trunk(main, p);
  main.beam([0.18, 3.35, -1.88], [-2.65, 3.65, -1.6], 0.055, p.bark, true);
  if (node >= 0.6)
    mainCrowns.forEach((c) =>
      main.ball([...c.at], [...c.scale], p[c.color], 1),
    );
  trees.push({
    parts: main.finish(),
    origin: [0.18, 3.35, -1.88],
    height: 3.5,
    main: true,
  });
  const count = node === 0.3 ? 4 : node === 0.6 ? 7 : forestTrees.length;
  forestTrees.slice(0, count).forEach((t, i) => {
    const y = groundHeight(t.x, t.z);
    const tree = new Builder();
    tree.beam(
      [t.x, y, t.z],
      [t.x + 0.025, y + t.height * 0.88, t.z],
      0.07,
      p.bark,
      true,
    );
    if (node < 0.6) {
      trees.push({
        parts: tree.finish(),
        origin: [t.x, y, t.z],
        height: t.height,
        main: false,
      });
      return;
    }
    const color = p[t.color];
    if (t.kind === "fir") {
      for (let j = 0; j < 3; j++)
        tree.add(
          new ConeGeometry(t.radius * (1 - j * 0.2), t.height * 0.52, 7),
          color,
          [t.x, y + t.height * (0.48 + j * 0.17), t.z],
          [0, i + j * 0.3, 0],
        );
    } else {
      tree.ball(
        [t.x, y + t.height * 0.8, t.z],
        [t.radius, t.height * 0.28, t.radius * 0.85],
        color,
        1,
      );
      tree.ball(
        [t.x - 0.2, y + t.height * 0.62, t.z + 0.07],
        [t.radius * 0.65, t.height * 0.2, t.radius * 0.65],
        i % 2 ? p.gold : p.mint,
        1,
      );
    }
    trees.push({
      parts: tree.finish(),
      origin: [t.x, y, t.z],
      height: t.height,
      main: false,
    });
    if (node === 1)
      for (let j = 0; j < 3; j++)
        b.ball(
          [
            t.x + Math.sin(j * 2.1) * 0.25,
            groundHeight(
              t.x + Math.sin(j * 2.1) * 0.25,
              t.z + Math.cos(j * 2.1) * 0.25,
            ) + 0.045,
            t.z + Math.cos(j * 2.1) * 0.25,
          ],
          [0.2, 0.1, 0.15],
          p.moss,
        );
  });
  return trees;
}

function roofY(x: number) {
  const t = Math.abs(x) / 1.23;
  return 4.69 - 1.65 * t + 0.18 * t * t;
}

function roof(b: Builder, p: CabinPalette, complete: boolean) {
  // Piecewise curved eaves; the roof and shingle courses follow the same profile.
  for (const side of [-1, 1])
    for (let row = 0; row < 9; row++) {
      const a = (row / 9) * 1.23,
        c = ((row + 1) / 9) * 1.23;
      const center = (a + c) / 2,
        slope = Math.atan2(roofY(c) - roofY(a), c - a) * side;
      const length = Math.hypot(c - a, roofY(c) - roofY(a));
      b.box(
        [center * side, (roofY(a) + roofY(c)) / 2, -0.375],
        [length + 0.025, 0.065, 2.17],
        p.roofDark,
        [0, 0, slope],
      );
      if (complete)
        for (let tile = 0; tile < 10; tile++) {
          b.box(
            [
              center * side,
              (roofY(a) + roofY(c)) / 2 + 0.047,
              -1.35 + tile * 0.215,
            ],
            [length + 0.036, 0.045, 0.206],
            (row + tile) % 4 === 0 ? p.roofLight : p.roof,
            [0, 0, slope],
          );
        }
      else
        b.box(
          [center * side, (roofY(a) + roofY(c)) / 2 + 0.035, -0.375],
          [length + 0.012, 0.025, 2.17],
          p.roof,
          [0, 0, slope],
        );
      if (complete)
        for (const z of [-1.48, 0.73])
          b.beam(
            [side * a, roofY(a) - 0.025, z],
            [side * c, roofY(c) - 0.025, z],
            0.053,
            p.woodDark,
          );
    }
  b.beam([0, 4.72, -1.5], [0, 4.72, 0.76], 0.065, p.roofDark);
}

function rail(b: Builder, a: V, c: V, p: CabinPalette) {
  const length = new Vector3(...a).distanceTo(new Vector3(...c));
  const count = Math.ceil(length / 0.42);
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      at: V = [a[0] + (c[0] - a[0]) * t, a[1], a[2] + (c[2] - a[2]) * t];
    b.beam(at, [at[0], at[1] + 0.57, at[2]], 0.028, p.woodDark);
    b.ball([at[0], at[1] + 0.59, at[2]], [0.045, 0.035, 0.045], p.woodLight);
  }
  for (const h of [0.24, 0.52])
    b.beam([a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]], 0.022, p.wood);
}

function windowFront(
  b: Builder,
  p: CabinPalette,
  x: number,
  y: number,
  z: number,
  lit: boolean,
) {
  b.add(
    new BoxGeometry(0.44, 0.46, 0.025),
    lit ? p.glow : p.glass,
    [x, y, z],
    [0, 0, 0],
    [1, 1, 1],
    lit,
  );
  for (const dx of [-0.25, 0.25, 0])
    b.box([x + dx, y, z + 0.03], [0.035, 0.55, 0.055], p.ink);
  for (const dy of [-0.27, 0, 0.27])
    b.box([x, y + dy, z + 0.03], [0.53, 0.035, 0.055], p.ink);
  b.box([x, y - 0.3, z + 0.09], [0.65, 0.065, 0.2], p.woodLight);
  for (const dx of [-0.37, 0.37]) {
    b.box([x + dx, y, z + 0.018], [0.15, 0.55, 0.05], p.roof);
    for (let i = 0; i < 5; i++)
      b.box(
        [x + dx, y - 0.21 + i * 0.105, z + 0.055],
        [0.14, 0.028, 0.027],
        p.roofLight,
      );
  }
}

function house(b: Builder, node: number, p: CabinPalette, lit: boolean) {
  if (!node) {
    for (const x of [-0.8, 0.8])
      b.cylinder(
        [x, groundHeight(x, -0.4) + 0.055, -0.4],
        0.035,
        0.035,
        0.1,
        p.woodDark,
      );
    b.beam(
      [-0.8, groundHeight(-0.8, -0.4) + 0.1, -0.4],
      [0.8, groundHeight(0.8, -0.4) + 0.1, -0.4],
      0.012,
      p.cream,
    );
    return;
  }
  // Main load-bearing junction is on the main trunk, below the continuous deck.
  for (const x of [-1.3, 1.3])
    for (const z of [-1.15, 0.77])
      b.beam([0, 0.8, -0.38], [x, 1.77, z], 0.1, p.woodDark);
  for (const z of [-1.35, 0.93])
    b.box([0, 1.75, z], [3.25, 0.15, 0.15], p.woodDark);
  for (let i = 0; i < 18; i++)
    b.box(
      [-1.51 + i * 0.177, DECK_Y - 0.06, -0.2],
      [0.166, 0.12, 2.7],
      i % 3 ? p.wood : p.woodLight,
    );
  for (const x of [-0.95, 0.95])
    for (const z of [-1.2, 0.45])
      b.box([x, 2.62, z], [0.105, 1.45, 0.105], p.woodDark);
  for (const z of [-1.2, 0.45]) {
    b.beam([-0.97, 3.34, z], [0, 4.64, z], 0.065, p.woodDark);
    b.beam([0.97, 3.34, z], [0, 4.64, z], 0.065, p.woodDark);
    b.box([0, 3.34, z], [2.02, 0.1, 0.1], p.woodDark);
  }
  b.beam([0, 4.64, -1.2], [0, 4.64, 0.45], 0.055, p.woodDark);
  if (node < 0.6) return;
  // Horizontal cladding around actual openings: door, front window, rear window.
  for (let i = 0; i < 11; i++) {
    const y = DECK_Y + 0.065 + i * 0.128;
    b.box(
      [-0.95, y, -0.375],
      [0.09, 0.119, 1.65],
      i % 3 ? p.wood : p.woodLight,
    );
    b.box([0.95, y, -0.375], [0.09, 0.119, 1.65], i % 3 ? p.wood : p.woodLight);
    // Door extends from x=-.68 to -.10, window from .16 to .72.
    if (y < 3.07) {
      b.box([-0.82, y, 0.45], [0.26, 0.119, 0.09], p.woodLight);
      b.box([0.02, y, 0.45], [0.23, 0.119, 0.09], p.woodLight);
      if (y < 2.5 || y > 3.03)
        b.box([0.44, y, 0.45], [0.57, 0.119, 0.09], p.woodLight);
      b.box([0.84, y, 0.45], [0.22, 0.119, 0.09], p.woodLight);
    } else b.box([0, y, 0.45], [1.9, 0.119, 0.09], p.woodLight);
    if (y < 2.5 || y > 3.03) b.box([0, y, -1.2], [1.9, 0.119, 0.09], p.wood);
    else
      for (const x of [-0.61, 0.61])
        b.box([x, y, -1.2], [0.68, 0.119, 0.09], p.wood);
  }
  // Both gables are real solid geometry, with an inset circular attic window in front.
  for (const z of [-1.245, 0.4]) {
    const s = new Shape();
    s.moveTo(-0.95, 3.32);
    s.lineTo(0.95, 3.32);
    s.lineTo(0, 4.62);
    s.closePath();
    b.add(
      new ExtrudeGeometry(s, { depth: 0.095, bevelEnabled: false }),
      p.woodLight,
      [0, 0, z],
    );
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.185,
        height = (1 - Math.abs(x) / 0.95) * 1.26;
      b.box(
        [x, 3.34 + height / 2, z + 0.105],
        [0.018, height, 0.018],
        p.woodDark,
      );
    }
  }
  roof(b, p, node === 1);
  if (node < 1) {
    // The glazing already exists at the shell stage; finish-stage frames come later.
    for (const [x, z] of [
      [0.44, 0.47],
      [0, -1.23],
    ])
      b.add(
        new BoxGeometry(0.5, 0.52, 0.025),
        lit ? p.glow : p.glass,
        [x, 2.76, z],
        [0, 0, 0],
        [1, 1, 1],
        lit,
      );
    return;
  }
  const door = new Shape();
  door.moveTo(-0.28, 0);
  door.lineTo(0.28, 0);
  door.lineTo(0.28, 0.96);
  door.quadraticCurveTo(0, 1.19, -0.28, 0.96);
  door.closePath();
  b.add(
    new ExtrudeGeometry(door, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    }),
    p.roof,
    [-0.39, DECK_Y, 0.47],
  );
  for (let i = 0; i < 5; i++)
    b.box([-0.61 + i * 0.11, 2.36, 0.54], [0.012, 0.89, 0.012], p.roofDark);
  for (const x of [-0.7, -0.08])
    b.box([x, 2.47, 0.52], [0.055, 1.14, 0.09], p.woodDark);
  b.box([-0.39, 3.05, 0.52], [0.68, 0.07, 0.09], p.woodDark);
  b.add(new SphereGeometry(0.032, 8, 6), p.gold, [-0.2, 2.42, 0.57]);
  b.box([-0.39, DECK_Y + 0.025, 0.6], [0.7, 0.05, 0.25], p.woodDark);
  windowFront(b, p, 0.44, 2.76, 0.49, lit);
  // Rear window components are built facing outward, without changing winding.
  const back = new Builder();
  windowFront(back, p, 0, 2.76, 0.49, lit);
  for (const part of back.finish()) {
    part.geometry.rotateY(Math.PI);
    part.geometry.translate(0, 0, -0.75);
    b.add(
      part.geometry,
      part.color,
      [0, 0, 0],
      [0, 0, 0],
      [1, 1, 1],
      part.glow,
    );
  }
  b.add(
    new CylinderGeometry(0.16, 0.16, 0.035, 10),
    p.ink,
    [0, 3.78, 0.527],
    [Math.PI / 2, 0, 0],
  );
  b.add(
    new CylinderGeometry(0.125, 0.125, 0.04, 10),
    lit ? p.glow : p.glass,
    [0, 3.78, 0.55],
    [Math.PI / 2, 0, 0],
    [1, 1, 1],
    lit,
  );
  b.box([0, 3.78, 0.58], [0.025, 0.27, 0.025], p.woodDark);
  b.box([0, 3.78, 0.58], [0.27, 0.025, 0.025], p.woodDark);
  rail(b, [-1.55, DECK_Y, 1.1], [1.55, DECK_Y, 1.1], p);
  rail(b, [-1.55, DECK_Y, -1.5], [-1.55, DECK_Y, 1.1], p);
  rail(b, [-1.55, DECK_Y, -1.5], [1.55, DECK_Y, -1.5], p);
  rail(b, [1.55, DECK_Y, 0.7], [1.55, DECK_Y, 1.1], p);
  rail(b, [1.55, DECK_Y, -1.5], [1.55, DECK_Y, -0.02], p);
  // A little canopy over the side window is deliberately outside the stair landing.
  b.box([1.025, 2.78, -0.5], [0.025, 0.44, 0.5], lit ? p.glow : p.glass);
  for (const z of [-0.77, -0.5, -0.23])
    b.box([1.05, 2.78, z], [0.04, 0.52, 0.03], p.ink);
  for (const y of [2.52, 3.04])
    b.box([1.05, y, -0.5], [0.04, 0.035, 0.56], p.ink);
  b.box([1.1, 2.48, -0.5], [0.23, 0.065, 0.67], p.woodLight);
}

function stairs(b: Builder, node: number, p: CabinPalette) {
  if (node === 0) {
    const s = stairSteps[0];
    b.box(
      [s.x, groundHeight(s.x, s.z) + 0.015, s.z],
      [0.55, 0.025, 0.28],
      p.moss,
      [0, s.yaw, 0],
    );
    return;
  }
  const edge = (index: number, side: number, height: number): V => {
    const s = stairSteps[index];
    return [
      s.x + s.across.x * side * 0.27,
      s.top + height,
      s.z + s.across.z * side * 0.27,
    ];
  };
  for (const side of [-1, 1])
    for (let i = 0; i < stairSteps.length - 1; i++)
      b.beam(edge(i, side, -0.1), edge(i + 1, side, -0.1), 0.045, p.woodDark);
  stairSteps.slice(0, node === 0.3 ? 4 : undefined).forEach((s) => {
    b.box(
      [s.x, s.top - STAIR_THICKNESS / 2, s.z],
      [STAIR_WIDTH, STAIR_THICKNESS, s.depth],
      p.woodLight,
      [0, s.yaw, 0],
    );
    b.box(
      [s.x, s.top + 0.002, s.z],
      [STAIR_WIDTH - 0.03, 0.009, 0.012],
      p.woodDark,
      [0, s.yaw, 0],
    );
  });
  for (const i of [0, 4, 8, 12, 15])
    for (const side of [-1, 1]) {
      const s = edge(i, side, -0.12),
        y = groundHeight(s[0], s[2]);
      b.beam([s[0], y, s[2]], s, 0.035, p.woodDark);
    }
  if (node >= 0.6) {
    b.box(
      [LANDING.x, DECK_Y - 0.06, LANDING.z],
      [LANDING.width, 0.12, LANDING.depth],
      p.wood,
    );
    for (const z of [0.1, 0.22, 0.34, 0.46])
      b.box([LANDING.x, DECK_Y + 0.002, z], [0.65, 0.007, 0.012], p.woodDark);
  }
  if (node < 1) return;
  for (const side of [-1, 1]) {
    for (const i of [0, 3, 6, 9, 12, 15])
      b.beam(edge(i, side, -0.03), edge(i, side, 0.58), 0.027, p.woodDark);
    for (let i = 0; i < stairSteps.length - 1; i++)
      for (const h of [0.26, 0.55])
        b.beam(edge(i, side, h), edge(i + 1, side, h), 0.023, p.wood);
  }
  rail(b, [1.58, DECK_Y, 0.04], [2.2, DECK_Y, 0.04], p);
}

function pot(
  b: Builder,
  p: CabinPalette,
  x: number,
  y: number,
  z: number,
  flowers: boolean,
) {
  b.cylinder([x, y + 0.12, z], 0.13, 0.09, 0.24, p.apricot, 10);
  b.cylinder([x, y + 0.245, z], 0.14, 0.14, 0.04, p.woodLight, 10);
  b.cylinder([x, y + 0.267, z], 0.116, 0.116, 0.012, p.bark, 10);
  if (!flowers) return;
  for (let j = 0; j < 5; j++) {
    const dx = Math.sin(j * 2.4) * 0.12,
      dz = Math.cos(j * 2.4) * 0.12,
      h = 0.39 + (j % 2) * 0.07;
    b.beam([x, y + 0.25, z], [x + dx, y + h, z + dz], 0.009, p.roofDark);
    b.ball(
      [x + dx * 0.7, y + 0.32, z + dz * 0.7],
      [0.09, 0.025, 0.035],
      p.roof,
    );
    b.ball(
      [x + dx, y + h, z + dz],
      [0.065, 0.045, 0.06],
      j % 2 ? p.cream : p.pink,
      1,
    );
  }
}

function details(
  b: Builder,
  state: ReturnType<typeof resolveCabin>,
  p: CabinPalette,
) {
  const n = state.nodes.details;
  if (!n) return;
  [
    [-1.1, 0.2],
    [-0.85, 0.05],
    [-0.7, 0.22],
    [2.3, -0.2],
    [-2.0, 1.7],
  ].forEach(([x, z], i) =>
    b.ball(
      [x, groundHeight(x, z) + 0.08, z],
      [0.25 - i * 0.02, 0.16, 0.21],
      p.stone,
      1,
    ),
  );
  for (let i = 0; i < (n === 0.3 ? 18 : 42); i++) {
    const a = i * 2.399,
      r = 1.6 + (i % 7) * 0.18,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r * 0.83;
    b.add(
      new IcosahedronGeometry(1, 0),
      i % 3 ? p.gold : p.apricot,
      [x, groundHeight(x, z) + 0.014, z],
      [0, a, 0.06],
      [0.09, 0.012, 0.045],
    );
  }
  // A ground path leads to the first tread without floating above the terrain.
  for (let i = 0; i < 4; i++) {
    const x = -0.85 + i * 0.18,
      z = 2.55 - i * 0.045;
    b.ball([x, groundHeight(x, z) + 0.015, z], [0.13, 0.04, 0.105], p.cream);
  }
  if (state.platformDetails) {
    pot(b, p, -1.23, DECK_Y, 0.76, state.platformDetails >= 0.6);
    pot(b, p, 1.24, DECK_Y, -0.93, state.platformDetails >= 0.6);
  }
  if (state.platformDetails >= 0.6) {
    for (const x of [0.68, 1.02])
      for (const z of [0.64, 0.92])
        b.box([x, DECK_Y + 0.15, z], [0.045, 0.3, 0.045], p.woodDark);
    b.box([0.85, DECK_Y + 0.33, 0.78], [0.52, 0.07, 0.43], p.woodLight);
    b.box([0.85, DECK_Y + 0.38, 0.78], [0.44, 0.04, 0.34], p.pink);
    // A few exterior wood logs, away from stair clearance.
    for (let i = 0; i < 4; i++) {
      b.beam(
        [
          -1.02,
          groundHeight(-1.02, 0.68 + (i % 2) * 0.18) +
            0.085 +
            (i > 1 ? 0.15 : 0),
          0.68 + (i % 2) * 0.18,
        ],
        [
          -1.65,
          groundHeight(-1.65, 0.68 + (i % 2) * 0.18) +
            0.085 +
            (i > 1 ? 0.15 : 0),
          0.68 + (i % 2) * 0.18,
        ],
        0.09,
        p.bark,
        true,
      );
    }
    if (state.house === 1) pot(b, p, 0.44, 2.49, 0.66, true);
  }
  if (state.platformDetails === 1) {
    b.box(
      [0.84, DECK_Y + 0.425, 0.77],
      [0.23, 0.05, 0.17],
      p.roof,
      [0, 0.12, 0],
    );
    b.box(
      [0.85, DECK_Y + 0.466, 0.77],
      [0.21, 0.025, 0.15],
      p.cream,
      [0, 0.12, 0],
    );
    // Hanging lantern and wind chime are attached to the eave beam.
    b.beam(
      [-0.88, roofY(0.88) - 0.03, 0.66],
      [-0.88, 3.03, 0.66],
      0.009,
      p.ink,
    );
    b.box([-0.88, 2.96, 0.66], [0.14, 0.17, 0.12], p.ink);
    b.add(
      new BoxGeometry(0.105, 0.12, 0.125),
      p.glow,
      [-0.88, 2.96, 0.66],
      [0, 0, 0],
      [1, 1, 1],
      true,
    );
    b.add(
      new ConeGeometry(0.115, 0.08, 4),
      p.ink,
      [-0.88, 3.08, 0.66],
      [0, Math.PI / 4, 0],
    );
    for (let i = 0; i < 3; i++)
      b.beam(
        [1.14, 3.23, 0.22 + i * 0.06],
        [1.14, 2.99 - i * 0.035, 0.22 + i * 0.06],
        0.008,
        p.gold,
      );
  }
  if (state.stairDecor) {
    const s = stairSteps[8],
      x = s.x + s.across.x * 0.34,
      z = s.z + s.across.z * 0.34;
    b.beam(
      [s.x + s.across.x * 0.25, s.top, z],
      [x, s.top + 0.55, z],
      0.02,
      p.woodDark,
    );
    b.beam([x, s.top + 0.55, z], [x, s.top + 0.2, z], 0.008, p.ink);
    b.ball([x, s.top + 0.15, z], [0.07, 0.12, 0.07], p.apricot);
  }
}

export function buildCabin(progress: CabinProgress, palette: CabinPalette, buildInLayers = false) {
  const state = resolveCabin(progress),
    body = new Builder(true),
    base = new Builder();
  terrain(base, palette);
  const trees = forest(body, state.nodes.forest, palette);
  const home = new Builder(true, buildInLayers),
    steps = new Builder(true, buildInLayers),
    decor = new Builder(true, buildInLayers);
  house(home, state.house, palette, state.warmWindows);
  stairs(steps, state.stairs, palette);
  details(decor, state, palette);
  // Keep batches separate even when two modules share the same paint.
  const modules = {
    forest: body.finish(),
    house: home.finish(),
    stairs: steps.finish(),
    details: decor.finish(),
  };
  return {
    modules,
    body: Object.values(modules).flat(),
    trees,
    terrain: base.finish(),
    state,
  };
}
