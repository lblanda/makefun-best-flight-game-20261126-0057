// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x480 field is scaled to fit the window and centred. Flat canvas
// shapes and text: sky, ridges, valley, runway, rings, the mail plane and
// a full instrument HUD — altitude, speed, heading, fuel, damage, score.
import { FIELD, FONT, FONT_MONO, PALETTES, PLANE_SCREEN_X, FEET_PER_PX, KNOTS_PER_PX, MISSIONS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_DONE = 'done';

const PANEL = { width: 640, top: 118, line: 30, bottom: 64 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, mono) {
    const key = size + (mono ? 'm' : '');
    if (!fonts.has(key)) fonts.set(key, `${size}px ${mono ? FONT_MONO : FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function camX(state) {
    return Math.max(0, state.plane.x - PLANE_SCREEN_X);
  }

  function drawSky(state, pal) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyLow);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars at night, fixed to the sky (they do not scroll).
    if (pal.stars) {
      context.fillStyle = '#e8ecf4';
      const rng = state.stars;
      for (let i = 0; i < rng.length; i += 1) {
        context.globalAlpha = 0.35 + rng[i].tw * 0.6;
        context.fillRect(rng[i].x, rng[i].y, 2, 2);
      }
      context.globalAlpha = 1;
    }
    // Sun or moon, low in the sky ahead.
    const cx = 1020;
    const cy = pal.night ? 84 : 96;
    context.fillStyle = pal.sunGlow;
    context.beginPath();
    context.arc(cx, cy, 64, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = pal.sun;
    context.beginPath();
    context.arc(cx, cy, 34, 0, Math.PI * 2);
    context.fill();
    if (pal.night) {
      context.fillStyle = 'rgba(180, 190, 210, 0.5)';
      context.beginPath();
      context.arc(cx - 10, cy - 8, 7, 0, Math.PI * 2);
      context.arc(cx + 12, cy + 10, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawRidges(state, pal) {
    const cam = camX(state) * 0.25;
    for (let layer = 0; layer < 2; layer += 1) {
      context.fillStyle = layer === 0 ? pal.farRidge : pal.nearRidge;
      context.beginPath();
      context.moveTo(0, FIELD.height);
      for (let sx = 0; sx <= FIELD.width; sx += 16) {
        context.lineTo(sx, state.terrain.ridge(cam + sx, layer));
      }
      context.lineTo(FIELD.width, FIELD.height);
      context.closePath();
      context.fill();
    }
  }

  function drawClouds(state, pal, stormOnly) {
    const cam = camX(state);
    // Decorative puffs drift with the world; storm clouds are the hazards.
    for (const c of state.decorClouds) {
      const sx = c.x - cam * 0.6;
      if (sx < -160 || sx > FIELD.width + 160) continue;
      context.fillStyle = pal.cloud;
      context.beginPath();
      context.ellipse(sx, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      context.ellipse(sx + c.rx * 0.7, c.y + 6, c.rx * 0.7, c.ry * 0.8, 0, 0, Math.PI * 2);
      context.fill();
    }
    if (stormOnly === false) return;
    for (const c of state.clouds) {
      const sx = c.x - cam;
      if (sx < -200 || sx > FIELD.width + 200) continue;
      context.fillStyle = pal.storm;
      context.beginPath();
      context.ellipse(sx, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      context.ellipse(sx - c.rx * 0.55, c.y + 8, c.rx * 0.6, c.ry * 0.85, 0, 0, Math.PI * 2);
      context.ellipse(sx + c.rx * 0.6, c.y + 10, c.rx * 0.55, c.ry * 0.8, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = pal.stormDark;
      context.beginPath();
      context.ellipse(sx, c.y + c.ry * 0.55, c.rx * 0.8, c.ry * 0.45, 0, 0, Math.PI * 2);
      context.fill();
      // Rain streaks under a storm cloud.
      context.strokeStyle = 'rgba(160, 180, 205, 0.5)';
      context.lineWidth = 2;
      context.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const rx = sx - c.rx * 0.7 + i * c.rx * 0.28;
        context.moveTo(rx, c.y + c.ry * 0.7);
        context.lineTo(rx - 4, c.y + c.ry * 0.7 + 26);
      }
      context.stroke();
    }
  }

  function drawGround(state, pal) {
    const cam = camX(state);
    const terrain = state.terrain;
    // Valley floor.
    context.fillStyle = pal.ground;
    context.beginPath();
    context.moveTo(0, FIELD.height);
    for (let sx = 0; sx <= FIELD.width; sx += 8) {
      context.lineTo(sx, terrain.groundY(cam + sx));
    }
    context.lineTo(FIELD.width, FIELD.height);
    context.closePath();
    context.fill();
    // Field stripes.
    for (const f of terrain.fields) {
      const sx = f.x - cam;
      if (sx + f.w < 0 || sx > FIELD.width) continue;
      context.fillStyle = f.tone === 0 ? pal.fieldA : pal.fieldB;
      const y0 = terrain.groundY(f.x);
      context.fillRect(sx, y0 - 2, f.w, FIELD.height - y0 + 2);
    }
    // The river, with a little bridge where the road crosses it.
    const river = terrain.river;
    const rsx = river.x - cam;
    if (rsx + river.w > 0 && rsx < FIELD.width) {
      context.fillStyle = pal.river;
      context.beginPath();
      context.moveTo(rsx, terrain.groundY(river.x));
      context.lineTo(rsx + river.w, terrain.groundY(river.x + river.w));
      context.lineTo(rsx + river.w, FIELD.height);
      context.lineTo(rsx, FIELD.height);
      context.closePath();
      context.fill();
      context.fillStyle = pal.road;
      context.fillRect(rsx - 6, terrain.groundY(river.x) - 6, river.w + 12, 5);
    }
    // The road runs along the valley, dipping with the ground.
    context.strokeStyle = pal.road;
    context.lineWidth = 4;
    context.beginPath();
    for (let sx = 0; sx <= FIELD.width; sx += 8) {
      const y = terrain.groundY(cam + sx) + 8;
      if (sx === 0) context.moveTo(sx, y);
      else context.lineTo(sx, y);
    }
    context.stroke();
    // Houses and trees.
    for (const h of terrain.houses) {
      const sx = h.x - cam;
      if (sx < -60 || sx > FIELD.width + 60) continue;
      const y = terrain.groundY(h.x);
      context.fillStyle = pal.town;
      context.fillRect(sx, y - h.h, h.w, h.h);
      context.fillStyle = pal.townRoof;
      context.beginPath();
      context.moveTo(sx - 3, y - h.h);
      context.lineTo(sx + h.w / 2, y - h.h - 12);
      context.lineTo(sx + h.w + 3, y - h.h);
      context.closePath();
      context.fill();
      if (pal.night) {
        context.fillStyle = '#ffd76a';
        context.fillRect(sx + 5, y - h.h + 5, 6, 6);
        context.fillRect(sx + h.w - 11, y - h.h + 5, 6, 6);
      }
    }
    for (const t of terrain.trees) {
      const sx = t.x - cam;
      if (sx < -20 || sx > FIELD.width + 20) continue;
      const y = terrain.groundY(t.x);
      context.fillStyle = pal.treeTrunk;
      context.fillRect(sx - 2, y - 12 * t.s, 4, 12 * t.s);
      context.fillStyle = pal.tree;
      context.beginPath();
      context.moveTo(sx, y - 30 * t.s);
      context.lineTo(sx - 10 * t.s, y - 10 * t.s);
      context.lineTo(sx + 10 * t.s, y - 10 * t.s);
      context.closePath();
      context.fill();
    }
    // Runways at both ends: flat strips with markings and edge lights.
    drawRunway(state, pal, 0);
    drawRunway(state, pal, terrain.length + 560);
  }

  function drawRunway(state, pal, wx) {
    const cam = camX(state);
    const sx = wx - cam;
    const terrain = state.terrain;
    const y = terrain.groundY(wx);
    if (sx + 560 < 0 || sx > FIELD.width) return;
    context.fillStyle = pal.runway;
    context.fillRect(sx, y - 3, 560, 7);
    context.fillStyle = pal.runwayMark;
    for (let i = 0; i < 7; i += 1) {
      context.fillRect(sx + 30 + i * 74, y - 1, 34, 3);
    }
    // Edge lights, warm at night.
    for (let i = 0; i < 8; i += 1) {
      context.fillStyle = pal.runwayLight;
      context.beginPath();
      context.arc(sx + 14 + i * 74, y - 5, 3, 0, Math.PI * 2);
      context.fill();
    }
    text(wx === 0 ? 'HOMEFIELD' : 'NORTHFIELD', sx + 280, y - 12, 15, pal.night ? '#d8d2c2' : '#3c4148', 'center');
  }

  function drawRings(state, pal) {
    const cam = camX(state);
    for (const ring of state.rings) {
      const sx = ring.x - cam;
      if (sx < -80 || sx > FIELD.width + 80) continue;
      context.save();
      context.translate(sx, ring.y);
      const color = ring.passed ? 'rgba(140, 220, 160, 0.9)' : ring.missed ? 'rgba(160, 165, 175, 0.75)' : pal.ring;
      context.strokeStyle = color;
      context.lineWidth = 5;
      context.shadowColor = ring.passed ? 'rgba(140, 220, 160, 0.8)' : ring.missed ? 'rgba(0,0,0,0)' : pal.ringGlow;
      context.shadowBlur = ring.missed ? 0 : 18;
      context.beginPath();
      context.ellipse(0, 0, 14, ring.r, 0, 0, Math.PI * 2);
      context.stroke();
      context.shadowBlur = 0;
      context.fillStyle = ring.passed ? '#8cdca0' : ring.missed ? '#8a8f98' : pal.ring;
      text(ring.missed ? '×' : String(ring.id), 0, 5, 16, ring.passed ? '#2e5a38' : ring.missed ? '#4a4e55' : '#5c4310', 'center', true);
      context.restore();
    }
  }

  function drawPickups(state, pal) {
    const cam = camX(state);
    for (const p of state.parcels) {
      if (p.taken) continue;
      const sx = p.x - cam;
      if (sx < -30 || sx > FIELD.width + 30) continue;
      const y = p.y + Math.sin(state.time * 2 + p.bob) * 6;
      context.save();
      context.translate(sx, y);
      context.rotate(Math.sin(state.time * 1.4 + p.bob) * 0.12);
      context.fillStyle = '#c98a4a';
      context.fillRect(-11, -9, 22, 18);
      context.fillStyle = '#8a5a28';
      context.fillRect(-11, -2, 22, 3);
      context.fillRect(-2, -9, 3, 18);
      context.fillStyle = '#f2ede2';
      context.font = '11px ' + FONT;
      context.textAlign = 'center';
      context.fillText('MAIL', 0, 4);
      context.restore();
    }
    for (const d of state.drums) {
      if (d.taken) continue;
      const sx = d.x - cam;
      if (sx < -30 || sx > FIELD.width + 30) continue;
      context.fillStyle = '#3f9e6b';
      roundRect(sx - 12, d.y - 14, 24, 28, 5);
      context.fill();
      context.fillStyle = '#f4f1e6';
      text('FUEL', sx, d.y + 4, 11, '#f4f1e6', 'center', true);
    }
  }

  function drawBirds(state) {
    const cam = camX(state);
    context.strokeStyle = '#2b2b2b';
    context.lineWidth = 2;
    for (const b of state.birds) {
      const sx = b.x - cam;
      if (sx < -30 || sx > FIELD.width + 30) continue;
      const flap = Math.sin(b.flap) * 6;
      context.beginPath();
      context.moveTo(sx - 9, b.y);
      context.quadraticCurveTo(sx, b.y - 6 - flap, sx, b.y);
      context.quadraticCurveTo(sx, b.y - 6 - flap, sx + 9, b.y);
      context.stroke();
    }
  }

  function drawPlane(state, pal) {
    const plane = state.plane;
    const cam = camX(state);
    const sx = plane.x - cam;
    const sy = plane.y;
    // Shadow on the ground below, fading with height.
    const ground = state.terrain.groundY(plane.x);
    const height = Math.max(0, ground - sy);
    if (height < 320) {
      context.fillStyle = `rgba(20, 25, 30, ${0.28 * (1 - height / 320)})`;
      context.beginPath();
      context.ellipse(sx, ground + 4, 26, 5, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Exhaust puffs behind the tail.
    for (const p of state.particles) {
      const px = p.x - cam;
      context.fillStyle = p.color;
      context.globalAlpha = Math.max(0, p.life);
      context.beginPath();
      context.arc(px, p.y, p.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.save();
    context.translate(sx, sy);
    context.rotate((-plane.pitch * Math.PI) / 180);
    // Tail, fuselage, wing, cockpit, prop.
    context.fillStyle = pal.planeTrim;
    context.beginPath();
    context.moveTo(-24, -2);
    context.lineTo(-30, -14);
    context.lineTo(-22, -12);
    context.lineTo(-18, -2);
    context.closePath();
    context.fill();
    context.fillStyle = pal.planeBody;
    context.beginPath();
    context.moveTo(-26, -4);
    context.quadraticCurveTo(0, -12, 26, -3);
    context.quadraticCurveTo(28, 0, 24, 3);
    context.quadraticCurveTo(0, 8, -26, 4);
    context.closePath();
    context.fill();
    context.fillStyle = pal.planeWing;
    context.beginPath();
    context.moveTo(-6, 2);
    context.lineTo(8, 2);
    context.lineTo(4, 16);
    context.lineTo(-10, 16);
    context.closePath();
    context.fill();
    context.fillStyle = '#bfe3f2';
    context.beginPath();
    context.arc(10, -5, 5, 0, Math.PI * 2);
    context.fill();
    // Spinning prop.
    context.strokeStyle = 'rgba(40, 45, 55, 0.85)';
    context.lineWidth = 3;
    const pa = plane.propAngle;
    context.beginPath();
    context.moveTo(28 + Math.cos(pa) * 12, -2 + Math.sin(pa) * 12);
    context.lineTo(28 - Math.cos(pa) * 12, -2 - Math.sin(pa) * 12);
    context.stroke();
    context.fillStyle = '#2b2b2b';
    context.beginPath();
    context.arc(28, -2, 3, 0, Math.PI * 2);
    context.fill();
    // Navigation lights: red left, green right, blinking white tail.
    context.fillStyle = '#ff5a4a';
    context.beginPath();
    context.arc(-8, 14, 2.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#5aff8a';
    context.beginPath();
    context.arc(6, 14, 2.5, 0, Math.PI * 2);
    context.fill();
    if (Math.floor(state.time * 2) % 2 === 0) {
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(-28, -6, 2.5, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawHud(state, pal, screen) {
    const plane = state.plane;
    const mission = state.mission;
    context.fillStyle = pal.hudBg;
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = pal.hudAccent;
    context.fillRect(0, 64, FIELD.width, 2);
    context.textBaseline = 'top';
    const alt = Math.max(0, Math.round((state.terrain.groundY(plane.x) - plane.y) * FEET_PER_PX));
    const spd = Math.round(plane.speed * KNOTS_PER_PX);
    const hdg = 90 + Math.round(Math.sin(state.time * 0.4) * 1.5 + plane.pitch * 0.15);
    const ringsDone = state.rings.filter((r) => r.passed).length;

    text('ALT', 18, 8, 12, pal.muted, 'left', true);
    text(`${alt} FT`, 18, 26, 22, pal.hudText, 'left', true);
    text('SPD', 148, 8, 12, pal.muted, 'left', true);
    text(`${spd} KT`, 148, 26, 22, pal.hudText, 'left', true);
    text('HDG', 278, 8, 12, pal.muted, 'left', true);
    text(`${String(hdg).padStart(3, '0')}°`, 278, 26, 22, pal.hudText, 'left', true);

    // Compass strip across the top centre.
    const cx = 560;
    context.save();
    context.beginPath();
    context.rect(cx - 140, 4, 280, 34);
    context.clip();
    for (let d = -60; d <= 60; d += 5) {
      const deg = (hdg + d + 360) % 360;
      const x = cx + d * 2.2;
      context.strokeStyle = d % 15 === 0 ? pal.hudText : pal.muted;
      context.lineWidth = d % 15 === 0 ? 2 : 1;
      context.beginPath();
      context.moveTo(x, 8);
      context.lineTo(x, d % 15 === 0 ? 18 : 14);
      context.stroke();
      if (d % 30 === 0) {
        const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg);
        text(label, x, 22, 10, pal.muted, 'center', true);
      }
    }
    context.restore();
    context.fillStyle = pal.hudAccent;
    context.beginPath();
    context.moveTo(cx, 6);
    context.lineTo(cx - 5, 0);
    context.lineTo(cx + 5, 0);
    context.closePath();
    context.fill();

    // Fuel and damage gauges, right of centre.
    text('FUEL', 730, 8, 12, pal.muted, 'left', true);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.fillRect(730, 26, 120, 12);
    context.fillStyle = plane.fuel < 25 ? pal.hudWarn : '#7fd8a8';
    context.fillRect(730, 26, 120 * (plane.fuel / 100), 12);
    text(`${Math.round(plane.fuel)}%`, 856, 26, 12, pal.hudText, 'left', true);
    text('DMG', 900, 8, 12, pal.muted, 'left', true);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.fillRect(900, 26, 90, 12);
    context.fillStyle = plane.damage > 60 ? pal.hudWarn : '#e8b45c';
    context.fillRect(900, 26, 90 * (plane.damage / 100), 12);
    text(`${Math.round(plane.damage)}%`, 996, 26, 12, pal.hudText, 'left', true);

    // Score and mission, far right.
    text('SCORE', 1040, 8, 12, pal.muted, 'left', true);
    text(String(state.score), 1040, 26, 22, pal.hudAccent, 'left', true);
    text(`${mission.name}  ·  Rings ${ringsDone}/${state.rings.length}`, FIELD.width - 18, 44, 13, pal.muted, 'right');

    // Artificial horizon + throttle, bottom left.
    const hx = 64;
    const hy = FIELD.height - 64;
    context.save();
    context.beginPath();
    context.arc(hx, hy, 34, 0, Math.PI * 2);
    context.clip();
    context.translate(hx, hy);
    context.rotate((-plane.pitch * Math.PI) / 180);
    context.fillStyle = pal.skyMid;
    context.fillRect(-40, -40, 80, 40);
    context.fillStyle = '#6b4a2f';
    context.fillRect(-40, 0, 80, 40);
    context.rotate((plane.pitch * Math.PI) / 180);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-34, 0);
    context.lineTo(34, 0);
    context.stroke();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.moveTo(0, -4);
    context.lineTo(-5, 4);
    context.lineTo(5, 4);
    context.closePath();
    context.fill();
    context.restore();
    context.strokeStyle = pal.hudText;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(hx, hy, 34, 0, Math.PI * 2);
    context.stroke();
    text('ATTITUDE', hx, hy + 40, 10, pal.muted, 'center', true);

    // Throttle bar.
    text('THR', 116, hy - 30, 11, pal.muted, 'left', true);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.fillRect(116, hy - 14, 16, 52);
    context.fillStyle = pal.hudAccent;
    const th = 52 * plane.throttle;
    context.fillRect(116, hy - 14 + (52 - th), 16, th);
    text(`${Math.round(plane.throttle * 100)}%`, 138, hy - 2, 12, pal.hudText, 'left', true);

    // Touch throttle pads, bottom right (drawn always; input only uses them for touch).
    context.fillStyle = 'rgba(16, 28, 44, 0.55)';
    roundRect(FIELD.width - 148, FIELD.height - 108, 62, 44, 8);
    context.fill();
    roundRect(FIELD.width - 74, FIELD.height - 108, 62, 44, 8);
    context.fill();
    text('THR +', FIELD.width - 117, FIELD.height - 94, 14, pal.hudText, 'center', true);
    text('THR −', FIELD.width - 43, FIELD.height - 94, 14, pal.hudText, 'center', true);

    // Transient message, centred below the HUD — not on panels, which say it already.
    if ((screen === SCREEN_PLAY || screen === SCREEN_PAUSED) && state.messageUntil > 0 && state.message) {
      context.fillStyle = pal.hudBg;
      const w = Math.min(560, 24 + state.message.length * 9);
      roundRect((FIELD.width - w) / 2, 78, w, 34, 8);
      context.fill();
      text(state.message, FIELD.width / 2, 87, 16, pal.hudAccent, 'center');
    }
    // Hit flash.
    if (state.flash > 0) {
      context.fillStyle = `rgba(255, 60, 40, ${state.flash * 0.25})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawPanel(title, lines, prompt, pal) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = pal.panel;
    roundRect(x, y, PANEL.width, height, 12);
    context.fill();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 44, pal.hudText, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, pal.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, pal.hudAccent, 'center');
  }

  /** Paint one frame: the valley, then the HUD or a panel for the screen. */
  function draw(state, screen, best) {
    const pal = PALETTES[state.mission.palette];
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#0b1226';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state, pal);
    drawRidges(state, pal);
    drawClouds(state, pal, false);
    drawGround(state, pal);
    drawClouds(state, pal, true);
    drawRings(state, pal);
    drawPickups(state, pal);
    drawBirds(state);
    drawPlane(state, pal);
    if (screen === SCREEN_TITLE) {
      const lines = [
        'Fly the mail through every glowing ring, then land on the runway.',
        '↑ ↓ pitch  ·  ← → throttle  ·  mouse steers, wheel trims throttle',
        'Watch fuel and damage — storm clouds and birds bite.',
        state.mission ? `${state.mission.name} — ${state.mission.subtitle.split('—')[0].trim()}` : '',
        best > 0 ? `Best score ${best}` : '',
      ];
      drawPanel('SKYLINE COURIER', lines, 'Press Space or click to fly', pal);
      return;
    }
    drawHud(state, pal, screen);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The mail can wait a moment.'], 'Press P to keep flying', pal);
    } else if (screen === SCREEN_OVER) {
      const lines = [
        state.message || 'She went down.',
        `Score ${state.score}   ·   Best ${Math.max(best, state.score)}`,
        `Mission ${state.missionIndex + 1} of ${MISSIONS.length} — ${state.mission.name}`,
      ];
      drawPanel('Down in the valley', lines, 'Press Space to fly again', pal);
    } else if (screen === SCREEN_DONE) {
      const lines = [
        state.done ? 'All three sorties delivered. The valley sends its thanks.' : state.message,
        `Final score ${state.score}   ·   Best ${Math.max(best, state.score)}`,
        state.done ? '' : `Next: ${MISSIONS[state.missionIndex + 1].name}`,
      ];
      drawPanel(state.done ? 'Route complete!' : 'Delivered!', lines, 'Press Space to continue', pal);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
