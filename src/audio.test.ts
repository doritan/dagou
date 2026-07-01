import { describe, expect, test } from "vitest";
import { MAX_STEP } from "./state";
import {
  ASSET_PATHS,
  DOG_CLIP_PLAYBACK_RATE,
  DOG_CLIP_URLS,
  dogClipUrlForStep,
} from "./audio";

describe("audio asset paths", () => {
  test("use bundled root-level project assets instead of public assets", () => {
    expect(ASSET_PATHS.dog).not.toContain("/assets/");
    expect(ASSET_PATHS.yell).not.toContain("/assets/");
    expect(ASSET_PATHS.bark).not.toContain("/assets/");
    expect(ASSET_PATHS.dogImage).not.toContain("/assets/");
    expect(ASSET_PATHS.yellImage).not.toContain("/assets/");
  });

  test("uses preprocessed dog clips at native playback speed", () => {
    expect(DOG_CLIP_PLAYBACK_RATE).toBe(1);
    expect(DOG_CLIP_URLS).toHaveLength(MAX_STEP + 1);
    expect(dogClipUrlForStep(0)).toBe(DOG_CLIP_URLS[0]);
    expect(dogClipUrlForStep(MAX_STEP)).toBe(DOG_CLIP_URLS[MAX_STEP]);
    expect(dogClipUrlForStep(999)).toBe(DOG_CLIP_URLS[MAX_STEP]);
  });
});
