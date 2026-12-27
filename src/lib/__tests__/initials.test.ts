import { describe, expect, it } from "vitest";
import { initials } from "../initials";

describe("initials", () => {
  it("takes the first and last name's first letters", () => {
    expect(initials("Grant Evans")).toBe("GE");
    expect(initials("mary ann  van dyke")).toBe("MD");
  });

  it("handles one name and no name", () => {
    expect(initials("Cher")).toBe("C");
    expect(initials("  ")).toBe("?");
  });
});
