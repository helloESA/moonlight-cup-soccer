// crowd.js — the Moonlight Cup crowd: a ring of spectators around the pitch
// who bounce when excited, erupt with confetti when the ball crosses the line,
// and hold up a giant GOAL banner during the celebration.

function createCrowd() {
  const fans = [];
  const rng = mulberryFanRandom(20261208);
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f7ff', '#ffa5ab', '#84a98c'];
  // Fans fill the stands: above, below, left and right of the pitch.
  for (let x = 14; x < 1190; x += 17) { fans.push(makeFan(rng, colors, x, 74)); fans.push(makeFan(rng, colors, x, 662)); }
  for (let y = 108; y < 640; y += 17) { fans.push(makeFan(rng, colors, 18, y)); fans.push(makeFan(rng, colors, 1182, y)); }
  return { fans, excitement: 0.25, confetti: [], bannerText: '', bannerTimer: 0 };
}

function mulberryFanRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFan(rng, colors, x, y) {
  return {
    x: x + rng() * 7,
    y: y + rng() * 5,
    color: colors[Math.floor(rng() * colors.length)],
    phase: rng() * Math.PI * 2,
    size: 3.4 + rng() * 1.6,
  };
}

function crowdReactToGoal(crowd, scoringTeam) {
  // The ball crossed the line: the whole stadium jumps and the confetti cannons fire.
  crowd.excitement = 1;
  crowd.bannerText = 'GOAL!  ' + scoringTeam.name.toUpperCase() + ' SCORE!';
  crowd.bannerTimer = 170;
  for (let i = 0; i < 130; i++) {
    crowd.confetti.push({
      x: 80 + Math.random() * 1040,
      y: -10 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 1.6,
      vy: 1.4 + Math.random() * 2.4,
      size: 3 + Math.random() * 4,
      color: ['#ffd166', '#19d3da', '#ffb703', '#ffffff', '#ff5d8f'][i % 5],
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
    });
  }
}

function updateCrowd(crowd, dt, timeNow) {
  crowd.excitement = Math.max(0.25, crowd.excitement - 0.0016 * dt);
  if (crowd.bannerTimer > 0) crowd.bannerTimer -= dt;
  for (const piece of crowd.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.angle += piece.spin * dt;
  }
  crowd.confetti = crowd.confetti.filter((piece) => piece.y < 690);
  crowd.timeNow = timeNow;
}

function drawStands(ctx, crowd) {
  // Night-sky surround and the stand blocks behind the crowd dots.
  ctx.fillStyle = '#0d1530';
  ctx.fillRect(0, MoonlightCup.scoreboardHeight, MoonlightCup.canvasWidth, MoonlightCup.canvasHeight - MoonlightCup.scoreboardHeight);
  ctx.fillStyle = '#182452';
  ctx.fillRect(2, 66, 1196, 24);
  ctx.fillRect(2, 650, 1196, 28);
  ctx.fillRect(2, 92, 30, 560);
  ctx.fillRect(1168, 92, 30, 560);
  const bounce = crowd.excitement;
  for (const fan of crowd.fans) {
    const hop = Math.abs(Math.sin((crowd.timeNow || 0) * (0.004 + bounce * 0.010) + fan.phase)) * (1.2 + bounce * 4.4);
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - hop, fan.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawConfetti(ctx, crowd) {
  for (const piece of crowd.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}

function drawGoalBanner(ctx, crowd) {
  if (crowd.bannerTimer <= 0) return;
  const alpha = Math.min(1, crowd.bannerTimer / 40);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(7,12,30,0.72)';
  ctx.fillRect(240, 268, 720, 118);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.strokeRect(240, 268, 720, 118);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL!', 600, 326);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px Verdana, sans-serif';
  ctx.fillText(crowd.bannerText.replace('GOAL!  ', ''), 600, 364);
  ctx.restore();
}
