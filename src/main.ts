import "./styles.css";
import {
  ASSET_PATHS,
  DOG_CLIP_PLAYBACK_RATE,
  type AudioPlayback,
  dogClipUrlForStep,
  startPlayback,
} from "./audio";
import {
  DOG_BARK_IMAGE_TIMINGS,
  DOG_GROUP_CLIP_COUNT,
  type AppState,
  advancePitchStep,
  beginHoldingState,
  createInitialState,
  intervalForDogValue,
  resetState,
  syncPitchState,
} from "./state";
import { createVisualController } from "./visual";

const app = requireElement<HTMLElement>("app");
const holdSurface = requireElement<HTMLElement>("hold-surface");
const dogImage = requireElement<HTMLImageElement>("dog-image");
const smokeLayer = requireElement<HTMLElement>("smoke-layer");
const dogValueLabel = requireElement<HTMLElement>("dog-value");

const state = createInitialState();
const visual = createVisualController({
  root: app,
  dogImage,
  smokeLayer,
  dogValueLabel,
});

let activePlayback: AudioPlayback | null = null;
let activeTimeouts: number[] = [];
let holdingAnimationFrame: number | null = null;
let releaseZoomCancel: (() => void) | null = null;
let loopToken = 0;

visual.showReady(state);

holdSurface.addEventListener("pointerdown", (event) => {
  if (state.gameState !== "ready") {
    return;
  }

  event.preventDefault();
  holdSurface.setPointerCapture(event.pointerId);
  void startHolding();
});

window.addEventListener("pointerup", () => {
  if (state.gameState === "holding") {
    void releaseHolding();
  }
});

window.addEventListener("pointercancel", () => {
  if (state.gameState === "holding") {
    void releaseHolding();
  }
});

function requireElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing element #${id}`);
  }
  return element as T;
}

async function startHolding(): Promise<void> {
  clearRuntimeEffects();

  loopToken += 1;
  beginHoldingState(state);
  visual.showHolding(state, 0, 0);
  startHoldingAnimation();

  await runHoldingLoop(loopToken);
}

async function runHoldingLoop(token: number): Promise<void> {
  while (token === loopToken && state.gameState === "holding") {
    for (let index = 0; index < DOG_GROUP_CLIP_COUNT; index += 1) {
      if (token !== loopToken || state.gameState !== "holding") {
        return;
      }
      await playTrackedClip(dogClipUrlForStep(state.currentStep), DOG_CLIP_PLAYBACK_RATE);
    }

    if (token !== loopToken || state.gameState !== "holding") {
      return;
    }

    state.currentStep = advancePitchStep(state.currentStep);
    syncPitchState(state);
    visual.setStatusText(state);

    await wait(intervalForDogValue(state.dogValue, state.initialIntervalMs));
  }
}

async function releaseHolding(): Promise<void> {
  const releasePitchRatio = state.currentPitchRatio;

  loopToken += 1;
  clearTimeouts();
  stopActivePlayback();
  stopHoldingAnimation();

  state.gameState = "released";
  state.isHolding = false;
  state.releasePitchRatio = releasePitchRatio;
  visual.setStatusText(state);
  visual.showReleaseImage();

  const playback = startPlayback(ASSET_PATHS.yell, state.releasePitchRatio);
  activePlayback = playback;
  releaseZoomCancel = visual.animateReleaseZoom(playback.audio);
  await playback.finished;

  if (state.gameState !== "released") {
    return;
  }

  stopReleaseZoom();
  activePlayback = null;
  await waitForDogBark();
}

async function waitForDogBark(): Promise<void> {
  state.gameState = "waitingDogBark";
  visual.showReady(state);
  visual.setStatusText(state);
  await wait(1000);

  if (state.gameState !== "waitingDogBark") {
    return;
  }

  await playDogBark();
}

async function playDogBark(): Promise<void> {
  state.gameState = "dogBarking";
  visual.showReady(state);
  visual.setStatusText(state);

  const playback = startPlayback(ASSET_PATHS.bark, 1);
  activePlayback = playback;
  scheduleDogBarkImages();
  await playback.finished;

  clearTimeouts();
  activePlayback = null;
  resetState(state);
  visual.showReady(state);
}

async function playTrackedClip(src: string, playbackRate: number): Promise<void> {
  const playback = startPlayback(src, playbackRate);
  activePlayback = playback;
  await playback.finished;

  if (activePlayback === playback) {
    activePlayback = null;
  }
}

function scheduleDogBarkImages(): void {
  visual.showDogBarkImage(false);

  for (const timing of DOG_BARK_IMAGE_TIMINGS) {
    addTimeout(() => {
      visual.showDogBarkImage(true);
    }, timing.startMs);
    addTimeout(() => {
      visual.showDogBarkImage(false);
    }, timing.endMs);
  }
}

function startHoldingAnimation(): void {
  stopHoldingAnimation();

  const tick = (): void => {
    if (state.gameState !== "holding") {
      return;
    }

    const shake = calculateShake(state, performance.now());
    visual.showHolding(state, shake.x, shake.y);
    holdingAnimationFrame = window.requestAnimationFrame(tick);
  };

  tick();
}

function calculateShake(currentState: AppState, timeMs: number): { x: number; y: number } {
  const shakeStartStep = currentState.normalPitchStep * 0.6;

  if (currentState.currentStep < shakeStartStep) {
    return { x: 0, y: 0 };
  }

  const progress =
    (currentState.currentStep - shakeStartStep) / (currentState.maxStep - shakeStartStep);
  const amplitude = currentState.initialShakeAmplitude * (1 + progress * 5);
  return {
    x: Math.sin(timeMs / 24) * amplitude,
    y: Math.cos(timeMs / 31) * amplitude * 0.65,
  };
}

function stopHoldingAnimation(): void {
  if (holdingAnimationFrame !== null) {
    window.cancelAnimationFrame(holdingAnimationFrame);
    holdingAnimationFrame = null;
  }
}

function stopReleaseZoom(): void {
  releaseZoomCancel?.();
  releaseZoomCancel = null;
}

function clearRuntimeEffects(): void {
  clearTimeouts();
  stopActivePlayback();
  stopHoldingAnimation();
  stopReleaseZoom();
  visual.clearEffects();
}

function stopActivePlayback(): void {
  activePlayback?.stop();
  activePlayback = null;
}

function addTimeout(callback: () => void, ms: number): void {
  const timeoutId = window.setTimeout(() => {
    activeTimeouts = activeTimeouts.filter((id) => id !== timeoutId);
    callback();
  }, ms);
  activeTimeouts.push(timeoutId);
}

function clearTimeouts(): void {
  for (const timeoutId of activeTimeouts) {
    window.clearTimeout(timeoutId);
  }
  activeTimeouts = [];
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    addTimeout(resolve, ms);
  });
}
