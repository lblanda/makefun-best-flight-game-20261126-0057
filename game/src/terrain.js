// The valley the plane flies over: procedural terrain, a river, a road, a
// little town, trees, and a runway at each end. Everything is a function of
// world x and the mission seed, so the same seed always builds the same
// valley and the autopilot can replay it exactly.
import { FIELD } from './config.js';

const SEGMENT = 64; // px between terrain height samples
const RUNWAY_LENGTH = 560; // px of flat ground at each end

/** Smooth interpolation between two samples. */
function smooth(a, b, t) {
  const s = t * t * (3 - 2 * t);
  return a + (b - a) * s;
}

export function createTerrain(seed, mission) {
  const rng = seed;
  const samples = [];
  const count = Math.ceil((mission.length + RUNWAY_LENGTH * 2 + FIELD.width) / SEGMENT) + 2;
  // Rolling hills: a few sine layers plus a jitter, kept gentle near the runways.
  const base = rng.range(396, 412);
  const amp1 = rng.range(26, 44);
  const amp2 = rng.range(10, 20);
  const phase1 = rng.range(0, Math.PI * 2);
  const phase2 = rng.range(0, Math.PI * 2);
  for (let i = 0; i < count; i += 1) {
    const x = i * SEGMENT;
    let h = base - amp1 * Math.sin(x / 900 + phase1) - amp2 * Math.sin(x / 340 + phase2);
    // A couple of peaks to climb over, never inside the runway flats.
    if (x > RUNWAY_LENGTH + 500 && x < mission.length + RUNWAY_LENGTH - 500) {
      h -= rng.range(0, 26);
    }
    samples.push(h);
  }

  // Decor: trees, houses and field stripes, placed once per seed.
  const trees = [];
  const houses = [];
  const fields = [];
  for (let x = RUNWAY_LENGTH + 200; x < mission.length + RUNWAY_LENGTH - 200; x += 1) {
    const roll = rng.next();
    if (roll < 0.012) trees.push({ x, s: rng.range(0.8, 1.4) });
    else if (roll < 0.016) houses.push({ x, w: rng.range(26, 44), h: rng.range(16, 30) });
    else if (roll < 0.03) fields.push({ x, w: rng.range(120, 260), tone: rng.next() < 0.5 ? 0 : 1 });
  }
  // The river: a wide band the road crosses on a little bridge.
  const riverX = RUNWAY_LENGTH + mission.length * rng.range(0.35, 0.6);
  const riverW = rng.range(90, 140);

  function groundY(wx) {
    if (wx < RUNWAY_LENGTH) return base;
    if (wx > mission.length + RUNWAY_LENGTH) return base;
    const f = wx / SEGMENT;
    const i = Math.max(0, Math.min(samples.length - 2, Math.floor(f)));
    return smooth(samples[i], samples[i + 1], f - i);
  }

  return {
    base,
    length: mission.length,
    runwayStart: { x: 0, y: base },
    runwayEnd: { x: mission.length + RUNWAY_LENGTH, y: base },
    groundY,
    trees,
    houses,
    fields,
    river: { x: riverX, w: riverW },
    /** Is this world x over flat runway ground? */
    isRunway(wx) {
      return wx < RUNWAY_LENGTH || wx > mission.length + RUNWAY_LENGTH;
    },
    /** Ridge line for a parallax layer: 0 = far, 1 = near. */
    ridge(wx, layer) {
      const a = layer === 0 ? 34 : 18;
      const p = layer === 0 ? 0.0011 : 0.0019;
      return 300 - a * Math.sin(wx * p + phase1 + layer * 2.1) - (layer === 0 ? 12 : 6) * Math.sin(wx * p * 2.7 + phase2);
    },
  };
}
