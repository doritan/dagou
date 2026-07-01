import { describe, expect, test } from "vitest";
import { ASSET_PATHS } from "./audio";

describe("audio asset paths", () => {
  test("use bundled root-level project assets instead of public assets", () => {
    expect(ASSET_PATHS.dog).not.toContain("/assets/");
    expect(ASSET_PATHS.yell).not.toContain("/assets/");
    expect(ASSET_PATHS.bark).not.toContain("/assets/");
    expect(ASSET_PATHS.dogImage).not.toContain("/assets/");
    expect(ASSET_PATHS.yellImage).not.toContain("/assets/");
  });
});
