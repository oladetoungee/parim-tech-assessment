import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AvatarGroup, initials } from "./avatar";

describe("initials", () => {
  it("takes the first and last name", () => {
    expect(initials("Carol Saragosa")).toBe("CS");
    expect(initials("Mary Ann de Silva")).toBe("MS");
    expect(initials("Cher")).toBe("C");
  });
});

describe("AvatarGroup", () => {
  it("shows a +N chip for the people it does not show", () => {
    const people = Array.from({ length: 7 }, (_, i) => ({ id: String(i), name: `Person ${i}` }));
    render(<AvatarGroup people={people} max={4} />);
    expect(screen.getByLabelText("3 more")).toHaveTextContent("+3");
  });
});
