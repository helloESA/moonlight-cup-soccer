// shooting.js — shooting: charged shots that rise off the boot, aim for the
// corners of the goal, and click-shots toward wherever the player points.

function targetGoalFor(side) {
  // Home (Rovers) attack the right goal; away (Comets) attack the left goal.
  return side === 'home'
    ? { x: pitchRight() + 10, lineX: pitchRight() }
    : { x: pitchLeft() - 10, lineX: pitchLeft() };
}

function shotAimPoint(shooter, power) {
  // Aim inside a post, higher with more power; tired legs skew the shot wider.
  const goal = targetGoalFor(shooter.side);
  const cornerPick = shooter.y < pitchCenterY() ? 1 : -1;
  const fatigueSkew = (100 - shooter.stamina) * 0.10 * cornerPick;
  const aimY = pitchCenterY() + cornerPick * (MoonlightCup.pitch.goalMouth / 2 - 13) * Math.min(1, 0.45 + power * 0.6) + fatigueSkew;
  return { x: goal.x, y: aimY };
}

function shootBall(shooter, ball, power) {
  // power 0..1. The ball leaves the boot fast and RISES: lift grows with power,
  // which is what makes a driven shot climb over the keeper's reach (and the bar, if greedy).
  const aim = shotAimPoint(shooter, power);
  const angle = Math.atan2(aim.y - shooter.y, aim.x - shooter.x);
  const speed = 9.5 + power * 6.5;
  const lift = 0.9 + power * 2.6;
  shooter.kickCooldown = 18;
  ball.lastTouch = shooter;
  ball.intendedReceiver = null;
  kickBall(ball, angle, speed, lift);
  MoonlightCup.sound.kickThump(0.7 + power * 0.5);
  return true;
}

function tryPlayerShot(match, power) {
  const carrier = match.ball.owner;
  if (!carrier || carrier.side !== 'home') return false;
  return shootBall(carrier, match.ball, power);
}

function shootTowardPoint(match, pointX, pointY, power) {
  // Mouse play: click anywhere and the carrier strikes the ball toward the click.
  const carrier = match.ball.owner;
  if (!carrier || carrier.side !== 'home') return false;
  const angle = Math.atan2(pointY - carrier.y, pointX - carrier.x);
  carrier.kickCooldown = 18;
  match.ball.lastTouch = carrier;
  match.ball.intendedReceiver = null;
  kickBall(match.ball, angle, 9 + power * 6, 1 + power * 2.2);
  MoonlightCup.sound.kickThump(0.9);
  return true;
}

function shotChargeLevel(match, dt) {
  // Holding the shoot key charges power; it pulses at the top so timing matters.
  if (!match.input.shootHeld) { match.shotCharge = 0; return 0; }
  match.shotCharge = Math.min(1, match.shotCharge + dt * 0.022);
  return match.shotCharge;
}

function drawShotChargeBar(ctx, match) {
  if (match.shotCharge <= 0 || !match.ball.owner) return;
  const carrier = match.ball.owner;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(carrier.x - 22, carrier.y + 20, 44, 6);
  ctx.fillStyle = match.shotCharge > 0.85 ? '#ff5d5d' : '#ffd166';
  ctx.fillRect(carrier.x - 22, carrier.y + 20, 44 * match.shotCharge, 6);
}
