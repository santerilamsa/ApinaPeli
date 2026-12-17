/**
 * The queen bee boss.
 */
import { RuntimeGorillaBoss } from '../../runtime';

export function drawBeeBody(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const W = boss.w;
  const H = boss.h;
  const grounded = boss.state === 'grounded' || boss.state === 'hurt';
  const yellow = flash ? '#FFFFFF' : boss.phase2 ? '#FB923C' : '#FACC15';
  const black = flash ? '#E7E5E4' : '#1C1917';
  const cy = -H * 0.5;
  // Wings: a blur in flight, folded on the ground
  const buzz = grounded ? 0 : Math.sin(time * 70);
  ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
  for (const [dx, a] of [[-W * 0.05, -0.5], [W * 0.08, -0.25]]) {
    ctx.save();
    ctx.translate(dx, cy - H * 0.25);
    ctx.rotate(a + (grounded ? 0.9 : buzz * 0.35));
    ctx.beginPath();
    ctx.ellipse(0, -H * 0.28, W * 0.14, H * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Striped abdomen with a stinger
  ctx.fillStyle = yellow;
  ctx.beginPath();
  ctx.ellipse(-W * 0.16, cy, W * 0.3, H * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-W * 0.16, cy, W * 0.3, H * 0.3, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = black;
  for (const sx of [-0.32, -0.16, 0]) ctx.fillRect(W * sx - 5, cy - H * 0.32, 9, H * 0.64);
  ctx.restore();
  ctx.fillStyle = black;
  ctx.beginPath();
  ctx.moveTo(-W * 0.44, cy - 4);
  ctx.lineTo(-W * 0.58, cy + (boss.state === 'dive' ? 8 : 2));
  ctx.lineTo(-W * 0.44, cy + 5);
  ctx.fill();
  // Thorax and head
  ctx.fillStyle = flash ? '#FFFFFF' : '#78350F';
  ctx.beginPath();
  ctx.arc(W * 0.15, cy - 2, H * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = black;
  ctx.beginPath();
  ctx.arc(W * 0.32, cy - 4, H * 0.17, 0, Math.PI * 2);
  ctx.fill();
  // Antennae
  ctx.strokeStyle = black;
  ctx.lineWidth = 2;
  for (const s of [0, 6]) {
    ctx.beginPath();
    ctx.moveTo(W * 0.32 + s, cy - H * 0.18);
    ctx.quadraticCurveTo(W * 0.4 + s, cy - H * 0.5, W * 0.46 + s, cy - H * 0.45);
    ctx.stroke();
  }
  // Big eye
  ctx.fillStyle = boss.phase2 ? '#DC2626' : '#F8FAFC';
  ctx.beginPath();
  ctx.arc(W * 0.37, cy - 6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Legs
  ctx.strokeStyle = black;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(W * (0.05 + i * 0.1), cy + H * 0.12);
    ctx.lineTo(W * (0.02 + i * 0.1), grounded ? 0 : cy + H * 0.36);
    ctx.stroke();
  }
  if (boss.mega) {
    // Queen's crown
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W * 0.24, cy - H * 0.3);
    ctx.lineTo(W * 0.24, cy - H * 0.48);
    ctx.lineTo(W * 0.3, cy - H * 0.38);
    ctx.lineTo(W * 0.34, cy - H * 0.52);
    ctx.lineTo(W * 0.38, cy - H * 0.38);
    ctx.lineTo(W * 0.44, cy - H * 0.48);
    ctx.lineTo(W * 0.44, cy - H * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
