(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const startBtn = document.getElementById("startBtn");
  const nextBtn = document.getElementById("nextBtn");
  const retryBtn = document.getElementById("retryBtn");
  const muteBtn = document.getElementById("muteBtn");

  const hudBasin = document.getElementById("hud-basin");
  const hudCaptures = document.getElementById("hud-captures");
  const hudScore = document.getElementById("hud-score");
  const hudFriction = document.getElementById("hud-friction");
  const hudLightBar = document.getElementById("hud-light-bar");
  const hudPressureBar = document.getElementById("hud-pressure-bar");

  const W = canvas.width;
  const H = canvas.height;
  const GRAVITY = 1350;
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const keys = {
    left: false,
    right: false,
    up: false,
    focus: false
  };

  const pointer = {
    down: false,
    x: 0,
    y: 0
  };

  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playCue(type) {
    if (state.muted) return;
    ensureAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "focus") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (type === "warning") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(175, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === "complete") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  }

  function toggleMute() {
    state.muted = !state.muted;
    muteBtn.textContent = state.muted ? "SOUND: OFF" : "SOUND: ON";
  }

  function clearHeldInputs() {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.focus = false;
    pointer.down = false;
  }

  function toggleFriction() {
    if (state.mode !== "playing") return;
    state.zeroFriction = !state.zeroFriction;
  }

  function completeRig(rig) {
    if (!rig || rig.state === "completed") return;
    rig.captured = true;
    rig.state = "completed";
    playCue("complete");
    const lightBonus = Math.round((state.lightLeft / state.lightMax) * 150);
    const pts = 100 + lightBonus;
    state.score += pts;
    state.popups.push({ x: rig.x, y: rig.y - 58, text: `+${pts} SHARP`, life: 1.1 });
    spawnSteam(rig.x, rig.y - 36, "rgba(253, 230, 138, 0.9)", 10);
  }

  function stepIrisFocus(rig) {
    if (!rig || rig.state === "completed") return;
    rig.focus = Math.min(1, rig.focus + 0.18);
    playCue("focus");
    spawnSteam(rig.x, rig.y - 34, "rgba(34, 211, 238, 0.65)", 2);
    if (rig.focus >= 1) {
      completeRig(rig);
    }
  }
  function getCanvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H
    };
  }

  const BASINS = [
    {
      name: "Basin I — Guided Starter (Calm Shelf)",
      guided: true,
      lightDuration: 65,
      pressurePeriod: 7.5,
      spawn: { x: 64, y: 430 },
      platforms: [
        { x: 0, y: 492, w: 960, h: 48 },
        { x: 140, y: 390, w: 170, h: 18 },
        { x: 380, y: 315, w: 190, h: 18 },
        { x: 650, y: 380, w: 200, h: 18 },
        { x: 700, y: 235, w: 180, h: 18 },
        { x: 110, y: 210, w: 180, h: 18 }
      ],
      geysers: [],
      rigs: [
        { x: 205, y: 390, captured: false, focus: 0 },
        { x: 785, y: 235, captured: false, focus: 0 },
        { x: 190, y: 210, captured: false, focus: 0 }
      ]
    },
    {
      name: "Basin II — Caldera Span",
      activeEruptionConstraint: true,
      tremorSpeed: 120,
      lightDuration: 42,
      pressurePeriod: 5.6,
      spawn: { x: 56, y: 430 },
      platforms: [
        { x: 0, y: 492, w: 250, h: 48 },
        { x: 340, y: 492, w: 270, h: 48 },
        { x: 700, y: 492, w: 260, h: 48 },
        { x: 190, y: 380, w: 150, h: 18 },
        { x: 425, y: 300, w: 150, h: 18 },
        { x: 670, y: 355, w: 170, h: 18 },
        { x: 260, y: 195, w: 180, h: 18 },
        { x: 600, y: 185, w: 190, h: 18 }
      ],
      geysers: [
        { x: 280, y: 540, w: 40, maxH: 330, phase: 0.15 },
        { x: 635, y: 540, w: 40, maxH: 340, phase: 0.65 }
      ],
      rigs: [
        { x: 495, y: 300, captured: false, focus: 0 },
        { x: 345, y: 195, captured: false, focus: 0 },
        { x: 695, y: 185, captured: false, focus: 0 }
      ]
    },
    {
      name: "Basin III — Crown Vent",
      activeEruptionConstraint: true,
      tremorSpeed: 145,
      lightDuration: 40,
      pressurePeriod: 5.0,
      spawn: { x: 52, y: 430 },
      platforms: [
        { x: 0, y: 492, w: 210, h: 48 },
        { x: 290, y: 430, w: 150, h: 18 },
        { x: 520, y: 370, w: 150, h: 18 },
        { x: 750, y: 430, w: 210, h: 62 },
        { x: 640, y: 245, w: 170, h: 18 },
        { x: 360, y: 205, w: 180, h: 18 },
        { x: 95, y: 255, w: 170, h: 18 }
      ],
      geysers: [
        { x: 235, y: 540, w: 36, maxH: 350, phase: 0.0 },
        { x: 465, y: 540, w: 36, maxH: 360, phase: 0.35 },
        { x: 695, y: 540, w: 36, maxH: 350, phase: 0.7 }
      ],
      rigs: [
        { x: 845, y: 430, captured: false, focus: 0 },
        { x: 445, y: 205, captured: false, focus: 0 },
        { x: 175, y: 255, captured: false, focus: 0 }
      ]
    }
  ];

  const state = {
    mode: "menu", // menu | playing | gameover | victory
    basinIndex: 0,
    score: 0,
    muted: false,
    zeroFriction: false,
    lightLeft: 55,
    lightMax: 55,
    pressureTime: 0,
    invalidCueTimer: 0,
    particles: [],
    popups: [],
    rigs: [],
    player: {
      x: 64,
      y: 430,
      w: 26,
      h: 36,
      vx: 0,
      vy: 0,
      onGround: false,
      facing: 1
    }
  };

  function createRig(r) {
    return {
      x: r.x,
      y: r.y,
      shape: { type: "circle", radius: 18, pedestalW: 16, pedestalH: 24 },
      state: "idle", // "idle" | "selected" | "completed"
      captured: false,
      focus: 0,
      reset: {
        x: r.x,
        y: r.y,
        state: "idle",
        captured: false,
        focus: 0
      }
    };
  }

  function loadBasin(index) {
    const b = BASINS[index];
    state.basinIndex = index;
    state.zeroFriction = false;
    state.lightMax = b.lightDuration;
    state.lightLeft = b.lightDuration;
    state.pressureTime = 0;
    state.particles = [];
    state.rigs = b.rigs.map(createRig);

    state.player.x = b.spawn.x;
    state.player.y = b.spawn.y;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.onGround = false;
    state.player.facing = 1;
  }

  function startGame() {
    state.score = 0;
    state.popups = [];
    clearHeldInputs();
    loadBasin(0);
    state.mode = "playing";
    startBtn.classList.remove("hidden");
    nextBtn.classList.add("hidden");
    overlay.classList.add("hidden");
  }

  function retryStage() {
    state.popups = [];
    clearHeldInputs();
    loadBasin(state.basinIndex);
    state.mode = "playing";
    nextBtn.classList.add("hidden");
    startBtn.classList.remove("hidden");
    overlay.classList.add("hidden");
    updateHUD(0);
  }

  function startNextBasin() {
    state.popups = [];
    clearHeldInputs();
    loadBasin(state.basinIndex + 1);
    state.mode = "playing";
    nextBtn.classList.add("hidden");
    startBtn.classList.remove("hidden");
    overlay.classList.add("hidden");
    updateHUD(0);
  }

  function showEndOverlay(title, desc, btnLabel, showNext = false) {
    overlayTitle.textContent = title;
    overlayDesc.textContent = desc;
    if (showNext) {
      startBtn.classList.add("hidden");
      nextBtn.classList.remove("hidden");
    } else {
      nextBtn.classList.add("hidden");
      startBtn.classList.remove("hidden");
      startBtn.textContent = btnLabel;
    }
    overlay.classList.remove("hidden");
  }

  function getGeyserPhase(geyser, period) {
    const cycle = ((state.pressureTime / period) + geyser.phase) % 1;
    if (cycle >= 0.45 && cycle < 0.60) return "warning";
    if (cycle >= 0.60 && cycle < 0.85) return "active";
    return "recovery";
  }

  function getGeyserHeight(geyser, period) {
    const cycle = ((state.pressureTime / period) + geyser.phase) % 1;
    if (cycle < 0.60) return 14;
    if (cycle < 0.65) {
      const t = (cycle - 0.60) / 0.05;
      return 14 + t * (geyser.maxH - 14);
    }
    if (cycle < 0.85) return geyser.maxH;
    if (cycle < 0.92) {
      const t = (cycle - 0.85) / 0.07;
      return geyser.maxH - t * (geyser.maxH - 14);
    }
    return 14;
  }

  function spawnSteam(x, y, color, count = 2) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y,
        vx: (Math.random() - 0.5) * 26,
        vy: -35 - Math.random() * 65,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 3 + Math.random() * 4,
        color
      });
    }
  }

  function update(dt) {
    if (state.mode !== "playing") return;

    const basin = BASINS[state.basinIndex];
    const p = state.player;

    state.pressureTime += dt;
    if (state.invalidCueTimer > 0) state.invalidCueTimer = Math.max(0, state.invalidCueTimer - dt);
    state.lightLeft = Math.max(0, state.lightLeft - dt);
    if (state.lightLeft <= 0) {
      state.mode = "gameover";
      showEndOverlay(
        "LIGHT FADED",
        "Ambient basin light dropped to zero before all silhouettes were captured.",
        "RETRY SHIFT"
      );
      return;
    }

    // Horizontal movement with High-Friction vs Zero-Friction physics
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (moveDir !== 0) p.facing = moveDir;

    if (state.zeroFriction) {
      const accel = 680;
      const maxSpeed = 370;
      p.vx += moveDir * accel * dt;
      // Near-zero damping so momentum carries across wide gaps
      p.vx *= Math.pow(0.985, dt * 60);
      if (p.vx > maxSpeed) p.vx = maxSpeed;
      if (p.vx < -maxSpeed) p.vx = -maxSpeed;
    } else {
      const accel = 2200;
      const maxSpeed = 245;
      if (moveDir !== 0) {
        p.vx += moveDir * accel * dt;
        if (p.vx > maxSpeed) p.vx = maxSpeed;
        if (p.vx < -maxSpeed) p.vx = -maxSpeed;
      } else {
        p.vx *= Math.pow(0.68, dt * 60);
        if (Math.abs(p.vx) < 4) p.vx = 0;
      }
    }

    if (keys.up && p.onGround) {
      p.vy = -540;
      p.onGround = false;
    }

    p.vy += GRAVITY * dt;

    // Horizontal move + screen bounds
    p.x += p.vx * dt;
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    }
    if (p.x + p.w > W) {
      p.x = W - p.w;
      p.vx = 0;
    }

    // Vertical move + platform collisions
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.onGround = false;

    for (const plat of basin.platforms) {
      const overlapX = p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2;
      if (overlapX && p.vy >= 0 && prevBottom <= plat.y + 8 && p.y + p.h >= plat.y) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.onGround = true;
      }
    }

    // Pitfall reset
    if (p.y > H + 40) {
      p.x = basin.spawn.x;
      p.y = basin.spawn.y;
      p.vx = 0;
      p.vy = 0;
    }

    // Level 2+ constraint: active eruption pressure cycles force rapid repositioning
    if (basin.activeEruptionConstraint) {
      const cycle = (state.pressureTime / basin.pressurePeriod) % 1;
      if (cycle > 0.7 && !state.zeroFriction && p.onGround && Math.abs(p.vx) < 10) {
        // High-pressure tremor nudges stationary high-friction players to reposition
        p.vx += p.facing * (basin.tremorSpeed || 120) * dt;
      }
    }

    // Geyser eruption pressure columns block route & push player back
    for (const g of basin.geysers) {
      const gh = getGeyserHeight(g, basin.pressurePeriod);
      const gy = g.y - gh;
      if (gh > 40 && Math.random() < 0.45) {
        spawnSteam(g.x + g.w / 2, gy + 8, "rgba(239, 68, 68, 0.55)", 1);
      }
      if (gh > 30) {
        const hitX = p.x + p.w > g.x && p.x < g.x + g.w;
        const hitY = p.y + p.h > gy && p.y < g.y;
        if (hitX && hitY) {
          // Route blocked: knock player away from the steam column
          const centerG = g.x + g.w / 2;
          const centerP = p.x + p.w / 2;
          p.vx = centerP < centerG ? -260 : 260;
          p.vy = -240;
          p.onGround = false;
        }
      }
    }

    // Vent-steam aperture rigs: hold E or click near rig to iris-focus shutter blades
    let capturedCount = 0;
    for (const rig of state.rigs) {
      if (rig.state === "completed") {
        capturedCount++;
        continue;
      }
      // Sprite-bounds contact check between player and rig
      const rigLeft = rig.x - rig.shape.radius - 16;
      const rigRight = rig.x + rig.shape.radius + 16;
      const rigTop = rig.y - 52;
      const rigBottom = rig.y + 4;
      const near =
        p.x + p.w > rigLeft &&
        p.x < rigRight &&
        p.y + p.h > rigTop &&
        p.y < rigBottom;
      const pointerOnRig = pointer.down && Math.hypot(pointer.x - rig.x, pointer.y - (rig.y - 34)) < 36;

      rig.state = near || pointerOnRig ? "selected" : "idle";

      if (near && (keys.focus || pointerOnRig)) {
        rig.focus = Math.min(1, rig.focus + dt * 0.95);
        if (Math.random() < 0.35) {
          spawnSteam(rig.x, rig.y - 34, "rgba(34, 211, 238, 0.65)", 1);
        }
        if (rig.focus >= 1) {
          completeRig(rig);
          capturedCount++;
        }
      } else {
        rig.focus = Math.max(0, rig.focus - dt * 0.35);
      }
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Update score popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 24 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    // Basin clear check
    if (capturedCount === state.rigs.length) {
      if (state.basinIndex + 1 < BASINS.length) {
        state.mode = "level_complete";
        updateHUD(capturedCount);
        showEndOverlay(
          "BASIN CLEARED",
          `All ${state.rigs.length} silhouettes captured. Advance to ${BASINS[state.basinIndex + 1].name} where active eruption pressure cycles block the route.`,
          "NEXT BASIN",
          true
        );
        return;
      } else {
        state.mode = "victory";
        updateHUD(capturedCount);
        showEndOverlay(
          "ALL SILHOUETTES CAPTURED",
          `Final Score: ${state.score}. You calibrated every vent-steam aperture rig across all geothermal basins before light faded.`,
          "PLAY AGAIN"
        );
        return;
      }
    }

    updateHUD(capturedCount);
  }

  function updateHUD(capturedCount) {
    const basin = BASINS[state.basinIndex];
    hudBasin.textContent = `${state.basinIndex + 1} / ${BASINS.length}`;
    hudCaptures.textContent = `${capturedCount} / ${state.rigs.length}`;
    hudScore.textContent = String(state.score);

    if (state.zeroFriction) {
      hudFriction.textContent = "ZERO";
      hudFriction.className = "hud-value friction-zero";
    } else {
      hudFriction.textContent = "HIGH";
      hudFriction.className = "hud-value friction-high";
    }

    const lightPct = Math.max(0, Math.min(100, (state.lightLeft / state.lightMax) * 100));
    hudLightBar.style.width = `${lightPct}%`;

    const cyclePct = ((state.pressureTime / basin.pressurePeriod) % 1) * 100;
    hudPressureBar.style.width = `${cyclePct}%`;
  }

  function draw() {
    const basin = BASINS[state.basinIndex];
    const lightRatio = state.lightLeft / state.lightMax;

    // Background sky / cavern gradient (low-contrast backdrop)
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#080d13");
    grad.addColorStop(1, "#121c28");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Distant geothermal caldera ridges (low contrast to separate from foreground)
    ctx.fillStyle = "#0e1620";
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, 320);
    ctx.lineTo(140, 260);
    ctx.lineTo(290, 305);
    ctx.lineTo(470, 225);
    ctx.lineTo(660, 290);
    ctx.lineTo(820, 240);
    ctx.lineTo(W, 285);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Subtle geothermal glow
    ctx.fillStyle = state.zeroFriction ? "rgba(34, 211, 238, 0.04)" : "rgba(245, 158, 11, 0.04)";
    ctx.fillRect(0, 0, W, H);

    // Draw geysers (warning | active | recovery)
    for (const g of basin.geysers) {
      const phase = getGeyserPhase(g, basin.pressurePeriod);
      const gh = getGeyserHeight(g, basin.pressurePeriod);
      const gy = g.y - gh;

      // Visible warning zone before eruption
      if (phase === "warning") {
        ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
        ctx.fillRect(g.x, g.y - g.maxH, g.w, g.maxH);
        ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(g.x, g.y - g.maxH, g.w, g.maxH);
        ctx.setLineDash([]);
      }

      // Vent nozzle
      ctx.fillStyle = phase === "warning" ? "#f59e0b" : phase === "active" ? "#ef4444" : "#2b3746";
      ctx.fillRect(g.x - 4, g.y - 10, g.w + 8, 10);

      // Steam column
      const colGrad = ctx.createLinearGradient(g.x, g.y, g.x, gy);
      colGrad.addColorStop(0, phase === "active" ? "rgba(239, 68, 68, 0.85)" : "rgba(148, 163, 184, 0.35)");
      colGrad.addColorStop(1, phase === "active" ? "rgba(248, 113, 113, 0.15)" : "rgba(148, 163, 184, 0.05)");
      ctx.fillStyle = colGrad;
      ctx.fillRect(g.x, gy, g.w, gh);
    }

    // Draw platforms
    for (const plat of basin.platforms) {
      ctx.fillStyle = "#1f2a37";
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

      // Top friction strip
      ctx.fillStyle = state.zeroFriction ? "#22d3ee" : "#f59e0b";
      ctx.fillRect(plat.x, plat.y, plat.w, 3);
    }

    // Draw vent-steam aperture rigs & iris-focus shutter blades (idle | selected | completed)
    for (const rig of state.rigs) {
      const cx = rig.x;
      const cy = rig.y - 34;
      const r = rig.shape.radius;

      // Pedestal
      ctx.fillStyle = rig.state === "completed" ? "#1e3a2f" : "#334155";
      ctx.fillRect(cx - rig.shape.pedestalW / 2, rig.y - rig.shape.pedestalH, rig.shape.pedestalW, rig.shape.pedestalH);

      // Selected outer reticle ring
      if (rig.state === "selected") {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(253, 230, 138, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Aperture housing
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = rig.state === "completed" ? "#0d261e" : "#0f172a";
      ctx.fill();
      ctx.lineWidth = rig.state === "selected" ? 3 : 2.5;
      ctx.strokeStyle =
        rig.state === "completed" ? "#34d399" :
        rig.state === "selected" ? "#fde68a" : "#22d3ee";
      ctx.stroke();

      // Iris shutter blades (close inward as focus -> 1)
      const apertureRadius = Math.max(2, (r - 4) * (1 - rig.focus * 0.82));
      ctx.beginPath();
      ctx.arc(cx, cy, apertureRadius, 0, Math.PI * 2);
      ctx.fillStyle =
        rig.state === "completed" ? "#fde68a" :
        rig.state === "selected" ? "rgba(245, 158, 11, 0.65)" : "rgba(34, 211, 238, 0.25)";
      ctx.fill();

      // Clear success outline for completed rigs
      if (rig.state === "completed") {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Animated shutter-blade ticks (respects reduced motion)
      if (rig.state !== "completed" && !prefersReducedMotion) {
        const bladeAngle = rig.focus * Math.PI * 1.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(bladeAngle);
        ctx.strokeStyle = rig.state === "selected" ? "rgba(253, 230, 138, 0.7)" : "rgba(34, 211, 238, 0.35)";
        ctx.lineWidth = 1.5;
        for (let b = 0; b < 4; b++) {
          const a = (b * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * apertureRadius, Math.sin(a) * apertureRadius);
          ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Focus progress ring
      if (rig.state !== "completed" && rig.focus > 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rig.focus);
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Guided starter hint on first rig; removed after first capture
    if (basin.guided && state.rigs.length > 0 && !state.rigs[0].captured) {
      const firstRig = state.rigs[0];
      const hx = firstRig.x;
      const hy = firstRig.y - 72;
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(hx - 108, hy - 16, 216, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Hold E or Click Rig to Iris-Focus", hx, hy + 1);
      ctx.textAlign = "left";
    }

    // Draw particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw score & invalid-action popups
    for (const pop of state.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
      ctx.fillStyle = pop.color || "#fde68a";
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.textAlign = "left";
    }
    ctx.globalAlpha = 1;

    // Draw player (with brief red invalid-action cue if active)
    const p = state.player;
    const shakeX = !prefersReducedMotion && state.invalidCueTimer > 0 ? Math.sin(state.invalidCueTimer * 60) * 3 : 0;
    ctx.fillStyle = state.invalidCueTimer > 0 ? "#fca5a5" : "#e2e8f0";
    ctx.fillRect(p.x + shakeX, p.y, p.w, p.h);

    // Visor
    ctx.fillStyle = state.zeroFriction ? "#22d3ee" : "#f59e0b";
    const visorX = p.facing > 0 ? p.x + shakeX + p.w - 10 : p.x + shakeX + 2;
    ctx.fillRect(visorX, p.y + 7, 8, 6);

    // Ambient light fade vignette
    const darkness = Math.max(0, (1 - lightRatio) * 0.65);
    if (darkness > 0.01) {
      ctx.fillStyle = `rgba(5, 8, 12, ${darkness})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Basin title watermark
    ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
    ctx.font = "600 12px Segoe UI, sans-serif";
    ctx.fillText(basin.name, 14, 22);
  }

  // Input listeners
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") {
      keys.up = true;
      if (state.mode === "playing") e.preventDefault();
    }
    if (e.code === "KeyE") {
      if (!e.repeat && state.mode === "playing") {
        const selected = state.rigs.find((r) => r.state === "selected");
        if (selected) {
          stepIrisFocus(selected);
        } else {
          triggerInvalidCue();
        }
      }
      keys.focus = true;
    }
    if (e.code === "KeyQ" && !e.repeat) {
      toggleFriction();
    }
    if (e.code === "KeyR" && !e.repeat) {
      retryStage();
    }
    if (e.code === "KeyM" && !e.repeat) {
      toggleMute();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") keys.up = false;
    if (e.code === "KeyE") keys.focus = false;
  });

  startBtn.addEventListener("click", startGame);
  nextBtn.addEventListener("click", startNextBasin);
  retryBtn.addEventListener("click", retryStage);
  muteBtn.addEventListener("click", toggleMute);
  hudFriction.addEventListener("click", toggleFriction);

  canvas.addEventListener("pointerdown", (e) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    pointer.down = true;
    pointer.x = pt.x;
    pointer.y = pt.y;

    if (state.mode === "playing") {
      const targetRig = state.rigs.find(
        (r) => r.state !== "completed" && Math.hypot(pt.x - r.x, pt.y - (r.y - 34)) < 36
      );
      if (targetRig) {
        stepIrisFocus(targetRig);
      } else {
        triggerInvalidCue();
      }
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!pointer.down) return;
    const pt = getCanvasPoint(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
  });

  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });

  window.addEventListener("blur", clearHeldInputs);

  // Single requestAnimationFrame loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  loadBasin(0);
  updateHUD(0);
  requestAnimationFrame(loop);
})();
