import type {
  BehaviourContext,
  BehaviourId,
  FieldVortex,
  Particle,
  SimulationBounds,
} from '../types/playground';
import { curlNoise2D } from './noise.ts';

export function createInitialVortices(count = 3): FieldVortex[] {
  const vortices: FieldVortex[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const dist = 0.2 + Math.random() * 0.16;
    vortices.push({
      nx: 0.5 + Math.cos(angle) * dist,
      ny: 0.5 + Math.sin(angle) * dist,
      strength: (i % 2 === 0 ? 1 : -1) * (0.9 + Math.random() * 0.55),
      phase: Math.random() * Math.PI * 2,
      speed: 0.14 + Math.random() * 0.12,
      radius: 0.24 + Math.random() * 0.14,
    });
  }
  return vortices;
}

export function createParticle(
  index: number,
  total: number,
  bounds: SimulationBounds,
  paletteLength: number,
  behaviour: BehaviourId,
  spawnOrigin?: { x: number; y: number },
): Particle {
  const width = Math.max(1, bounds.width);
  const height = Math.max(1, bounds.height);
  const minDim = Math.min(width, height);
  const seed = Math.random() * 10000;
  const ratio = total > 0 ? index / total : Math.random();

  // Golden-ratio distribution for balanced organic coverage in spatial modes
  const homeX = 0.04 + Math.random() * 0.92;
  const homeY = 0.04 + Math.random() * 0.92;

  const isBokeh = Math.random() < 0.11 ? 1 : 0;
  const sizeFactor = isBokeh
    ? 1.9 + Math.random() * 1.9
    : 0.62 + Math.random() * 0.95;

  // Bias outer/inner rings softly in Orbit so it mirrors layered silk bands
  const radialBand = Math.pow(Math.random(), 0.72);
  const orbitRadius = 0.14 + radialBand * 0.34;
  const orbitAngle = ratio * Math.PI * 2 * 5 + (Math.random() - 0.5) * 0.6;
  const orbitSpeed = (0.34 + (1 - radialBand) * 0.42) * (Math.random() < 0.12 ? -1 : 1);
  const orbitTilt = (Math.random() - 0.5) * Math.PI * 0.92;

  let x = homeX * width;
  let y = homeY * height;
  let vx = 0;
  let vy = 0;
  let age = Math.random() * 2.4;
  let maxAge = 2.0 + Math.random() * 2.4;
  let spawned = false;

  if (spawnOrigin) {
    spawned = true;
    const angle = Math.random() * Math.PI * 2;
    if (behaviour === 'burst') {
      const tier = Math.random();
      const speedMag =
        tier < 0.18
          ? 240 + Math.random() * 220
          : tier < 0.72
            ? 90 + Math.random() * 190
            : 25 + Math.random() * 85;
      x = spawnOrigin.x + Math.cos(angle) * (2 + Math.random() * 6);
      y = spawnOrigin.y + Math.sin(angle) * (2 + Math.random() * 6);
      vx = Math.cos(angle) * speedMag;
      vy = Math.sin(angle) * speedMag;
      age = 0;
      maxAge = 1.4 + Math.random() * 2.2;
    } else if (behaviour === 'orbit') {
      const spread = 8 + Math.random() * 34;
      x = spawnOrigin.x + Math.cos(angle) * spread;
      y = spawnOrigin.y + Math.sin(angle) * spread;
      vx = -Math.sin(angle) * (80 + Math.random() * 90);
      vy = Math.cos(angle) * (80 + Math.random() * 90);
    } else {
      const spread = 6 + Math.random() * 28;
      x = spawnOrigin.x + Math.cos(angle) * spread;
      y = spawnOrigin.y + Math.sin(angle) * spread;
      vx = Math.cos(angle) * (40 + Math.random() * 110);
      vy = Math.sin(angle) * (40 + Math.random() * 110);
    }
  } else if (behaviour === 'orbit') {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const r = minDim * orbitRadius;
    const cosT = Math.cos(orbitTilt);
    const sinT = Math.sin(orbitTilt);
    const lx = Math.cos(orbitAngle) * r * 1.12;
    const ly = Math.sin(orbitAngle) * r * 0.68;
    x = cx + lx * cosT - ly * sinT;
    y = cy + lx * sinT + ly * cosT;
    vx = -Math.sin(orbitAngle) * 70 * Math.sign(orbitSpeed);
    vy = Math.cos(orbitAngle) * 50 * Math.sign(orbitSpeed);
  } else if (behaviour === 'burst') {
    const cx = width * (0.28 + Math.random() * 0.44);
    const cy = height * (0.28 + Math.random() * 0.44);
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * minDim * 0.34;
    x = cx + Math.cos(angle) * radius;
    y = cy + Math.sin(angle) * radius;
    const speedMag = 35 + Math.random() * 155;
    vx = Math.cos(angle) * speedMag;
    vy = Math.sin(angle) * speedMag;
  } else if (behaviour === 'attraction') {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const angle = Math.random() * Math.PI * 2;
    const r = (0.1 + Math.random() * 0.42) * minDim;
    x = cx + Math.cos(angle) * r * 1.15;
    y = cy + Math.sin(angle) * r * 0.85;
    vx = -Math.sin(angle) * (40 + Math.random() * 45);
    vy = Math.cos(angle) * (40 + Math.random() * 45);
  }

  return {
    x,
    y,
    px: x,
    py: y,
    vx,
    vy,
    homeX,
    homeY,
    orbitRadius,
    orbitAngle,
    orbitSpeed,
    orbitTilt,
    sizeFactor,
    alpha: isBokeh ? 0.24 + Math.random() * 0.26 : 0.45 + Math.random() * 0.52,
    colorIndex: Math.floor(Math.random() * Math.max(1, paletteLength)),
    bokeh: isBokeh,
    age,
    maxAge,
    seed,
    spawned,
  };
}

/**
 * Gently seeds particles into the characteristic visual silhouette of a new behaviour
 * without teleporting them jarring distances unless requested.
 */
export function retargetParticlesForBehaviour(
  particles: Particle[],
  bounds: SimulationBounds,
  behaviour: BehaviourId,
): void {
  const width = Math.max(1, bounds.width);
  const height = Math.max(1, bounds.height);
  const minDim = Math.min(width, height);
  const cx = width * 0.5;
  const cy = height * 0.5;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.px = p.x;
    p.py = p.y;

    if (behaviour === 'repulsion') {
      p.homeX = 0.05 + Math.random() * 0.9;
      p.homeY = 0.05 + Math.random() * 0.9;
    } else if (behaviour === 'orbit') {
      const dx = p.x - cx;
      const dy = p.y - cy;
      p.orbitAngle = Math.atan2(dy, dx);
      const radial = Math.min(0.49, Math.max(0.11, Math.hypot(dx, dy) / Math.max(1, minDim)));
      p.orbitRadius = radial * 0.45 + p.orbitRadius * 0.55;
    } else if (behaviour === 'burst') {
      const angle = Math.atan2(p.y - cy, p.x - cx) + (Math.random() - 0.5) * 0.4;
      const kick = 100 + Math.random() * 210;
      p.vx = Math.cos(angle) * kick;
      p.vy = Math.sin(angle) * kick;
      p.age = Math.random() * 0.7;
      p.maxAge = 1.6 + Math.random() * 2.2;
    } else if (behaviour === 'flow') {
      const angle = Math.random() * Math.PI * 2;
      p.vx += Math.cos(angle) * 28;
      p.vy += Math.sin(angle) * 28;
    } else if (behaviour === 'attraction') {
      const dx = cx - p.x;
      const dy = cy - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Add gentle tangential kick so particles sweep into caustic sheets rather than collapsing
      p.vx = (dx / dist) * 25 + (-dy / dist) * 58;
      p.vy = (dy / dist) * 25 + (dx / dist) * 58;
    }
  }
}

function clampSpeed(p: Particle, maxSpeed: number): void {
  const spdSq = p.vx * p.vx + p.vy * p.vy;
  if (spdSq > maxSpeed * maxSpeed) {
    const scale = maxSpeed / Math.sqrt(spdSq);
    p.vx *= scale;
    p.vy *= scale;
  }
}

function wrapAroundBounds(p: Particle, bounds: SimulationBounds, margin = 12): void {
  let wrapped = false;
  if (p.x < -margin) {
    p.x = bounds.width + margin;
    wrapped = true;
  } else if (p.x > bounds.width + margin) {
    p.x = -margin;
    wrapped = true;
  }
  if (p.y < -margin) {
    p.y = bounds.height + margin;
    wrapped = true;
  } else if (p.y > bounds.height + margin) {
    p.y = -margin;
    wrapped = true;
  }
  if (wrapped) {
    p.px = p.x;
    p.py = p.y;
  }
}

function updateOrbit(p: Particle, ctx: BehaviourContext): void {
  const { dt, time, speed, bounds, pointer } = ctx;
  const minDim = Math.min(bounds.width, bounds.height);

  // Pull orbital barycenter gently toward pointer when dragging
  const centerX = pointer.down
    ? bounds.width * 0.5 + (pointer.x - bounds.width * 0.5) * 0.62
    : pointer.active
      ? bounds.width * 0.5 + (pointer.x - bounds.width * 0.5) * 0.22
      : bounds.width * 0.5;
  const centerY = pointer.down
    ? bounds.height * 0.5 + (pointer.y - bounds.height * 0.5) * 0.62
    : pointer.active
      ? bounds.height * 0.5 + (pointer.y - bounds.height * 0.5) * 0.22
      : bounds.height * 0.5;

  const effDt = dt * speed;
  p.orbitAngle += p.orbitSpeed * effDt * 1.15;

  // Sculpted harmonic torus ribbon deformation (inspired by flowing orbital shells)
  const theta = p.orbitAngle;
  const wave = Math.sin(theta * 2 + time * 0.34 + p.orbitTilt) * 0.26;
  const lobe = 0.94 + 0.16 * Math.cos(theta * 3 - time * 0.22 + p.seed * 0.001);
  const baseRadius = minDim * p.orbitRadius;
  const rx = baseRadius * (1.12 + wave) * lobe;
  const ry = baseRadius * (0.66 + 0.18 * Math.sin(p.orbitTilt + time * 0.16)) * (1 - wave * 0.45);

  // Slow global precession so ribbons turn gracefully in 3D-like space
  const tilt = p.orbitTilt + Math.sin(time * 0.13 + p.orbitRadius * 4.5) * 0.42;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  const lx = Math.cos(theta) * rx;
  const ly = Math.sin(theta) * ry;
  const targetX = centerX + lx * cosT - ly * sinT;
  const targetY = centerY + lx * sinT + ly * cosT;

  // Spring force pulls particle smoothly along its woven orbital track
  const spring = p.bokeh ? 2.4 : 4.6;
  p.vx += (targetX - p.x) * spring * effDt;
  p.vy += (targetY - p.y) * spring * effDt;

  // Interactive cursor influence: drag adds swirl torque & subtle parting wake
  if (pointer.active) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const distSq = dx * dx + dy * dy;
    const influenceR = pointer.down ? 220 : 145;
    if (distSq < influenceR * influenceR && distSq > 1) {
      const dist = Math.sqrt(distSq);
      const falloff = 1 - dist / influenceR;
      const push = (pointer.down ? 360 : 150) * falloff * falloff;
      // Tangential swirl + gentle pointer velocity drag
      p.vx += ((-dy / dist) * push + pointer.vx * falloff * 0.45) * dt * 2.2;
      p.vy += ((dx / dist) * push + pointer.vy * falloff * 0.45) * dt * 2.2;
    }
  }

  const damp = Math.exp(-3.1 * dt);
  p.vx *= damp;
  p.vy *= damp;
  clampSpeed(p, 520 * Math.max(0.7, speed));

  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

function updateFlow(p: Particle, ctx: BehaviourContext): void {
  const { dt, time, speed, bounds, pointer, vortices, noiseSeed } = ctx;
  const width = Math.max(1, bounds.width);
  const height = Math.max(1, bounds.height);
  const minDim = Math.min(width, height);

  // Sample divergence-free curl vector field
  const scale = 2.6 / Math.max(320, minDim);
  const [cnx, cny] = curlNoise2D(
    p.x * scale,
    p.y * scale,
    time * 0.42,
    noiseSeed,
  );

  let fx = cnx * 1.15;
  let fy = cny * 1.15;

  // Layer drifting dipole/whirlpool vortices for iconic concentric ribbons
  for (let i = 0; i < vortices.length; i++) {
    const v = vortices[i];
    const vx = (v.nx + Math.sin(time * v.speed + v.phase) * 0.08) * width;
    const vy = (v.ny + Math.cos(time * v.speed * 0.8 + v.phase * 1.3) * 0.08) * height;
    const dx = p.x - vx;
    const dy = p.y - vy;
    const r = Math.max(60, v.radius * minDim);
    const distSq = dx * dx + dy * dy + r * r * 0.16;
    const dist = Math.sqrt(distSq);
    const weight = Math.exp(-distSq / (r * r * 2.1)) * v.strength * 2.3;
    fx += (-dy / dist) * weight;
    fy += (dx / dist) * weight;
  }

  // Pointer injects directional wake and soft local curl
  if (pointer.active) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const influenceR = pointer.down ? 240 : 155;
    const distSq = dx * dx + dy * dy;
    if (distSq < influenceR * influenceR) {
      const dist = Math.sqrt(distSq) || 1;
      const falloff = 1 - dist / influenceR;
      const pSpeed = Math.hypot(pointer.vx, pointer.vy);
      if (pSpeed > 15) {
        fx += (pointer.vx / pSpeed) * falloff * (pointer.down ? 5.2 : 2.1);
        fy += (pointer.vy / pSpeed) * falloff * (pointer.down ? 5.2 : 2.1);
      } else {
        fx += (-dy / dist) * falloff * (pointer.down ? 3.2 : 1.3);
        fy += (dx / dist) * falloff * (pointer.down ? 3.2 : 1.3);
      }
    }
  }

  const targetMag = (p.bokeh ? 78 : 138) * speed;
  const fMag = Math.hypot(fx, fy) || 1;
  const tvx = (fx / fMag) * targetMag;
  const tvy = (fy / fMag) * targetMag;

  const steer = 1 - Math.exp(-5.4 * dt);
  p.vx += (tvx - p.vx) * steer;
  p.vy += (tvy - p.vy) * steer;

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  wrapAroundBounds(p, bounds, 16);
}

function updateAttraction(p: Particle, ctx: BehaviourContext): void {
  const { dt, time, speed, bounds, pointer, noiseSeed } = ctx;
  const width = Math.max(1, bounds.width);
  const height = Math.max(1, bounds.height);
  const minDim = Math.min(width, height);
  const effDt = dt * speed;

  // Use pointer gravity well when active; otherwise gently orbiting dual barycenters
  const attractors: Array<{ x: number; y: number; mass: number }> = [];
  if (pointer.active) {
    attractors.push({
      x: pointer.x,
      y: pointer.y,
      mass: pointer.down ? 1.85 : 1.25,
    });
  } else {
    attractors.push({
      x: width * (0.5 + Math.sin(time * 0.42) * 0.19),
      y: height * (0.5 + Math.sin(time * 0.84) * 0.14),
      mass: 1.0,
    });
    attractors.push({
      x: width * (0.5 - Math.cos(time * 0.36) * 0.17),
      y: height * (0.5 - Math.sin(time * 0.58) * 0.16),
      mass: 0.72,
    });
  }

  let ax = 0;
  let ay = 0;
  const softenSq = Math.pow(minDim * 0.085, 2);

  for (let i = 0; i < attractors.length; i++) {
    const a = attractors[i];
    const dx = a.x - p.x;
    const dy = a.y - p.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq) || 1;
    const pull = (a.mass * 22_000_000) / (distSq + softenSq);
    ax += (dx / dist) * pull;
    ay += (dy / dist) * pull;

    // Cross-axis swirl produces luminous caustic ribbons instead of static clumping
    const swirlDir = (p.seed % 2 > 1 ? 1 : -1) * 0.34;
    ax += (-dy / dist) * pull * swirlDir;
    ay += (dx / dist) * pull * swirlDir;

    // Gentle core cushion keeps dense clusters shimmering and ribbon-like
    if (dist < 42) {
      const repel = ((42 - dist) / 42) * 900;
      ax -= (dx / dist) * repel;
      ay -= (dy / dist) * repel;
    }
  }

  // Curl flutter folds attracted dust into organic glowing sheets
  const [cnx, cny] = curlNoise2D(p.x * 0.0042, p.y * 0.0042, time * 0.38, noiseSeed + 17);
  ax += cnx * 145;
  ay += cny * 145;

  p.vx += ax * effDt;
  p.vy += ay * effDt;

  // Carry a bit of drag velocity when user drags the well
  if (pointer.down) {
    const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
    if (d < 240) {
      const f = 1 - d / 240;
      p.vx += pointer.vx * f * dt * 1.15;
      p.vy += pointer.vy * f * dt * 1.15;
    }
  }

  const damp = Math.exp(-1.95 * dt);
  p.vx *= damp;
  p.vy *= damp;
  clampSpeed(p, 560 * Math.max(0.75, speed));

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  wrapAroundBounds(p, bounds, 36);
}

function updateRepulsion(p: Particle, ctx: BehaviourContext): void {
  const { dt, time, speed, bounds, pointer } = ctx;
  const effDt = dt * speed;

  // Breathing home lattice so the canvas remains richly filled
  const hx =
    p.homeX * bounds.width + Math.sin(time * 0.72 + p.seed * 0.01) * 24;
  const hy =
    p.homeY * bounds.height + Math.cos(time * 0.64 + p.seed * 0.013) * 24;

  // Soft elastic return home
  p.vx += (hx - p.x) * 2.2 * effDt;
  p.vy += (hy - p.y) * 2.2 * effDt;

  // Repulsive magnetic shield around cursor (much stronger on drag/press)
  if (pointer.active) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const radius = pointer.down ? 245 : 175;
    const distSq = dx * dx + dy * dy;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.5;
      const t = 1 - dist / radius;
      const force = (pointer.down ? 2100 : 1200) * t * t;
      p.vx += (dx / dist) * force * dt * 2.4;
      p.vy += (dy / dist) * force * dt * 2.4;
      // Add slight lateral slide around shield perimeter
      p.vx += (-dy / dist) * force * 0.16 * dt;
      p.vy += (dx / dist) * force * 0.16 * dt;
    }
  }

  // Soft ambient travelling shield when idle so Repulsion looks visibly alive
  if (!pointer.active) {
    const rx = bounds.width * (0.5 + Math.cos(time * 0.52) * 0.28);
    const ry = bounds.height * (0.5 + Math.sin(time * 0.41) * 0.22);
    const dx = p.x - rx;
    const dy = p.y - ry;
    const r = 185;
    const distSq = dx * dx + dy * dy;
    if (distSq < r * r && distSq > 0.1) {
      const dist = Math.sqrt(distSq);
      const t = 1 - dist / r;
      const push = 950 * t * t;
      p.vx += (dx / dist) * push * dt * 2.0;
      p.vy += (dy / dist) * push * dt * 2.0;
    }
  }

  const damp = Math.exp(-3.4 * dt);
  p.vx *= damp;
  p.vy *= damp;
  clampSpeed(p, 760 * Math.max(0.75, speed));

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Gentle edge bounce to stay inside viewport cleanly
  const pad = 8;
  if (p.x < pad) {
    p.x = pad;
    p.vx = Math.abs(p.vx) * 0.55;
  } else if (p.x > bounds.width - pad) {
    p.x = bounds.width - pad;
    p.vx = -Math.abs(p.vx) * 0.55;
  }
  if (p.y < pad) {
    p.y = pad;
    p.vy = Math.abs(p.vy) * 0.55;
  } else if (p.y > bounds.height - pad) {
    p.y = bounds.height - pad;
    p.vy = -Math.abs(p.vy) * 0.55;
  }
}

function updateBurst(p: Particle, ctx: BehaviourContext): void {
  const { dt, time, speed, bounds, pointer, noiseSeed } = ctx;
  const effDt = dt * speed;

  p.age += effDt;

  // Natural exponential air drag lets bursts expand explosively then float softly
  const drag = p.bokeh ? 1.85 : 1.38;
  const damp = Math.exp(-drag * effDt);
  p.vx *= damp;
  p.vy *= damp;

  // Subtle curling ember drift + very light micro-gravity
  const [cnx, cny] = curlNoise2D(p.x * 0.0055, p.y * 0.0055, time * 0.5, noiseSeed + 43);
  p.vx += cnx * 24 * effDt;
  p.vy += (cny * 20 + 18) * effDt;

  // Dragging imparts explosive scatter wake to nearby drifting embers
  if (pointer.down) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const r = 150;
    const distSq = dx * dx + dy * dy;
    if (distSq < r * r && distSq > 1) {
      const dist = Math.sqrt(distSq);
      const t = 1 - dist / r;
      p.vx += ((dx / dist) * 440 + pointer.vx * 0.35) * t * dt;
      p.vy += ((dy / dist) * 440 + pointer.vy * 0.35) * t * dt;
    }
  }

  p.x += p.vx * effDt;
  p.y += p.vy * effDt;

  // Graceful lifecycle respawn from a random luminous epicenter
  if (
    p.age >= p.maxAge ||
    p.x < -80 ||
    p.x > bounds.width + 80 ||
    p.y < -80 ||
    p.y > bounds.height + 80
  ) {
    const ox = bounds.width * (0.22 + Math.random() * 0.56);
    const oy = bounds.height * (0.22 + Math.random() * 0.56);
    const angle = Math.random() * Math.PI * 2;
    const tier = Math.random();
    const mag =
      tier < 0.2
        ? 230 + Math.random() * 210
        : tier < 0.72
          ? 85 + Math.random() * 175
          : 25 + Math.random() * 75;
    p.x = ox;
    p.y = oy;
    p.px = ox;
    p.py = oy;
    p.vx = Math.cos(angle) * mag;
    p.vy = Math.sin(angle) * mag;
    p.age = 0;
    p.maxAge = 1.6 + Math.random() * 2.3;
    p.spawned = false;
  }
}

export function stepParticle(
  p: Particle,
  behaviour: BehaviourId,
  ctx: BehaviourContext,
): void {
  p.px = p.x;
  p.py = p.y;

  switch (behaviour) {
    case 'orbit':
      updateOrbit(p, ctx);
      break;
    case 'flow':
      updateFlow(p, ctx);
      break;
    case 'attraction':
      updateAttraction(p, ctx);
      break;
    case 'repulsion':
      updateRepulsion(p, ctx);
      break;
    case 'burst':
      updateBurst(p, ctx);
      break;
  }
}

export function applyRadialShockwave(
  particles: Particle[],
  originX: number,
  originY: number,
  radius: number,
  strength: number,
): void {
  const rSq = radius * radius;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const dx = p.x - originX;
    const dy = p.y - originY;
    const dSq = dx * dx + dy * dy;
    if (dSq < rSq && dSq > 0.25) {
      const dist = Math.sqrt(dSq);
      const falloff = 1 - dist / radius;
      const impulse = strength * falloff * (0.65 + Math.random() * 0.5);
      p.vx += (dx / dist) * impulse;
      p.vy += (dy / dist) * impulse;
    }
  }
}
