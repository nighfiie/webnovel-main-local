import { describe, expect, it } from "vitest";
import { cleanTranslationBody, planTranslation, stripLeadingTitle } from "@/lib/translation-job";

const chapters = Array.from({ length: 1200 }, (_, index) => ({ id: String(index + 1), number: index + 1, content_original: "原文", content_translated: null as string | null }));
const options = { scope: "range" as const, from: "1", to: "1000", selectedIds: [], overwrite: false };
describe("bulk translation range rules", () => {
  it("includes 1 through 1000 regardless of table pagination", () => {
    const plan = planTranslation(chapters, options);
    expect(plan.targets).toHaveLength(1000);
    expect(plan.targets[0]?.number).toBe(1);
    expect(plan.targets[999]?.number).toBe(1000);
  });
  it("includes both boundaries of 50 through 100", () => {
    expect(planTranslation(chapters, { ...options, from: "50", to: "100" }).targets.map(ch => ch.number)).toEqual(Array.from({ length: 51 }, (_, i) => i + 50));
  });
  it("skips saved translations when resuming", () => {
    const rows = chapters.map(ch => ch.number <= 50 ? { ...ch, content_translated: "Saved English" } : ch);
    const plan = planTranslation(rows, options);
    expect(plan.skippedTranslated).toBe(50);
    expect(plan.targets).toHaveLength(950);
    expect(plan.targets[0]?.number).toBe(51);
  });
  it("overwrites saved translations only when enabled", () => {
    const rows = [{ id: "50", number: 50, content_original: "中文", content_translated: "Existing translation" }];
    expect(planTranslation(rows, { ...options, overwrite: true }).targets.map(ch => ch.id)).toEqual(["50"]);
  });
  it("skips empty original text even when overwrite is enabled", () => {
    const plan = planTranslation([{ id: "50", number: 50, content_original: "  ", content_translated: "Saved" }], { ...options, overwrite: true });
    expect(plan.targets).toHaveLength(0);
    expect(plan.empty).toHaveLength(1);
  });
  it("supports all chapters beyond 1000", () => {
    expect(planTranslation(chapters, { ...options, scope: "all" }).targets).toHaveLength(1200);
  });
  it("restricts selected/retry scope to requested chapters", () => {
    expect(planTranslation(chapters, { ...options, scope: "selected", selectedIds: ["50", "100"] }).targets.map(ch => ch.number)).toEqual([50, 100]);
  });
  it("rejects backwards or blank ranges rather than translating everything", () => {
    expect(() => planTranslation(chapters, { ...options, from: "100", to: "50" })).toThrow();
    expect(() => planTranslation(chapters, { ...options, from: "" })).toThrow();
  });
});
describe("chapter title and exclusion cleanup", () => {
  it("removes the original title before translating", () => {
    expect(stripLeadingTitle("第1章 新世界\n\n沈天很郁闷。", ["第1章 新世界"])).toBe("沈天很郁闷。");
  });
  it("removes translated title while preserving body paragraphs", () => {
    expect(stripLeadingTitle("# Chapter 1: A New World\n\nShen Tian was depressed.\n\nHe had transmigrated.", ["第1章 新世界", "Chapter 1 — A New World"])).toBe("Shen Tian was depressed.\n\nHe had transmigrated.");
  });
  it("removes the original numbered heading when re-translating after the saved title changed language", () => {
    expect(stripLeadingTitle("第50章 新世界\n\n沈天很郁闷。", ["Chapter 50: A New World"])).toBe("沈天很郁闷。");
  });
  it("removes a standalone chapter-number heading before a duplicate title", () => {
    expect(stripLeadingTitle("Chapter 1\n\nChapter 1: A New World\n\nStory.", ["Chapter 1: A New World"])).toBe("Story.");
  });
  it("never deletes a story paragraph merely containing the title", () => {
    expect(stripLeadingTitle("A New World awaited him beyond the gate.\n\nChapter 1: A New World", ["A New World"])).toBe("A New World awaited him beyond the gate.\n\nChapter 1: A New World");
  });
  it("preserves unrelated leading headings", () => {
    expect(stripLeadingTitle("Chapter 2: Another World\nStory.", ["Chapter 1: A New World"])).toBe("Chapter 2: Another World\nStory.");
  });
  it("excludes whole ad lines case-insensitively", () => {
    expect(cleanTranslationBody("Story.\nREAD MORE AT site.test\nEnding.", [], { exclusions: "Read more at", exclusionMode: "lines" })).toBe("Story.\nEnding.");
  });
  it("can remove literal phrases without deleting the rest of a line", () => {
    expect(cleanTranslationBody("Story [site.test] continues.", [], { exclusions: "[site.test]", exclusionMode: "phrases" })).toBe("Story  continues.");
  });
  it("cleans both original and translated title lines after excluded ads", () => {
    expect(cleanTranslationBody("Visit our website\n第1章 新世界\nChapter 1: A New World\nStory.", ["第1章 新世界", "Chapter 1: A New World"], { exclusions: "Visit our website", exclusionMode: "lines" })).toBe("Story.");
  });
});