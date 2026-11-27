// The world: one mission at a time — rings to fly through, parcels to pick
// up, storm clouds and birds to avoid, and a runway to land on at the end.
// The world owns the score; the plane owns how it flies.
import { MISSIONS, PALETTES, PHYSICS, SCORE } from './config.js';
import { createRandom } from './random.js';
import { createTerrain } from './terrain.js';
import { createPlane, placeOnRunway, stepPlane } from './plane.js';

export const EVENT_RING = 1;
export const EVENT_PARCEL = 2;
export const EVENT_FUEL = 4;
export const EVENT_HIT = 8;
export const EVENT_LANDED = 16;
export const EVENT_CRASHED = 32;
export const EVENT_MISSION_DONE = 64;
export const EVENT_REFUELLED = 128;

const RING_RADIUS = 46;
const PLANE_HALF = 16;

function ringY(rng, terrain, x) {
  const ground = terrain.groundY(x);
  return rng.range(ground - 260, ground - 120);
}

export function createWorld(seed) {
  const state = {
    seed,
    missionIndex: 0,
    mission: null,
    terrain: null,
    plane: createPlane(),
    rings: [],
    parcels: [],
    drums: [],
    clouds: [],
    birds: [],
    particles: [],
    score: 0,
    missionScore: 0,
    time: 0,
    message: '',
    messageUntil: 0,
    flash: 0, // 0..1 screen flash on a hit
    landed: false,
    crashed: false,
    done: false, // all missions flown
    best: 0,
  };
  return { state, reset, step, nextMission };

  function reset() {
    state.missionIndex = 0;
    state.score = 0;
    state.done = false;
    startMission(0);
  }

  function startMission(index) {
    const mission = MISSIONS[index];
    const rng = createRandom(state.seed + index * 1013);
    const terrain = createTerrain(rng, mission);
    const plane = state.plane;
    placeOnRunway(plane, terrain);
    plane.fuel = mission.fuel;

    // Rings: spread along the route, never over the runways, heights vary.
    const rings = [];
    const gap = (mission.length - 400) / mission.rings;
    for (let i = 0; i < mission.rings; i += 1) {
      const x = 560 + 700 + i * gap + rng.range(-60, 60);
      rings.push({ x, y: ringY(rng, terrain, x), r: RING_RADIUS, passed: false, id: i + 1 });
    }
    // Parcels float between the rings; fuel drums sit low, near the ground.
    const parcels = [];
    for (let i = 0; i < mission.parcels; i += 1) {
      const x = 560 + 900 + rng.range(0, mission.length - 900);
      parcels.push({ x, y: ringY(rng, terrain, x), taken: false, bob: rng.range(0, Math.PI * 2) });
    }
    const drums = [];
    for (let i = 0; i < 2; i += 1) {
      const x = 560 + 1400 + i * (mission.length / 2.4);
      drums.push({ x, y: terrain.groundY(x) - 46, taken: false });
    }
    // Storm clouds drift slowly; birds cross the sky.
    const clouds = [];
    for (let i = 0; i < mission.clouds; i += 1) {
      const x = 560 + 900 + rng.range(0, mission.length - 900);
      clouds.push({
        x, y: rng.range(90, 210), rx: rng.range(70, 120), ry: rng.range(26, 40),
        drift: rng.range(-6, 6),
      });
    }
    const birds = [];
    for (let i = 0; i < mission.birds; i += 1) {
      const x = 560 + 1000 + rng.range(0, mission.length - 1000);
      birds.push({ x, y: rng.range(120, 280), vx: rng.range(-40, -18), flap: rng.range(0, Math.PI * 2) });
    }

    state.mission = mission;
    state.terrain = terrain;
    state.rings = rings;
    state.parcels = parcels;
    state.drums = drums;
    state.clouds = clouds;
    state.birds = birds;
    // Decorative puffs that drift with the world, and fixed stars for night.
    state.decorClouds = [];
    for (let i = 0; i < 9; i += 1) {
      state.decorClouds.push({
        x: rng.range(200, mission.length + 1200),
        y: rng.range(46, 150),
        rx: rng.range(40, 90),
        ry: rng.range(12, 22),
      });
    }
    state.stars = [];
    for (let i = 0; i < 90; i += 1) {
      state.stars.push({ x: rng.range(0, 1280), y: rng.range(0, 240), tw: rng.next() });
    }
    state.particles = [];
    state.missionScore = 0;
    state.time = 0;
    state.message = mission.name;
    state.messageUntil = 3;
    state.landed = false;
    state.crashed = false;
  }

  function nextMission() {
    if (state.missionIndex + 1 >= MISSIONS.length) {
      state.done = true;
      return false;
    }
    state.missionIndex += 1;
    startMission(state.missionIndex);
    return true;
  }

  function addScore(points, label) {
    state.score += points;
    state.missionScore += points;
    if (label) {
      state.message = label;
      state.messageUntil = 2.2;
    }
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 120;
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.7, color, r: 2 + Math.random() * 3 });
    }
  }

  /**
   * Advance the world one fixed step. `stick` and `throttleIn` come from
   * input (or the autopilot); `flying` is false on the title screen, where
   * the plane sits on the runway with the engine idling. Returns an event mask.
   */
  function step(dt, stick, throttleIn, flying) {
    const plane = state.plane;
    const terrain = state.terrain;
    let events = 0;
    if (state.crashed || state.done) return events;
    if (state.landed) {
      // Roll out after touchdown: she slows and stops on the runway.
      plane.speed = Math.max(0, plane.speed - 80 * dt);
      plane.x += plane.speed * dt;
      return events;
    }
    state.time += dt;
    if (state.messageUntil > 0) state.messageUntil -= dt;
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2);

    // The clouds drift and the birds flap across the sky.
    for (const cloud of state.clouds) {
      cloud.x += cloud.drift * dt;
      if (cloud.x < 300) cloud.x = 300;
      if (cloud.x > terrain.length + 1100) cloud.x = terrain.length + 1100;
    }
    for (const bird of state.birds) {
      bird.x += bird.vx * dt;
      bird.flap += dt * 9;
      if (bird.x < plane.x - 900) bird.x = plane.x + 1400;
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    if (!flying) return events;
    const wasAirborne = plane.airborne;
    stepPlane(plane, stick, throttleIn, state.mission.wind, state.time, dt);
    const ground = terrain.groundY(plane.x);
    if (!plane.airborne) {
      // Taxiing follows the strip — unless she has flying speed and the
      // pilot is pulling up, in which case stepPlane's climb stands.
      if (!(plane.vy < 0 && plane.speed >= PHYSICS.stallSpeed)) plane.y = ground - PLANE_HALF + 2;
    }
    if (!wasAirborne && plane.y < ground - 20) plane.airborne = true;

    // Out of fuel and rolled to a stop in the middle of nowhere: stranded.
    if (plane.fuel <= 0 && !plane.airborne && plane.speed < 10 && !state.landed) {
      crash('Out of fuel — the mail never arrived.');
      return events | EVENT_CRASHED;
    }

    // Rings: crossing the ring's x inside its circle scores. Flying past
    // one without going through misses it: it stays to be retried after a
    // refuel, and the autopilot (and the pilot) moves on to the next.
    for (const ring of state.rings) {
      if (ring.passed) continue;
      if (plane.x - plane.speed * dt <= ring.x && plane.x >= ring.x) {
        const dy = Math.abs(plane.y - ring.y);
        if (dy < ring.r) {
          ring.passed = true;
          ring.missed = false;
          const accuracy = 1 - dy / ring.r;
          const bonus = Math.round(SCORE.ringCentreBonus * accuracy);
          addScore(SCORE.ring + bonus, `Ring ${ring.id} — +${SCORE.ring + bonus}`);
          burst(ring.x, ring.y, PALETTES[state.mission.palette].ring, 14);
          events |= EVENT_RING;
        }
      }
      if (!ring.passed && plane.x > ring.x + 24) ring.missed = true;
    }
    const ringsLeft = state.rings.filter((r) => !r.passed).length;

    // Parcels and fuel drums.
    for (const parcel of state.parcels) {
      if (parcel.taken) continue;
      const py = parcel.y + Math.sin(state.time * 2 + parcel.bob) * 6;
      if (Math.abs(plane.x - parcel.x) < 26 && Math.abs(plane.y - py) < 26) {
        parcel.taken = true;
        addScore(SCORE.parcel, `Parcel collected — +${SCORE.parcel}`);
        burst(parcel.x, py, '#ffd76a', 8);
        events |= EVENT_PARCEL;
      }
    }
    for (const drum of state.drums) {
      if (drum.taken) continue;
      if (Math.abs(plane.x - drum.x) < 30 && Math.abs(plane.y - drum.y) < 30) {
        drum.taken = true;
        plane.fuel = Math.min(100, plane.fuel + 35);
        state.message = 'Fuel drum — +35 fuel';
        state.messageUntil = 2.2;
        burst(drum.x, drum.y, '#7fd8a8', 10);
        events |= EVENT_FUEL;
      }
    }

    // Storm clouds: turbulence inside, damage if you linger.
    for (const cloud of state.clouds) {
      const dx = (plane.x - cloud.x) / cloud.rx;
      const dy = (plane.y - cloud.y) / cloud.ry;
      if (dx * dx + dy * dy < 1) {
        plane.y += (Math.random() - 0.5) * 90 * dt;
        plane.damage += 4 * dt;
        if (plane.damage >= 100) {
          crash('Torn apart in the storm.');
          return events | EVENT_CRASHED;
        }
      }
    }
    // Birds: a solid hit.
    for (const bird of state.birds) {
      if (Math.abs(plane.x - bird.x) < 24 && Math.abs(plane.y - bird.y) < 18) {
        bird.x = plane.x + 1600; // the flock scatters on
        plane.damage += 15;
        state.flash = 1;
        burst(plane.x, plane.y, '#ffffff', 10);
        events |= EVENT_HIT;
        if (plane.damage >= 100) {
          crash('Bird strike — she came apart.');
          return events | EVENT_CRASHED;
        }
        state.message = 'Bird strike! Damage +15%';
        state.messageUntil = 2;
      }
    }

    // Ground contact. While she is still taxiing (never left the ground)
    // the runway just carries her; only a flying plane can land or crash.
    const clearance = ground - plane.y;
    if (plane.airborne && clearance <= PLANE_HALF) {
      const onRunway = terrain.isRunway(plane.x);
      const soft = Math.abs(plane.vy) < 55 && Math.abs(plane.pitch) < 14;
      if (onRunway && soft && plane.speed < 260) {
        // Touchdown on a runway.
        plane.y = ground - PLANE_HALF;
        plane.landed = true;
        state.landed = true;
        if (ringsLeft === 0) {
          const softBonus = Math.round(SCORE.landingSoft * (1 - Math.abs(plane.vy) / 55));
          const fuelBonus = Math.round(plane.fuel * SCORE.landingFuel);
          const timeBonus = Math.max(0, Math.round((state.mission.parSeconds - state.time) * SCORE.missionTime));
          addScore(softBonus + fuelBonus + timeBonus);
          state.message = `Delivered! Landing +${softBonus}, fuel +${fuelBonus}, time +${timeBonus}`;
          state.messageUntil = 99;
          events |= EVENT_MISSION_DONE;
        } else {
          plane.fuel = 100;
          state.message = `Refuelled at the strip — ${ringsLeft} ring${ringsLeft === 1 ? '' : 's'} still to fly`;
          state.messageUntil = 99;
          events |= EVENT_REFUELLED | EVENT_LANDED;
          // Roll to a stop, then the pilot takes off again from the strip.
          // Missed rings are offered again; passed ones stay passed.
          for (const ring of state.rings) ring.missed = false;
          state.landed = false;
          plane.landed = false;
          placeOnRunway(plane, terrain);
          plane.fuel = 100;
        }
        return events | EVENT_LANDED;
      }
      if (clearance <= 2) {
        // Hard contact with the ground. A strike costs metal, and the grace
        // period after one keeps a single bad moment from becoming three.
        if (plane.invuln <= 0) {
          plane.damage += 25 + Math.abs(plane.vy) * 0.15;
          plane.invuln = 1.5;
        }
        state.flash = 1;
        burst(plane.x, ground - 8, '#c98a4a', 16);
        if (plane.damage >= 100 || Math.abs(plane.vy) > 140) {
          crash(plane.speed > 200 ? 'Crashed into the hillside at speed.' : 'Clipped the ground.');
          return events | EVENT_CRASHED;
        }
        // A bounce: she survives, badly shaken, and lifts off again.
        plane.y = ground - PLANE_HALF - 2;
        plane.vy = -90;
        plane.pitch = 12;
        state.message = 'Ground strike! Damage +25% — pull up!';
        state.messageUntil = 2;
        events |= EVENT_HIT;
      }
    }

    // Out of fuel over nowhere: she glides down; the ground decides.
    if (plane.fuel <= 0 && plane.speed < 60 && plane.airborne && clearance > PLANE_HALF + 2) {
      // Nothing to do here — the glide continues until the ground arrives.
    }
    return events;

    function crash(reason) {
      plane.crashed = true;
      state.crashed = true;
      state.message = reason;
      state.messageUntil = 99;
      burst(plane.x, plane.y, '#ff7a3c', 30);
      burst(plane.x, plane.y, '#3c4148', 20);
    }
  }
}
