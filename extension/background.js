import { menuId, openSelection } from "./open.mjs";
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({id:menuId, title:"用回声卡制作图片", contexts:["selection"]});
  });
});

const editor = chrome.runtime.getURL("index.html");
chrome.action.onClicked.addListener(() => chrome.tabs.create({url:editor}));

chrome.contextMenus.onClicked.addListener(openSelection);
