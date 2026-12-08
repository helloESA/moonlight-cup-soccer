// players.js — the two original teams: Lunar Rovers (you, teal) and
// Solar Comets (amber). Player movement, stamina, switching and tackling.

const TEAM_HOME = {
  name: 'Lunar Rovers',
  short: 'ROVERS',
  kit: '#19d3da',
  shorts: '#0b3b5e',
  skinTones: ['#f2c79b', '#c68863', '#8d5524', '#ffdbac', '#e0ac69', '#a0663a', '#f2c79b'],
};
const TEAM_AWAY = {
  name: 'Solar Comets',
  short: 'COMETS',
  kit: '#ffb703',
  shorts: '#7a1f1f',
  skinTones: ['#c68863', '#f2c79b', '#a0663a', '#ffdbac', '#8d5524', '#e0ac69', '#c68863'],
};

// Formation as fractions of pitch width/height, from each team's own goal.
const FORMATION = [
  { role: 'GK', fx: 0.035, fy: 0.50 },
  { role: 'DF', fx: 0.22, fy: 0.24 },
  { role: 'DF', fx: 0.22, fy: 0.76 },
  { role: 'MF', fx: 0.42, fy: 0.50 },
  { role: 'MF', fx: 0.47, fy: 0.16 },
  { role: 'FW', fx: 0.63, fy: 0.36 },
  { role: 'FW', fx: 0.63, fy: 0.66 },
];

function formationSpot(teamSide, slot) {
  const p = MoonlightCup.pitch;
  const fx = teamSide === 'home' ? slot.fx : 1 - slot.fx;
  return { x: p.x + fx * p.width, y: p.y + slot.fy * p.height };
}

function createPlayer(team, teamSide, slot, index) {
  const spot = formationSpot(teamSide, slot);
  return {
    team,
    side: teamSide,
    role: slot.role,
    homeSpot: spot,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    facing: teamSide === 'home' ? 0 : Math.PI,
    stamina: 100,
    radius: 13,
    skin: team.skinTones[index % team.skinTones.length],
    tackleCooldown: 0,
    kickCooldown: 0,
    isKeeper: slot.role === 'GK',
  };
}

function createTeam(team, teamSide) {
  return FORMATION.map((slot, i) => createPlayer(team, teamSide, slot, i));
}

function resetTeamToFormation(players) {
  for (const player of players) {
    player.x = player.homeSpot.x;
    player.y = player.homeSpot.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = player.side === 'home' ? 0 : Math.PI;
    player.stamina = Math.min(100, player.stamina + 35);
  }
}

function movePlayerToward(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) { player.vx = 0; player.vy = 0; return dist; }
  const step = Math.min(dist, speed * dt);
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.facing = Math.atan2(dy, dx);
  return dist;
}

function clampPlayerToPitch(player) {
  player.x = Math.max(pitchLeft() + 10, Math.min(pitchRight() - 10, player.x));
  player.y = Math.max(pitchTop() + 10, Math.min(pitchBottom() - 10, player.y));
}

function updateStamina(player, sprinting, dt) {
  if (sprinting) player.stamina = Math.max(0, player.stamina - 16 * (dt / 60));
  else player.stamina = Math.min(100, player.stamina + 5.5 * (dt / 60));
}

function playerSpeed(player, sprinting) {
  const base = player.isKeeper ? 3.1 : 2.75;
  if (!sprinting) return base;
  return base * (player.stamina > 12 ? 1.5 : 1.12); // an empty tank barely sprints
}

function nearestPlayerToBall(players, ball, excludeKeeper) {
  let best = null;
  let bestDist = Infinity;
  for (const player of players) {
    if (excludeKeeper && player.isKeeper) continue;
    const d = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (d < bestDist) { bestDist = d; best = player; }
  }
  return best;
}

function pickUpLooseBall(allPlayers, ball) {
  // A loose, slow ball is claimed by the first player who reaches it.
  if (ball.owner || ballSpeed(ball) > 4.6) return;
  for (const player of allPlayers) {
    if (player.kickCooldown > 0) continue;
    const d = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (d < player.radius + ball.radius + 3) {
      ball.owner = player;
      ball.lastTouch = player;
      return;
    }
  }
}

function attemptTackle(tackler, ball, dt) {
  // Pressing: a close, well-timed lunge wins the ball; a mistimed one stumbles.
  if (tackler.tackleCooldown > 0) { tackler.tackleCooldown -= dt; return false; }
  if (ball.protectTimer > 0) return false; // kick-off grace: let the taker play first
  const carrier = ball.owner;
  if (!carrier || carrier.side === tackler.side) return false;
  const d = Math.hypot(tackler.x - carrier.x, tackler.y - carrier.y);
  if (d > 30) return false;
  tackler.tackleCooldown = 46;
  if (d < 24) {
    ball.owner = tackler;
    ball.lastTouch = tackler;
    carrier.kickCooldown = 20;
    MoonlightCup.sound.tackleThud();
    return true;
  }
  tackler.x += Math.cos(tackler.facing) * 6; // lunged and missed
  return false;
}

function drawPlayerFigure(ctx, player, isActive) {
  // Shadow first, then boots, shorts, striped shirt, head — readable at speed.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isActive) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 12, 18, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const runPhase = (player.x + player.y) * 0.11;
  const legSwing = Math.sin(runPhase) * (Math.hypot(player.vx, player.vy) > 0.4 ? 5 : 1.5);
  ctx.strokeStyle = '#10243e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y + 4);
  ctx.lineTo(player.x + legSwing, player.y + 13);
  ctx.moveTo(player.x, player.y + 4);
  ctx.lineTo(player.x - legSwing, player.y + 13);
  ctx.stroke();
  ctx.fillStyle = player.team.shorts;
  ctx.fillRect(player.x - 7, player.y - 1, 14, 8);
  ctx.fillStyle = player.team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 3, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(player.x - 10, player.y - 6, 20, 3); // chest stripe makes kits readable
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 15, 6, 0, Math.PI * 2);
  ctx.fill();
  if (player.isKeeper) {
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.arc(player.x, player.y - 3, 10.8, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff5d8f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // A slim stamina tick above every outfield player.
  if (!player.isKeeper) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(player.x - 10, player.y - 27, 20, 3.4);
    ctx.fillStyle = player.stamina > 30 ? '#7CFC98' : '#ff6b6b';
    ctx.fillRect(player.x - 10, player.y - 27, 20 * (player.stamina / 100), 3.4);
  }
}

function drawAllPlayers(ctx, match) {
  const all = [...match.away, ...match.home];
  all.sort((a, b) => a.y - b.y);
  for (const player of all) {
    drawPlayerFigure(ctx, player, player === match.activePlayer);
  }
}
