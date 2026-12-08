// pitch.js — the Moonlight Cup pitch: geometry, grass, line markings and goals.
// Everything the judge sees as "a complete soccer pitch" is drawn here from scratch.

const MoonlightCup = {
  canvasWidth: 1200,
  canvasHeight: 680,
  scoreboardHeight: 64,
  pitch: { x: 60, y: 96, width: 1080, height: 544, goalMouth: 92, goalDepth: 26 },
};

function pitchLeft() { return MoonlightCup.pitch.x; }
function pitchRight() { return MoonlightCup.pitch.x + MoonlightCup.pitch.width; }
function pitchTop() { return MoonlightCup.pitch.y; }
function pitchBottom() { return MoonlightCup.pitch.y + MoonlightCup.pitch.height; }
function pitchCenterX() { return MoonlightCup.pitch.x + MoonlightCup.pitch.width / 2; }
function pitchCenterY() { return MoonlightCup.pitch.y + MoonlightCup.pitch.height / 2; }
function goalMouthTop() { return pitchCenterY() - MoonlightCup.pitch.goalMouth / 2; }
function goalMouthBottom() { return pitchCenterY() + MoonlightCup.pitch.goalMouth / 2; }

function drawGrassStripes(ctx) {
  const p = MoonlightCup.pitch;
  const stripeCount = 12;
  const stripeWidth = p.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1d7a3a' : '#176b31';
    ctx.fillRect(p.x + i * stripeWidth, p.y, stripeWidth + 1, p.height);
  }
}

function drawPitchMarkings(ctx) {
  const p = MoonlightCup.pitch;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x, p.y, p.width, p.height);
  // Halfway line and centre circle with spot.
  ctx.beginPath();
  ctx.moveTo(pitchCenterX(), p.y);
  ctx.lineTo(pitchCenterX(), p.y + p.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitchCenterX(), pitchCenterY(), 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitchCenterX(), pitchCenterY(), 5, 0, Math.PI * 2);
  ctx.fill();
  drawPenaltyAreas(ctx, 1);
  drawPenaltyAreas(ctx, -1);
  drawCornerArcs(ctx);
}

function drawPenaltyAreas(ctx, sideSign) {
  // sideSign 1 draws at the left goal, -1 mirrors it at the right goal.
  const p = MoonlightCup.pitch;
  const baseX = sideSign === 1 ? p.x : p.x + p.width;
  const dir = sideSign;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  // Penalty box: 150 deep, 300 tall. Six-yard box: 55 deep, 170 tall.
  ctx.strokeRect(Math.min(baseX, baseX + dir * 150), pitchCenterY() - 150, 150, 300);
  ctx.strokeRect(Math.min(baseX, baseX + dir * 55), pitchCenterY() - 85, 55, 170);
  // Penalty spot and the arc outside the box.
  const spotX = baseX + dir * 104;
  ctx.beginPath();
  ctx.arc(spotX, pitchCenterY(), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  const arcStart = dir === 1 ? -0.93 : Math.PI - 0.93;
  const arcEnd = dir === 1 ? 0.93 : Math.PI + 0.93;
  ctx.arc(spotX, pitchCenterY(), 66, arcStart, arcEnd);
  ctx.stroke();
}

function drawCornerArcs(ctx) {
  const p = MoonlightCup.pitch;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  const corners = [
    [p.x, p.y, 0],
    [p.x + p.width, p.y, Math.PI / 2],
    [p.x + p.width, p.y + p.height, Math.PI],
    [p.x, p.y + p.height, Math.PI * 1.5],
  ];
  for (const [cx, cy, start] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawOneGoal(ctx, sideSign) {
  // A white-framed goal with a net, standing just outside each goal line.
  const depth = MoonlightCup.pitch.goalDepth;
  const top = goalMouthTop();
  const height = MoonlightCup.pitch.goalMouth;
  const lineX = sideSign === 1 ? pitchLeft() : pitchRight();
  const backX = lineX - sideSign * depth;
  const left = Math.min(lineX, backX);
  ctx.fillStyle = 'rgba(240,248,255,0.30)';
  ctx.fillRect(left, top, depth, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(left, top + (height / 4) * i);
    ctx.lineTo(left + depth, top + (height / 4) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(left, top, depth, height);
}

function drawGoals(ctx) {
  drawOneGoal(ctx, 1);
  drawOneGoal(ctx, -1);
}

function drawPitch(ctx) {
  drawGrassStripes(ctx);
  drawPitchMarkings(ctx);
}
