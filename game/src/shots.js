// The screenshot scenes behind ?shot=cover|flight|storm|delivered. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (pitch toward the next ring, throttle
// to cruise, climb when the ground gets close, steer around storm clouds,
// flare to a gentle landing), so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_CRASHED, EVENT_MISSION_DONE } from './world.js';
import { SCREEN_DONE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 5;
const FLIGHT_SECONDS = 24;
const STORM_SECONDS = 30;
const END_LIMIT_SECONDS = 600;

/** Steer toward the next ring (or the runway when the rings are done). */
function autopilot(state) {
  const plane = state.plane;
  const terrain = state.terrain;
  // The next ring still ahead of the plane; one left behind is missed.
  const next = state.rings.find((r) => !r.passed && !r.missed && r.x > plane.x - 30);
  let targetX;
  let targetY;
  let dxFloor = 60;
  let throttleIn = plane.throttle < 0.62 ? 1 : plane.throttle > 0.7 ? -1 : 0;
  if (next) {
    targetX = next.x;
    targetY = next.y;
  } else if (plane.x < terrain.length + 560) {
    // On approach: descend toward the runway threshold at a shallow angle,
    // keeping flying speed — never cut the throttle over the hills.
    targetX = terrain.length + 560 + 200;
    targetY = terrain.groundY(targetX) - 46;
    throttleIn = plane.throttle < 0.45 ? 1 : -1;
  } else {
    // Over the runway: settle onto it, wings level, throttle back a little.
    targetX = terrain.length + 560 + 400;
    targetY = terrain.groundY(plane.x) - 14;
    dxFloor = 400; // a shallow flare: level pitch at touchdown
    throttleIn = plane.throttle < 0.35 ? 1 : -1;
  }
  if (next) {
    // Steer around a storm cloud dead ahead by shifting the target just
    // clear of it, above or below, whichever is closer to the ring line.
    for (const cloud of state.clouds) {
      if (cloud.x > plane.x + 30 && cloud.x < plane.x + 300 && Math.abs(targetY - cloud.y) < cloud.ry + 50) {
        const above = cloud.y - cloud.ry - 50;
        const below = cloud.y + cloud.ry + 50;
        targetY = Math.abs(above - targetY) < Math.abs(below - targetY) ? above : below;
      }
    }
  }
  const dx = Math.max(dxFloor, targetX - plane.x);
  const dy = targetY - plane.y;
  const want = Math.atan2(-dy, dx) * (180 / Math.PI); // pitch that points at it
  const gain = dx < 300 ? 6 : 10;
  let stick = Math.max(-1, Math.min(1, (want - plane.pitch) / gain));
  if (next) {
    // Never fly into the hill: climb hard when the ground is close ahead.
    const clearance = terrain.groundY(plane.x + 220) - plane.y;
    if (clearance < 110 && plane.vy > -20) stick = 1;
    if (clearance < 60) stick = 1;
  }
  return { stick, throttleIn };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the cover.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'flight' || name === 'storm' || name === 'delivered') {
    if (name === 'storm') {
      world.reset();
      world.nextMission(); // mission 2: the storm run
    } else {
      world.reset();
    }
    const limit = name === 'delivered' ? END_LIMIT_SECONDS : name === 'storm' ? STORM_SECONDS : FLIGHT_SECONDS;
    let done = false;
    for (let index = 0; index < limit / STEP; index += 1) {
      const { stick, throttleIn } = autopilot(state);
      const events = world.step(STEP, stick, throttleIn, true);
      if (events & EVENT_MISSION_DONE) {
        done = true; // mission delivered: roll out, then stop on the runway
        for (let roll = 0; roll < 150; roll += 1) world.step(STEP, 0, -1, false);
        break;
      }
      if (events & EVENT_CRASHED) break; // crashed: the end frame shows the wreck
    }
    if (state.crashed) return { screen: SCREEN_OVER, best: state.score };
    if (done) return { screen: SCREEN_DONE, best: state.score };
    return { screen: SCREEN_PLAY, best: state.score };
  }
  // Cover: the title screen over the dawn valley, the plane on the strip.
  world.reset();
  for (let index = 0; index < COVER_SECONDS / STEP; index += 1) {
    world.step(STEP, 0, 0, false);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
