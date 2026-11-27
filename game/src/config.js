// Skyline Courier: constants, palettes and the three missions.
// A side-view courier flight game: fly the mail plane through the glowing
// rings, mind fuel and damage, and set her down gently on the runway.
export const FIELD = { width: 1280, height: 480 };
export const STEP = 1 / 60;
export const BEST_KEY = 'skyline-courier-best';

/** The plane sits this far from the left edge; the world scrolls past it. */
export const PLANE_SCREEN_X = 360;
/** Feet shown for each pixel of height above the ground. */
export const FEET_PER_PX = 3;
/** Knots shown for each pixel per second of airspeed. */
export const KNOTS_PER_PX = 0.9;

export const PHYSICS = {
  minSpeed: 55, // px/s: below this the wing stops flying and she sinks
  stallSpeed: 95, // px/s: below this lift fades and the nose drops
  maxSpeed: 330, // px/s at full throttle
  accel: 90, // px/s^2 toward the throttle's target speed
  maxPitch: 32, // degrees either way
  pitchRate: 95, // degrees per second of stick travel
  sinkAtStall: 150, // px/s^2 extra sink when stalled
  fuelBurn: 1.5, // percent per second at full throttle, above idle
  fuelIdle: 0.25, // percent per second just for flying
  damageCrash: 100,
};

export const SCORE = {
  ring: 100,
  ringCentreBonus: 50, // scaled by how close to the ring's centre you pass
  parcel: 25,
  fuelDrum: 0, // fuel is the reward; no points
  landingSoft: 300, // gentle touchdown bonus
  landingFuel: 2, // points per percent of fuel left on landing
  missionTime: 5, // points per second under the mission par time
};

/** Three sorties, each a little meaner than the last. */
export const MISSIONS = [
  {
    id: 'dawn',
    name: 'Dawn Run',
    subtitle: 'First light over the valley — carry the morning mail to Northfield.',
    palette: 'dawn',
    rings: 5,
    parcels: 6,
    clouds: 2, // storm clouds (hazards)
    birds: 3,
    wind: 0.0,
    fuel: 100,
    parSeconds: 50,
    length: 5200, // px of world from takeoff runway to destination runway
  },
  {
    id: 'storm',
    name: 'Storm Courier',
    subtitle: 'A front is rolling in. Thread the clouds, keep her level.',
    palette: 'storm',
    rings: 7,
    parcels: 7,
    clouds: 6,
    birds: 5,
    wind: 0.6,
    fuel: 100,
    parSeconds: 60,
    length: 6400,
  },
  {
    id: 'night',
    name: 'Night Mail',
    subtitle: 'Last run of the day, under the stars. The runway lights are on.',
    palette: 'night',
    rings: 8,
    parcels: 8,
    clouds: 4,
    birds: 4,
    wind: 0.35,
    fuel: 100,
    parSeconds: 70,
    length: 7200,
  },
];

export const PALETTES = {
  dawn: {
    skyTop: '#7fb2e5', skyMid: '#bcd9f2', skyLow: '#f6d9a8',
    sun: '#ffdf8a', sunGlow: 'rgba(255, 214, 120, 0.55)',
    farRidge: '#8fa8c8', nearRidge: '#6d8a5f',
    ground: '#7da05c', groundDark: '#5d7f45', fieldA: '#8fae62', fieldB: '#a8b96a',
    road: '#6b6257', river: '#7fb8d8', town: '#c9b8a3', townRoof: '#a4553f',
    runway: '#3c4148', runwayMark: '#f2f2e8', runwayLight: '#ffd76a',
    cloud: 'rgba(255, 255, 255, 0.92)', storm: '#5c6470', stormDark: '#3f4650',
    tree: '#3f6b34', treeTrunk: '#6b4a2f',
    planeBody: '#e8543f', planeWing: '#f2ede2', planeTrim: '#2b3a55',
    hudBg: 'rgba(16, 28, 44, 0.72)', hudText: '#f4f1e6', hudAccent: '#ffd76a',
    hudWarn: '#ff7a5c', panel: 'rgba(16, 28, 44, 0.88)', muted: '#b9c4d0',
    ring: '#ffd76a', ringGlow: 'rgba(255, 215, 106, 0.5)',
    stars: 0, night: false,
  },
  storm: {
    skyTop: '#5d6b7d', skyMid: '#8b98a8', skyLow: '#c2b49a',
    sun: '#e8d9a8', sunGlow: 'rgba(232, 217, 168, 0.25)',
    farRidge: '#6d7686', nearRidge: '#55604e',
    ground: '#6d8a52', groundDark: '#4f6b3c', fieldA: '#7d9a58', fieldB: '#93a35e',
    road: '#5b5348', river: '#6f9fb8', town: '#b3a48e', townRoof: '#8a4a38',
    runway: '#34383f', runwayMark: '#e8e8dc', runwayLight: '#ffd76a',
    cloud: 'rgba(210, 216, 222, 0.9)', storm: '#4a515c', stormDark: '#33383f',
    tree: '#35592c', treeTrunk: '#5d3f27',
    planeBody: '#e8543f', planeWing: '#f2ede2', planeTrim: '#2b3a55',
    hudBg: 'rgba(14, 22, 34, 0.75)', hudText: '#f4f1e6', hudAccent: '#ffd76a',
    hudWarn: '#ff7a5c', panel: 'rgba(14, 22, 34, 0.9)', muted: '#b9c4d0',
    ring: '#ffd76a', ringGlow: 'rgba(255, 215, 106, 0.5)',
    stars: 0, night: false,
  },
  night: {
    skyTop: '#0b1226', skyMid: '#1b2a4a', skyLow: '#3a4a6e',
    sun: '#f2ead0', sunGlow: 'rgba(220, 225, 240, 0.28)',
    farRidge: '#232c44', nearRidge: '#1d2b26',
    ground: '#2e4a2e', groundDark: '#223722', fieldA: '#34522f', fieldB: '#3c5a33',
    road: '#2c2a28', river: '#2e4a66', town: '#4a4238', townRoof: '#33261f',
    runway: '#22252b', runwayMark: '#d8d8cc', runwayLight: '#ffd76a',
    cloud: 'rgba(90, 100, 125, 0.85)', storm: '#2e3442', stormDark: '#22262f',
    tree: '#1d3a20', treeTrunk: '#33241a',
    planeBody: '#e8543f', planeWing: '#e8e2d2', planeTrim: '#d8d2c2',
    hudBg: 'rgba(8, 14, 28, 0.78)', hudText: '#f4f1e6', hudAccent: '#ffd76a',
    hudWarn: '#ff7a5c', panel: 'rgba(8, 14, 28, 0.92)', muted: '#aeb8c8',
    ring: '#ffd76a', ringGlow: 'rgba(255, 215, 106, 0.55)',
    stars: 90, night: true,
  },
};

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const FONT_MONO = '"Consolas", "SF Mono", "DejaVu Sans Mono", monospace';
