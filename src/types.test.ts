import { describe, expect, it } from "vitest";
import { taskSchema, workspaceSchema } from "./types";

describe("workspace schemas", () => {
  it("rejects a task with an unknown category", () => {
    expect(
      taskSchema.safeParse({
        id: "1",
        text: "Test",
        time: "09:00",
        completed: false,
        category: "Outros",
        priority: "Alta",
      }).success,
    ).toBe(false);
  });

  it("validates a complete workspace", () => {
    expect(
      workspaceSchema.safeParse({
        tasks: [
          {
            id: "1",
            text: "Test",
            time: "09:00",
            completed: false,
            category: "Trabalho",
            priority: "Alta",
          },
        ],
        notes: [],
      }).success,
    ).toBe(true);
  });
});
