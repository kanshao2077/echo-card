import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_TEXT_LENGTH,
  canExport,
  densityFor,
  fontSizeFor,
  makeAttribution,
  makeExcerptByline,
  normalizeCapture
} from "../card-utils.mjs";

test("attribution shows brand only when no model is selected", () => {
  assert.equal(makeAttribution({ provider: "chatgpt", modelName: "" }), "ChatGPT");
  assert.equal(makeAttribution({ provider: "chatgpt", modelName: "GPT-5.6" }), "GPT-5.6");
  assert.equal(makeAttribution({ provider: "chatgpt", modelName: "__custom__", customModel: "o3-pro" }), "o3-pro");
});

test("custom attribution uses custom text", () => {
  assert.equal(makeAttribution({ provider: "custom", customModel: "Kimi K2", customName: "" }), "Kimi K2");
});

test("signature has exactly one at sign", () => {
  assert.equal(makeExcerptByline("@小吉"), "摘录 · @小吉");
  assert.equal(makeExcerptByline(""), "");
});

test("font size stays inside MVP bounds", () => {
  assert.equal(fontSizeFor("短句"), 72);
  assert.equal(fontSizeFor("字".repeat(106)), 64);
  assert.equal(fontSizeFor("字".repeat(600)), 44);
  assert.equal(fontSizeFor("字".repeat(2000)), 38);
});

test("export permits 1 to 2000 characters", () => {
  assert.equal(canExport(""), false);
  assert.equal(canExport("字".repeat(MAX_TEXT_LENGTH)), true);
  assert.equal(canExport("字".repeat(MAX_TEXT_LENGTH + 1)), false);
});

test("dense layout accounts for the question", () => {
  assert.equal(densityFor("字".repeat(40), "短问题"), "");
  assert.equal(densityFor("字".repeat(390), "问题".repeat(30)), "is-dense");
});

test("capture payload is trimmed and bounded", () => {
  const value = normalizeCapture({ text: "  hello  ", question: " q ", source: "chatgpt.com" });
  assert.equal(value.text, "hello");
  assert.equal(value.question, "q");
  assert.equal(value.source, "chatgpt.com");
});
