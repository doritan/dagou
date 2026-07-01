import { describe, expect, test } from "vitest";
import {
  DOG_BARK_IMAGE_TIMINGS,
  DOG_CLIP_PITCH_COMPENSATION,
  DOG_CLIP_SPEED_MULTIPLIER,
  INITIAL_INTERVAL_MS,
  INITIAL_SHAKE_AMPLITUDE,
  MAX_STEP,
  NORMAL_PITCH_STEP,
  PITCH_STEP_INCREMENT,
  SEMITONES_PER_STEP,
  advancePitchStep,
  beginHoldingState,
  createInitialState,
  dogClipPlaybackRateForStep,
  intervalForDogValue,
  pitchRatioForStep,
  stepToDogValue,
} from "./state";

describe("state math", () => {
  test("creates a ready initial state with fast default rhythm", () => {
    const state = createInitialState();

    expect(state.gameState).toBe("ready");
    expect(state.currentStep).toBe(0);
    expect(state.dogValue).toBe(0);
    expect(state.currentPitchRatio).toBe(pitchRatioForStep(0));
    expect(state.initialIntervalMs).toBe(0);
    expect(state.initialShakeAmplitude).toBe(5);
    expect(INITIAL_INTERVAL_MS).toBe(0);
    expect(INITIAL_SHAKE_AMPLITUDE).toBe(5);
  });

  test("maps pitch steps to capped dog value", () => {
    expect(stepToDogValue(0)).toBe(0);
    expect(stepToDogValue(MAX_STEP / 2)).toBe(100);
    expect(stepToDogValue(MAX_STEP)).toBe(200);
    expect(stepToDogValue(99)).toBe(200);
  });

  test("calculates pitch from low tone through normal to high tone", () => {
    const initialPitch = 2 ** ((-NORMAL_PITCH_STEP * SEMITONES_PER_STEP) / 12);

    expect(pitchRatioForStep(0)).toBeCloseTo(initialPitch, 5);
    expect(pitchRatioForStep(0)).toBeLessThan(1);
    expect(pitchRatioForStep(NORMAL_PITCH_STEP)).toBeCloseTo(1, 5);
    expect(pitchRatioForStep(MAX_STEP)).toBeGreaterThan(1);
  });

  test("starts holding at zero dog value while using faster pitch advancement", () => {
    const state = createInitialState();

    beginHoldingState(state);

    expect(PITCH_STEP_INCREMENT).toBe(2);
    expect(state.gameState).toBe("holding");
    expect(state.isHolding).toBe(true);
    expect(state.currentStep).toBe(0);
    expect(state.dogValue).toBe(0);
    expect(state.currentPitchRatio).toBe(pitchRatioForStep(0));

    let step = state.currentStep;
    let groupsUntilAtLeast100 = 0;
    while (stepToDogValue(step) < 100) {
      step = advancePitchStep(step);
      groupsUntilAtLeast100 += 1;
    }

    expect(groupsUntilAtLeast100).toBeLessThan(MAX_STEP / 2);
    expect(stepToDogValue(step)).toBeGreaterThanOrEqual(100);
  });

  test("advances pitch steps without exceeding the maximum", () => {
    expect(advancePitchStep(0)).toBe(2);
    expect(advancePitchStep(MAX_STEP)).toBe(MAX_STEP);
    expect(advancePitchStep(99)).toBe(MAX_STEP);
  });

  test("shortens the group interval to no gap as dog value rises", () => {
    expect(intervalForDogValue(0, 0)).toBe(0);
    expect(intervalForDogValue(100, 0)).toBe(0);
    expect(intervalForDogValue(200, 0)).toBe(0);
  });

  test("compensates the 1.5x dog clip speed so pitch stays on the original curve", () => {
    expect(DOG_CLIP_SPEED_MULTIPLIER).toBe(1.5);
    expect(DOG_CLIP_PITCH_COMPENSATION).toBeCloseTo(1 / 1.5, 5);
    expect(dogClipPlaybackRateForStep(NORMAL_PITCH_STEP)).toBeCloseTo(
      pitchRatioForStep(NORMAL_PITCH_STEP),
      5,
    );
    expect(dogClipPlaybackRateForStep(MAX_STEP)).toBeCloseTo(
      pitchRatioForStep(MAX_STEP),
      5,
    );
  });

  test("defines three ordered dog bark image timing windows", () => {
    expect(DOG_BARK_IMAGE_TIMINGS).toHaveLength(3);
    expect(DOG_BARK_IMAGE_TIMINGS[0]).toEqual({ startMs: 260, endMs: 510 });
    expect(DOG_BARK_IMAGE_TIMINGS[1]).toEqual({ startMs: 550, endMs: 780 });
    expect(DOG_BARK_IMAGE_TIMINGS[2]).toEqual({ startMs: 840, endMs: 1030 });

    for (let index = 0; index < DOG_BARK_IMAGE_TIMINGS.length; index += 1) {
      const timing = DOG_BARK_IMAGE_TIMINGS[index];
      expect(timing.startMs).toBeGreaterThanOrEqual(0);
      expect(timing.endMs).toBeGreaterThan(timing.startMs);

      if (index > 0) {
        expect(timing.startMs).toBeGreaterThan(DOG_BARK_IMAGE_TIMINGS[index - 1].endMs);
      }
    }
  });
});
