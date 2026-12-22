import { selectionPayload } from "./selection.mjs";
export const menuId = "make-echo-card";
const editor = chrome.runtime.getURL("index.html");
export async function openSelection(info) {
  if (info.menuItemId !== menuId || !info.selectionText?.trim()) return;
  const key = "echo-" + crypto.randomUUID();
  // Only a random lookup key is put in the URL. No conversation text or page URL.
  const pending = await chrome.storage.session.get(null);
  const stale = Object.keys(pending).filter(k => k.startsWith("echo-") && Date.now() - pending[k].time > 60000);
  if (stale.length) await chrome.storage.session.remove(stale);
  try {
    await chrome.storage.session.set({[key]:selectionPayload(info.selectionText,info.pageUrl)});
    await chrome.tabs.create({url:editor+"#"+key});
  } catch {
    await chrome.storage.session.remove(key);
    await chrome.tabs.create({url:editor+"#retry"});
  }
}
