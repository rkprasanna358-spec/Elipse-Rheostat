const canvas = document.getElementById("game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The observatory canvas could not be found.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("A 2D canvas rendering context is not available.");
}

const stars = [
  { x: 0.08, y: 0.2, size: 1.1, phase: 0.4 },
  { x: 0.16, y: 0.42, size: 1.5, phase: 1.2 },
  { x: 0.23, y: 0.29, size: 1, phase: 2.5 },
  { x: 0.31, y: 0.16, size: 1.2, phase: 0.8 },
  { x: 0.4, y: 0.34, size: 0.9, phase: 2.1 },
  { x: 0.57, y: 0.19, size: 1.3, phase: 1.6 },
  { x: 0.68, y: 0.3, size: 1, phase: 0.1 },
  { x: 0.77, y: 0.17, size: 1.5, phase: 2.8 },
  { x: 0.85, y: 0.38, size: 1.1, phase: 1.1 },
  { x: 0.92, y: 0.23, size: 0.9, phase: 2.3 },
  { x: 0.12, y: 0.57, size: 0.9, phase: 1.7 },
  { x: 0.89, y: 0.55, size: 1.2, phase: 0.6 },
];

const conveyorBelts = [
  {
    id: "A",
    x: 0.025,
    y: 0.79,
    width: 0.36,
    defaultLayout: { x: 0.025, y: 0.79, width: 0.36 },
    speed: 42,
    direction: "right",
    floodDirection: "right",
    defaultFloodDirection: "right",
    collisionOccurred: false,
    contactActive: false,
    collisionIncidentCount: 0,
    collisionFlashSeconds: 0,
    warningEpisodeActive: false,
    warningHadContact: false,
    warningSoundPlayed: false,
    lastWarningCollisionCount: 0,
    cargo: [
      { position: 0.43, kind: "canister", color: "#76e4d4" },
      { position: 0.62, kind: "crystal", color: "#e7b46b" },
    ],
  },
  {
    id: "B",
    x: 0.615,
    y: 0.79,
    width: 0.36,
    defaultLayout: { x: 0.615, y: 0.79, width: 0.36 },
    speed: 24,
    direction: "left",
    floodDirection: "left",
    defaultFloodDirection: "left",
    collisionOccurred: false,
    contactActive: false,
    collisionIncidentCount: 0,
    collisionFlashSeconds: 0,
    warningEpisodeActive: false,
    warningHadContact: false,
    warningSoundPlayed: false,
    lastWarningCollisionCount: 0,
    cargo: [
      { position: 0.29, kind: "crate", color: "#91b6d2" },
      { position: 0.48, kind: "orb", color: "#c59bef" },
    ],
  },
  {
    id: "C",
    x: 0.54,
    y: 0.91,
    width: 0.42,
    defaultLayout: { x: 0.54, y: 0.91, width: 0.42 },
    speed: 38,
    direction: "right",
    floodDirection: "right",
    defaultFloodDirection: "right",
    collisionOccurred: false,
    contactActive: false,
    collisionIncidentCount: 0,
    collisionFlashSeconds: 0,
    warningEpisodeActive: false,
    warningHadContact: false,
    warningSoundPlayed: false,
    lastWarningCollisionCount: 0,
    cargo: [
      { position: 0.22, kind: "crystal", color: "#e7b46b" },
      { position: 0.68, kind: "orb", color: "#c59bef" },
    ],
  },
];
const initialCargoByBelt = new Map(
  conveyorBelts.map((belt) => [
    belt.id,
    belt.cargo.map((cargo) => ({ ...cargo })),
  ]),
);

const TIDE_INTERVAL_SECONDS = 12;
const TIDE_TRANSITION_SECONDS = 2;
const TUTORIAL_OBJECTIVE_SECONDS = 45;
const tide = {
  phase: "flood",
  elapsedSeconds: 0,
  transitionElapsedSeconds: null,
  intervalSeconds: TIDE_INTERVAL_SECONDS,
  transitionDurationSeconds: TIDE_TRANSITION_SECONDS,
  movementFactor: 1,
  directionsReversed: false,
};

const SHADOW_ZONES = {
  centerX: 0.5,
  centerY: 0.775,
  penumbra: { radiusX: 0.47, radiusY: 0.09, speedFactor: 0.7 },
  umbra: { radiusX: 0.32, radiusY: 0.055, speedFactor: 0.35 },
};
const SHADOW_SWEEP = {
  amplitude: 0.18,
  periodSeconds: 120,
};

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let sceneWidth = 0;
let sceneHeight = 0;
let elapsed = 0;
let previousFrameTimestamp = 0;

const menu = document.getElementById("main-menu");
const gameScreen = document.getElementById("game-screen");
const menuViews = [
  document.getElementById("menu-home"),
  document.getElementById("menu-levels"),
  document.getElementById("menu-instructions"),
];
const soundButtons = document.querySelectorAll("[data-action='toggle-sound']");
const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
const levels = [
  {
    name: "Tutorial Room",
    label: "TUTORIAL ROOM",
    title: "Tutorial Room",
    context: "Training deck · guided calibration",
    tutorial: true,
    beltIds: ["A", "B"],
    speeds: { A: 28, B: 22 },
    tideIntervalSeconds: TIDE_INTERVAL_SECONDS,
    tideTransitionSeconds: TIDE_TRANSITION_SECONDS,
    shadowPeriodSeconds: SHADOW_SWEEP.periodSeconds,
  },
  {
    name: "The Split Current",
    label: "THE SPLIT CURRENT",
    title: "The split current",
    context: "Dome 04 · branching transfer deck",
    beltIds: ["A", "B", "C"],
    speeds: { A: 36, B: 48, C: 40 },
    cargoCounts: { A: 1, B: 1, C: 1 },
    layouts: {
      A: { x: 0.04, y: 0.83, width: 0.42 },
      B: { x: 0.54, y: 0.76, width: 0.42 },
      C: { x: 0.54, y: 0.91, width: 0.42 },
    },
    tideIntervalSeconds: 8,
    tideTransitionSeconds: 1.5,
    shadowPeriodSeconds: 90,
    splitLayout: true,
    complexDome: true,
    challenge: {
      durationSeconds: 30,
      targets: { A: 32, B: 44, C: 38 },
      requiredTideReversals: 2,
    },
  },
  {
    name: "Deep Orbit",
    label: "DEEP ORBIT",
    title: "Signals from deep orbit",
    context: "Rheostat core · sector 09",
    beltIds: ["A", "B"],
    speeds: { A: 42, B: 24 },
    tideIntervalSeconds: TIDE_INTERVAL_SECONDS,
    tideTransitionSeconds: TIDE_TRANSITION_SECONDS,
    shadowPeriodSeconds: SHADOW_SWEEP.periodSeconds,
  },
];
const state = {
  selectedLevel: 0,
  gameStatus: "menu",
  soundEnabled: true,
  selectedBeltId: "A",
  activeBeltIds: ["A", "B"],
  shadowPeriodSeconds: SHADOW_SWEEP.periodSeconds,
  tutorialActive: false,
  tutorialStep: 0,
};
const tutorialObjective = {
  status: "inactive",
  elapsedSeconds: 0,
  failureReason: null,
};
const splitChallenge = {
  status: "inactive",
  elapsedSeconds: 0,
  failureReason: null,
  collisionBeltId: null,
  tideReversals: 0,
};
const scoreState = {
  total: 0,
  collisionCount: 0,
  elapsedSeconds: 0,
  active: false,
  awardedTargets: new Set(),
};
const TARGET_ALIGNMENT_POINTS = 100;
const SAFE_BRAKE_POINTS = 25;
const tutorialSteps = [
  {
    title: "Select Rail A",
    description: "Each rheostat controls one conveyor. Click Rail A or press 1; the selected panel will glow.",
    selectBeltId: null,
    isComplete: () => state.selectedBeltId === "A",
    incompleteHint: "Select Rail A with the mouse or press 1.",
    completeHint: "Rail A is selected. Continue when you are ready.",
  },
  {
    title: "Align Rail A",
    description: "Use its rheostat to set a gentle target: lower Rail A from 28 to exactly 24 px/s with minus/Down, or drag the slider.",
    selectBeltId: "A",
    isComplete: () => conveyorBelts.find((belt) => belt.id === "A").speed === 24,
    incompleteHint: "Set Rail A to exactly 24 px/s to continue.",
    completeHint: "Good. The cargo readout shows speed after shadow effects.",
  },
  {
    title: "Coordinate Rail B",
    description: "Select Rail B with the mouse or press 2, then lower it from 22 to exactly 20 px/s. Each belt keeps its own speed.",
    selectBeltId: null,
    isComplete: () =>
      state.selectedBeltId === "B" &&
      conveyorBelts.find((belt) => belt.id === "B").speed === 20,
    incompleteHint: "Select Rail B and set it to exactly 20 px/s.",
    completeHint: "Both belts now have independently tuned speeds.",
  },
  {
    title: "Prevent cargo collisions",
    description: "Cargo rides with its belt's direction and speed. Watch the gap alerts: automatic braking slows a follower when cargo closes in, then releases as space opens. The 45-second objective continues after this guide.",
    selectBeltId: null,
    isComplete: () => true,
    incompleteHint: "Watch the live cargo readouts and collision alerts.",
    completeHint: "You are ready to run the observatory.",
  },
];
let audioContext;
let masterGain;
let musicGain;
let effectsGain;
let movementGain;
let movementGainTarget = 0;
let musicTimer = null;
let musicNoteIndex = 0;
const MUSIC_NOTES = [196, 246.94, 293.66, 246.94, 164.81, 220];

function getActiveBelts() {
  return conveyorBelts.filter((belt) => state.activeBeltIds.includes(belt.id));
}

function formatHudTime(seconds) {
  const wholeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(wholeSeconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(wholeSeconds % 60).padStart(2, "0")}`;
}

function getObjectiveHudState() {
  const level = levels[state.selectedLevel];
  if (level.tutorial) {
    const targets = { A: 24, B: 20 };
    const alignedCount = Object.entries(targets).filter(([beltId, target]) =>
      conveyorBelts.find((belt) => belt.id === beltId).speed === target,
    ).length;
    const collisionFree = tutorialObjective.failureReason !== "collision";
    const timeProgress = Math.min(
      tutorialObjective.elapsedSeconds / TUTORIAL_OBJECTIVE_SECONDS,
      1,
    );
    const progress = tutorialObjective.status === "success"
      ? 100
      : Math.floor(((alignedCount + timeProgress + Number(collisionFree)) / 4) * 100);
    const status = tutorialObjective.status === "success"
      ? "SUCCESS"
      : tutorialObjective.status === "failure"
        ? "FAILED"
        : scoreState.active
          ? "ACTIVE"
          : "READY";
    return {
      hasObjective: true,
      progress,
      status,
      detail: `${alignedCount}/2 targets · ${formatHudTime(tutorialObjective.elapsedSeconds)} / 00:45 · ${collisionFree ? "collision-free" : "contact detected"}`,
    };
  }

  if (level.challenge) {
    const targets = Object.entries(level.challenge.targets);
    const alignedCount = targets.filter(([beltId, target]) =>
      conveyorBelts.find((belt) => belt.id === beltId).speed === target,
    ).length;
    const tidesSurvived = Math.min(
      splitChallenge.tideReversals,
      level.challenge.requiredTideReversals,
    );
    const collisionFree = splitChallenge.failureReason !== "collision";
    const timeProgress = Math.min(
      splitChallenge.elapsedSeconds / level.challenge.durationSeconds,
      1,
    );
    const totalProgressUnits = targets.length + level.challenge.requiredTideReversals + 2;
    const progress = splitChallenge.status === "success"
      ? 100
      : Math.floor(
        ((alignedCount + tidesSurvived + timeProgress + Number(collisionFree)) /
          totalProgressUnits) *
          100,
      );
    const status = splitChallenge.status === "success"
      ? "SUCCESS"
      : splitChallenge.status === "failure"
        ? "FAILED"
        : scoreState.active
          ? "ACTIVE"
          : "READY";
    return {
      hasObjective: true,
      progress,
      status,
      detail: `${alignedCount}/${targets.length} targets · tide ${tidesSurvived}/${level.challenge.requiredTideReversals} · ${formatHudTime(splitChallenge.elapsedSeconds)} / ${formatHudTime(level.challenge.durationSeconds)} · ${collisionFree ? "collision-free" : "contact detected"}`,
    };
  }

  return {
    hasObjective: false,
    progress: 0,
    status: scoreState.active ? "OPEN" : "READY",
    detail: "No timed objective in this sector.",
  };
}

function updateGameHud() {
  const scoreOutput = document.getElementById("hud-score");
  const levelNumber = document.getElementById("hud-level-number");
  const levelName = document.getElementById("hud-level-name");
  const speedValues = document.getElementById("hud-speed-values");
  const tideState = document.getElementById("hud-tide-state");
  const collisionCount = document.getElementById("hud-collision-count");
  const missionTime = document.getElementById("hud-mission-time");
  const progress = document.getElementById("hud-objective-progress");
  const progressPercent = document.getElementById("hud-objective-percent");
  const progressDetail = document.getElementById("hud-objective-detail");
  if (
    !scoreOutput ||
    !levelNumber ||
    !levelName ||
    !speedValues ||
    !tideState ||
    !collisionCount ||
    !missionTime ||
    !(progress instanceof HTMLProgressElement) ||
    !progressPercent ||
    !progressDetail
  ) {
    throw new Error("One or more game HUD indicators are missing.");
  }

  const level = levels[state.selectedLevel];
  const objective = getObjectiveHudState();
  const speeds = getActiveBelts()
    .map((belt) => `${belt.id} ${belt.speed}`)
    .join(" · ");
  const tideText = `${tide.phase.toUpperCase()}${tide.transitionElapsedSeconds === null ? "" : " · REVERSING"}`;
  const scoreText = String(scoreState.total).padStart(6, "0");
  const collisionText = String(scoreState.collisionCount).padStart(2, "0");
  const timeText = formatHudTime(scoreState.elapsedSeconds);

  if (scoreOutput.textContent !== scoreText) scoreOutput.textContent = scoreText;
  if (levelNumber.textContent !== String(state.selectedLevel + 1).padStart(2, "0")) {
    levelNumber.textContent = String(state.selectedLevel + 1).padStart(2, "0");
  }
  if (levelName.textContent !== level.name) levelName.textContent = level.name;
  if (speedValues.textContent !== (speeds || "—")) speedValues.textContent = speeds || "—";
  if (tideState.textContent !== tideText) tideState.textContent = tideText;
  tideState.dataset.hudTide = tide.phase;
  if (collisionCount.textContent !== collisionText) collisionCount.textContent = collisionText;
  if (missionTime.textContent !== timeText) missionTime.textContent = timeText;
  if (progress.value !== objective.progress) progress.value = objective.progress;
  progress.hidden = !objective.hasObjective;
  const percentText = objective.hasObjective ? `${objective.progress}% · ${objective.status}` : objective.status;
  if (progressPercent.textContent !== percentText) progressPercent.textContent = percentText;
  if (progressDetail.textContent !== objective.detail) progressDetail.textContent = objective.detail;
  const progressText = `${objective.progress}%`;
  if (progress.textContent !== progressText) progress.textContent = progressText;
}

function showMenuView(activeView) {
  for (const view of menuViews) {
    view.hidden = view !== activeView;
  }
  const firstButton = activeView.querySelector("button");
  if (firstButton) {
    firstButton.focus();
  }
}

function updateSoundButtons() {
  for (const button of soundButtons) {
    button.setAttribute("aria-pressed", String(state.soundEnabled));
    button.disabled = !AudioContextConstructor;
    const label = button.querySelector("[data-sound-label]");
    const icon = button.querySelector(".sound-icon");
    const soundLabel = AudioContextConstructor
      ? state.soundEnabled ? "Mute" : "Unmute"
      : "Sound unavailable";
    if (label) {
      label.textContent = soundLabel;
    }
    if (icon) {
      icon.textContent = state.soundEnabled ? "♫" : "×";
    }
    button.setAttribute(
      "aria-label",
      AudioContextConstructor
        ? `${state.soundEnabled ? "Mute" : "Unmute"} game sounds`
        : "Sound unavailable",
    );
  }
  updateSoundMix();
  updateConveyorAudio();
}

function ensureAudioEngine() {
  if (!AudioContextConstructor) {
    return false;
  }

  if (!audioContext) {
    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(audioContext.destination);

    musicGain = audioContext.createGain();
    musicGain.gain.value = 0.38;
    musicGain.connect(masterGain);
    effectsGain = audioContext.createGain();
    effectsGain.gain.value = 0.82;
    effectsGain.connect(masterGain);
    for (const [frequency, volume] of [[55, 0.035], [82.41, 0.018]]) {
      const oscillator = audioContext.createOscillator();
      const voiceGain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      voiceGain.gain.value = volume;
      oscillator.connect(voiceGain);
      voiceGain.connect(musicGain);
      oscillator.start();
    }

    movementGain = audioContext.createGain();
    movementGain.gain.value = 0;
    const noiseFilter = audioContext.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 520;
    const noiseBuffer = audioContext.createBuffer(
      1,
      audioContext.sampleRate * 2,
      audioContext.sampleRate,
    );
    const noiseData = noiseBuffer.getChannelData(0);
    for (let index = 0; index < noiseData.length; index += 1) {
      noiseData[index] = Math.random() * 2 - 1;
    }
    const movementNoise = audioContext.createBufferSource();
    movementNoise.buffer = noiseBuffer;
    movementNoise.loop = true;
    movementNoise.connect(noiseFilter);
    noiseFilter.connect(movementGain);
    movementGain.connect(masterGain);
    movementNoise.start();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.error("Could not resume observatory audio.", error);
    });
  }

  updateSoundMix();
  updateConveyorAudio();
  startAmbientMusic();
  return true;
}

function updateSoundMix() {
  if (!audioContext || !masterGain) {
    return;
  }

  const now = audioContext.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setTargetAtTime(state.soundEnabled ? 0.68 : 0, now, 0.07);
}

function updateConveyorAudio() {
  if (!audioContext || !movementGain) {
    return;
  }

  const totalSpeed = gameScreen.hidden || state.gameStatus !== "playing"
    ? 0
    : getActiveBelts().reduce((sum, belt) => sum + belt.speed, 0);
  const targetGain = state.soundEnabled
    ? Math.min(0.022, totalSpeed * 0.00012)
    : 0;
  if (Math.abs(targetGain - movementGainTarget) < 0.00005) {
    return;
  }
  movementGainTarget = targetGain;
  const now = audioContext.currentTime;
  movementGain.gain.cancelScheduledValues(now);
  movementGain.gain.setTargetAtTime(targetGain, now, 0.18);
}

function setGameStatus(status, messageOverride = "") {
  const validStatuses = ["menu", "playing", "paused", "won", "lost"];
  if (!validStatuses.includes(status)) {
    throw new RangeError(`Unknown game status: ${status}`);
  }

  const previousStatus = state.gameStatus;
  const overlay = document.getElementById("game-state-overlay");
  const dialog = overlay?.querySelector(".game-state-dialog");
  const kicker = document.getElementById("game-state-kicker");
  const title = document.getElementById("game-state-title");
  const copy = document.getElementById("game-state-copy");
  const pauseButton = document.getElementById("pause-game-button");
  const resumeButton = document.getElementById("resume-game-button");
  const restartButton = document.getElementById("restart-game-button");
  const operationLabel = document.getElementById("scene-operation-label");
  const overlayResume = overlay?.querySelector("[data-action='resume-game']");
  const overlayRestart = overlay?.querySelector("[data-action='restart-game']");
  const overlayMenu = overlay?.querySelector("[data-action='back-home']");
  if (
    !overlay ||
    !dialog ||
    !kicker ||
    !title ||
    !copy ||
    !pauseButton ||
    !resumeButton ||
    !restartButton ||
    !operationLabel ||
    !overlayResume ||
    !overlayRestart ||
    !overlayMenu
  ) {
    throw new Error("Game-state controls are incomplete.");
  }

  state.gameStatus = status;
  operationLabel.textContent = {
    menu: "OBSERVATION STANDBY",
    playing: "OBSERVATION IN PROGRESS",
    paused: "OBSERVATION PAUSED",
    won: "OBSERVATION COMPLETE",
    lost: "SIGNAL LOST",
  }[status];
  const overlayVisible = status === "paused" || status === "won" || status === "lost";
  overlay.hidden = !overlayVisible;
  dialog.dataset.status = status;
  pauseButton.hidden = status !== "playing";
  resumeButton.hidden = status !== "paused";
  restartButton.hidden = status === "menu";
  overlayResume.hidden = status !== "paused";
  overlayRestart.hidden = status === "menu";
  overlayMenu.hidden = status === "menu";

  if (status === "paused") {
    kicker.textContent = "SIMULATION HOLD";
    title.textContent = "Mission paused";
    copy.textContent = "Cargo, conveyor flow, tide, solar sweep, and the mission clock are paused.";
  } else if (status === "won") {
    kicker.textContent = "MISSION COMPLETE";
    title.textContent = "Observatory secured";
    copy.textContent = `You completed ${levels[state.selectedLevel].name}. Restart this level or return to the menu.`;
  } else if (status === "lost") {
    kicker.textContent = "MISSION FAILURE";
    title.textContent = "Mission lost";
    const failureReason = tutorialObjective.failureReason || splitChallenge.failureReason;
    const defaultCopy = failureReason === "collision"
      ? "Cargo made contact. Restart the level and keep the rails safely spaced."
      : failureReason === "tide"
        ? "The required tide reversals were not survived before solar danger."
        : "The objective deadline passed before the required alignment was complete.";
    copy.textContent = messageOverride || defaultCopy;
  }

  if (overlayVisible) {
    const focusTarget = status === "paused" ? overlayResume : overlayRestart;
    focusTarget.focus();
  } else if (status === "playing" && previousStatus !== "playing") {
    pauseButton.focus();
  }
  updateConveyorAudio();
}

function pauseGame() {
  if (state.gameStatus !== "playing") {
    return;
  }
  setGameStatus("paused");
  playSound("button");
}

function resumeGame() {
  if (state.gameStatus !== "paused") {
    return;
  }
  setGameStatus("playing");
  playSound("button");
}

function playTone(
  frequency,
  duration,
  volume,
  waveform = "sine",
  delay = 0,
  endFrequency = frequency,
  bus = "effects",
) {
  const startTime = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  if (endFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
  }

  const attackTime = Math.min(0.035, duration * 0.25);
  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(volume, startTime + attackTime);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(envelope);
  envelope.connect(bus === "music" ? musicGain : effectsGain);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playAmbientNote() {
  if (!state.soundEnabled || !audioContext) {
    return;
  }

  const frequency = MUSIC_NOTES[musicNoteIndex % MUSIC_NOTES.length];
  playTone(frequency, 2.2, 0.035, "sine", 0, frequency, "music");
  musicNoteIndex += 1;
}

function startAmbientMusic() {
  if (musicTimer !== null) {
    return;
  }
  playAmbientNote();
  musicTimer = window.setInterval(playAmbientNote, 3200);
}

function playSound(soundName) {
  if (!state.soundEnabled || !ensureAudioEngine()) {
    return;
  }

  switch (soundName) {
    case "button":
      playTone(620, 0.11, 0.035);
      break;
    case "warning":
      playTone(880, 0.16, 0.05, "triangle");
      playTone(690, 0.19, 0.05, "triangle", 0.19);
      break;
    case "collision":
      playTone(210, 0.34, 0.11, "sawtooth", 0, 72);
      break;
    case "tide":
      playTone(310, 0.95, 0.035, "sine", 0, 185);
      break;
    case "complete":
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        playTone(frequency, 0.62, 0.055, "sine", index * 0.14);
      });
      break;
    case "failure":
      playTone(392, 0.28, 0.045, "triangle");
      playTone(246.94, 0.45, 0.045, "triangle", 0.24);
      break;
    default:
      return;
  }
}

function updateSpeedControl(belt) {
  const control = document.querySelector(`[data-speed-control="${belt.id}"]`);
  const slider = document.querySelector(`[data-speed-slider="${belt.id}"]`);
  const output = document.getElementById(`speed-value-${belt.id}`);
  const meter = document.querySelector(`[data-speed-meter="${belt.id}"]`);
  const directionIndicator = control?.querySelector("[data-belt-direction]");

  if (
    !(slider instanceof HTMLInputElement) ||
    !control ||
    !output ||
    !meter ||
    !directionIndicator
  ) {
    throw new Error(`Speed controls for conveyor ${belt.id} are incomplete.`);
  }

  const minimum = Number(slider.min);
  const maximum = Number(slider.max);
  const ratio = (belt.speed - minimum) / (maximum - minimum);
  slider.value = String(belt.speed);
  slider.setAttribute(
    "aria-valuetext",
    `${belt.speed} pixels per second, moving ${belt.direction}`,
  );
  const directionArrow = belt.direction === "right" ? "→" : "←";
  const directionName = belt.direction === "right" ? "EAST" : "WEST";
  directionIndicator.textContent = `${directionArrow} ${directionName}`;
  output.textContent = String(belt.speed);
  meter.style.width = `${ratio * 100}%`;

  for (const button of control.querySelectorAll("[data-speed-adjust]")) {
    const change = Number(button.dataset.delta);
    button.disabled = change < 0 ? belt.speed <= minimum : belt.speed >= maximum;
  }
}

function updateActiveConveyorControls() {
  for (const [index, beltId] of state.activeBeltIds.entries()) {
    const control = document.querySelector(`[data-speed-control="${beltId}"]`);
    if (!control) {
      throw new Error(`Controls for conveyor ${beltId} are missing.`);
    }
    control.hidden = false;
    control.setAttribute("aria-keyshortcuts", `${index + 1} ArrowUp ArrowDown`);
  }
  for (const belt of conveyorBelts) {
    const control = document.querySelector(`[data-speed-control="${belt.id}"]`);
    if (!control) {
      throw new Error(`Controls for conveyor ${belt.id} are missing.`);
    }
    control.hidden = !state.activeBeltIds.includes(belt.id);
  }

  const level = levels[state.selectedLevel];
  const heading = document.getElementById("controls-title");
  const eyebrow = heading?.previousElementSibling;
  const panelIndex = document.querySelector(".control-panel .panel-index");
  const instructions = document.getElementById("rail-control-instructions");
  const location = document.querySelector("[data-location-label]");
  const deck = document.querySelector("[data-location-deck]");
  const gameCanvas = document.getElementById("game-canvas");
  const railATitle = document.getElementById("rail-a-title");
  const railBTitle = document.getElementById("rail-b-title");
  const railCTitle = document.getElementById("rail-c-title");
  if (
    !eyebrow ||
    !panelIndex ||
    !instructions ||
    !location ||
    !deck ||
    !(gameCanvas instanceof HTMLCanvasElement) ||
    !railATitle ||
    !railBTitle ||
    !railCTitle
  ) {
    throw new Error("Level-specific observatory labels are incomplete.");
  }
  eyebrow.textContent = level.splitLayout ? "Split-current rheostats" : "Umbra · penumbra";
  panelIndex.textContent = String(state.selectedLevel + 1).padStart(2, "0");
  const railShortcuts = state.activeBeltIds
    .map((beltId, index) => `${index + 1}/${beltId}`)
    .join(", ");
  instructions.firstChild.textContent = level.splitLayout
    ? `Flood routes feeder cargo to the lighter branch; ebb returns it to Rail A. Select a rail or press ${railShortcuts}; use ↑/↓ for 2 px/s steps. Escape pauses/resumes.`
    : `Select a rail or press ${railShortcuts}. Use ↑/↓ for 2 px/s steps; sliders and −/+ also work. Escape pauses/resumes.`;
  location.textContent = level.complexDome ? "DOME 04" : "DOME 03";
  deck.textContent = level.splitLayout ? "SPLIT TRANSFER" : "CELESTIAL DECK";
  railATitle.textContent = level.splitLayout ? "RAIL A · FEED TRUNK" : "RAIL A · PENUMBRA";
  railBTitle.textContent = level.splitLayout ? "RAIL B · UPPER BRANCH" : "RAIL B · UMBRA";
  railCTitle.textContent = "RAIL C · LOWER BRANCH";
  gameCanvas.setAttribute(
    "aria-label",
    level.splitLayout
      ? "The Split Current observatory dome with a feeder conveyor, two split branch conveyors, and independently controlled flood and ebb currents."
      : "A star-filled observatory dome with solar shadow zones and moving cargo: a teal canister, amber crystal, blue crate, and violet orbital sphere.",
  );
}

function setConveyorSpeed(beltId, requestedSpeed) {
  const belt = conveyorBelts.find((candidate) => candidate.id === beltId);
  if (!belt) {
    throw new RangeError(`Unknown conveyor: ${beltId}`);
  }

  const slider = document.querySelector(`[data-speed-slider="${beltId}"]`);
  const minimum = Number(slider.min);
  const maximum = Number(slider.max);
  const step = Number(slider.step);
  const snapped = minimum + Math.round((requestedSpeed - minimum) / step) * step;
  belt.speed = Math.max(minimum, Math.min(maximum, snapped));
  updateSpeedControl(belt);
  updateConveyorCargo(0);
  drawScene(elapsed, reducedMotion ? 0 : elapsed);
  updateTutorialGuide();
  updateTutorialObjectiveHud();
  updateSplitChallengeHud();
  awardTargetAlignment(belt);
  updateGameHud();
  updateConveyorAudio();
}

function awardTargetAlignment(belt) {
  if (!scoreState.active || scoreState.awardedTargets.has(belt.id)) {
    return;
  }

  const level = levels[state.selectedLevel];
  const targetSpeed = level.tutorial
    ? ({ A: 24, B: 20 })[belt.id]
    : level.challenge?.targets[belt.id];
  if (targetSpeed === undefined || belt.speed !== targetSpeed) {
    return;
  }

  scoreState.awardedTargets.add(belt.id);
  scoreState.total += TARGET_ALIGNMENT_POINTS;
  updateGameHud();
}

function awardScore(points) {
  scoreState.total += points;
  updateGameHud();
}

function selectConveyor(beltId, focusSlider = false) {
  const belt = conveyorBelts.find((candidate) => candidate.id === beltId);
  if (!belt) {
    throw new RangeError(`Unknown conveyor: ${beltId}`);
  }

  state.selectedBeltId = beltId;
  for (const control of document.querySelectorAll("[data-speed-control]")) {
    control.classList.toggle("is-selected", control.dataset.speedControl === beltId);
  }

  const selectionStatus = document.querySelector("[data-selected-belt-status]");
  if (!selectionStatus) {
    throw new Error("The selected conveyor status is missing.");
  }
  const statusText = `Selected rail ${beltId}`;
  if (selectionStatus.textContent !== statusText) {
    selectionStatus.textContent = statusText;
  }

  if (focusSlider) {
    const slider = document.querySelector(`[data-speed-slider="${beltId}"]`);
    if (!(slider instanceof HTMLInputElement)) {
      throw new Error(`Speed slider for conveyor ${beltId} is missing.`);
    }
    slider.focus();
  }
  updateTutorialGuide();
}

function adjustSelectedConveyor(delta) {
  const belt = conveyorBelts.find((candidate) => candidate.id === state.selectedBeltId);
  if (!belt) {
    throw new RangeError(`Unknown selected conveyor: ${state.selectedBeltId}`);
  }
  setConveyorSpeed(belt.id, belt.speed + delta);
}

function updateTutorialGuide() {
  const guide = document.getElementById("tutorial-guide");
  if (!guide) {
    throw new Error("The tutorial guide is missing.");
  }
  guide.hidden = !state.tutorialActive;
  if (!state.tutorialActive) {
    return;
  }

  const step = tutorialSteps[state.tutorialStep];
  const title = guide.querySelector("[data-tutorial-title]");
  const description = guide.querySelector("[data-tutorial-copy]");
  const count = guide.querySelector("[data-tutorial-count]");
  const feedback = guide.querySelector("[data-tutorial-feedback]");
  const previousButton = guide.querySelector("[data-tutorial-action='previous']");
  const nextButton = guide.querySelector("[data-tutorial-action='next']");
  if (!step || !title || !description || !count || !feedback || !previousButton || !nextButton) {
    throw new Error("Tutorial guide controls are incomplete.");
  }

  const complete = step.isComplete();
  const finalStep = state.tutorialStep === tutorialSteps.length - 1;
  title.textContent = step.title;
  description.textContent = step.description;
  count.textContent = `STEP ${state.tutorialStep + 1} / ${tutorialSteps.length}`;
  feedback.textContent = complete ? step.completeHint : step.incompleteHint;
  previousButton.disabled = state.tutorialStep === 0;
  nextButton.disabled = !complete;
  nextButton.textContent = finalStep ? "Finish tutorial" : "Continue";
}

function configureTutorialRoom() {
  state.tutorialActive = false;
  state.tutorialStep = 0;
  tutorialObjective.status = "inactive";
  tutorialObjective.elapsedSeconds = 0;
  tutorialObjective.failureReason = null;
  updateTutorialObjectiveHud();
  configureLevel(levels[0]);
  state.tutorialActive = true;
  tutorialObjective.status = "active";
  tutorialObjective.elapsedSeconds = 0;
  tutorialObjective.failureReason = null;
  updateConveyorCargo(0);
  updateTutorialGuide();
  updateTutorialObjectiveHud();
}

function configureLevel(level) {
  state.activeBeltIds = [...level.beltIds];
  state.shadowPeriodSeconds = level.shadowPeriodSeconds;
  tide.phase = "flood";
  tide.elapsedSeconds = 0;
  tide.transitionElapsedSeconds = null;
  tide.intervalSeconds = level.tideIntervalSeconds;
  tide.transitionDurationSeconds = level.tideTransitionSeconds;
  tide.movementFactor = 1;
  tide.directionsReversed = false;

  for (const belt of conveyorBelts) {
    const layout = level.layouts?.[belt.id] || belt.defaultLayout;
    const startingCargo = initialCargoByBelt.get(belt.id);
    if (!startingCargo) {
      throw new Error(`Starting cargo for conveyor ${belt.id} is missing.`);
    }
    belt.x = layout.x;
    belt.y = layout.y;
    belt.width = layout.width;
    belt.collisionOccurred = false;
    belt.contactActive = false;
    belt.collisionIncidentCount = 0;
    belt.collisionFlashSeconds = 0;
    belt.warningEpisodeActive = false;
    belt.warningHadContact = false;
    belt.warningSoundPlayed = false;
    belt.lastWarningCollisionCount = 0;
    const cargoCount = level.cargoCounts?.[belt.id] ?? startingCargo.length;
    if (cargoCount < 1 || cargoCount > startingCargo.length) {
      throw new RangeError(`Invalid cargo count for conveyor ${belt.id}.`);
    }
    belt.cargo = startingCargo.slice(0, cargoCount).map((cargo) => ({ ...cargo }));
    belt.floodDirection = level.splitLayout ? "right" : belt.defaultFloodDirection;
    setConveyorSpeed(belt.id, level.speeds[belt.id] || belt.speed);
  }

  reverseConveyorDirections("flood");
  updateTideHud();
  updateActiveConveyorControls();
  selectConveyor("A");
  updateConveyorCargo(0);
}

function changeTutorialStep(delta) {
  const currentStep = tutorialSteps[state.tutorialStep];
  if (!currentStep || (delta > 0 && !currentStep.isComplete())) {
    return;
  }

  const nextIndex = state.tutorialStep + delta;
  if (nextIndex >= tutorialSteps.length) {
    state.tutorialActive = false;
    updateTutorialGuide();
    return;
  }
  if (nextIndex < 0) {
    return;
  }

  state.tutorialStep = nextIndex;
  const nextStep = tutorialSteps[nextIndex];
  if (nextStep.selectBeltId) {
    selectConveyor(nextStep.selectBeltId);
  }
  updateTutorialGuide();
}

function updateTutorialObjective(deltaSeconds) {
  if (tutorialObjective.status !== "active" || deltaSeconds <= 0) {
    return;
  }

  if (getActiveBelts().some((belt) => belt.collisionOccurred)) {
    tutorialObjective.status = "failure";
    tutorialObjective.failureReason = "collision";
  } else {
    tutorialObjective.elapsedSeconds = Math.min(
      tutorialObjective.elapsedSeconds + deltaSeconds,
      TUTORIAL_OBJECTIVE_SECONDS,
    );
    if (tutorialObjective.elapsedSeconds >= TUTORIAL_OBJECTIVE_SECONDS) {
      const calibrated =
        conveyorBelts.find((belt) => belt.id === "A").speed === 24 &&
        conveyorBelts.find((belt) => belt.id === "B").speed === 20;
      tutorialObjective.status = calibrated ? "success" : "failure";
      tutorialObjective.failureReason = calibrated ? null : "deadline";
    }
  }

  if (tutorialObjective.status !== "active") {
    const outcome = tutorialObjective.status === "success" ? "won" : "lost";
    setGameStatus(outcome);
    playSound(outcome === "won" ? "complete" : "failure");
  }
  updateTutorialObjectiveHud();
}

function updateTutorialObjectiveHud() {
  const panel = document.getElementById("tutorial-objective");
  const countdown = panel?.querySelector("[data-objective-countdown]");
  const targetA = panel?.querySelector("[data-objective-target='A']");
  const targetB = panel?.querySelector("[data-objective-target='B']");
  const collisionTarget = panel?.querySelector("[data-objective-collision]");
  const message = panel?.querySelector("[data-objective-message]");
  if (!panel || !countdown || !targetA || !targetB || !collisionTarget || !message) {
    throw new Error("Tutorial objective HUD controls are incomplete.");
  }

  panel.hidden = tutorialObjective.status === "inactive";
  if (panel.hidden) {
    updateGameHud();
    return;
  }

  const remainingSeconds = Math.max(
    0,
    Math.ceil(TUTORIAL_OBJECTIVE_SECONDS - tutorialObjective.elapsedSeconds),
  );
  const countdownText = `00:${String(remainingSeconds).padStart(2, "0")}`;
  if (countdown.textContent !== countdownText) {
    countdown.textContent = countdownText;
  }

  const railAReady = conveyorBelts.find((belt) => belt.id === "A").speed === 24;
  const railBReady = conveyorBelts.find((belt) => belt.id === "B").speed === 20;
  targetA.classList.toggle("is-complete", railAReady);
  targetB.classList.toggle("is-complete", railBReady);
  collisionTarget.classList.toggle("is-complete", tutorialObjective.failureReason !== "collision");
  collisionTarget.classList.toggle("is-failed", tutorialObjective.failureReason === "collision");
  panel.classList.toggle("is-success", tutorialObjective.status === "success");
  panel.classList.toggle("is-failure", tutorialObjective.status === "failure");
  panel.classList.toggle("is-urgent", tutorialObjective.status === "active" && remainingSeconds <= 10);

  const calibrated = railAReady && railBReady;
  let messageText = "Set Rail A to 24 px/s and Rail B to 20 px/s before solar danger. Warnings trigger safe auto-braking.";
  if (tutorialObjective.status === "active" && calibrated) {
    messageText = "Calibration aligned. Hold both target speeds and keep cargo clear until the timer ends.";
  } else if (tutorialObjective.status === "success") {
    messageText = "SUCCESS — Both rheostats stayed aligned and the cargo remained collision-free through the danger point.";
  } else if (tutorialObjective.failureReason === "collision") {
    messageText = "FAILURE — Cargo made contact before the danger point. Restart Tutorial Room and try again.";
  } else if (tutorialObjective.failureReason === "deadline") {
    messageText = "FAILURE — Solar danger arrived before both rheostats were correctly calibrated.";
  }
  if (message.textContent !== messageText) {
    message.textContent = messageText;
  }
  const messageRole = tutorialObjective.status === "failure" ? "alert" : "status";
  const liveMode = tutorialObjective.status === "failure" ? "assertive" : "polite";
  if (message.getAttribute("role") !== messageRole) {
    message.setAttribute("role", messageRole);
  }
  if (message.getAttribute("aria-live") !== liveMode) {
    message.setAttribute("aria-live", liveMode);
  }
  updateGameHud();
}

function startSplitChallenge() {
  splitChallenge.status = "active";
  splitChallenge.elapsedSeconds = 0;
  splitChallenge.failureReason = null;
  splitChallenge.collisionBeltId = null;
  splitChallenge.tideReversals = 0;
  updateSplitChallengeHud();
}

function updateSplitChallenge(deltaSeconds) {
  if (splitChallenge.status !== "active" || deltaSeconds <= 0) {
    return;
  }

  const collidedBelt = getActiveBelts().find((belt) => belt.collisionOccurred);
  if (collidedBelt) {
    splitChallenge.status = "failure";
    splitChallenge.failureReason = "collision";
    splitChallenge.collisionBeltId = collidedBelt.id;
  } else {
    const challenge = levels[state.selectedLevel].challenge;
    splitChallenge.elapsedSeconds = Math.min(
      splitChallenge.elapsedSeconds + deltaSeconds,
      challenge.durationSeconds,
    );
    if (splitChallenge.elapsedSeconds >= challenge.durationSeconds) {
      const calibrated = areSplitTargetsAligned();
      const survivedTides = splitChallenge.tideReversals >= challenge.requiredTideReversals;
      splitChallenge.status = calibrated && survivedTides ? "success" : "failure";
      splitChallenge.failureReason = calibrated ? "tide" : "deadline";
    }
  }

  if (splitChallenge.status !== "active") {
    const outcome = splitChallenge.status === "success" ? "won" : "lost";
    setGameStatus(outcome);
    playSound(outcome === "won" ? "complete" : "failure");
  }
  updateSplitChallengeHud();
}

function areSplitTargetsAligned() {
  const challenge = levels[state.selectedLevel].challenge;
  return Object.entries(challenge.targets).every(([beltId, targetSpeed]) =>
    conveyorBelts.find((belt) => belt.id === beltId).speed === targetSpeed,
  );
}

function updateSplitChallengeHud() {
  const panel = document.getElementById("split-challenge");
  const countdown = panel?.querySelector("[data-split-countdown]");
  const tideTarget = panel?.querySelector("[data-split-tide]");
  const tideCount = panel?.querySelector("[data-split-tide-count]");
  const contactTarget = panel?.querySelector("[data-split-contact]");
  const message = panel?.querySelector("[data-split-message]");
  if (!panel || !countdown || !tideTarget || !tideCount || !contactTarget || !message) {
    throw new Error("Split-current challenge HUD controls are incomplete.");
  }

  panel.hidden = splitChallenge.status === "inactive";
  if (panel.hidden) {
    updateGameHud();
    return;
  }

  const challenge = levels[state.selectedLevel].challenge;
  const remainingSeconds = Math.max(
    0,
    Math.ceil(challenge.durationSeconds - splitChallenge.elapsedSeconds),
  );
  const countdownText = `00:${String(remainingSeconds).padStart(2, "0")}`;
  if (countdown.textContent !== countdownText) {
    countdown.textContent = countdownText;
  }

  for (const [beltId, targetSpeed] of Object.entries(challenge.targets)) {
    const target = panel.querySelector(`[data-split-target="${beltId}"]`);
    const belt = conveyorBelts.find((candidate) => candidate.id === beltId);
    if (!target || !belt) {
      throw new Error(`Split-current target for rail ${beltId} is missing.`);
    }
    const aligned = belt.speed === targetSpeed;
    target.classList.toggle("is-complete", aligned);
    target.setAttribute("aria-label", `Rail ${beltId} target ${targetSpeed} pixels per second ${aligned ? "aligned" : "not aligned"}`);
  }

  const tidesSurvived = splitChallenge.tideReversals >= challenge.requiredTideReversals;
  const contacted = splitChallenge.failureReason === "collision";
  tideCount.textContent =
    `${Math.min(splitChallenge.tideReversals, challenge.requiredTideReversals)}/${challenge.requiredTideReversals}`;
  tideTarget.classList.toggle("is-complete", tidesSurvived);
  contactTarget.classList.toggle("is-complete", !contacted);
  contactTarget.classList.toggle("is-failed", contacted);
  panel.classList.toggle("is-success", splitChallenge.status === "success");
  panel.classList.toggle("is-failure", splitChallenge.status === "failure");
  panel.classList.toggle("is-urgent", splitChallenge.status === "active" && remainingSeconds <= 6);

  let messageText = "Align Rails A/B/C to 32/44/38 px/s. Survive two tide reversals without same-lane contact; auto-braking warnings are safe.";
  if (splitChallenge.status === "active" && areSplitTargetsAligned()) {
    const remainingReversals = Math.max(
      0,
      challenge.requiredTideReversals - splitChallenge.tideReversals,
    );
    messageText = remainingReversals
      ? `Targets aligned. Survive ${remainingReversals} more tide ${remainingReversals === 1 ? "reversal" : "reversals"} without cargo contact.`
      : "Targets aligned and tide changes handled. Keep cargo clear until solar danger.";
  } else if (splitChallenge.status === "success") {
    messageText = "SUCCESS — All three targets were aligned at solar danger; two tide reversals were survived with no same-lane cargo contact.";
  } else if (splitChallenge.failureReason === "collision") {
    messageText = `FAILURE — Cargo made contact on Rail ${splitChallenge.collisionBeltId}. Warnings and auto-braking are safe; avoid actual contact.`;
  } else if (splitChallenge.failureReason === "tide") {
    messageText = "FAILURE — Two tide reversals were not survived before the timer expired.";
  } else if (splitChallenge.failureReason === "deadline") {
    messageText = "FAILURE — Solar danger arrived before all three target speeds were aligned.";
  }
  if (message.textContent !== messageText) {
    message.textContent = messageText;
  }
  const messageRole = splitChallenge.status === "failure" ? "alert" : "status";
  const liveMode = splitChallenge.status === "failure" ? "assertive" : "polite";
  if (message.getAttribute("role") !== messageRole) {
    message.setAttribute("role", messageRole);
  }
  if (message.getAttribute("aria-live") !== liveMode) {
    message.setAttribute("aria-live", liveMode);
  }
  updateGameHud();
}

function updateTide(deltaSeconds) {
  if (deltaSeconds <= 0 || state.tutorialActive || tutorialObjective.status === "active") {
    return;
  }

  tide.elapsedSeconds += deltaSeconds;
  if (tide.elapsedSeconds >= tide.intervalSeconds) {
    const completedIntervals = Math.floor(tide.elapsedSeconds / tide.intervalSeconds);
    tide.elapsedSeconds %= tide.intervalSeconds;
    if (completedIntervals % 2 === 1) {
      setTidePhase(tide.phase === "flood" ? "ebb" : "flood");
    }
  }
  updateTideTransition(deltaSeconds);
}

function setTidePhase(phase) {
  tide.phase = phase;
  tide.transitionElapsedSeconds = 0;
  tide.directionsReversed = false;
  playSound("tide");
  if (splitChallenge.status === "active") {
    splitChallenge.tideReversals += 1;
    updateSplitChallengeHud();
  }
  updateTideHud();
  updateConveyorAudio();
}

function updateTideTransition(deltaSeconds) {
  if (tide.transitionElapsedSeconds === null) {
    return;
  }

  tide.transitionElapsedSeconds = Math.min(
    tide.transitionElapsedSeconds + deltaSeconds,
    tide.transitionDurationSeconds,
  );
  const progress = tide.transitionElapsedSeconds / tide.transitionDurationSeconds;
  const halfProgress = progress < 0.5 ? progress * 2 : (progress - 0.5) * 2;
  const easedProgress = halfProgress * halfProgress * (3 - 2 * halfProgress);
  tide.movementFactor = progress < 0.5 ? 1 - easedProgress : easedProgress;

  if (progress >= 0.5 && !tide.directionsReversed) {
    reverseConveyorDirections(tide.phase);
    tide.directionsReversed = true;
  }

  if (progress >= 1) {
    tide.movementFactor = 1;
    tide.transitionElapsedSeconds = null;
    updateTideHud();
  }
}

function reverseConveyorDirections(phase) {
  const reverseFlow = phase === "ebb";
  for (const belt of getActiveBelts()) {
    belt.direction = reverseFlow
      ? belt.floodDirection === "right" ? "left" : "right"
      : belt.floodDirection;
    updateSpeedControl(belt);
  }
}

function updateTideHud() {
  const status = document.querySelector("[data-tide-state]");
  const label = status?.querySelector("[data-tide-label]");
  if (!status || !label) {
    throw new Error("The tide state indicator is missing from the HUD.");
  }

  status.dataset.tideState = tide.phase;
  const labelText = `${tide.phase.toUpperCase()} TIDE${tide.transitionElapsedSeconds === null ? "" : " · REVERSING"}`;
  if (label.textContent !== labelText) {
    label.textContent = labelText;
  }
  updateGameHud();
}

function selectLevel(index) {
  if (!Number.isInteger(index) || !levels[index]) {
    return;
  }

  state.selectedLevel = index;
  for (const button of document.querySelectorAll("[data-level]")) {
    const selected = Number(button.dataset.level) === index;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  document.getElementById("selected-level-name").textContent = levels[index].name;
  playSound("button");
}

function startGame() {
  const level = levels[state.selectedLevel];
  elapsed = 0;
  scoreState.total = 0;
  scoreState.collisionCount = 0;
  scoreState.elapsedSeconds = 0;
  scoreState.active = false;
  scoreState.awardedTargets.clear();
  splitChallenge.status = "inactive";
  splitChallenge.elapsedSeconds = 0;
  splitChallenge.failureReason = null;
  splitChallenge.collisionBeltId = null;
  splitChallenge.tideReversals = 0;
  updateSplitChallengeHud();
  document.getElementById("mission-title").textContent = level.title;
  document.getElementById("mission-context").textContent = level.context;
  document.getElementById("active-level-label").textContent = level.label;
  menu.hidden = true;
  gameScreen.hidden = false;
  setGameStatus("playing");
  if (level.tutorial) {
    configureTutorialRoom();
  } else {
    configureLevel(level);
    state.tutorialActive = false;
    tutorialObjective.status = "inactive";
    tutorialObjective.elapsedSeconds = 0;
    tutorialObjective.failureReason = null;
    updateTutorialGuide();
    updateTutorialObjectiveHud();
    if (level.challenge) {
      startSplitChallenge();
    }
  }
  scoreState.active = true;
  updateGameHud();
  updateConveyorAudio();
  playSound("button");
}

function returnToMenu() {
  scoreState.active = false;
  state.tutorialActive = false;
  tutorialObjective.status = "inactive";
  tutorialObjective.elapsedSeconds = 0;
  tutorialObjective.failureReason = null;
  splitChallenge.status = "inactive";
  splitChallenge.elapsedSeconds = 0;
  splitChallenge.failureReason = null;
  splitChallenge.collisionBeltId = null;
  splitChallenge.tideReversals = 0;
  updateTutorialGuide();
  updateTutorialObjectiveHud();
  updateSplitChallengeHud();
  gameScreen.hidden = true;
  menu.hidden = false;
  setGameStatus("menu");
  showMenuView(document.getElementById("menu-home"));
  playSound("button");
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const controlModule = event.target.closest("[data-speed-control]");
  if (controlModule) {
    selectConveyor(controlModule.dataset.speedControl);
  }

  const button = event.target.closest("button");
  if (!button || button.disabled) {
    return;
  }

  if (button.dataset.tutorialAction) {
    if (button.dataset.tutorialAction === "skip") {
      state.tutorialActive = false;
      updateTutorialGuide();
    } else {
      changeTutorialStep(button.dataset.tutorialAction === "next" ? 1 : -1);
    }
    playSound("button");
    return;
  }

  if (button.hasAttribute("data-level")) {
    selectLevel(Number(button.dataset.level));
    return;
  }

  if (button.hasAttribute("data-speed-adjust")) {
    const belt = conveyorBelts.find((candidate) => candidate.id === button.dataset.speedAdjust);
    if (!belt) {
      throw new RangeError(`Unknown conveyor: ${button.dataset.speedAdjust}`);
    }
    setConveyorSpeed(belt.id, belt.speed + Number(button.dataset.delta));
    playSound("button");
    return;
  }

  switch (button.dataset.action) {
    case "toggle-sound":
      state.soundEnabled = !state.soundEnabled;
      updateSoundButtons();
      playSound("button");
      break;
    case "play":
      startGame();
      break;
    case "show-levels":
      showMenuView(document.getElementById("menu-levels"));
      playSound("button");
      break;
    case "show-instructions":
      showMenuView(document.getElementById("menu-instructions"));
      playSound("button");
      break;
    case "launch-level":
      startGame();
      break;
    case "pause-game":
      pauseGame();
      break;
    case "resume-game":
      resumeGame();
      break;
    case "restart-game":
      startGame();
      break;
    case "back-home":
      if (!gameScreen.hidden) {
        returnToMenu();
      } else {
        showMenuView(document.getElementById("menu-home"));
        playSound("button");
      }
      break;
  }
});

document.addEventListener("focusin", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const controlModule = event.target.closest("[data-speed-control]");
  if (controlModule) {
    selectConveyor(controlModule.dataset.speedControl);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.gameStatus !== "menu") {
    if (state.gameStatus === "playing") {
      pauseGame();
    } else if (state.gameStatus === "paused") {
      resumeGame();
    }
    event.preventDefault();
    return;
  }

  if (
    gameScreen.hidden ||
    state.gameStatus !== "playing" ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.target instanceof HTMLTextAreaElement ||
    event.target instanceof HTMLSelectElement ||
    (event.target instanceof HTMLInputElement && event.target.type !== "range") ||
    (event.target instanceof HTMLElement && event.target.isContentEditable)
  ) {
    return;
  }

  if (/^[1-4]$/.test(event.key)) {
    const beltId = state.activeBeltIds[Number(event.key) - 1];
    if (beltId) {
      selectConveyor(beltId, true);
      event.preventDefault();
      return;
    }
  }

  if (
    event.target instanceof HTMLInputElement &&
    event.target.type === "range"
  ) {
    return;
  }

  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    adjustSelectedConveyor(event.key === "ArrowUp" ? 2 : -2);
    event.preventDefault();
  }
});

document.addEventListener("input", (event) => {
  const slider = event.target;
  if (!(slider instanceof HTMLInputElement) || !slider.hasAttribute("data-speed-slider")) {
    return;
  }

  setConveyorSpeed(slider.dataset.speedSlider, Number(slider.value));
});

for (const belt of conveyorBelts) {
  updateSpeedControl(belt);
}
selectConveyor(state.selectedBeltId);
updateTideHud();
updateSoundButtons();

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();

  if (!bounds.width || !bounds.height) {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(bounds.width * pixelRatio);
  const pixelHeight = Math.round(bounds.height * pixelRatio);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  sceneWidth = bounds.width;
  sceneHeight = bounds.height;
  context.setTransform(pixelWidth / sceneWidth, 0, 0, pixelHeight / sceneHeight, 0, 0);
  updateConveyorCargo(0);
  drawScene(elapsed, reducedMotion ? 0 : elapsed);
}

function drawScene(time, ambientTime = time) {
  if (!sceneWidth || !sceneHeight) {
    return;
  }

  context.clearRect(0, 0, sceneWidth, sceneHeight);
  drawBackground(context, sceneWidth, sceneHeight);
  drawStars(context, sceneWidth, sceneHeight, ambientTime);
  drawDome(context, sceneWidth, sceneHeight);
  if (levels[state.selectedLevel].complexDome) {
    drawComplexDomeDetails(context, sceneWidth, sceneHeight);
  }
  drawCelestialBodies(context, sceneWidth, sceneHeight);
  drawObservatoryFloor(context, sceneWidth, sceneHeight);
  drawSolarPenumbra(
    context,
    sceneWidth,
    sceneHeight,
    ambientTime,
    getShadowCenterX(elapsed),
  );
  drawEclipseInstrument(context, sceneWidth, sceneHeight, ambientTime);
  drawLaneMarkings(context, sceneWidth, sceneHeight);
  if (levels[state.selectedLevel].splitLayout) {
    drawSplitRoutes(context, sceneWidth, sceneHeight);
  }
  for (const belt of getActiveBelts()) {
    drawConveyor(context, belt, sceneWidth, sceneHeight, time, ambientTime);
  }
  if (levels[state.selectedLevel].splitLayout) {
    drawControlStation(context, sceneWidth * 0.035, sceneHeight * 0.58, sceneWidth * 0.15, sceneHeight * 0.13, "FEED A", "#76e4d4");
    drawControlStation(context, sceneWidth * 0.425, sceneHeight * 0.58, sceneWidth * 0.15, sceneHeight * 0.13, "SPLIT B", "#e7b46b");
    drawControlStation(context, sceneWidth * 0.815, sceneHeight * 0.58, sceneWidth * 0.15, sceneHeight * 0.13, "SPLIT C", "#c59bef");
  } else {
    drawControlStation(context, sceneWidth * 0.035, sceneHeight * 0.59, sceneWidth * 0.17, sceneHeight * 0.13, "COIL A", "#76e4d4");
    drawControlStation(context, sceneWidth * 0.795, sceneHeight * 0.59, sceneWidth * 0.17, sceneHeight * 0.13, "PHASE B", "#e7b46b");
  }
  drawPlatform(context, sceneWidth, sceneHeight);
  drawSceneLabels(context, sceneWidth, sceneHeight);
}

function updateConveyorCargo(deltaSeconds) {
  if (!sceneWidth || !sceneHeight) {
    return;
  }

  for (const belt of getActiveBelts()) {
    belt.collisionFlashSeconds = Math.max(0, belt.collisionFlashSeconds - deltaSeconds);
    const direction = belt.direction === "right" ? 1 : -1;
    const beltWidth = sceneWidth * belt.width;
    const beltHeight = getConveyorHeight(belt, sceneWidth);

    for (const cargo of belt.cargo) {
      applyCargoShadowEffect(belt, cargo, beltHeight);
    }

    calculateCollisionBraking(belt, beltWidth, beltHeight);

    if (deltaSeconds > 0) {
      for (const cargo of [...belt.cargo]) {
        if (cargo.waitingForSplit) {
          if (direction < 0) {
            cargo.waitingForSplit = false;
          } else if (transferCargoToSplitBranch(belt, cargo)) {
            continue;
          } else {
            continue;
          }
        }
        if (cargo.waitingForTrunk) {
          if (direction > 0) {
            cargo.waitingForTrunk = false;
          } else if (transferCargoToFeedTrunk(belt, cargo)) {
            continue;
          } else {
            continue;
          }
        }

        const distance = (
          belt.speed *
          cargo.speedFactor *
          cargo.collisionFactor *
          tide.movementFactor *
          deltaSeconds
        ) / beltWidth;
        const nextPosition = cargo.position + direction * distance;
        if (
          levels[state.selectedLevel].splitLayout &&
          belt.id === "A" &&
          direction > 0 &&
          nextPosition >= 1
        ) {
          if (!transferCargoToSplitBranch(belt, cargo)) {
            cargo.position = 0.99;
            cargo.waitingForSplit = true;
          }
          continue;
        }
        if (
          levels[state.selectedLevel].splitLayout &&
          (belt.id === "B" || belt.id === "C") &&
          direction < 0 &&
          nextPosition < 0
        ) {
          if (!transferCargoToFeedTrunk(belt, cargo)) {
            cargo.position = 0.01;
            cargo.waitingForTrunk = true;
          }
          continue;
        }
        cargo.position = (nextPosition + 1) % 1;
        applyCargoShadowEffect(belt, cargo, beltHeight);
      }
    }

    calculateCollisionBraking(belt, beltWidth, beltHeight);
    updateBeltEffectReadout(belt);
  }
}

function transferCargoToSplitBranch(sourceBelt, cargo) {
  const branches = getActiveBelts().filter((belt) => belt.id === "B" || belt.id === "C");
  if (branches.length !== 2) {
    throw new Error("The split-current level requires two branch conveyors.");
  }
  const target = branches.reduce((leastLoaded, branch) =>
    branch.cargo.length < leastLoaded.cargo.length ? branch : leastLoaded,
  );
  const insertionPosition = getSafeLaneInsertionPosition(target, 0.01, 1);
  if (insertionPosition === null) {
    return false;
  }
  sourceBelt.cargo.splice(sourceBelt.cargo.indexOf(cargo), 1);
  cargo.position = insertionPosition;
  cargo.waitingForSplit = false;
  target.cargo.push(cargo);
  return true;
}

function transferCargoToFeedTrunk(sourceBelt, cargo) {
  const trunk = getActiveBelts().find((belt) => belt.id === "A");
  if (!trunk) {
    throw new Error("The split-current level is missing its feed trunk.");
  }
  const insertionPosition = getSafeLaneInsertionPosition(trunk, 0.99, -1);
  if (insertionPosition === null) {
    return false;
  }
  sourceBelt.cargo.splice(sourceBelt.cargo.indexOf(cargo), 1);
  cargo.position = insertionPosition;
  cargo.waitingForTrunk = false;
  trunk.cargo.push(cargo);
  return true;
}

function getSafeLaneInsertionPosition(belt, preferredPosition, direction) {
  const beltWidth = sceneWidth * belt.width;
  const objectWidth = Math.max(12, Math.min(18, getConveyorHeight(belt, sceneWidth) * 0.48));
  const minimumSeparation = (objectWidth + 5) / beltWidth;
  const attempts = Math.ceil(1 / minimumSeparation);

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = (preferredPosition + direction * attempt * minimumSeparation + 1) % 1;
    const isClear = belt.cargo.every((cargo) => {
      const linearDistance = Math.abs(candidate - cargo.position);
      const circularDistance = Math.min(linearDistance, 1 - linearDistance);
      return circularDistance >= minimumSeparation;
    });
    if (isClear) {
      return candidate;
    }
  }

  return null;
}

function applyCargoShadowEffect(belt, cargo, beltHeight) {
  const x = sceneWidth * (belt.x + cargo.position * belt.width);
  const y = sceneHeight * belt.y + beltHeight * 0.28;
  const influence = getShadowInfluence(x, y, sceneWidth, sceneHeight);
  cargo.zone = influence.zone;
  cargo.speedFactor = influence.speedFactor;
}

function calculateCollisionBraking(belt, beltWidth, beltHeight) {
  belt.collisionWarning = false;
  belt.collisionDanger = false;
  belt.collisionBraking = false;
  belt.collisionStopped = false;
  belt.trackBrakeFactor = 1;
  for (const cargo of belt.cargo) {
    cargo.collisionFactor = 1;
  }
  if (belt.cargo.length < 2) {
    belt.contactActive = false;
    return;
  }

  let contactDetected = false;
  const direction = belt.direction === "right" ? 1 : -1;
  const orderedCargo = [...belt.cargo].sort((first, second) =>
    direction * (first.position - second.position),
  );
  const objectWidth = Math.max(12, Math.min(18, beltHeight * 0.48));
  const splitLayout = levels[state.selectedLevel].splitLayout;
  const safeDistance = objectWidth + (splitLayout ? 9 : 5);
  const warningDistance = Math.max(
    safeDistance + (splitLayout ? 32 : 18),
    beltWidth * (splitLayout ? 0.34 : 0.24),
  );

  for (let index = 0; index < orderedCargo.length; index += 1) {
    const follower = orderedCargo[index];
    const leader = orderedCargo[(index + 1) % orderedCargo.length];
    const gapFraction = direction > 0
      ? (leader.position - follower.position + 1) % 1
      : (follower.position - leader.position + 1) % 1;
    const gap = gapFraction * beltWidth;

    if (gap <= objectWidth) {
      belt.collisionOccurred = true;
      contactDetected = true;
    }

    if (gap > warningDistance) {
      continue;
    }

    const danger = gap <= safeDistance + 1;
    const followerSpeed = belt.speed * follower.speedFactor * tide.movementFactor;
    const leaderSpeed = belt.speed * leader.speedFactor * tide.movementFactor;
    const closing = followerSpeed > leaderSpeed;
    if (!closing && !danger) {
      continue;
    }

    belt.collisionWarning = true;
    if (danger) {
      belt.collisionDanger = true;
      belt.collisionStopped = true;
      follower.collisionFactor = 0;
      belt.trackBrakeFactor = 0;
      belt.collisionBraking = true;
      continue;
    }
    if (!closing) {
      continue;
    }

    const brakeFactor = Math.max(
      0,
      Math.min(1, (gap - safeDistance) / (warningDistance - safeDistance)),
    );
    follower.collisionFactor = Math.min(follower.collisionFactor, brakeFactor);
    belt.trackBrakeFactor = Math.min(belt.trackBrakeFactor, brakeFactor);
    belt.collisionBraking = belt.collisionBraking || brakeFactor < 1;
  }

  if (contactDetected && !belt.contactActive) {
    belt.collisionIncidentCount += 1;
    belt.collisionFlashSeconds = 0.72;
    if (scoreState.active) {
      scoreState.collisionCount += 1;
      playSound("collision");
      updateGameHud();
    }
  }
  belt.contactActive = contactDetected;
}

function getShadowCenterX(timeSeconds = elapsed) {
  const sweepPosition = (Math.sin((timeSeconds / state.shadowPeriodSeconds) * Math.PI * 2) + 1) / 2;
  return SHADOW_ZONES.centerX + SHADOW_SWEEP.amplitude * (sweepPosition * 2 - 1);
}

function getShadowInfluence(x, y, width, height, timeSeconds = elapsed) {
  const centerX = width * getShadowCenterX(timeSeconds);
  const centerY = height * SHADOW_ZONES.centerY;
  const umbra = SHADOW_ZONES.umbra;
  const penumbra = SHADOW_ZONES.penumbra;
  const umbraDistance = Math.hypot(
    (x - centerX) / (width * umbra.radiusX),
    (y - centerY) / (height * umbra.radiusY),
  );

  if (umbraDistance <= 1) {
    return { zone: "umbra", speedFactor: umbra.speedFactor };
  }

  const penumbraDistance = Math.hypot(
    (x - centerX) / (width * penumbra.radiusX),
    (y - centerY) / (height * penumbra.radiusY),
  );
  if (penumbraDistance <= 1) {
    return { zone: "penumbra", speedFactor: penumbra.speedFactor };
  }

  return { zone: "clear", speedFactor: 1 };
}

function updateBeltEffectReadout(belt) {
  const readout = document.querySelector(`[data-zone-effect="${belt.id}"]`);
  const indicator = document.querySelector(`[data-zone-indicator="${belt.id}"]`);
  if (!readout || !indicator) {
    throw new Error(`Shadow effect readout for conveyor ${belt.id} is missing.`);
  }

  const zones = [...new Set(belt.cargo.map((cargo) => cargo.zone))];
  const effectiveSpeeds = belt.cargo.map((cargo) =>
    Math.round(
      belt.speed *
      cargo.speedFactor *
      cargo.collisionFactor *
      tide.movementFactor,
    ),
  );
  const minimum = Math.min(...effectiveSpeeds);
  const maximum = Math.max(...effectiveSpeeds);
  let stateName = "clear";
  let text = `CLEAR · ${minimum} PX/S`;

  if (zones.includes("umbra") && zones.includes("penumbra")) {
    stateName = "mixed";
    text = `MIXED · ${minimum}–${maximum} PX/S`;
  } else if (zones.includes("umbra")) {
    stateName = zones.length > 1 ? "mixed" : "umbra";
    text = zones.length > 1
      ? `MIXED · ${minimum}–${maximum} PX/S`
      : `UMBRA · ${minimum} PX/S`;
  } else if (zones.includes("penumbra")) {
    stateName = zones.length > 1 ? "mixed" : "penumbra";
    text = zones.length > 1
      ? `MIXED · ${minimum}–${maximum} PX/S`
      : `PENUMBRA · ${minimum} PX/S`;
  }

  if (!belt.cargo.length) {
    stateName = "clear";
    text = "NO CARGO";
  }
  if (levels[state.selectedLevel].splitLayout) {
    text = `${belt.cargo.length} LOAD · ${text}`;
  }
  indicator.className = `zone-effect-indicator is-${stateName}`;
  if (readout.textContent !== text) {
    readout.textContent = text;
  }
  updateCollisionWarning(belt);
}

function updateCollisionWarning(belt) {
  const warning = document.querySelector(`[data-collision-warning="${belt.id}"]`);
  if (!warning) {
    throw new Error(`Collision warning for conveyor ${belt.id} is missing.`);
  }

  if (belt.collisionWarning) {
    if (!belt.warningEpisodeActive) {
      belt.warningEpisodeActive = true;
      belt.warningHadContact =
        belt.collisionIncidentCount > belt.lastWarningCollisionCount;
      belt.warningSoundPlayed = false;
    }
    if (scoreState.active && !belt.warningSoundPlayed) {
      playSound("warning");
      belt.warningSoundPlayed = true;
    }
    if (belt.collisionIncidentCount > belt.lastWarningCollisionCount) {
      belt.warningHadContact = true;
    }
  } else if (belt.warningEpisodeActive) {
    if (!belt.warningHadContact && scoreState.active) {
      awardScore(SAFE_BRAKE_POINTS);
    }
    belt.warningEpisodeActive = false;
    belt.warningHadContact = false;
    belt.warningSoundPlayed = false;
    belt.lastWarningCollisionCount = belt.collisionIncidentCount;
  }

  warning.hidden = !belt.collisionWarning;
  warning.classList.toggle("is-danger", belt.collisionDanger);
  const message = belt.collisionDanger
    ? belt.collisionStopped
      ? "GAP CRITICAL · CARGO STOPPED"
      : "GAP CRITICAL · CAUTION"
    : belt.collisionBraking
      ? "CARGO CLOSE · AUTO-BRAKING"
      : "CARGO GAP LOW · CAUTION";
  if (warning.textContent !== message) {
    warning.textContent = message;
  }
}

function drawBackground(ctx, width, height) {
  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#111b29");
  background.addColorStop(0.55, "#111a24");
  background.addColorStop(1, "#0b1118");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.5, height * 0.42, 0, width * 0.5, height * 0.42, width * 0.64);
  glow.addColorStop(0, "rgba(54, 105, 113, 0.28)");
  glow.addColorStop(1, "rgba(20, 33, 45, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const nebula = ctx.createRadialGradient(width * 0.78, height * 0.31, 0, width * 0.78, height * 0.31, width * 0.3);
  nebula.addColorStop(0, "rgba(132, 103, 91, 0.13)");
  nebula.addColorStop(1, "rgba(132, 103, 91, 0)");
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, width, height);
}

function drawStars(ctx, width, height, time) {
  for (const star of stars) {
    const twinkle = 0.65 + Math.sin(time * 1.4 + star.phase) * 0.25;
    ctx.beginPath();
    ctx.fillStyle = `rgba(208, 235, 231, ${twinkle})`;
    ctx.shadowColor = "rgba(173, 235, 226, 0.7)";
    ctx.shadowBlur = star.size * 5;
    ctx.arc(width * star.x, height * star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawDome(ctx, width, height) {
  const centerX = width * 0.5;
  const top = height * 0.105;
  const horizon = height * 0.745;
  const side = width * 0.035;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(side, horizon);
  ctx.quadraticCurveTo(width * 0.11, top + height * 0.03, centerX, top);
  ctx.quadraticCurveTo(width * 0.89, top + height * 0.03, width - side, horizon);
  ctx.strokeStyle = "rgba(135, 184, 190, 0.3)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(side, horizon);
  ctx.quadraticCurveTo(width * 0.5, height * 0.64, width - side, horizon);
  ctx.lineTo(width - side, height);
  ctx.lineTo(side, height);
  ctx.closePath();
  const floor = ctx.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, "rgba(50, 82, 88, 0.13)");
  floor.addColorStop(1, "rgba(6, 11, 16, 0.6)");
  ctx.fillStyle = floor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(side, horizon);
  ctx.quadraticCurveTo(width * 0.5, height * 0.64, width - side, horizon);
  ctx.strokeStyle = "rgba(136, 196, 190, 0.32)";
  ctx.shadowColor = "rgba(113, 206, 194, 0.3)";
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (const fraction of [-0.88, -0.62, -0.34, 0, 0.34, 0.62, 0.88]) {
    const endX = centerX + width * fraction * 0.48;
    ctx.beginPath();
    ctx.moveTo(centerX, top + 2);
    ctx.quadraticCurveTo(centerX + width * fraction * 0.15, height * 0.2, endX, horizon);
    ctx.strokeStyle = "rgba(135, 184, 190, 0.13)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(width * 0.12, height * 0.66);
  ctx.quadraticCurveTo(centerX, height * 0.54, width * 0.88, height * 0.66);
  ctx.strokeStyle = "rgba(135, 184, 190, 0.1)";
  ctx.stroke();
  ctx.restore();
}

function drawComplexDomeDetails(ctx, width, height) {
  const centerX = width * 0.5;
  const centerY = height * 0.44;
  ctx.save();
  ctx.strokeStyle = "rgba(132, 198, 197, 0.16)";
  ctx.lineWidth = 1;
  for (const scale of [0.2, 0.34, 0.48]) {
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, width * scale, height * scale * 0.7, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = "rgba(231, 180, 107, 0.23)";
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, width * 0.42, height * 0.28, -0.08, Math.PI * 1.12, Math.PI * 1.9);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const fraction of [-0.74, -0.48, 0.48, 0.74]) {
    const endX = centerX + width * fraction * 0.48;
    ctx.beginPath();
    ctx.moveTo(centerX, height * 0.11);
    ctx.quadraticCurveTo(centerX + width * fraction * 0.2, height * 0.28, endX, height * 0.72);
    ctx.strokeStyle = "rgba(187, 154, 232, 0.16)";
    ctx.stroke();
  }
  ctx.restore();
}

function drawCelestialBodies(ctx, width, height) {
  const planetX = width * 0.84;
  const planetY = height * 0.3;
  const planetRadius = Math.max(6, Math.min(width, height) * 0.027);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(planetX, planetY, planetRadius * 1.9, planetRadius * 0.58, -0.32, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(201, 185, 143, 0.48)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const planet = ctx.createRadialGradient(
    planetX - planetRadius * 0.35,
    planetY - planetRadius * 0.42,
    0,
    planetX,
    planetY,
    planetRadius,
  );
  planet.addColorStop(0, "#b9a987");
  planet.addColorStop(0.55, "#596d73");
  planet.addColorStop(1, "#1a2932");
  ctx.beginPath();
  ctx.arc(planetX, planetY, planetRadius, 0, Math.PI * 2);
  ctx.fillStyle = planet;
  ctx.fill();
  ctx.strokeStyle = "rgba(204, 219, 205, 0.52)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(width * 0.17, height * 0.48, 2, 0, Math.PI * 2);
  ctx.fillStyle = "#e7b46b";
  ctx.shadowColor = "#e7b46b";
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.restore();
}

function drawEclipseInstrument(ctx, width, height, time) {
  const centerX = width * 0.5;
  const centerY = height * 0.465;
  const radius = Math.min(width * 0.27, height * 0.235, 132);

  const glow = ctx.createRadialGradient(centerX, centerY, radius * 0.08, centerX, centerY, radius * 1.08);
  glow.addColorStop(0, "rgba(220, 164, 100, 0.2)");
  glow.addColorStop(0.43, "rgba(89, 190, 176, 0.1)");
  glow.addColorStop(1, "rgba(45, 106, 116, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(centerX - radius * 1.1, centerY - radius * 1.1, radius * 2.2, radius * 2.2);

  drawOrbit(ctx, centerX, centerY, radius * 0.97, radius * 0.46, -0.34, "rgba(118, 228, 212, 0.27)");
  drawOrbit(ctx, centerX, centerY, radius * 0.79, radius * 0.49, 0.92 + time * 0.035, "rgba(231, 180, 107, 0.34)");
  drawOrbit(ctx, centerX, centerY, radius * 0.7, radius * 0.57, -0.82, "rgba(118, 228, 212, 0.42)");

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.43, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(231, 180, 107, 0.42)";
  ctx.lineWidth = 1;
  ctx.shadowColor = "rgba(231, 180, 107, 0.35)";
  ctx.shadowBlur = 13;
  ctx.stroke();
  ctx.shadowBlur = 0;

  const corona = ctx.createRadialGradient(centerX, centerY, radius * 0.24, centerX, centerY, radius * 0.43);
  corona.addColorStop(0, "rgba(8, 14, 21, 0)");
  corona.addColorStop(0.72, "rgba(13, 20, 26, 0.1)");
  corona.addColorStop(0.91, "rgba(239, 190, 121, 0.28)");
  corona.addColorStop(1, "rgba(97, 204, 189, 0.04)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.43, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(centerX - radius * 0.12, centerY - radius * 0.15, 0, centerX, centerY, radius * 0.34);
  disc.addColorStop(0, "#202b32");
  disc.addColorStop(0.72, "#111921");
  disc.addColorStop(1, "#080d13");
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = disc;
  ctx.fill();
  ctx.strokeStyle = "rgba(205, 190, 157, 0.68)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(centerX - radius * 0.75, centerY);
  ctx.lineTo(centerX + radius * 0.75, centerY);
  ctx.moveTo(centerX, centerY - radius * 0.75);
  ctx.lineTo(centerX, centerY + radius * 0.75);
  ctx.strokeStyle = "rgba(118, 228, 212, 0.17)";
  ctx.stroke();

  drawOrbitNode(ctx, centerX, centerY, radius * 0.97, radius * 0.46, -0.34, time, "#76e4d4");
  drawOrbitNode(ctx, centerX, centerY, radius * 0.79, radius * 0.49, 0.92 + time * 0.035, time, "#e7b46b");
}

function drawOrbit(ctx, centerX, centerY, radiusX, radiusY, rotation, color) {
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, rotation, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawOrbitNode(ctx, centerX, centerY, radiusX, radiusY, rotation, time, color) {
  const angle = time * 0.14 + rotation;
  const x = centerX + Math.cos(angle) * radiusX;
  const y = centerY + Math.sin(angle) * radiusY;
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 9;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawObservatoryFloor(ctx, width, height) {
  const horizon = height * 0.745;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width * 0.2, horizon);
  ctx.lineTo(width * 0.8, horizon);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.clip();

  ctx.strokeStyle = "rgba(119, 164, 166, 0.16)";
  ctx.lineWidth = 1;
  for (let index = -5; index <= 5; index += 1) {
    ctx.beginPath();
    ctx.moveTo(width * (0.5 + index * 0.045), horizon);
    ctx.lineTo(width * (0.5 + index * 0.22), height);
    ctx.stroke();
  }

  for (let index = 1; index <= 5; index += 1) {
    const y = horizon + (height - horizon) * (index / 6);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSolarPenumbra(ctx, width, height, time, normalizedCenterX) {
  const centerX = width * normalizedCenterX;
  const sourceY = height * 0.56;
  const horizon = height * 0.745;
  const zoneY = height * SHADOW_ZONES.centerY;
  const sourceWidth = Math.min(width * 0.09, height * 0.09);
  const zoneWidth = width * SHADOW_ZONES.penumbra.radiusX;
  const zoneHeight = height * SHADOW_ZONES.penumbra.radiusY;
  const umbraWidth = width * SHADOW_ZONES.umbra.radiusX;
  const umbraHeight = height * SHADOW_ZONES.umbra.radiusY;
  const pulse = 0.88 + Math.sin(time * 0.55) * 0.06;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width * 0.2, horizon);
  ctx.lineTo(width * 0.8, horizon);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.clip();

  const penumbra = ctx.createLinearGradient(0, sourceY, 0, height);
  penumbra.addColorStop(0, "rgba(118, 228, 212, 0.015)");
  penumbra.addColorStop(0.58, `rgba(118, 228, 212, ${0.035 * pulse})`);
  penumbra.addColorStop(1, `rgba(118, 228, 212, ${0.14 * pulse})`);
  ctx.beginPath();
  ctx.moveTo(centerX - sourceWidth, sourceY);
  ctx.lineTo(centerX + sourceWidth, sourceY);
  ctx.lineTo(centerX + zoneWidth, height);
  ctx.lineTo(centerX - zoneWidth, height);
  ctx.closePath();
  ctx.fillStyle = penumbra;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(centerX, zoneY, zoneWidth, zoneHeight, 0, 0, Math.PI * 2);
  ctx.clip();
  const shimmerX = centerX + Math.sin(time * 0.62) * zoneWidth * 0.72;
  const shimmer = ctx.createLinearGradient(shimmerX - 10, 0, shimmerX + 10, 0);
  shimmer.addColorStop(0, "rgba(118, 228, 212, 0)");
  shimmer.addColorStop(0.5, `rgba(162, 248, 229, ${0.13 * pulse})`);
  shimmer.addColorStop(1, "rgba(118, 228, 212, 0)");
  ctx.fillStyle = shimmer;
  ctx.fillRect(shimmerX - 10, zoneY - zoneHeight, 20, zoneHeight * 2);
  ctx.restore();

  const umbra = ctx.createLinearGradient(0, sourceY, 0, height);
  umbra.addColorStop(0, "rgba(8, 14, 20, 0.02)");
  umbra.addColorStop(1, "rgba(8, 15, 23, 0.78)");
  ctx.beginPath();
  ctx.moveTo(centerX - sourceWidth * 0.38, sourceY);
  ctx.lineTo(centerX + sourceWidth * 0.38, sourceY);
  ctx.lineTo(centerX + umbraWidth, height);
  ctx.lineTo(centerX - umbraWidth, height);
  ctx.closePath();
  ctx.fillStyle = umbra;
  ctx.fill();

  const penumbraGlow = ctx.createRadialGradient(centerX, zoneY, 0, centerX, zoneY, zoneWidth);
  penumbraGlow.addColorStop(0, "rgba(118, 228, 212, 0.14)");
  penumbraGlow.addColorStop(0.55, "rgba(118, 228, 212, 0.15)");
  penumbraGlow.addColorStop(1, "rgba(118, 228, 212, 0)");
  ctx.beginPath();
  ctx.ellipse(centerX, zoneY, zoneWidth, zoneHeight, 0, 0, Math.PI * 2);
  ctx.fillStyle = penumbraGlow;
  ctx.fill();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = "rgba(140, 223, 208, 0.74)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);

  const umbraGlow = ctx.createRadialGradient(centerX, zoneY, 0, centerX, zoneY, umbraWidth);
  umbraGlow.addColorStop(0, "rgba(30, 20, 46, 0.78)");
  umbraGlow.addColorStop(0.78, "rgba(51, 37, 73, 0.55)");
  umbraGlow.addColorStop(1, "rgba(187, 154, 232, 0)");
  ctx.beginPath();
  ctx.ellipse(centerX, zoneY, umbraWidth, umbraHeight, 0, 0, Math.PI * 2);
  ctx.fillStyle = umbraGlow;
  ctx.fill();
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = "rgba(187, 154, 232, 0.72)";
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "rgba(172, 232, 220, 0.84)";
  ctx.font = "7px Consolas, monospace";
  ctx.textAlign = "left";
  ctx.fillText("PENUMBRA · 70%", centerX - zoneWidth * 0.92, zoneY - 2);
  ctx.fillStyle = "rgba(226, 205, 255, 0.95)";
  ctx.textAlign = "center";
  ctx.fillText("UMBRA · 35%", centerX, zoneY + 3);
  ctx.restore();
}

function drawLaneMarkings(ctx, width, height) {
  if (levels[state.selectedLevel].splitLayout) {
    return;
  }

  const horizon = height * 0.745;
  const nearFloor = height * 0.98;
  const lanes = [
    { nearLeft: 0.015, nearRight: 0.43, farLeft: 0.25, farRight: 0.41, label: "A" },
    { nearLeft: 0.57, nearRight: 0.985, farLeft: 0.59, farRight: 0.75, label: "B" },
  ];

  ctx.save();
  ctx.lineWidth = 1;
  for (const lane of lanes) {
    const edge = ctx.createLinearGradient(0, horizon, 0, nearFloor);
    edge.addColorStop(0, "rgba(118, 228, 212, 0.12)");
    edge.addColorStop(0.45, "rgba(118, 228, 212, 0.35)");
    edge.addColorStop(1, "rgba(118, 228, 212, 0.08)");
    ctx.strokeStyle = edge;
    ctx.beginPath();
    ctx.moveTo(width * lane.farLeft, horizon);
    ctx.lineTo(width * lane.nearLeft, nearFloor);
    ctx.moveTo(width * lane.farRight, horizon);
    ctx.lineTo(width * lane.nearRight, nearFloor);
    ctx.stroke();

    ctx.fillStyle = "rgba(176, 211, 205, 0.72)";
    ctx.font = "8px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`LANE ${lane.label}`, width * ((lane.nearLeft + lane.nearRight) / 2), height * 0.91);
  }
  ctx.restore();
}

function drawSplitRoutes(ctx, width, height) {
  const junctionX = width * 0.5;
  const junctionY = height * 0.845;
  const branchX = width * 0.54;
  const branchTopY = height * 0.79;
  const branchBottomY = height * 0.937;

  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(118, 228, 212, 0.42)";
  ctx.beginPath();
  ctx.moveTo(width * 0.46, height * 0.85);
  ctx.quadraticCurveTo(width * 0.485, junctionY, junctionX, junctionY);
  ctx.stroke();

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(231, 180, 107, 0.68)";
  ctx.beginPath();
  ctx.moveTo(junctionX, junctionY);
  ctx.quadraticCurveTo(width * 0.522, height * 0.83, branchX, branchTopY);
  ctx.stroke();
  ctx.strokeStyle = "rgba(197, 155, 239, 0.72)";
  ctx.beginPath();
  ctx.moveTo(junctionX, junctionY);
  ctx.quadraticCurveTo(width * 0.522, height * 0.89, branchX, branchBottomY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(junctionX, junctionY, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#182a30";
  ctx.fill();
  ctx.strokeStyle = "#d5c18e";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = "7px Consolas, monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(210, 224, 214, 0.82)";
  ctx.fillText("SPLIT JUNCTION", junctionX, junctionY - 10);
  ctx.restore();
}

function getConveyorHeight(belt, sceneWidth) {
  const width = sceneWidth * belt.width;
  return Math.max(28, Math.min(42, width * 0.13));
}

function drawConveyor(ctx, belt, sceneWidth, sceneHeight, time, ambientTime = time) {
  const x = sceneWidth * belt.x;
  const y = sceneHeight * belt.y;
  const width = sceneWidth * belt.width;
  const height = getConveyorHeight(belt, sceneWidth);
  const radius = 4;
  const direction = belt.direction === "right" ? 1 : -1;

  ctx.save();
  roundedRect(ctx, x, y, width, height, radius);
  const beltGradient = ctx.createLinearGradient(0, y, 0, y + height);
  beltGradient.addColorStop(0, "#34444a");
  beltGradient.addColorStop(0.24, "#1c282e");
  beltGradient.addColorStop(0.78, "#10171d");
  beltGradient.addColorStop(1, "#26363c");
  ctx.fillStyle = beltGradient;
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = "rgba(139, 173, 174, 0.42)";
  ctx.fillRect(x, y + 4, width, 2);
  ctx.fillStyle = "rgba(5, 10, 14, 0.78)";
  ctx.fillRect(x, y + height - 5, width, 2);

  for (let sampleX = x; sampleX < x + width; sampleX += 6) {
    const influence = getShadowInfluence(sampleX, y + height * 0.28, sceneWidth, sceneHeight);
    if (influence.zone === "umbra") {
      ctx.fillStyle = "rgba(157, 121, 201, 0.3)";
      ctx.fillRect(sampleX, y + 2, Math.min(6, x + width - sampleX), height - 4);
    } else if (influence.zone === "penumbra") {
      ctx.fillStyle = "rgba(91, 196, 184, 0.2)";
      ctx.fillRect(sampleX, y + 2, Math.min(6, x + width - sampleX), height - 4);
    }
  }

  const spacing = 15;
  ctx.strokeStyle = "rgba(157, 181, 179, 0.52)";
  ctx.lineWidth = 2;
  for (let stripe = -spacing; stripe < width + spacing; stripe += spacing) {
    const baseX = x + stripe;
    const sampleX = Math.max(x, Math.min(x + width, baseX + spacing / 2));
    const influence = getShadowInfluence(sampleX, y + height * 0.28, sceneWidth, sceneHeight);
    const offset = (
      time *
      belt.speed *
      influence.speedFactor *
      belt.trackBrakeFactor *
      tide.movementFactor *
      direction
    ) % spacing;
    const stripeX = baseX + offset;
    ctx.beginPath();
    ctx.moveTo(stripeX, y + 10);
    ctx.lineTo(stripeX - 5, y + height - 9);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "#52656a";
  ctx.lineWidth = 1;
  roundedRect(ctx, x, y, width, height, radius);
  ctx.stroke();

  const collisionGlow = belt.contactActive
    ? 1
    : belt.collisionFlashSeconds / 0.72;
  if (collisionGlow > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, collisionGlow);
    ctx.shadowColor = "#ff6878";
    ctx.shadowBlur = 14 * collisionGlow;
    ctx.strokeStyle = "#ff8792";
    ctx.lineWidth = 2 + collisionGlow;
    roundedRect(ctx, x, y, width, height, radius);
    ctx.stroke();
    ctx.restore();
  }

  for (const rollerX of [x + 2, x + width - 2]) {
    ctx.beginPath();
    ctx.arc(rollerX, y + height / 2, height * 0.29, 0, Math.PI * 2);
    ctx.fillStyle = "#121b20";
    ctx.fill();
    ctx.strokeStyle = "#718286";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rollerX, y + height / 2, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#8abeb8";
    ctx.fill();
  }

  for (const cargo of belt.cargo) {
    const cargoX = x + cargo.position * width;
    drawCargo(
      ctx,
      cargoX,
      y + height * 0.28,
      height,
      cargo.kind,
      cargo.color,
      cargo.zone,
      ambientTime,
    );
  }

  ctx.fillStyle = "#91a4a7";
  ctx.font = "6px Consolas, monospace";
  ctx.textAlign = "left";
  ctx.fillText(`RAIL ${belt.id}`, x + 3, y - 6);
  ctx.textAlign = "right";
  const arrow = belt.direction === "right" ? "→" : "←";
  ctx.fillText(`${belt.speed} px/s ${arrow}`, x + width - 3, y - 6);
}

function drawCargo(ctx, x, y, beltHeight, kind, color, zone, time = 0) {
  const itemWidth = Math.max(12, Math.min(18, beltHeight * 0.48));
  const itemHeight = Math.max(10, Math.min(15, beltHeight * 0.42));
  const baseY = y + itemHeight * 0.62;

  ctx.save();
  ctx.translate(0, Math.sin(time * 2.1 + x * 0.017) * 1.1);
  ctx.beginPath();
  ctx.ellipse(x, baseY + 2, itemWidth * 0.62, 2.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fill();
  const zoneColor = zone === "umbra" ? "#bb9ae8" : zone === "penumbra" ? "#76e4d4" : color;
  ctx.shadowColor = zoneColor;
  ctx.shadowBlur = 7;

  if (kind === "crystal") {
    const crystal = ctx.createLinearGradient(x - itemWidth / 2, y, x + itemWidth / 2, y + itemHeight);
    crystal.addColorStop(0, "#f3d9a8");
    crystal.addColorStop(0.48, color);
    crystal.addColorStop(1, "#765d70");
    ctx.beginPath();
    ctx.moveTo(x, y - itemHeight * 0.55);
    ctx.lineTo(x + itemWidth * 0.48, y);
    ctx.lineTo(x + itemWidth * 0.3, y + itemHeight * 0.7);
    ctx.lineTo(x, y + itemHeight);
    ctx.lineTo(x - itemWidth * 0.3, y + itemHeight * 0.7);
    ctx.lineTo(x - itemWidth * 0.48, y);
    ctx.closePath();
    ctx.fillStyle = crystal;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 242, 213, 0.75)";
    ctx.stroke();
  } else if (kind === "orb") {
    const orbY = y + itemHeight * 0.08;
    const orb = ctx.createRadialGradient(
      x - itemWidth * 0.15,
      orbY - itemHeight * 0.15,
      1,
      x,
      orbY,
      itemWidth * 0.52,
    );
    orb.addColorStop(0, "#f5eaff");
    orb.addColorStop(0.35, color);
    orb.addColorStop(1, "#372b50");
    ctx.beginPath();
    ctx.arc(x, orbY, itemWidth * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = orb;
    ctx.fill();
    ctx.strokeStyle = "rgba(235, 219, 255, 0.85)";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, orbY, itemWidth * 0.65, itemHeight * 0.22, -0.3, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    roundedRect(ctx, x - itemWidth / 2, y - itemHeight * 0.45, itemWidth, itemHeight, 2);
    const body = ctx.createLinearGradient(x, y - itemHeight / 2, x, y + itemHeight);
    body.addColorStop(0, "#566973");
    body.addColorStop(0.48, "#1a2730");
    body.addColorStop(1, "#0b1117");
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(x - itemWidth * 0.32, y - 1, itemWidth * 0.64, 2);
    if (kind === "crate") {
      ctx.strokeStyle = "rgba(214, 231, 236, 0.7)";
      ctx.beginPath();
      ctx.moveTo(x - itemWidth * 0.32, y - itemHeight * 0.2);
      ctx.lineTo(x + itemWidth * 0.32, y + itemHeight * 0.34);
      ctx.moveTo(x + itemWidth * 0.32, y - itemHeight * 0.2);
      ctx.lineTo(x - itemWidth * 0.32, y + itemHeight * 0.34);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(x, y - itemHeight * 0.38, itemWidth * 0.32, 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#b9c9c8";
      ctx.fill();
      ctx.fillStyle = "rgba(235, 255, 250, 0.55)";
      ctx.fillRect(x - itemWidth * 0.22, y - itemHeight * 0.25, 2, itemHeight * 0.48);
    }
  }
  if (zone !== "clear") {
    ctx.beginPath();
    ctx.arc(x + itemWidth * 0.5, y - itemHeight * 0.25, 2, 0, Math.PI * 2);
    ctx.fillStyle = zoneColor;
    ctx.shadowColor = zoneColor;
    ctx.shadowBlur = 6;
    ctx.fill();
  }
  ctx.restore();
}

function drawControlStation(ctx, x, y, width, height, label, accent) {
  const padding = Math.max(5, width * 0.07);
  const radius = Math.max(3, width * 0.035);

  ctx.save();
  roundedRect(ctx, x, y, width, height, radius);
  const housing = ctx.createLinearGradient(x, y, x + width, y + height);
  housing.addColorStop(0, "#29363d");
  housing.addColorStop(0.45, "#121c23");
  housing.addColorStop(1, "#202d33");
  ctx.fillStyle = housing;
  ctx.fill();
  ctx.strokeStyle = "rgba(160, 190, 188, 0.58)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = "bold 7px Consolas, monospace";
  ctx.textAlign = "left";
  ctx.fillText(label, x + padding, y + height * 0.2);

  const screenX = x + padding;
  const screenY = y + height * 0.31;
  const screenWidth = width * 0.43;
  const screenHeight = height * 0.34;
  ctx.fillStyle = "rgba(6, 14, 20, 0.9)";
  ctx.fillRect(screenX, screenY, screenWidth, screenHeight);
  ctx.strokeStyle = `${accent}88`;
  ctx.strokeRect(screenX, screenY, screenWidth, screenHeight);
  ctx.fillStyle = `${accent}bb`;
  ctx.fillRect(screenX + 3, screenY + 3, Math.max(3, screenWidth * 0.2), 2);
  ctx.fillRect(screenX + 3, screenY + screenHeight - 5, screenWidth * 0.68, 1);

  ctx.beginPath();
  ctx.arc(x + width * 0.73, y + height * 0.5, Math.min(width, height) * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = "#0b1218";
  ctx.fill();
  ctx.strokeStyle = `${accent}aa`;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + width * 0.73, y + height * 0.5);
  ctx.lineTo(x + width * 0.78, y + height * 0.4);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 5;
  ctx.beginPath();
  ctx.arc(x + width - padding, y + height * 0.19, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawPlatform(ctx, width, height) {
  const centerX = width * 0.5;
  const y = height * 0.79;
  const platformWidth = width * 0.28;
  const platformHeight = 7;

  ctx.save();
  roundedRect(ctx, centerX - platformWidth / 2, y, platformWidth, platformHeight, 3);
  const platform = ctx.createLinearGradient(0, y, 0, y + platformHeight);
  platform.addColorStop(0, "#526368");
  platform.addColorStop(1, "#152126");
  ctx.fillStyle = platform;
  ctx.fill();
  ctx.strokeStyle = "rgba(170, 197, 194, 0.55)";
  ctx.stroke();

  for (let index = 0; index < 5; index += 1) {
    const lightX = centerX - platformWidth * 0.4 + (platformWidth * 0.8 * index) / 4;
    ctx.beginPath();
    ctx.arc(lightX, y + platformHeight / 2, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#76e4d4";
    ctx.shadowColor = "#76e4d4";
    ctx.shadowBlur = 6;
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawSceneLabels(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = "rgba(161, 189, 190, 0.8)";
  ctx.font = "9px Consolas, monospace";
  ctx.textAlign = "left";
  ctx.fillText("HELIOCENTRIC", width * 0.1, height * 0.31);
  ctx.fillText("ALIGNMENT ARRAY", width * 0.1, height * 0.31 + 13);
  ctx.strokeStyle = "rgba(118, 228, 212, 0.65)";
  ctx.beginPath();
  ctx.moveTo(width * 0.1, height * 0.31 + 19);
  ctx.lineTo(width * 0.1 + 26, height * 0.31 + 19);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#b5c3c4";
  ctx.font = "10px Consolas, monospace";
  ctx.fillText("LUNAR BODY IX", width * 0.5, height * 0.68);
  ctx.fillStyle = "#71818a";
  ctx.font = "8px Consolas, monospace";
  ctx.fillText("UMBRA IN TRANSIT", width * 0.5, height * 0.68 + 14);
  ctx.restore();
}

function roundedRect(ctx, x, y, width, height, radius) {
  const corner = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + corner, y);
  ctx.lineTo(x + width - corner, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + corner);
  ctx.lineTo(x + width, y + height - corner);
  ctx.quadraticCurveTo(x + width, y + height, x + width - corner, y + height);
  ctx.lineTo(x + corner, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - corner);
  ctx.lineTo(x, y + corner);
  ctx.quadraticCurveTo(x, y, x + corner, y);
  ctx.closePath();
}

function animationFrame(timestamp) {
  const deltaSeconds = previousFrameTimestamp
    ? Math.min((timestamp - previousFrameTimestamp) / 1000, 0.05)
    : 0;
  previousFrameTimestamp = timestamp;
  if (state.gameStatus === "playing") {
    elapsed += deltaSeconds;
    const previousMissionSecond = Math.floor(scoreState.elapsedSeconds);
    if (scoreState.active && deltaSeconds > 0) {
      scoreState.elapsedSeconds += deltaSeconds;
      if (Math.floor(scoreState.elapsedSeconds) !== previousMissionSecond) {
        updateGameHud();
      }
    }
    updateTide(deltaSeconds);
    updateConveyorCargo(deltaSeconds);
    updateTutorialObjective(deltaSeconds);
    if (state.gameStatus === "playing") {
      updateSplitChallenge(deltaSeconds);
    }
    const level = levels[state.selectedLevel];
    if (state.gameStatus === "playing" && !level.tutorial && !level.challenge) {
      const collidedBelt = getActiveBelts().find((belt) => belt.collisionOccurred);
      if (collidedBelt) {
        setGameStatus(
          "lost",
          `Cargo made contact on Rail ${collidedBelt.id}. Restart this sector and keep the cargo safely spaced.`,
        );
        playSound("failure");
      }
    }
  }
  const ambientTime = timestamp / 1000;
  drawScene(elapsed, reducedMotion ? 0 : ambientTime);
  requestAnimationFrame(animationFrame);
}

resizeCanvas();

if (typeof ResizeObserver !== "undefined") {
  const resizeObserver = new ResizeObserver(resizeCanvas);
  resizeObserver.observe(canvas);
} else {
  window.addEventListener("resize", resizeCanvas, { passive: true });
}

requestAnimationFrame(animationFrame);
