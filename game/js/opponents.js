// opponents.js — the Solar Comets' brains and both goalkeepers: pressing,
// dribbling, passing under pressure, shooting in range, and keeper positioning.

function updateGoalkeeper(keeper, ball, dt) {
  // Keepers hug their line, track the ball's height up the pitch, and rush a
  // loose ball that rolls into their box.
  const lineX = keeper.side === 'home' ? pitchLeft() + 26 : pitchRight() - 26;
  const ballThreat = Math.abs(ball.x - lineX) < 210;
  const targetY = pitchCenterY() + (ball.y - pitchCenterY()) * (ballThreat ? 0.62 : 0.3);
  const clampedY = Math.max(goalMouthTop() - 16, Math.min(goalMouthBottom() + 16, targetY));
  movePlayerToward(keeper, lineX, clampedY, 3.3, dt);
  keeper.facing = keeper.side === 'home' ? 0 : Math.PI;
  if (!ball.owner && Math.abs(ball.x - lineX) < 52 && Math.abs(ball.y - keeper.y) < 60 && ballSpeed(ball) < 5) {
    movePlayerToward(keeper, ball.x, ball.y, 3.4, dt); // rush and smother it
  }
  if (ball.owner === keeper) keeperDecideClearance(keeper, ball);
}

function keeperDecideClearance(keeper, ball) {
  // A keeper who catches it launches it long toward the far wing — no dithering.
  const mates = keeper.side === 'home' ? MoonlightCup.match.home : MoonlightCup.match.away;
  const winger = mates.find((p) => p.role === 'MF' && p.y < pitchCenterY()) || mates[3];
  passBallTo(keeper, ball, winger);
}

function updateAwayTeam(match, dt) {
  const ball = match.ball;
  const away = match.away;
  const carrier = ball.owner;
  const sortedByBall = [...away].filter((p) => !p.isKeeper)
    .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));

  for (const player of away) {
    if (player.isKeeper) { updateGoalkeeper(player, ball, dt); continue; }
    if (carrier === player) { awayCarrierDecide(match, player, dt); continue; }
    if (carrier && carrier.side === 'away') {
      // Support run: drift ahead of the ball toward the Rovers' goal.
      const supportX = player.homeSpot.x + (ball.x - pitchCenterX()) * 0.35 - 60;
      const supportY = player.homeSpot.y + (ball.y - pitchCenterY()) * 0.25;
      movePlayerToward(player, supportX, supportY, playerSpeed(player, false), dt);
      continue;
    }
    if (carrier && carrier.side === 'home') {
      // Pressing: the nearest Comet hunts the carrier, the second screens him.
      if (player === sortedByBall[0]) {
        const d = movePlayerToward(player, carrier.x, carrier.y, playerSpeed(player, true) * 0.78, dt);
        updateStamina(player, d > 26, dt);
        if (d < 30) attemptTackle(player, ball, dt);
      } else if (player === sortedByBall[1]) {
        movePlayerToward(player, (player.x + carrier.x) / 2 + 30, carrier.y, playerSpeed(player, false), dt);
      } else {
        movePlayerToward(player, player.homeSpot.x + (ball.x - pitchCenterX()) * 0.3, player.homeSpot.y, playerSpeed(player, false), dt);
      }
      continue;
    }
    // Loose ball: the nearest Comet chases it, the rest hold their shape.
    if (player === sortedByBall[0]) movePlayerToward(player, ball.x, ball.y, playerSpeed(player, true) * 0.9, dt);
    else movePlayerToward(player, player.homeSpot.x, player.homeSpot.y, playerSpeed(player, false), dt);
  }
}

function awayCarrierDecide(match, carrier, dt) {
  // The Comet on the ball dribbles at the Rovers' goal, passes when pressed,
  // and shoots when the goal is close enough to smell.
  const ball = match.ball;
  const goalX = pitchLeft() + 14;
  const distToGoal = Math.hypot(carrier.x - goalX, carrier.y - pitchCenterY());
  carrier.thinkTime = (carrier.thinkTime || 0) + dt;
  const presser = nearestPlayerToBall(match.home, ball, true);
  const pressure = presser ? Math.hypot(presser.x - carrier.x, presser.y - carrier.y) : 999;

  if (distToGoal < 235 && carrier.kickCooldown <= 0) {
    shootBall(carrier, ball, 0.55 + Math.random() * 0.35);
    return;
  }
  if (pressure < 52 && carrier.thinkTime > 26 && carrier.kickCooldown <= 0) {
    const target = bestPassTarget(carrier, match.away);
    if (target) { passBallTo(carrier, ball, target); carrier.thinkTime = 0; return; }
  }
  // Dribble: aim at the far post lane, veering away from the nearest Rover.
  let aimY = pitchCenterY() + (carrier.y < pitchCenterY() ? 26 : -26);
  if (presser && pressure < 80) aimY += (carrier.y - presser.y) * 0.8;
  const sprint = pressure < 90;
  movePlayerToward(carrier, goalX, aimY, playerSpeed(carrier, sprint) * 0.97, dt);
  updateStamina(carrier, sprint, dt);
}

function updateHomeTeammates(match, dt) {
  // Your other Rovers: hold a shape that shifts with the ball, offer for the
  // carrier, and press in a pair when the Comets have it.
  const ball = match.ball;
  const carrier = ball.owner;
  const sortedByBall = [...match.home].filter((p) => !p.isKeeper && p !== match.activePlayer)
    .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
  for (const player of match.home) {
    if (player.isKeeper) { updateGoalkeeper(player, ball, dt); continue; }
    if (player === match.activePlayer || carrier === player) continue;
    if (carrier && carrier.side === 'away' && player === sortedByBall[0]) {
      const d = movePlayerToward(player, carrier.x, carrier.y, playerSpeed(player, true) * 0.92, dt);
      updateStamina(player, d > 26, dt);
      continue;
    }
    const shiftX = (ball.x - pitchCenterX()) * 0.32;
    const shiftY = (ball.y - pitchCenterY()) * 0.22;
    movePlayerToward(player, player.homeSpot.x + shiftX, player.homeSpot.y + shiftY, playerSpeed(player, false), dt);
    updateStamina(player, false, dt);
  }
}
