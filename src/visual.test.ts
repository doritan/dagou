import { describe, expect, test } from "vitest";
import { smokeOpacityForDogValue } from "./visual";

describe("visual heat effects", () => {
  test("makes smoke obvious soon after dog value starts rising", () => {
    expect(smokeOpacityForDogValue(0)).toBe(0);
    expect(smokeOpacityForDogValue(20)).toBeGreaterThanOrEqual(0.42);
    expect(smokeOpacityForDogValue(50)).toBeGreaterThanOrEqual(0.65);
    expect(smokeOpacityForDogValue(100)).toBe(1);
    expect(smokeOpacityForDogValue(200)).toBe(1);
  });
});
