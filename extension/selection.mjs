const providers = new Map([
  ["chatgpt.com","chatgpt"], ["chat.openai.com","chatgpt"], ["claude.ai","claude"],
  ["gemini.google.com","gemini"], ["chat.deepseek.com","deepseek"]
]);
export function selectionPayload(selection, pageUrl) {
  let provider = "custom";
  try { provider = providers.get(new URL(pageUrl).hostname) || "custom"; } catch { /* Optional page URL. */ }
  const chars = Array.from(selection.trim());
  return {text:chars.slice(0,4000).join(""), truncated:chars.length>4000, provider, time:Date.now()};
}
