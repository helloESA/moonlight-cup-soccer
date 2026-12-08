// main.js — boots Moonlight Cup Soccer: canvas, keyboard and mouse input,
// the game loop, the render order, and the staged scenes used for screenshots.

window.MoonlightCup = MoonlightCup; // exposed for debugging and play-test probes
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const match = createMatch();
MoonlightCup.match = match;

function attachKeyboardInput() {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    MoonlightCup.sound.unlockAudio();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) event.preventDefault();
    match.input.keys[key] = true;
    if (key === 'k') match.input.shootHeld = true;
    if ((key === 'j' || key === ' ') && match.state === 'play') tryPlayerPass(match);
    if (key === 'enter' && match.state === 'fulltime') restartMatch(match);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    match.input.keys[key] = false;
    if (key === 'k') {
      match.input.shootHeld = false;
      if (match.state === 'play') tryPlayerShot(match, Math.max(0.25, match.shotCharge));
      match.shotCharge = 0;
    }
  });
}

function attachMouseInput() {
  canvas.addEventListener('mousedown', (event) => {
    MoonlightCup.sound.unlockAudio();
    const rect = canvas.getBoundingClientRect();
    const clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    const clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    if (match.state === 'fulltime') {
      if (clickX > 470 && clickX < 730 && clickY > 396 && clickY < 454) restartMatch(match);
      return;
    }
    if (match.state === 'play') {
      const carrier = match.ball.owner;
      const power = carrier ? Math.min(1, Math.hypot(clickX - carrier.x, clickY - carrier.y) / 420) : 0.5;
      shootTowardPoint(match, clickX, clickY, Math.max(0.3, power));
    }
  });
}

function renderMatch() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawScoreboard(ctx, match);
  drawStands(ctx, match.crowd);
  drawPitch(ctx);
  drawGoals(ctx);
  drawBallShadow(ctx, match.ball);
  drawAllPlayers(ctx, match);
  drawBall(ctx, match.ball);
  drawShotChargeBar(ctx, match);
  drawConfetti(ctx, match.crowd);
  drawGoalBanner(ctx, match.crowd);
  drawMatchStateOverlays(ctx, match);
}

// ---- Staged scenes (?shot=...) — the same game code, posed for screenshots ----

function placePlayer(player, x, y, facing) {
  player.x = x;
  player.y = y;
  player.facing = facing || 0;
}

function stageSceneFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('shot');
  if (!scene) { setupKickoff(match, 'home'); return null; }
  if (scene === 'play') {
    // Cover: mid-match, Rovers building an attack through midfield, 1-1 at 37:12.
    match.scoreHome = 1;
    match.scoreAway = 1;
    match.clockSeconds = 62;
    match.state = 'play';
    const carrier = match.home[5];
    placePlayer(carrier, 520, 330, 0);
    placePlayer(match.home[3], 430, 430, 0);
    placePlayer(match.home[6], 640, 470, 0);
    placePlayer(match.home[4], 380, 210, 0);
    placePlayer(match.away[3], 618, 292, Math.PI);
    match.away[3].tackleCooldown = 500; // he presses for the photo but cannot steal yet
    placePlayer(match.away[1], 830, 280, Math.PI);
    placePlayer(match.away[2], 830, 480, Math.PI);
    placePlayer(match.away[5], 700, 380, Math.PI);
    match.ball.owner = carrier;
    match.ball.lastTouch = carrier;
    match.activePlayer = carrier;
    match.crowd.excitement = 0.55;
    return 'play';
  }
  if (scene === 'shot') {
    // A driven shot rising toward the top corner, keeper at full stretch, 63:00.
    match.scoreHome = 1;
    match.scoreAway = 1;
    match.clockSeconds = 105;
    match.state = 'play';
    placePlayer(match.home[6], 872, 300, 0);
    placePlayer(match.home[5], 790, 430, 0);
    placePlayer(match.away[1], 950, 250, Math.PI);
    placePlayer(match.away[2], 960, 470, Math.PI);
    const keeper = match.away[0];
    placePlayer(keeper, 1096, 330, Math.PI);
    match.demoShot = { t: 0 };
    return 'shot';
  }
  if (scene === 'goal') {
    // Just scored: 2-1 at 78:36, ball in the net, crowd erupting, banner up.
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clockSeconds = 131;
    match.state = 'goal';
    match.stateTimer = 400;
    placePlayer(match.home[6], 1010, 350, 0);
    placePlayer(match.home[5], 950, 420, 0);
    placePlayer(match.home[3], 880, 300, 0);
    placePlayer(match.away[0], 1088, 420, Math.PI);
    match.ball.owner = null;
    match.ball.x = 1152;
    match.ball.y = 372;
    match.ball.vx = 0;
    match.ball.vy = 0;
    crowdReactToGoal(match.crowd, TEAM_HOME);
    return 'goal';
  }
  if (scene === 'end') {
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clockSeconds = MATCH_LENGTH_SECONDS;
    match.state = 'fulltime';
    match.crowd.excitement = 0.9;
    return 'end';
  }
  setupKickoff(match, 'home');
  return null;
}

function updateDemoShot(dt) {
  // Loop the shot: from the striker's boot to the top corner and back again,
  // so the screenshot catches the ball mid-flight, climbing.
  const demo = match.demoShot;
  demo.t += dt / 150;
  if (demo.t > 1) demo.t = 0;
  const t = demo.t;
  const ball = match.ball;
  ball.owner = null;
  ball.x = 896 + (1108 - 896) * t;
  ball.y = 302 + (338 - 302) * t - Math.sin(t * Math.PI) * 26;
  ball.z = Math.sin(t * Math.PI) * 26;
  ball.vx = 6;
  ball.vy = 0;
  const keeper = match.away[0];
  keeper.y = 330 + Math.sin(t * Math.PI) * 22;
  keeper.x = 1096 + t * 18;
  updateCrowd(match.crowd, dt, match.timeNow + dt * 16.7);
  match.timeNow += dt * 16.7;
}

let lastTimestamp = 0;
function gameLoop(timestamp) {
  const dt = Math.min(2.2, Math.max(0.2, (timestamp - lastTimestamp) / 16.667 || 1));
  lastTimestamp = timestamp;
  if (match.demoShot) updateDemoShot(dt);
  else updateMatch(match, dt);
  renderMatch();
  window.__ready = true;
  requestAnimationFrame(gameLoop);
}

const stagedScene = stageSceneFromQuery();
attachKeyboardInput();
attachMouseInput();
requestAnimationFrame(gameLoop);
