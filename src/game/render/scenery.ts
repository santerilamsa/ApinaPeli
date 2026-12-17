/**
 * Background scenery and weather for each world.
 */
import { StageDefinition } from '../types';
import { drawMidgroundTrees } from './world';

/** Background scenery by theme: jungle trees, swamp, mountains, temple ruins, dunes, pines, rock spires or a cave. */
export function drawScenery(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  scrollX: number,
  theme: StageDefinition['theme'],
  time: number
): void {
  const scenery = theme.scenery ?? 'jungle';
  if (scenery === 'jungle') {
    drawMidgroundTrees(ctx, viewW, viewH, scrollX, theme, time);
    return;
  }
  const spacing = 300;
  const startIdx = Math.floor(scrollX / spacing) - 1;
  const endIdx = startIdx + Math.ceil(viewW / spacing) + 3;
  for (let i = startIdx; i <= endIdx; i++) {
    const x = i * spacing - scrollX;
    const v = ((i * 37) % 24) / 24; // per-item variety, stable while scrolling
    ctx.save();
    if (scenery === 'desert') {
      // Dune and a saguaro cactus
      ctx.fillStyle = theme.midHillColor + 'AA';
      ctx.beginPath();
      ctx.ellipse(x + 150, viewH * 0.98, 210, 90 + v * 40, 0, Math.PI, 0);
      ctx.fill();
      const ch = viewH * (0.32 + v * 0.14);
      const cx = x + 60 + v * 120;
      const base = viewH * 0.9;
      // Plain rects (ctx.roundRect is missing on older iPhones)
      ctx.fillStyle = theme.trunkColor + 'CC';
      ctx.fillRect(cx, base - ch, 22, ch);
      ctx.fillRect(cx - 26, base - ch * 0.62, 14, ch * 0.3);
      ctx.fillRect(cx - 26, base - ch * 0.42, 34, 12);
      ctx.fillRect(cx + 30, base - ch * 0.78, 14, ch * 0.32);
      ctx.fillRect(cx + 14, base - ch * 0.52, 30, 12);
      for (const [ax, ay, ar] of [
        [cx + 11, base - ch, 11],
        [cx - 19, base - ch * 0.62, 7],
        [cx + 37, base - ch * 0.78, 7],
      ]) {
        ctx.beginPath();
        ctx.arc(ax, ay, ar, Math.PI, 0);
        ctx.fill();
      }
    } else if (scenery === 'snow') {
      // Snowy pine
      const h = viewH * (0.42 + v * 0.2);
      const px = x + 80 + v * 100;
      const base = viewH * 0.95;
      ctx.fillStyle = theme.trunkColor + 'BB';
      ctx.fillRect(px - 7, base - h * 0.2, 14, h * 0.2);
      for (let k = 0; k < 3; k++) {
        const ty = base - h * 0.15 - k * h * 0.27;
        const tw = 70 - k * 16;
        ctx.fillStyle = theme.canopyLeafDark + 'CC';
        ctx.beginPath();
        ctx.moveTo(px, ty - h * 0.36);
        ctx.lineTo(px + tw, ty);
        ctx.lineTo(px - tw, ty);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.moveTo(px, ty - h * 0.36);
        ctx.lineTo(px + tw * 0.45, ty - h * 0.2);
        ctx.lineTo(px - tw * 0.45, ty - h * 0.2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (scenery === 'volcano') {
      // Jagged rock spire with glowing lava cracks
      const h = viewH * (0.45 + v * 0.3);
      const sx = x + 60 + v * 140;
      const base = viewH;
      ctx.fillStyle = theme.trunkColor + 'DD';
      ctx.beginPath();
      ctx.moveTo(sx - 50, base);
      ctx.lineTo(sx - 18, base - h * 0.7);
      ctx.lineTo(sx - 4, base - h);
      ctx.lineTo(sx + 14, base - h * 0.75);
      ctx.lineTo(sx + 55, base);
      ctx.closePath();
      ctx.fill();
      const glow = 0.5 + Math.sin(time * 2 + i) * 0.25;
      ctx.strokeStyle = `rgba(255, 110, 40, ${glow})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 6, base - h * 0.8);
      ctx.lineTo(sx + 4, base - h * 0.5);
      ctx.lineTo(sx - 8, base - h * 0.25);
      ctx.stroke();
    } else if (scenery === 'swamp') {
      // Dead tree with hanging moss, and a clump of reeds
      const h = viewH * (0.45 + v * 0.25);
      const tx = x + 70 + v * 120;
      const base = viewH * 0.97;
      const lean = (v - 0.5) * 30;
      ctx.strokeStyle = theme.trunkColor + 'DD';
      ctx.lineCap = 'round';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(tx, base);
      ctx.lineTo(tx + lean, base - h);
      ctx.stroke();
      ctx.lineWidth = 7;
      for (const [k, side] of [[0.55, -1], [0.75, 1], [0.9, -1]]) {
        const bx = tx + lean * k;
        const by = base - h * k;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + side * 46, by - 28);
        ctx.stroke();
        // Moss strands swaying from the branch
        ctx.strokeStyle = theme.canopyLeafLight + '88';
        ctx.lineWidth = 2.5;
        for (let s = 0; s < 4; s++) {
          const mx = bx + side * (12 + s * 9);
          const my = by - 8 - s * 5;
          const len = 26 + ((s * 13 + i * 7) % 20);
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.quadraticCurveTo(mx + Math.sin(time * 1.2 + s + i) * 5, my + len * 0.5, mx, my + len);
          ctx.stroke();
        }
        ctx.strokeStyle = theme.trunkColor + 'DD';
        ctx.lineWidth = 7;
      }
      ctx.strokeStyle = theme.canopyLeafDark + 'CC';
      ctx.lineWidth = 3;
      const rx = x + 220 - v * 80;
      for (let r = 0; r < 7; r++) {
        const rh = 40 + ((r * 17 + i * 5) % 30);
        const sway = Math.sin(time * 1.5 + r + i) * 3;
        ctx.beginPath();
        ctx.moveTo(rx + r * 6, base);
        ctx.quadraticCurveTo(rx + r * 6 + sway, base - rh * 0.6, rx + r * 6 + sway * 2 + (r - 3) * 2, base - rh);
        ctx.stroke();
        if (r % 3 === 1) {
          ctx.fillStyle = theme.trunkColor + 'DD';
          ctx.fillRect(rx + r * 6 + sway * 2 + (r - 3) * 2 - 3, base - rh - 4, 6, 14);
        }
      }
    } else if (scenery === 'mountains') {
      // Wide snow-capped peak and a slow cloud
      const h = viewH * (0.5 + v * 0.32);
      const px = x + 150 + (v - 0.5) * 80;
      const half = 230 + v * 60;
      const base = viewH;
      ctx.fillStyle = theme.midHillColor + 'D8';
      ctx.beginPath();
      ctx.moveTo(px - half, base);
      ctx.lineTo(px - 18, base - h);
      ctx.lineTo(px + 10, base - h * 0.96);
      ctx.lineTo(px + half, base);
      ctx.closePath();
      ctx.fill();
      // Lit side
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(px - 18, base - h);
      ctx.lineTo(px - half, base);
      ctx.lineTo(px - half * 0.4, base);
      ctx.closePath();
      ctx.fill();
      // Snow cap
      const cap = h * 0.24;
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.beginPath();
      ctx.moveTo(px - 18, base - h);
      ctx.lineTo(px + 10, base - h * 0.96);
      ctx.lineTo(px + 10 + (half * cap) / h, base - h + cap);
      ctx.lineTo(px + 4, base - h + cap * 0.7);
      ctx.lineTo(px - 10, base - h + cap);
      ctx.lineTo(px - 18 - (half * cap) / h, base - h + cap * 0.85);
      ctx.closePath();
      ctx.fill();
      if (i % 2 === 0) {
        const cy = viewH * (0.18 + v * 0.2);
        const cx = x + 80 + ((time * 8 + v * 200) % 300);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (const [dx, dy, r] of [[0, 0, 26], [28, -8, 32], [60, 2, 24], [30, 8, 28]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (scenery === 'temple') {
      const base = viewH * 0.97;
      const stone = theme.trunkColor;
      if (i % 3 === 0) {
        // Stepped pyramid in the distance
        const w = 300;
        const steps = 6;
        const stepH = viewH * (0.07 + v * 0.02);
        ctx.fillStyle = stone + '88';
        for (let k = 0; k < steps; k++) {
          const sw = w - k * (w / (steps + 1));
          ctx.fillRect(x + 150 - sw / 2, base - (k + 1) * stepH, sw, stepH + 1);
        }
        ctx.fillStyle = theme.earthTrim + 'AA';
        ctx.fillRect(x + 140, base - (steps + 1) * stepH, 20, stepH);
      } else {
        // Pillars with a lintel, one maybe broken, vines hanging down
        const h = viewH * (0.38 + v * 0.18);
        const px = x + 60 + v * 90;
        const broken = v > 0.6;
        ctx.fillStyle = stone + 'CC';
        ctx.fillRect(px, base - h, 26, h);
        const h2 = broken ? h * 0.55 : h;
        ctx.fillRect(px + 110, base - h2, 26, h2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let yy = base - h + 30; yy < base; yy += 36) ctx.fillRect(px, yy, 26, 3);
        ctx.fillStyle = stone + 'CC';
        if (!broken) ctx.fillRect(px - 14, base - h - 18, 164, 20);
        else ctx.fillRect(px - 14, base - h - 18, 70, 20);
        ctx.strokeStyle = theme.canopyLeafLight + '99';
        ctx.lineWidth = 2.5;
        for (let s = 0; s < 3; s++) {
          const vx = px + 4 + s * 22;
          const len = 40 + ((s * 19 + i * 11) % 50);
          ctx.beginPath();
          ctx.moveTo(vx, base - h - 8);
          ctx.quadraticCurveTo(vx + Math.sin(time + s + i) * 6, base - h - 8 + len * 0.5, vx, base - h - 8 + len);
          ctx.stroke();
        }
        // Torch on the pillar
        const flick = 0.75 + Math.sin(time * 12 + i * 3) * 0.15 + Math.sin(time * 7.3 + i) * 0.1;
        const fx = px + 13;
        const fy = base - h * 0.55;
        ctx.fillStyle = stone;
        ctx.fillRect(fx - 4, fy, 8, 14);
        const g = ctx.createRadialGradient(fx, fy - 6, 0, fx, fy - 6, 34);
        g.addColorStop(0, `rgba(255, 190, 90, ${0.45 * flick})`);
        g.addColorStop(1, 'rgba(255, 190, 90, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(fx - 34, fy - 40, 68, 68);
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 6, 5 * flick, 10 * flick, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 3, 2.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (scenery === 'garden') {
      // Round hedge hills, floating grass islands, clouds and now and then a rainbow
      const base = viewH * 0.98;
      ctx.fillStyle = theme.midHillColor + 'CC';
      ctx.beginPath();
      ctx.ellipse(x + 150, base, 190, 80 + v * 50, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = theme.canopyLeafDark + 'AA';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(x + 60 + k * 70 + v * 20, base - 70 - v * 40 - (k % 2) * 16, 26 + (k % 2) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (i % 2 === 0) {
        // Floating island with a little waterfall
        const iy = viewH * (0.3 + v * 0.15);
        const ix = x + 210 - v * 60;
        ctx.fillStyle = theme.earthFill + 'CC';
        ctx.beginPath();
        ctx.moveTo(ix - 40, iy);
        ctx.lineTo(ix + 40, iy);
        ctx.lineTo(ix + 10, iy + 40);
        ctx.lineTo(ix - 14, iy + 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = theme.mossTop;
        ctx.fillRect(ix - 42, iy - 6, 84, 8);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.6)';
        ctx.fillRect(ix + 16, iy + 4, 5, 60);
      }
      // Clouds drifting
      const cy = viewH * (0.12 + v * 0.18);
      const cx2 = x + 40 + ((time * 6 + v * 220) % 300);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      for (const [dx, dy, r] of [[0, 0, 18], [22, -8, 24], [48, 0, 18]]) {
        ctx.beginPath();
        ctx.arc(cx2 + dx, cy + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (i % 5 === 0 && theme.id !== 'gardenRain') {
        // Rainbow
        const colors = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
        ctx.lineWidth = 6;
        colors.forEach((c, k) => {
          ctx.strokeStyle = c + '66';
          ctx.beginPath();
          ctx.arc(x + 150, base, viewH * 0.55 - k * 6, Math.PI, 0);
          ctx.stroke();
        });
      }
    } else if (scenery === 'ice') {
      // Icicles from the cave roof, ice crystals, and now and then a frozen waterfall
      ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
      for (let k = 0; k < 4; k++) {
        const ix = x + 30 + k * 60 + v * 30;
        const il = viewH * (0.08 + ((k * 7 + i) % 5) * 0.03);
        ctx.beginPath();
        ctx.moveTo(ix - 9, 0);
        ctx.lineTo(ix, il);
        ctx.lineTo(ix + 9, 0);
        ctx.closePath();
        ctx.fill();
      }
      if (i % 3 === 0) {
        const fx = x + 120 + v * 60;
        const g = ctx.createLinearGradient(fx, 0, fx + 60, 0);
        g.addColorStop(0, 'rgba(186, 230, 253, 0.15)');
        g.addColorStop(0.5, 'rgba(240, 249, 255, 0.45)');
        g.addColorStop(1, 'rgba(186, 230, 253, 0.15)');
        ctx.fillStyle = g;
        ctx.fillRect(fx, viewH * 0.1, 60, viewH * 0.9);
      }
      const base = viewH * 0.95;
      const cxs = x + 200 - v * 70;
      ctx.fillStyle = theme.canopyLeafLight + 'AA';
      for (let k = -1; k <= 1; k++) {
        const ch = 40 + (k === 0 ? 40 : 15) + v * 25;
        ctx.beginPath();
        ctx.moveTo(cxs + k * 18 - 10, base);
        ctx.lineTo(cxs + k * 18 + k * 8, base - ch);
        ctx.lineTo(cxs + k * 18 + 10, base);
        ctx.closePath();
        ctx.fill();
      }
      if (theme.id === 'iceAurora' && i % 2 === 0) {
        // Northern lights
        ctx.strokeStyle = `rgba(110, 231, 183, ${0.18 + Math.sin(time * 0.8 + i) * 0.08})`;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(x, viewH * 0.22);
        ctx.quadraticCurveTo(x + 150, viewH * (0.12 + Math.sin(time * 0.5 + i) * 0.05), x + 300, viewH * 0.22);
        ctx.stroke();
      }
    } else if (scenery === 'reef') {
      // The sea on the horizon with a palm island now and then
      const horizon = viewH * 0.62;
      ctx.fillStyle = 'rgba(14, 116, 144, 0.55)';
      ctx.fillRect(x, horizon, spacing + 2, viewH - horizon);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + ((k * 97 + time * 10) % spacing), horizon + 10 + k * 18, 30, 2);
      if (i % 2 === 0) {
        const ix = x + 150 + v * 60;
        ctx.fillStyle = theme.earthFill + 'CC';
        ctx.beginPath();
        ctx.ellipse(ix, horizon, 70, 14, 0, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = theme.trunkColor + 'CC';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(ix, horizon - 10);
        ctx.quadraticCurveTo(ix + 10, horizon - 50, ix + 4, horizon - 80);
        ctx.stroke();
        ctx.fillStyle = theme.canopyLeafDark + 'CC';
        for (const a of [-2.6, -2.0, -1.2, -0.5]) {
          ctx.beginPath();
          ctx.ellipse(ix + 4 + Math.cos(a) * 20, horizon - 80 + Math.sin(a) * 6 + 6, 22, 6, a + Math.PI / 2 + 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (scenery === 'cave' || scenery === 'darkcave') {
      // Stalactite from the ceiling and a glowing crystal cluster
      const sl = viewH * (0.18 + v * 0.22);
      const sx = x + 40 + v * 160;
      ctx.fillStyle = theme.trunkColor + 'EE';
      ctx.beginPath();
      ctx.moveTo(sx - 26, 0);
      ctx.lineTo(sx, sl);
      ctx.lineTo(sx + 26, 0);
      ctx.closePath();
      ctx.fill();
      const cx = x + 180 - v * 60;
      const base = viewH * 0.93;
      const pulse = 0.55 + Math.sin(time * 1.6 + i * 1.3) * 0.2;
      ctx.fillStyle = theme.canopyLeafLight;
      ctx.globalAlpha = pulse;
      for (let k = -1; k <= 1; k++) {
        const ch = 40 + (k === 0 ? 30 : 10) + v * 20;
        ctx.beginPath();
        ctx.moveTo(cx + k * 16 - 8, base);
        ctx.lineTo(cx + k * 16 + k * 6, base - ch);
        ctx.lineTo(cx + k * 16 + 8, base);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (scenery === 'swamp') {
    // Low mist over the bog
    const g = ctx.createLinearGradient(0, viewH * 0.7, 0, viewH);
    g.addColorStop(0, 'rgba(220, 235, 220, 0)');
    g.addColorStop(1, 'rgba(220, 235, 220, 0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, viewH * 0.7, viewW, viewH * 0.3);
  }
}

/** Foreground weather particles by theme (screen space, drifting with the camera). */
export function drawWeather(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  cameraX: number,
  time: number,
  theme: StageDefinition['theme']
): void {
  const weather = theme.weather ?? 'motes';
  const wrapX = (v: number) => ((v % (viewW + 40)) + viewW + 40) % (viewW + 40) - 20;
  const wrapY = (v: number) => ((v % (viewH + 40)) + viewH + 40) % (viewH + 40) - 20;
  ctx.save();
  if (weather === 'motes') {
    drawAmbientMotes(ctx, viewW, viewH, cameraX, time, theme.ambientDust);
  } else if (weather === 'snow') {
    ctx.fillStyle = theme.ambientDust;
    for (let i = 0; i < 46; i++) {
      const speed = 30 + (i % 5) * 12;
      const x = wrapX(i * 131 - cameraX * 0.6 + Math.sin(time * 0.8 + i) * 18);
      const y = wrapY(i * 71 + time * speed);
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'sand') {
    ctx.strokeStyle = theme.ambientDust;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 30; i++) {
      const x = wrapX(i * 157 - cameraX * 0.7 - time * (160 + (i % 4) * 40));
      const y = wrapY(i * 59 + Math.sin(time * 2 + i) * 8);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 10 + (i % 3) * 6, y + 1);
      ctx.stroke();
    }
  } else if (weather === 'embers') {
    for (let i = 0; i < 26; i++) {
      const x = wrapX(i * 149 - cameraX * 0.55 + Math.sin(time * 1.3 + i) * 20);
      const y = wrapY(viewH - ((i * 83 + time * (40 + (i % 4) * 15)) % (viewH + 40)));
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 6 + i);
      ctx.fillStyle = i % 3 === 0 ? '#FFD166' : '#FF7A3D';
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'leaves') {
    const colors = ['#E0862F', '#C2410C', '#F2A23A'];
    for (let i = 0; i < 18; i++) {
      const x = wrapX(i * 167 - cameraX * 0.6 - time * 30 + Math.sin(time + i) * 40);
      const y = wrapY(i * 89 + time * (28 + (i % 4) * 8));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 2 + i);
      ctx.fillStyle = colors[i % 3];
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (weather === 'fireflies') {
    for (let i = 0; i < 22; i++) {
      const x = wrapX(i * 139 - cameraX * 0.4 + Math.sin(time * 0.7 + i * 2) * 30);
      const y = wrapY(i * 67 + Math.cos(time * 0.9 + i) * 24);
      ctx.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.5 + i * 1.7));
      const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
      g.addColorStop(0, theme.canopyLeafLight);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'rain') {
    ctx.strokeStyle = theme.ambientDust;
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 60; i++) {
      const x = wrapX(i * 97 - cameraX * 0.8 - time * 90);
      const y = wrapY(i * 53 + time * (620 + (i % 5) * 60));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
      ctx.stroke();
    }
    // Occasional lightning flash
    const phase = time % 7.3;
    if (phase < 0.12 || (phase > 0.2 && phase < 0.26)) {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }
  ctx.restore();
}

function drawAmbientMotes(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  cameraX: number,
  time: number,
  color: string
): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 18; i++) {
    const mx = ((i * 173 - cameraX * 0.55 + time * (12 + (i % 4) * 5)) % (viewW + 40) + viewW + 40) % (viewW + 40) - 20;
    const my = ((i * 97 + Math.sin(time * 0.9 + i) * 32) % viewH + viewH) % viewH;
    const r = 1.6 + (i % 3) * 0.9;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// =====================================================================
// World variants: every obstacle and animal has its own look per world
// =====================================================================
