export const SAMPLE_QUESTION = "为什么有些 AI 回答值得被做成卡片？";

export const SAMPLE_TEXT = `真正有价值的分享，不是把一整段聊天原样搬走。

而是从对话里挑出一句值得被记住的话，让它离开聊天窗口之后，依然清楚、好读，也愿意被人转发。`;

export const CARD_WIDTH = 1080;
export const CARD_MIN_HEIGHT = 1440;
export const MAX_TEXT_LENGTH = 2000;
export const MIN_FONT_SIZE = 38;

export const PROVIDERS = {
  chatgpt: {
    label: "ChatGPT",
    logo: "brands/openai.svg",
    models: ["GPT-5.6", "GPT-5.5", "GPT-5.4 mini"]
  },
  claude: {
    label: "Claude",
    logo: "brands/anthropic.svg",
    models: ["Opus 4.6", "Sonnet 4.6", "Haiku 4.5"]
  },
  gemini: {
    label: "Gemini",
    logo: "brands/gemini.svg",
    models: ["3.0 Pro", "3.0 Flash", "2.5 Pro"]
  },
  deepseek: {
    label: "DeepSeek",
    logo: "brands/deepseek.svg",
    models: ["V3.2", "R1", "Coder V2"]
  },
  custom: { label: "自定义", logo: "", models: [] }
};

export const TEMPLATES = [
  ["editorial", "米白"],
  ["noir", "黑金"],
  ["paper", "纸张"],
  ["ins", "INS 白"],
  ["custom", "自定义"]
];

export const FONTS = [
  ["auto", "智能匹配", "随模板"],
  ["serif", "书刊宋", "沉静"],
  ["mingchao", "汇文明朝", "复古"],
  ["sans", "苹方", "清晰"],
  ["kai", "手写楷", "温度"]
];

export const DEFAULT_CONFIG = {
  question: "",
  text: "",
  userSignature: "",
  template: "editorial",
  provider: "chatgpt",
  modelName: "",
  customModel: "",
  customName: "",
  customBackground: "",
  fontStyle: "auto"
};

export function visibleLength(value = "") {
  return [...value.trim()].length;
}

export function fontSizeFor(value = "") {
  const length = visibleLength(value);
  if (length <= 60) return 72;
  if (length <= 120) return 64;
  if (length <= 220) return 56;
  if (length <= 360) return 50;
  if (length <= 600) return 44;
  if (length <= 1000) return 40;
  return MIN_FONT_SIZE;
}

export function densityFor(text = "", question = "") {
  const score = visibleLength(text) + visibleLength(question) * 1.25;
  if (score > 430) return "is-dense";
  if (score > 260) return "is-compact";
  return "";
}

export function canExport(text = "") {
  const length = visibleLength(text);
  return length > 0 && length <= MAX_TEXT_LENGTH;
}

export function makeAttribution(config) {
  if (config.provider === "custom") {
    return (config.customModel || config.customName || "AI").trim();
  }
  if (config.modelName === "__custom__") {
    return (config.customModel || PROVIDERS[config.provider]?.label || "AI").trim();
  }
  return (config.modelName || PROVIDERS[config.provider]?.label || "AI").trim();
}

export function makeExcerptByline(value = "") {
  const cleaned = value.trim().replace(/^@+/, "");
  return cleaned ? `摘录 · @${cleaned}` : "";
}

export function normalizeCapture(payload = {}) {
  return {
    text: String(payload.text || "").trim().slice(0, 4000),
    question: String(payload.question || "").trim().slice(0, 180),
    source: String(payload.source || "chatgpt.com"),
    capturedAt: Number(payload.capturedAt || Date.now())
  };
}
