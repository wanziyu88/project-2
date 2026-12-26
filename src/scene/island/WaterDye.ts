import { HALF_X, HALF_Z, waterMask, smoothstep } from "./habitat";
import type { WaterStroke } from "./waterDynamics";

const W = 96,
  H = 74,
  N = W * H;
const dx = (2 * HALF_X) / W,
  dz = (2 * HALF_Z) / H;

// A passive dye in the island's local XZ plane. A stream function at cell
// corners gives equal incoming and outgoing water flux for each wet cell.
export class WaterDye {
  readonly width = W;
  readonly height = H;
  readonly pixels = new Uint8Array(N);
  private base = new Float32Array(N);
  private dye = new Float32Array(N);
  private next = new Float32Array(N);
  private flow = new Float32Array(N);
  private boundary = new Float32Array(N);
  private wet = new Uint8Array(N);
  private remaining = 0;

  constructor() {
    for (let i = 0; i < N; i++) {
      const x = ((i % W) + 0.5) * dx - HALF_X,
        z = (Math.floor(i / W) + 0.5) * dz - HALF_Z;
      if (
        i < W ||
        i >= N - W ||
        i % W === 0 ||
        i % W === W - 1 ||
        !waterMask(x, z)
      )
        continue;
      this.wet[i] = 1;
      const u = x / HALF_X,
        v = z / HALF_Z;
      const swirl =
        0.055 * Math.sin(4 * x + 2 * z) +
        0.04 * Math.sin(6 * z - 2 * x) +
        0.02 * Math.sin(9 * x + 7 * z);
      const radius = Math.hypot(u + 0.09, v + 0.11) + swirl;
      this.base[i] =
        (1 - smoothstep(0.52, 0.95, radius)) *
        (1 - smoothstep(0.76, 0.99, Math.hypot(u, v)));
    }
    for (let i = W + 1; i < N; i++) {
      if (
        this.wet[i] &&
        this.wet[i - 1] &&
        this.wet[i - W] &&
        this.wet[i - W - 1]
      )
        this.boundary[i] = waterMask(
          (i % W) * dx - HALF_X,
          Math.floor(i / W) * dz - HALF_Z,
        );
    }
    this.reset();
  }

  reset() {
    this.remaining = 0;
    this.flow.fill(0);
    this.dye.set(this.base);
    for (let i = 0; i < N; i++) this.pixels[i] = Math.round(255 * this.base[i]);
  }

  stir({ start, end, strength }: WaterStroke) {
    const sx = end[0] - start[0],
      sz = end[1] - start[1];
    const length = Math.hypot(sx, sz);
    if (!length || !strength) return;
    // A dragged segment creates a forward wake with return flow on both sides.
    const steps = Math.ceil(length / 0.18);
    for (let j = 0; j < steps; j++) {
      const x = start[0] + (sx * (j + 0.5)) / steps,
        z = start[1] + (sz * (j + 0.5)) / steps;
      for (let i = 0; i < N; i++) {
        if (!this.boundary[i]) continue;
        const a = (i % W) * dx - HALF_X - x,
          b = Math.floor(i / W) * dz - HALF_Z - z;
        const r2 = a * a + b * b;
        if (r2 > 1.44) continue;
        this.flow[i] +=
          (this.boundary[i] *
            strength *
            2.7 *
            (sx * b - sz * a) *
            Math.exp(-r2 / 0.22)) /
          steps;
      }
    }
    this.remaining = 9;
  }

  step(dt: number) {
    if (this.remaining <= 0 || dt <= 0) return false;
    this.remaining -= dt;
    if (this.remaining <= 0) {
      this.reset();
      return true;
    }
    // Limit the Courant number without clipping individual face velocities.
    let maxFlux = 0;
    for (let i = W; i < N; i++) {
      maxFlux = Math.max(
        maxFlux,
        Math.abs(this.flow[i] - this.flow[i - W]),
        Math.abs(this.flow[i] - this.flow[i - 1]),
      );
    }
    const rate = Math.min(1 / (dx * dz), 24 / Math.max(maxFlux, 1e-6));
    const steps = Math.ceil(dt * 64);
    const h = dt / steps;
    for (let n = 0; n < steps; n++) {
      this.next.set(this.dye);
      for (let i = 0; i < N; i++) {
        if (!this.wet[i]) continue;
        const corner = this.flow[i + W + 1];
        if (this.wet[i + 1])
          this.transfer(i, i + 1, (corner - this.flow[i + 1]) * rate, h);
        if (this.wet[i + W])
          this.transfer(i, i + W, (this.flow[i + W] - corner) * rate, h);
      }
      const decay = Math.exp(-2.15 * h),
        restore = 1 - Math.exp(-0.6 * h);
      for (let i = 0; i < N; i++) {
        this.flow[i] *= decay;
        // Slow exchange with the undisturbed water below the surface.
        this.dye[i] = this.next[i] + (this.base[i] - this.next[i]) * restore;
      }
    }
    for (let i = 0; i < N; i++) this.pixels[i] = Math.round(255 * this.dye[i]);
    return true;
  }

  private transfer(a: number, b: number, speed: number, dt: number) {
    const mass =
      dt *
      (speed * this.dye[speed > 0 ? a : b] +
        0.035 * Math.abs(speed) * (this.dye[a] - this.dye[b]));
    this.next[a] -= mass;
    this.next[b] += mass;
  }
}
