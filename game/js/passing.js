// passing.js — passing: choosing a team-mate, weighting the ball into his
// stride, and receiving it cleanly so attacks flow instead of stalling.

function bestPassTarget(carrier, teammates) {
  // Score each team-mate: forward progress and an open lane beat a safe square ball,
  // but a marked man loses points — shaping a move is rewarded over ball-chasing.
  let best = null;
  let bestScore = -Infinity;
  const attackSign = carrier.side === 'home' ? 1 : -1;
  for (const mate of teammates) {
    if (mate === carrier || mate.isKeeper) continue;
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26 || dist > 430) continue;
    const forwardGain = dx * attackSign;
    const facingBonus = Math.cos(carrier.facing) * dx + Math.sin(carrier.facing) * dy > 0 ? 26 : -14;
    const openness = opennessAround(mate, carrier.side === 'home' ? MoonlightCup.match.away : MoonlightCup.match.home);
    const score = forwardGain * 0.9 + facingBonus + openness * 0.55 - dist * 0.12;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function opennessAround(player, opponents) {
  let nearest = Infinity;
  for (const foe of opponents) {
    const d = Math.hypot(foe.x - player.x, foe.y - player.y);
    if (d < nearest) nearest = d;
  }
  return Math.min(nearest, 130);
}

function passBallTo(carrier, ball, target) {
  // Lead the receiver: aim where he will be, not where he stands.
  const leadTime = Math.hypot(target.x - carrier.x, target.y - carrier.y) / 9.5;
  const aimX = target.x + target.vx * leadTime * 0.7;
  const aimY = target.y + target.vy * leadTime * 0.7;
  const angle = Math.atan2(aimY - carrier.y, aimX - carrier.x);
  const dist = Math.hypot(aimX - carrier.x, aimY - carrier.y);
  const speed = Math.min(10.5, 4.6 + dist * 0.028);
  carrier.kickCooldown = 14;
  ball.lastTouch = carrier;
  kickBall(ball, angle, speed, 0);
  ball.intendedReceiver = target;
  MoonlightCup.sound.kickThump(0.5);
  return true;
}

function tryPlayerPass(match) {
  const carrier = match.ball.owner;
  if (!carrier || carrier.side !== 'home') return false;
  const target = bestPassTarget(carrier, match.home);
  if (!target) return false;
  return passBallTo(carrier, match.ball, target);
}

function receiveLooseBall(match) {
  // The intended receiver gets a small magnet so completed passes feel clean.
  const ball = match.ball;
  if (ball.owner || !ball.intendedReceiver) return;
  const target = ball.intendedReceiver;
  const d = Math.hypot(target.x - ball.x, target.y - ball.y);
  if (d < 30 && ballSpeed(ball) < 7.5) {
    movePlayerToward(target, ball.x, ball.y, playerSpeed(target, false) * 1.25, 1);
  }
  if (d > 90) ball.intendedReceiver = null;
}
