// match.js — the match itself: the clock, the big scoreboard, kick-offs,
// goals, the full-time whistle and the player's own controls.

const MATCH_LENGTH_SECONDS = 150; // real seconds of play...
const MATCH_CLOCK_MINUTES = 90;   // ...shown as a full 90-minute match clock

function createMatch() {
  const match = {
    home: createTeam(TEAM_HOME, 'home'),
    away: createTeam(TEAM_AWAY, 'away'),
    ball: createBall(),
    crowd: createCrowd(),
    scoreHome: 0,
    scoreAway: 0,
    clockSeconds: 0,
    state: 'kickoff', // kickoff -> play -> goal -> play -> fulltime
    stateTimer: 70,
    kickoffSide: 'home',
    activePlayer: null,
    shotCharge: 0,
    lastScorer: '',
    input: { keys: {}, shootHeld: false },
    timeNow: 0,
  };
  match.activePlayer = match.home[5];
  MoonlightCup.match = match;
  return match;
}

function matchClockText(match) {
  const totalGameSeconds = Math.min(MATCH_CLOCK_MINUTES * 60, Math.floor(match.clockSeconds * (MATCH_CLOCK_MINUTES * 60 / MATCH_LENGTH_SECONDS)));
  const mm = String(Math.floor(totalGameSeconds / 60)).padStart(2, '0');
  const ss = String(totalGameSeconds % 60).padStart(2, '0');
  return mm + ':' + ss;
}

function setupKickoff(match, concedingSide) {
  resetTeamToFormation(match.home);
  resetTeamToFormation(match.away);
  resetBallToCenter(match.ball);
  match.state = 'kickoff';
  match.stateTimer = 65;
  match.kickoffSide = concedingSide;
  // The side that conceded takes the kick-off: park their forward on the ball.
  const takers = concedingSide === 'home' ? match.home : match.away;
  const taker = takers[5];
  taker.x = pitchCenterX() + (concedingSide === 'home' ? -22 : 22);
  taker.y = pitchCenterY();
  taker.facing = concedingSide === 'home' ? 0 : Math.PI;
  match.ball.owner = taker;
  match.ball.lastTouch = taker;
  match.ball.protectTimer = 150; // two and a half seconds to play the first pass
  if (concedingSide === 'home') match.activePlayer = taker;
}

function startPlay(match) {
  match.state = 'play';
  MoonlightCup.sound.whistle(1);
}

function registerGoal(match, scoringSide) {
  if (scoringSide === 'home') { match.scoreHome++; match.lastScorer = TEAM_HOME.name; }
  else { match.scoreAway++; match.lastScorer = TEAM_AWAY.name; }
  const scoringTeam = scoringSide === 'home' ? TEAM_HOME : TEAM_AWAY;
  crowdReactToGoal(match.crowd, scoringTeam);
  MoonlightCup.sound.crowdCheer();
  MoonlightCup.sound.whistle(1);
  match.state = 'goal';
  match.stateTimer = 175;
  match.ball.owner = null;
}

function finishMatch(match) {
  match.state = 'fulltime';
  MoonlightCup.sound.whistle(3);
}

function restartMatch(match) {
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.clockSeconds = 0;
  match.crowd.confetti = [];
  match.crowd.bannerTimer = 0;
  setupKickoff(match, 'home');
}

function updateMatchClock(match, dt) {
  if (match.state !== 'play' && match.state !== 'goal') return;
  match.clockSeconds += dt / 60;
  if (match.clockSeconds >= MATCH_LENGTH_SECONDS) finishMatch(match);
}

function handleBallEvent(match, event) {
  if (event === 'goal-in-right') registerGoal(match, 'home');
  else if (event === 'goal-in-left') registerGoal(match, 'away');
  else if (event === 'out-left' || event === 'out-right') {
    // Behind the goal but not in it: the nearest keeper collects and relaunches.
    const side = event === 'out-left' ? 'home' : 'away';
    const keeper = (side === 'home' ? match.home : match.away)[0];
    match.ball.owner = keeper;
    match.ball.x = keeper.x;
    match.ball.y = keeper.y;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.ball.z = 0;
    MoonlightCup.sound.crowdGroan();
  }
}

function updateMatch(match, dt) {
  match.timeNow += dt * 16.7;
  updateCrowd(match.crowd, dt, match.timeNow);
  if (match.ball.protectTimer > 0) match.ball.protectTimer -= dt;
  for (const player of [...match.home, ...match.away]) {
    if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
    if (player.kickCooldown > 0) player.kickCooldown -= dt;
  }
  if (match.state === 'kickoff') {
    match.stateTimer -= dt;
    if (match.stateTimer <= 0) startPlay(match);
    return;
  }
  if (match.state === 'goal') {
    match.stateTimer -= dt;
    updateBallPhysics(match.ball, dt);
    if (match.stateTimer <= 0) {
      if (match.clockSeconds >= MATCH_LENGTH_SECONDS) finishMatch(match);
      else setupKickoff(match, match.lastScorer === TEAM_HOME.name ? 'away' : 'home');
    }
    return;
  }
  if (match.state !== 'play') return;

  updateMatchClock(match, dt);
  if (match.state !== 'play') return; // the clock just ended the match
  updateHumanControl(match, dt);
  updateHomeTeammates(match, dt);
  updateAwayTeam(match, dt);
  receiveLooseBall(match);
  const event = updateBallPhysics(match.ball, dt);
  pickUpLooseBall([...match.home, ...match.away], match.ball);
  handleBallEvent(match, event);
  refreshActivePlayer(match);
}

function refreshActivePlayer(match) {
  // You always steer the Rover nearest the action: the carrier when you have
  // the ball, the closest chaser when you do not.
  const ball = match.ball;
  if (ball.owner && ball.owner.side === 'home') { match.activePlayer = ball.owner; return; }
  const nearest = nearestPlayerToBall(match.home, ball, true);
  if (nearest) match.activePlayer = nearest;
}

function readMoveInput(match) {
  const keys = match.input.keys;
  let dx = 0;
  let dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  const len = Math.hypot(dx, dy) || 1;
  return { dx: dx / len, dy: dy / len, moving: dx !== 0 || dy !== 0 };
}

function updateHumanControl(match, dt) {
  const player = match.activePlayer;
  if (!player) return;
  const move = readMoveInput(match);
  const sprinting = !!match.input.keys['shift'] && move.moving;
  if (move.moving) {
    const speed = playerSpeed(player, sprinting);
    player.vx = move.dx * speed;
    player.vy = move.dy * speed;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.facing = Math.atan2(move.dy, move.dx);
    clampPlayerToPitch(player);
  } else {
    player.vx = 0;
    player.vy = 0;
    if (match.ball.owner === player) player.facing = 0; // carrier faces the attack
  }
  updateStamina(player, sprinting && move.moving, dt);
  shotChargeLevel(match, dt);
  // Pressing: hold L near the Comet carrier to lunge in for the ball.
  if (match.input.keys['l']) attemptTackle(player, match.ball, dt);
}

function drawScoreboard(ctx, match) {
  // The big scoreboard strip: team names, the score and the match clock,
  // readable from the back row — and in every screenshot.
  ctx.fillStyle = '#0a0f24';
  ctx.fillRect(0, 0, MoonlightCup.canvasWidth, MoonlightCup.scoreboardHeight);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 21px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MOONLIGHT CUP', 22, 40);
  // Home team chip and name.
  ctx.fillStyle = TEAM_HOME.kit;
  ctx.fillRect(238, 16, 26, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 27px Verdana, sans-serif';
  ctx.fillText('LUNAR ROVERS', 274, 42);
  // The score, huge in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(match.scoreHome + '  -  ' + match.scoreAway, 600, 46);
  // Away team name and chip.
  ctx.textAlign = 'right';
  ctx.font = 'bold 27px Verdana, sans-serif';
  ctx.fillText('SOLAR COMETS', 926, 42);
  ctx.fillStyle = TEAM_AWAY.kit;
  ctx.fillRect(936, 16, 26, 32);
  // The match clock in its own bright box.
  ctx.fillStyle = '#12245e';
  ctx.fillRect(992, 10, 128, 44);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(992, 10, 128, 44);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(matchClockText(match), 1056, 43);
  ctx.textAlign = 'left';
  // Active player's stamina under the home name.
  if (match.activePlayer) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(238, 52, 120, 6);
    ctx.fillStyle = match.activePlayer.stamina > 30 ? '#7CFC98' : '#ff6b6b';
    ctx.fillRect(238, 52, 120 * (match.activePlayer.stamina / 100), 6);
  }
}

function drawMatchStateOverlays(ctx, match) {
  if (match.state === 'kickoff') {
    ctx.fillStyle = 'rgba(7,12,30,0.45)';
    ctx.fillRect(330, 300, 540, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KICK-OFF', 600, 342);
    ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(match.kickoffSide === 'home' ? 'Lunar Rovers to kick off' : 'Solar Comets to kick off', 600, 374);
    ctx.textAlign = 'left';
  }
  if (match.state === 'fulltime') drawFullTimeScreen(ctx, match);
}

function drawFullTimeScreen(ctx, match) {
  ctx.fillStyle = 'rgba(5,8,22,0.82)';
  ctx.fillRect(0, MoonlightCup.scoreboardHeight, MoonlightCup.canvasWidth, MoonlightCup.canvasHeight - MoonlightCup.scoreboardHeight);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL-TIME', 600, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.fillText('Lunar Rovers  ' + match.scoreHome + '  -  ' + match.scoreAway + '  Solar Comets', 600, 292);
  ctx.font = 'bold 26px Verdana, sans-serif';
  const verdict = match.scoreHome > match.scoreAway ? 'THE ROVERS LIFT THE MOONLIGHT CUP!'
    : match.scoreHome < match.scoreAway ? 'THE COMETS TAKE THE MOONLIGHT CUP'
    : 'HONOURS EVEN UNDER THE MOONLIGHT';
  ctx.fillStyle = '#19d3da';
  ctx.fillText(verdict, 600, 348);
  ctx.fillStyle = '#12245e';
  ctx.fillRect(470, 396, 260, 58);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.strokeRect(470, 396, 260, 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('PLAY AGAIN', 600, 433);
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillStyle = '#9fb4e8';
  ctx.fillText('Press ENTER or click PLAY AGAIN to restart the match', 600, 492);
  ctx.textAlign = 'left';
}
