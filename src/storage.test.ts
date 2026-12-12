import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { readStoredJson, writeStoredJson } from "./storage";

describe("workspace storage", () => {
  beforeEach(() => localStorage.clear());

  it("returns the fallback for invalid stored JSON", () => {
    localStorage.setItem("tasks", "{invalid");
    expect(readStoredJson("tasks", [], z.array(z.string()))).toEqual([]);
  });

  it("returns stored data matching the schema", () => {
    localStorage.setItem("tasks", '["A","B"]');
    expect(readStoredJson("tasks", [], z.array(z.string()))).toEqual([
      "A",
      "B",
    ]);
  });

  it("writes and reads JSON", () => {
    expect(writeStoredJson("tasks", ["A"])).toBe(true);
    expect(readStoredJson("tasks", [], z.array(z.string()))).toEqual(["A"]);
  });
});
