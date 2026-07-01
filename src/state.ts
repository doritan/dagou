export type GameState = "ready" | "holding" | "released" | "waitingDogBark" | "dogBarking";

export interface AppState {
  gameState: GameState;
  isHolding: boolean;
  currentStep: number;
  maxStep: number;
  dogValue: number;
  currentPitchRatio: number;
  releasePitchRatio: number;
  normalPitchStep: number;
  initialIntervalMs: number;
  initialShakeAmplitude: number;
}

export interface BarkImageTiming {
  startMs: number;
  endMs: number;
}

export const MAX_STEP = 30;
export const NORMAL_PITCH_STEP = 14;
export const INITIAL_INTERVAL_MS = 0;
export const INITIAL_SHAKE_AMPLITUDE = 5;
export const MIN_GROUP_INTERVAL_MS = 0;
export const SEMITONES_PER_STEP = 0.869;
export const PITCH_STEP_INCREMENT = 2;
export const DOG_GROUP_CLIP_COUNT = 2;
export const DOG_CLIP_SPEED_MULTIPLIER = 1.5;
export const DOG_CLIP_PITCH_COMPENSATION = 1 / DOG_CLIP_SPEED_MULTIPLIER;

export const DOG_BARK_IMAGE_TIMINGS: BarkImageTiming[] = [
  { startMs: 260, endMs: 510 },
  { startMs: 550, endMs: 780 },
  { startMs: 840, endMs: 1030 },
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * clamp(progress, 0, 1);
}

export function stepToDogValue(step: number): number {
  const cappedStep = clamp(step, 0, MAX_STEP);
  return Math.round((cappedStep / MAX_STEP) * 200);
}

export function pitchRatioForStep(step: number): number {
  const cappedStep = clamp(step, 0, MAX_STEP);
  const semitoneOffset = (cappedStep - NORMAL_PITCH_STEP) * SEMITONES_PER_STEP;
  return 2 ** (semitoneOffset / 12);
}

export function dogClipPlaybackRateForStep(step: number): number {
  return pitchRatioForStep(step) * DOG_CLIP_SPEED_MULTIPLIER * DOG_CLIP_PITCH_COMPENSATION;
}

export function intervalForDogValue(dogValue: number, initialIntervalMs: number): number {
  const safeInitial = Math.max(MIN_GROUP_INTERVAL_MS, initialIntervalMs);
  const progress = clamp(dogValue, 0, 200) / 200;
  return Math.round(lerp(safeInitial, MIN_GROUP_INTERVAL_MS, progress));
}

export function advancePitchStep(currentStep: number): number {
  return clamp(Math.floor(currentStep) + PITCH_STEP_INCREMENT, 0, MAX_STEP);
}

export function createInitialState(): AppState {
  return {
    gameState: "ready",
    isHolding: false,
    currentStep: 0,
    maxStep: MAX_STEP,
    dogValue: 0,
    currentPitchRatio: pitchRatioForStep(0),
    releasePitchRatio: pitchRatioForStep(0),
    normalPitchStep: NORMAL_PITCH_STEP,
    initialIntervalMs: INITIAL_INTERVAL_MS,
    initialShakeAmplitude: INITIAL_SHAKE_AMPLITUDE,
  };
}

export function syncPitchState(state: AppState): void {
  state.currentStep = clamp(state.currentStep, 0, state.maxStep);
  state.dogValue = stepToDogValue(state.currentStep);
  state.currentPitchRatio = pitchRatioForStep(state.currentStep);
}

export function beginHoldingState(state: AppState): void {
  state.gameState = "holding";
  state.isHolding = true;
  state.currentStep = 0;
  syncPitchState(state);
}

export function resetState(state: AppState): void {
  const initial = createInitialState();
  state.gameState = initial.gameState;
  state.isHolding = initial.isHolding;
  state.currentStep = initial.currentStep;
  state.maxStep = initial.maxStep;
  state.dogValue = initial.dogValue;
  state.currentPitchRatio = initial.currentPitchRatio;
  state.releasePitchRatio = initial.releasePitchRatio;
  state.normalPitchStep = initial.normalPitchStep;
  state.initialIntervalMs = initial.initialIntervalMs;
  state.initialShakeAmplitude = initial.initialShakeAmplitude;
}
