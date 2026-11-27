// The mail plane itself: throttle, pitch, lift and stall, fuel and damage.
// The plane flies left to right; its world x only ever grows, and the
// camera follows it. All angles in degrees, all speeds in px/s.
import { PHYSICS } from './config.js';

export function createPlane() {
  return {
    x: 0, // world x (nose)
    y: 0, // world y (0 = top of the sky)
    speed: 0, // px/s forward
    pitch: 0, // degrees, positive = nose up
    throttle: 0.55, // 0..1
    fuel: 100, // percent
    damage: 0, // percent; 100 = wrecked
    vy: 0, // px/s vertical (positive = falling), for landing softness
    invuln: 0, // seconds of grace after a ground strike
    crashed: false,
    landed: false,
    airborne: false,
    propAngle: 0,
  };
}

/** Place the plane on the departure runway, engine idling. */
export function placeOnRunway(plane, terrain) {
  plane.x = 120;
  plane.y = terrain.groundY(plane.x) - 14;
  plane.speed = 0;
  plane.pitch = 0;
  plane.throttle = 0.3;
  plane.fuel = 100;
  plane.damage = 0;
  plane.vy = 0;
  plane.crashed = false;
  plane.landed = false;
  plane.airborne = false;
}

/**
 * One fixed step of flight. `stick` is -1..1 (pitch down..up),
 * `throttleIn` is -1..1 (throttle down..up), `wind` is the mission's gust
 * strength, `time` the mission clock for the gust phase. Returns nothing;
 * the plane's fields are the state.
 */
export function stepPlane(plane, stick, throttleIn, wind, time, dt) {
  // Throttle: the stick trims it, 0.5 per second of held input.
  plane.throttle = Math.max(0, Math.min(1, plane.throttle + throttleIn * 0.5 * dt));
  if (plane.fuel <= 0) plane.throttle = 0; // out of fuel: she glides
  if (plane.invuln > 0) plane.invuln -= dt;

  // Airspeed chases the throttle's target speed; out of fuel on the ground
  // she rolls to a stop, out of fuel in the air she glides at minimum speed.
  const target = plane.fuel <= 0 && !plane.airborne
    ? 0
    : PHYSICS.minSpeed + plane.throttle * (PHYSICS.maxSpeed - PHYSICS.minSpeed);
  const diff = target - plane.speed;
  plane.speed += Math.max(-PHYSICS.accel * dt, Math.min(PHYSICS.accel * dt, diff));

  // Pitch follows the stick; on the ground she stays level until she can fly.
  plane.pitch = Math.max(-PHYSICS.maxPitch, Math.min(PHYSICS.maxPitch, plane.pitch + stick * PHYSICS.pitchRate * dt));
  if (!plane.airborne && plane.speed < PHYSICS.stallSpeed) plane.pitch = 0;

  // Lift: climb rate is the speed along the pitch line; a stalled wing sinks.
  const stalled = plane.speed < PHYSICS.stallSpeed;
  const lift = stalled ? plane.speed / PHYSICS.stallSpeed : 1;
  let vy = -Math.sin((plane.pitch * Math.PI) / 180) * plane.speed * lift;
  if (stalled && plane.airborne) {
    // A stalled wing sinks: the slower she flies, the faster she drops.
    vy += PHYSICS.sinkAtStall * (1 - lift);
    plane.pitch += (0 - plane.pitch) * 0.4 * dt; // the nose drops
  }
  // At high speed on the ground she wants to fly: rotate on her own.
  if (!plane.airborne && plane.speed > 170 && plane.pitch >= -5) vy = Math.min(vy, -30);
  // Wind gusts push her around a little.
  if (wind > 0) vy += Math.sin(time * 1.7 + plane.x * 0.004) * wind * 26;
  plane.vy = vy;
  plane.y += vy * dt;
  plane.x += plane.speed * dt;
  if (plane.y < 26) {
    plane.y = 26;
    plane.pitch = Math.max(plane.pitch, 0);
  }
  plane.propAngle += (2 + plane.throttle * 26) * dt;

  // Fuel burns with the throttle: about 0.25%/s idling, 1.75%/s flat out.
  plane.fuel = Math.max(0, plane.fuel - (PHYSICS.fuelIdle + plane.throttle * PHYSICS.fuelBurn) * dt);
}
