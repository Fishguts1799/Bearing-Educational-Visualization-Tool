// bearing.js
// p5.js animation with slowdown, rotating indicators, and improved defect flashing

let cx, cy;
let shaftAngle = 0, cageAngle = 0, ballSpin = 0;
let ballFlashTimers = [];
let cageFlashTimer = 0;
let ballDefectTimer = 0;

const flashDur = 0.18;
const ANG_TOL = 6;

function setup() {
  const canvas = createCanvas(500, 500);
  canvas.parent("bearingCanvas");
  angleMode(DEGREES);
}

function draw() {
  background(250);
  if (!window.params) return;

  const { pitch, ball, shaftRPM, nBalls, FTF, BPFO, BPFI, BSF, defect } = window.params;
  cx = width / 2;
  cy = height / 2;

  if (ballFlashTimers.length !== nBalls) {
    ballFlashTimers = new Array(nBalls).fill(0);
  }

  // geometry scaling
  const pxPerMm = 3;
  const pitchR = (pitch * pxPerMm) / 2;
  const ballR  = (ball  * pxPerMm) / 2;
  const outerR = pitchR + ballR;
  const innerR = pitchR - ballR;

  const dt = deltaTime / 1000;
  const shaftHz = shaftRPM / 60;
  const slow = window.slowdownFactor || 200;

  // slowed angular updates
  shaftAngle += (shaftHz * 360 / slow) * dt;
  cageAngle  += (FTF     * 360 / slow) * dt;
  ballSpin   += (BSF     * 360 / slow) * dt;

  shaftAngle = (shaftAngle % 360 + 360) % 360;
  cageAngle  = (cageAngle  % 360 + 360) % 360;
  ballSpin   = (ballSpin   % 360 + 360) % 360;

  const angDiff = (a, b) => {
    let d = (a - b + 540) % 360 - 180;
    return Math.abs(d);
  };

  // === OUTER RACE ===
  push();
  translate(cx, cy);
  stroke(0); strokeWeight(6); noFill();
  ellipse(0, 0, outerR * 2);
  if (defect === "outer") {
    noStroke(); fill("blue");
    ellipse(0, -outerR, 10, 10);
  }
  pop();

  // === INNER RACE ===
  push();
  translate(cx, cy);
  rotate(shaftAngle);

  fill(200); stroke(0); strokeWeight(6);
  ellipse(0, 0, innerR * 2);

  stroke(0); strokeWeight(3);
  line(-innerR * 0.6, 0, innerR * 0.6, 0);
  line(0, -innerR * 0.6, 0, innerR * 0.6);

  if (defect === "inner") {
    noStroke(); fill("red");
    ellipse(innerR, 0, 10, 10);
  }
  pop();

  // === BALLS ===
  for (let i = 0; i < nBalls; i++) {
    const ang = i * 360 / nBalls + cageAngle;
    const bx = cx + cos(ang) * pitchR;
    const by = cy + sin(ang) * pitchR;

    fill(220); stroke(0); ellipse(bx, by, ballR * 2);

    push();
    translate(bx, by);
    rotate(-ballSpin+cageAngle);
    stroke(0); strokeWeight(1.5);
    line(-ballR * 0.5, 0, ballR * 0.5, 0);
    line(0, -ballR * 0.5, 0, ballR * 0.5);
    pop();

    // OUTER: whichever ball at TDC
    if (defect === "outer" && angDiff(ang, -90) < ANG_TOL) {
      ballFlashTimers[i] = flashDur;
    }

    // INNER: whichever ball aligns with rotating inner defect
    if (defect === "inner" && angDiff(ang, shaftAngle) < ANG_TOL) {
      ballFlashTimers[i] = flashDur;
    }

    // BALL DEFECT: only ball 0, at BSF frequency
 if (defect === "ball" && i === 0) {
  const slowedBSF = BSF / slow;       // Hz
  ballDefectTimer += dt;
  if (ballDefectTimer >= 1 / slowedBSF) {
    ballFlashTimers[i] = flashDur;
    ballDefectTimer = 0;
  }

  // Draw a small red defect dot on the edge of the ball
  push();
  translate(bx, by);
  rotate(-ballSpin+cageAngle); // rotate with the ball spin
  noStroke(); fill("red");
  ellipse(0, -ballR, 5, 5); // dot at top edge of ball
  pop();
}

    if (ballFlashTimers[i] > 0) {
      noStroke(); fill("orange");
      ellipse(bx, by, ballR * 2 + 4);
      ballFlashTimers[i] = Math.max(0, ballFlashTimers[i] - dt);
    }
  }

  // === CAGE RING ===
  push();
  translate(cx, cy);
  rotate(cageAngle);
  stroke("green"); noFill();
  ellipse(0, 0, pitchR * 2);

  fill("green"); noStroke();
  for (let k = 0; k < 8; k++) {
    const a = k * 45;
    ellipse(cos(a) * pitchR, sin(a) * pitchR, 6, 6);
  }

  if (defect === "cage") {
    noStroke(); fill("red");
    ellipse(0, -pitchR, 10, 10); // top marker
  }
  pop();

  // === CAGE DEFECT flash ===
  if (defect === "cage") {
    const ball0Ang = (0 * 360 / nBalls + cageAngle) % 360;
    if (angDiff(ball0Ang, -90) < ANG_TOL) {
      cageFlashTimer = flashDur;
    }
    if (cageFlashTimer > 0) {
      push();
      translate(cx, cy);
      stroke("green"); strokeWeight(3); noFill();
      ellipse(0, 0, pitchR * 2 + 8);
      pop();
      cageFlashTimer = Math.max(0, cageFlashTimer - dt);
    }
  }
}
