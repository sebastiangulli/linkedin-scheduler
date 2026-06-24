import { describe, expect, it } from "vitest";
import { linkedInLabels } from "../../src/linkedin/labels.js";

describe("linkedInLabels", () => {
  it("matches English and Spanish LinkedIn composer text", () => {
    expect(linkedInLabels.openComposer.test("Start a post")).toBe(true);
    expect(linkedInLabels.openComposer.test("Comenzar una publicaci\u00f3n")).toBe(true);
    expect(linkedInLabels.openComposer.test("Publicar")).toBe(true);
    expect(linkedInLabels.composerPlaceholder.test("\u00bfSobre qu\u00e9 quieres hablar?")).toBe(true);
  });

  it("matches English and Spanish scheduling controls", () => {
    expect(linkedInLabels.scheduleButton.test("Schedule")).toBe(true);
    expect(linkedInLabels.scheduleButton.test("Programar")).toBe(true);
    expect(linkedInLabels.dateInput.test("Fecha")).toBe(true);
    expect(linkedInLabels.timeInput.test("Hora")).toBe(true);
  });

  it("distinguishes schedule modal next from final schedule confirmation", () => {
    expect(linkedInLabels.nextSchedule.test("Siguiente")).toBe(true);
    expect(linkedInLabels.nextSchedule.test("Programar")).toBe(false);
    expect(linkedInLabels.finalSchedule.test("Programar")).toBe(true);
    expect(linkedInLabels.finalSchedule.test("Siguiente")).toBe(false);
  });
});

