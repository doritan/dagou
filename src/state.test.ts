import { describe, expect, test } from "vitest";
import {
  DOG_BARK_IMAGE_TIMINGS,
  MAX_STEP,
  NORMAL_PITCH_STEP,
  advancePitchStep,
  createInitialState,
  intervalForDogValue,
  pitchRatioForStep,
  stepToDogValue,
} from "./state";

describe("state math", () => {
  test("creates an idle initial state", () => {
    const state = createInitialState();

    expect(state.gameState).toBe("idle");
    expect(state.currentStep).toBe(0);
    expect(state.dogValue).toBe(0);
    expect(state.currentPitchRatio).toBe(pitchRatioForStep(0));
  });

  test("maps pitch steps to capped dog value", () => {
    expect(stepToDogValue(0)).toBe(0);
    expect(stepToDogValue(MAX_STEP / 2)).toBe(100);
    expect(stepToDogValue(MAX_STEP)).toBe(200);
    expect(stepToDogValue(99)).toBe(200);
  });

  test("calculates pitch from low tone through normal to high tone", () => {
    expect(pitchRatioForStep(0)).toBeLessThan(1);
    expect(pitchRatioForStep(NORMAL_PITCH_STEP)).toBeCloseTo(1, 5);
    expect(pitchRatioForStep(MAX_STEP)).toBeGreaterThan(1);
  });

  test("advances pitch steps without exceeding the maximum", () => {
    expect(advancePitchStep(0)).toBe(1);
    expect(advancePitchStep(MAX_STEP)).toBe(MAX_STEP);
    expect(advancePitchStep(99)).toBe(MAX_STEP);
  });

  test("shortens the group interval as dog value rises", () => {
    expect(intervalForDogValue(0, 500)).toBe(500);
    expect(intervalForDogValue(100, 500)).toBe(260);
    expect(intervalForDogValue(200, 500)).toBe(20);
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
