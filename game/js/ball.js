// ball.js — the match ball: position, velocity, height on shots, friction,
// wall bounces, post bounces and goal-line detection.

function createBall() {
  return {
    x: pitchCenterX(),
    y: pitchCenterY(),
    vx: 0,
    vy: 0,
    z: 0,        // height above the grass while a shot is in the air
    vz: 0,
    radius: 7,
    owner: null, // player currently dribbling the ball, or null when loose
    protectTimer: 0, // kick-off grace: tackles fail while this runs down
    lastTouch: null,
    spin: 0,
  };
}

function resetBallToCenter(ball) {
  ball.x = pitchCenterX();
  ball.y = pitchCenterY();
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
}

function kickBall(ball, angle, speed, lift) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.spin = speed * 0.6;
}

function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function updateBallPhysics(ball, dt) {
  if (ball.owner) {
    // Dribbled ball: glued just ahead of its owner's feet.
    const owner = ball.owner;
    ball.x = owner.x + Math.cos(owner.facing) * 17;
    ball.y = owner.y + Math.sin(owner.facing) * 17;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.z = 0;
    ball.vz = 0;
    return 'dribbled';
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.pow(0.42, dt / 60);
  ball.vx *= friction;
  ball.vy *= friction;
  if (ballSpeed(ball) < 0.08) { ball.vx = 0; ball.vy = 0; }
  // Height: a lifted shot rises, then gravity brings it back to the grass.
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 0.32 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = ball.vz < -1.4 ? -ball.vz * 0.35 : 0; }
  }
  return checkBallBoundaries(ball);
}

function checkBallBoundaries(ball) {
  // Returns 'goal-left' / 'goal-right' when the ball crosses a goal line inside
  // the mouth, 'out' when it leaves the pitch anywhere else, else 'play'.
  const inMouth = ball.y > goalMouthTop() + 2 && ball.y < goalMouthBottom() - 2;
  if (ball.x < pitchLeft() - 8) {
    if (inMouth && ball.z < 34) return 'goal-in-left'; // ball is inside the LEFT goal: the away team scores
    ball.x = pitchLeft() - 8;
    ball.vx = Math.abs(ball.vx) * 0.4;
    return 'out-left';
  }
  if (ball.x > pitchRight() + 8) {
    if (inMouth && ball.z < 34) return 'goal-in-right'; // ball is inside the RIGHT goal: the home team scores
    ball.x = pitchRight() + 8;
    ball.vx = -Math.abs(ball.vx) * 0.4;
    return 'out-right';
  }
  if (ball.y < pitchTop() + ball.radius) { ball.y = pitchTop() + ball.radius; ball.vy = Math.abs(ball.vy) * 0.5; }
  if (ball.y > pitchBottom() - ball.radius) { ball.y = pitchBottom() - ball.radius; ball.vy = -Math.abs(ball.vy) * 0.5; }
  // Post bounces: the mouth edges are posts the ball can clang off.
  for (const postY of [goalMouthTop(), goalMouthBottom()]) {
    for (const postX of [pitchLeft(), pitchRight()]) {
      const d = Math.hypot(ball.x - postX, ball.y - postY);
      if (d < ball.radius + 4 && d > 0.01) {
        const nx = (ball.x - postX) / d;
        const ny = (ball.y - postY) / d;
        ball.x = postX + nx * (ball.radius + 5);
        ball.y = postY + ny * (ball.radius + 5);
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx -= 1.6 * dot * nx;
        ball.vy -= 1.6 * dot * ny;
        MoonlightCup.sound.postClang();
      }
    }
  }
  return 'play';
}

function drawBallShadow(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 5 + ball.z * 0.35, ball.radius + 2, (ball.radius + 2) * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBall(ctx, ball) {
  // The ball grows as it rises, so a lifted shot visibly climbs toward the goal.
  const liftScale = 1 + ball.z * 0.012;
  const r = ball.radius * liftScale;
  const drawY = ball.y - ball.z * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14213d';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#14213d';
  const wobble = ball.spin * 0.15;
  for (let i = 0; i < 5; i++) {
    const a = wobble + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.55, drawY + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}
