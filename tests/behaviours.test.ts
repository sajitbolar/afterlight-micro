import assert from 'node:assert/strict';
import {
  applyRadialShockwave,
  createInitialVortices,
  createParticle,
  retargetParticlesForBehaviour,
  stepParticle,
} from '../src/engine/behaviours.ts';
import { curlNoise2D, fbm2D } from '../src/engine/noise.ts';
import type {
  BehaviourContext,
  BehaviourId,
  Particle,
  PointerState,
  SimulationBounds,
} from '../src/types/playground.ts';

const bounds: SimulationBounds = { width: 1280, height: 720 };
const behaviours: BehaviourId[] = [
  'orbit',
  'flow',
  'attraction',
  'repulsion',
  'burst',
];

function idlePointer(): PointerState {
  return {
    x: 640,
    y: 360,
    prevX: 640,
    prevY: 360,
    vx: 0,
    vy: 0,
    active: false,
    down: false,
    justPressed: false,
  };
}

function makeContext(pointer: PointerState, time: number): BehaviourContext {
  return {
    dt: 1 / 60,
    time,
    speed: 1.0,
    bounds,
    pointer,
    vortices: createInitialVortices(3),
    noiseSeed: 4242,
  };
}

// 1. Verify curl noise is finite, normalized, and varies spatially
{
  const [vx1, vy1] = curlNoise2D(1.2, 2.4, 0.5, 4242);
  const [vx2, vy2] = curlNoise2D(2.9, 0.7, 0.5, 4242);
  assert.ok(Number.isFinite(vx1) && Number.isFinite(vy1), 'curl noise returns finite values');
  assert.ok(Math.abs(Math.hypot(vx1, vy1) - 1) < 1e-6, 'curl noise vector is normalized');
  assert.ok(Math.hypot(vx1 - vx2, vy1 - vy2) > 0.05, 'curl noise varies across space');
  assert.ok(Math.abs(fbm2D(0.3, 0.7, 4242)) <= 1.2, 'fbm stays bounded');
  console.log('✓ Curl noise & fbm checks passed');
}

// 2. Test all 5 behaviours for stability (no NaN/Infinity), distinct motion, and displacement
const motionSignatures: Record<BehaviourId, { meanSpeed: number; meanRadiusDelta: number }> = {
  orbit: { meanSpeed: 0, meanRadiusDelta: 0 },
  flow: { meanSpeed: 0, meanRadiusDelta: 0 },
  attraction: { meanSpeed: 0, meanRadiusDelta: 0 },
  repulsion: { meanSpeed: 0, meanRadiusDelta: 0 },
  burst: { meanSpeed: 0, meanRadiusDelta: 0 },
};

for (const behaviour of behaviours) {
  const count = 120;
  const particles: Particle[] = Array.from({ length: count }, (_, i) =>
    createParticle(i, count, bounds, 6, behaviour),
  );
  const startPositions = particles.map((p) => ({ x: p.x, y: p.y }));
  const vortices = createInitialVortices(3);

  const ctx: BehaviourContext = {
    dt: 1 / 60,
    time: 0,
    speed: 1.1,
    bounds,
    pointer: idlePointer(),
    vortices,
    noiseSeed: 4242,
  };

  for (let frame = 0; frame < 90; frame++) {
    ctx.time += ctx.dt;
    for (const p of particles) {
      stepParticle(p, behaviour, ctx);
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${behaviour} x/y finite`);
      assert.ok(Number.isFinite(p.vx) && Number.isFinite(p.vy), `${behaviour} vx/vy finite`);
    }
  }

  let totalSpeed = 0;
  let totalDisp = 0;
  let totalRadiusDelta = 0;
  const cx = bounds.width / 2;
  const cy = bounds.height / 2;

  for (let i = 0; i < count; i++) {
    const p = particles[i];
    const start = startPositions[i];
    totalSpeed += Math.hypot(p.vx, p.vy);
    totalDisp += Math.hypot(p.x - start.x, p.y - start.y);
    totalRadiusDelta +=
      Math.hypot(p.x - cx, p.y - cy) - Math.hypot(start.x - cx, start.y - cy);
  }

  const meanSpeed = totalSpeed / count;
  const meanDisp = totalDisp / count;
  const meanRadiusDelta = totalRadiusDelta / count;
  assert.ok(meanDisp > 1.5, `${behaviour} produces real particle motion (${meanDisp.toFixed(2)})`);

  motionSignatures[behaviour] = { meanSpeed, meanRadiusDelta };
  console.log(
    `✓ ${behaviour.padEnd(10)} stable | meanSpeed=${meanSpeed.toFixed(1)} px/s | meanDisp=${meanDisp.toFixed(1)} px | Δr=${meanRadiusDelta.toFixed(1)} px`,
  );
}

// 3. Assert Attraction pulls inward toward active pointer while Repulsion pushes outward
{
  const attractPointer: PointerState = {
    x: 640,
    y: 360,
    prevX: 640,
    prevY: 360,
    vx: 0,
    vy: 0,
    active: true,
    down: true,
    justPressed: false,
  };
  const repelPointer: PointerState = { ...attractPointer };

  const pAttract = createParticle(0, 1, bounds, 6, 'attraction', { x: 820, y: 360 });
  pAttract.vx = 0;
  pAttract.vy = 0;
  const dAttractBefore = Math.hypot(pAttract.x - 640, pAttract.y - 360);

  const pRepel = createParticle(0, 1, bounds, 6, 'repulsion');
  pRepel.x = 700;
  pRepel.y = 360;
  pRepel.homeX = 700 / bounds.width;
  pRepel.homeY = 360 / bounds.height;
  pRepel.vx = 0;
  pRepel.vy = 0;
  const dRepelBefore = Math.hypot(pRepel.x - 640, pRepel.y - 360);

  const ctxA = makeContext(attractPointer, 0.1);
  const ctxR = makeContext(repelPointer, 0.1);
  for (let f = 0; f < 15; f++) {
    stepParticle(pAttract, 'attraction', ctxA);
    stepParticle(pRepel, 'repulsion', ctxR);
  }
  const dAttractAfter = Math.hypot(pAttract.x - 640, pAttract.y - 360);
  const dRepelAfter = Math.hypot(pRepel.x - 640, pRepel.y - 360);

  assert.ok(
    dAttractAfter < dAttractBefore - 15,
    `Attraction should pull closer (${dAttractBefore.toFixed(1)} -> ${dAttractAfter.toFixed(1)})`,
  );
  assert.ok(
    dRepelAfter > dRepelBefore + 20,
    `Repulsion should push away (${dRepelBefore.toFixed(1)} -> ${dRepelAfter.toFixed(1)})`,
  );
  console.log(
    `✓ Pointer contrast verified: attraction ${dAttractBefore.toFixed(1)}→${dAttractAfter.toFixed(1)}px, repulsion ${dRepelBefore.toFixed(1)}→${dRepelAfter.toFixed(1)}px`,
  );
}

// 4. Assert Orbit keeps bounded orbital distances and non-zero tangential motion
{
  const pOrbit = createParticle(0, 10, bounds, 6, 'orbit');
  const startAngle = pOrbit.orbitAngle;
  const ctxO = makeContext(idlePointer(), 0);
  for (let f = 0; f < 60; f++) {
    ctxO.time += ctxO.dt;
    stepParticle(pOrbit, 'orbit', ctxO);
  }
  assert.ok(Math.abs(pOrbit.orbitAngle - startAngle) > 0.25, 'Orbit angle progresses smoothly');
  assert.ok(
    Math.hypot(pOrbit.x - 640, pOrbit.y - 360) < 640,
    'Orbit remains confined around canvas center',
  );
  console.log('✓ Orbit progression & confinement verified');
}

// 5. Assert Burst expands explosively from click origin & shockwave imparts radial impulse
{
  const origin = { x: 640, y: 360 };
  const burstParticles = Array.from({ length: 40 }, (_, i) =>
    createParticle(i, 40, bounds, 6, 'burst', origin),
  );
  const initialDist =
    burstParticles.reduce((acc, p) => acc + Math.hypot(p.x - origin.x, p.y - origin.y), 0) /
    burstParticles.length;
  const ctxB = makeContext(idlePointer(), 0);
  for (let f = 0; f < 24; f++) {
    ctxB.time += ctxB.dt;
    for (const p of burstParticles) stepParticle(p, 'burst', ctxB);
  }
  const afterDist =
    burstParticles.reduce((acc, p) => acc + Math.hypot(p.x - origin.x, p.y - origin.y), 0) /
    burstParticles.length;
  assert.ok(
    afterDist > initialDist + 35,
    `Burst expands outward (${initialDist.toFixed(1)} -> ${afterDist.toFixed(1)})`,
  );

  // Shockwave accelerates particles outward from click
  const stationary = createParticle(0, 1, bounds, 6, 'repulsion');
  stationary.x = 700;
  stationary.y = 360;
  stationary.vx = 0;
  stationary.vy = 0;
  applyRadialShockwave([stationary], 640, 360, 200, 400);
  assert.ok(stationary.vx > 100, 'Radial shockwave imparts outward +X impulse');
  console.log(`✓ Burst expansion (${initialDist.toFixed(1)}→${afterDist.toFixed(1)}px) & shockwave verified`);
}

// 6. Verify retargeting cleanly transitions between all 5 behaviours
{
  const particles = Array.from({ length: 30 }, (_, i) =>
    createParticle(i, 30, bounds, 6, 'orbit'),
  );
  for (const b of behaviours) {
    retargetParticlesForBehaviour(particles, bounds, b);
    for (const p of particles) {
      assert.ok(Number.isFinite(p.vx) && Number.isFinite(p.vy), `retarget ${b} finite`);
    }
  }
  console.log('✓ Retargeting across all five behaviours verified');
}

// 7. Verify distinct kinematic signatures across behaviours
assert.ok(
  Math.abs(motionSignatures.flow.meanSpeed - motionSignatures.repulsion.meanSpeed) > 5,
  'Flow field and Repulsion should exhibit distinct speed profiles',
);
console.log('✓ All particle engine tests passed!');
