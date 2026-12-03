import { describe, expect, it } from "vitest";
import { formatReminderDate, reminderText } from "./reminder";

describe("reminderText", () => {
  it("builds the friendly message with a formatted peso amount", () => {
    expect(reminderText({ debtor: "Migs", amount: 124000, group: "Baguio trip" })).toBe("Hi Migs! Paalala lang sa ₱1,240.00 for Baguio trip.");
  });
  it("keeps centavos", () => {
    expect(reminderText({ debtor: "Ana", amount: 5, group: "Lunch" })).toBe("Hi Ana! Paalala lang sa ₱0.05 for Lunch.");
  });
});

describe("formatReminderDate", () => {
  it("uses Manila time, not the runtime's", () => {
    expect(formatReminderDate("2026-12-05T17:00:00Z")).toBe("Dec 6");
  });
});
