import {
  CARD_MIN_HEIGHT,
  CARD_WIDTH,
  DEFAULT_CONFIG,
  FONTS,
  MAX_TEXT_LENGTH,
  MIN_FONT_SIZE,
  PROVIDERS,
  SAMPLE_QUESTION,
  SAMPLE_TEXT,
  TEMPLATES,
  canExport,
  densityFor,
  fontSizeFor,
  makeAttribution,
  makeExcerptByline,
  visibleLength
} from "./card-utils.mjs";

const state = {
  ...DEFAULT_CONFIG,
  question: SAMPLE_QUESTION,
  text: SAMPLE_TEXT,
  userSignature: "用户名"
};

const inExtension = location.protocol === "chrome-extension:";
let captureMessage = "";
if (inExtension) {
  const key = location.hash.slice(1);
  if (key) history.replaceState(null, "", location.pathname);
  state.userSignature = "";
  if (key) {
    state.question = "";
    state.text = "";
    try {
      const value = (await chrome.storage.session.get(key))[key];
      await chrome.storage.session.remove(key);
      if (!value || Date.now() - value.time > 60000) throw new Error("expired");
      state.text = value.text;
      state.provider = value.provider;
      if (value.provider === "custom") state.customName = "网页摘录";
      if (value.truncated) captureMessage = "已保留选区前 4000 字，请摘选 2000 字以内导出。";
    } catch {
      captureMessage = "选区已失效，请重新选择或手动粘贴。";
    }
  }
}

let currentCardHeight = CARD_MIN_HEIGHT;
let currentFontSize = fontSizeFor(state.text);

const root = document.querySelector("#root");
const asset = (path) => new URL(path, location.href).href;

root.innerHTML = `
  <div class="app-shell">
    <header class="app-header">
      <div class="app-identity">
        <img alt="回声卡" class="app-icon" src="${asset("icons/icon-48.png")}">
        <div><p class="eyebrow">ECHO CARD</p><h1>回声卡</h1></div>
      </div>
      <a class="privacy-pill" href="https://www.kanshao2077.cn/contact/" target="_blank" rel="noreferrer"><span>联系作者</span></a>
    </header>
    <main class="workspace">
      <section class="preview-section" aria-labelledby="preview-title">
        <div class="section-heading"><div><span class="section-index">01</span><h2 id="preview-title">预览</h2></div><span id="preview-size">3:4 · 1080 × 1440</span></div>
        <div class="preview-stage">
          <div class="stage-meta" aria-hidden="true"><span>LIVE PREVIEW</span><span class="stage-rule"></span><span>READY</span></div>
          <div class="preview-viewport"><div class="preview-scaler"></div></div>
        </div>
        <div class="template-picker" role="radiogroup" aria-label="卡片样式"></div>
        <div class="custom-background-row" hidden>
          <button class="background-upload-button" id="background-upload-button" type="button">选择背景图</button>
          <span class="background-file-name" id="background-file-name">图片不会上传</span>
          <input id="background-file-input" type="file" accept="image/png,image/jpeg,image/webp" hidden>
        </div>
      </section>
      <section class="editor-section" aria-labelledby="editor-title">
        <div class="section-heading"><div><span class="section-index">02</span><h2 id="editor-title">内容与署名</h2></div><span>EDIT</span></div>
        <label class="input-field question-field"><span>提问 <em>可选 · 手动填写</em></span><input id="question-input" maxlength="180" placeholder="这段回答是在回答什么问题？" type="text"></label>
        <label class="field-label" for="reply-text">回复文字<span id="text-counter"></span></label>
        <textarea class="text-editor" id="reply-text" placeholder="先在 ChatGPT 中划选一段有意思的回复" spellcheck="false"></textarea>
        <p class="field-error" id="text-error" hidden>最多支持 2000 字，请删减后再导出。</p>
        <div class="field-group"><span class="field-label">AI 来源</span><div class="provider-picker" role="radiogroup" aria-label="AI 来源"></div></div>
        <div class="field-group"><span class="field-label">模型名称<span>热门选项</span></span><div class="model-picker" role="radiogroup" aria-label="模型名称"></div><label class="input-field custom-model-field" hidden><span id="custom-model-label">其他型号</span><input id="custom-model-input" maxlength="32" placeholder="输入型号"></label></div>
        <label class="input-field user-signature-field"><span>用户署名</span><input id="signature-input" maxlength="18" placeholder="用户名" type="text"></label>
        <div class="field-group"><span class="field-label">字体风格</span><div class="font-picker" role="radiogroup" aria-label="字体风格"></div></div>
      </section>
    </main>
    <footer class="action-bar">
      <span class="action-tagline">${inExtension ? "选中文字，右键「用回声卡制作图片」" : "分享你的 AI 回答"}</span>
      <button class="primary-action" id="copy-button" type="button">复制图片</button>
      <button aria-label="下载 PNG" class="secondary-action" id="save-button" title="下载 PNG" type="button">下载</button>
    </footer>
  </div>`;

const els = {
  viewport: document.querySelector(".preview-viewport"),
  scaler: document.querySelector(".preview-scaler"),
  previewSize: document.querySelector("#preview-size"),
  templates: document.querySelector(".template-picker"),
  backgroundRow: document.querySelector(".custom-background-row"),
  backgroundButton: document.querySelector("#background-upload-button"),
  backgroundFile: document.querySelector("#background-file-input"),
  backgroundName: document.querySelector("#background-file-name"),
  question: document.querySelector("#question-input"),
  text: document.querySelector("#reply-text"),
  counter: document.querySelector("#text-counter"),
  error: document.querySelector("#text-error"),
  providers: document.querySelector(".provider-picker"),
  models: document.querySelector(".model-picker"),
  customModelField: document.querySelector(".custom-model-field"),
  customModelLabel: document.querySelector("#custom-model-label"),
  customModel: document.querySelector("#custom-model-input"),
  signature: document.querySelector("#signature-input"),
  fonts: document.querySelector(".font-picker"),
  copy: document.querySelector("#copy-button"),
  save: document.querySelector("#save-button")
};

function brandMarkup(provider, exportMode = false) {
  const info = PROVIDERS[provider];
  if (!info?.logo) return `<span class="custom-brand-mark">自</span>`;
  return `<img alt="${info.label} logo" class="brand-logo" draggable="false" src="${asset(info.logo)}" data-export-image="${exportMode}">`;
}

function cardMarkup() {
  const byline = makeExcerptByline(state.userSignature);
  const fontSize = fontSizeFor(state.text);
  const density = densityFor(state.text, state.question);
  const question = state.question.trim();
  const customStyle = state.template === "custom" && state.customBackground
    ? ` style="--custom-background:url(${state.customBackground})"`
    : "";
  return `<article aria-label="AI 回复分享卡片预览" class="share-card template-${state.template} font-${state.fontStyle} ${density}"${customStyle}>
    <header class="card-question ${question ? "" : "is-empty"}">
      <img class="qa-mark" src="${asset("art/qa-mark.png")}" alt="Q&A" draggable="false">
      ${question ? `<p class="question-copy"></p>` : ""}
    </header>
    <div class="card-copy-frame"><p class="card-copy" style="font-size:${fontSize}px"></p></div>
    <footer class="card-credit">
      ${byline ? `<span class="user-signature"></span>` : "<span></span>"}
      <div class="credit-lockup">${brandMarkup(state.provider)}<span class="attribution"></span></div>
    </footer>
  </article>`;
}

function populateCard(card) {
  card.querySelector(".question-copy")?.append(document.createTextNode(state.question.trim()));
  card.querySelector(".card-copy")?.append(document.createTextNode(state.text.trim() || "在这里放入一段值得分享的 AI 回答。"));
  card.querySelector(".user-signature")?.append(document.createTextNode(makeExcerptByline(state.userSignature)));
  card.querySelector(".attribution")?.append(document.createTextNode(makeAttribution(state)));
}

function renderCard() {
  els.scaler.innerHTML = cardMarkup();
  populateCard(els.scaler.firstElementChild);
  fitCard();
  syncScale();
  const length = visibleLength(state.text);
  const dimensions = `${CARD_WIDTH} × ${currentCardHeight}`;
  els.counter.textContent = `${length} 字 · ${currentFontSize}px · ${dimensions}`;
  els.previewSize.textContent = currentCardHeight === CARD_MIN_HEIGHT
    ? `3:4 · ${dimensions}`
    : `自适应长卡 · ${dimensions}`;
  const valid = canExport(state.text);
  els.error.hidden = length <= MAX_TEXT_LENGTH;
  if (length > MAX_TEXT_LENGTH) els.error.textContent = "还需精简 " + (length - MAX_TEXT_LENGTH) + " 字才能导出。";
  els.text.classList.toggle("is-error", length > MAX_TEXT_LENGTH);
  els.copy.disabled = !valid;
  els.save.disabled = !valid;
}

function fitCard() {
  const card = els.scaler.querySelector(".share-card");
  const copy = card.querySelector(".card-copy");
  let fontSize = fontSizeFor(state.text);
  card.style.height = "auto";
  card.style.minHeight = `${CARD_MIN_HEIGHT}px`;
  copy.style.fontSize = `${fontSize}px`;

  while (card.scrollHeight > CARD_MIN_HEIGHT && fontSize > MIN_FONT_SIZE) {
    fontSize = Math.max(MIN_FONT_SIZE, fontSize - 2);
    copy.style.fontSize = `${fontSize}px`;
  }

  const measuredHeight = Math.max(CARD_MIN_HEIGHT, card.scrollHeight);
  currentCardHeight = Math.ceil(measuredHeight / 20) * 20;
  currentFontSize = fontSize;
  card.style.height = `${currentCardHeight}px`;
  card.style.minHeight = `${currentCardHeight}px`;
}

function syncScale() {
  const width = els.viewport.clientWidth;
  if (!width) return;
  const scale = width / CARD_WIDTH;
  els.scaler.style.width = `${CARD_WIDTH}px`;
  els.scaler.style.height = `${currentCardHeight}px`;
  els.scaler.style.transform = `scale(${scale})`;
  els.viewport.style.height = `${currentCardHeight * scale}px`;
}

function button(group, label, value, selected, extraClass = "") {
  const el = document.createElement("button");
  el.type = "button";
  el.role = "radio";
  el.dataset.value = value;
  el.className = `${group}-option ${extraClass} ${selected ? "is-selected" : ""}`.trim();
  el.setAttribute("aria-checked", String(selected));
  el.setAttribute("aria-label", label);
  return el;
}

function renderTemplates() {
  els.templates.replaceChildren(...TEMPLATES.map(([value, label]) => {
    const el = button("template", label, value, state.template === value);
    el.innerHTML = `<span class="template-swatch swatch-${value}"></span><span>${label}</span>`;
    if (value === "custom" && state.customBackground) {
      el.querySelector(".template-swatch").style.backgroundImage = `linear-gradient(rgba(250,248,244,.35), rgba(250,248,244,.35)), url(${state.customBackground})`;
    }
    return el;
  }));
  els.backgroundRow.hidden = state.template !== "custom";
  els.backgroundName.textContent = state.customBackground ? "已载入当前背景" : "图片不会上传";
}

function renderProviders() {
  els.providers.replaceChildren(...Object.entries(PROVIDERS).map(([value, info]) => {
    const el = button("provider", info.label, value, state.provider === value);
    el.title = info.label;
    el.innerHTML = `${brandMarkup(value)}<span class="provider-name">${info.label}</span>`;
    return el;
  }));
}

function renderModels() {
  const models = PROVIDERS[state.provider]?.models || [];
  const options = [["", "仅标品牌"], ...models.map((name) => [name, name]), ["__custom__", "其他型号"]];
  const selected = state.modelName === "__custom__" ? "__custom__" : state.modelName;
  els.models.replaceChildren(...options.map(([value, label]) => {
    const el = button("model", label, value, selected === value);
    el.textContent = label;
    return el;
  }));
  const custom = state.provider === "custom" || state.modelName === "__custom__";
  els.customModelField.hidden = !custom;
  els.customModelLabel.textContent = state.provider === "custom" ? "自定义来源或型号" : "其他型号";
}

function renderFonts() {
  els.fonts.replaceChildren(...FONTS.map(([value, label, note]) => {
    const el = button("font", label, value, state.fontStyle === value, `font-sample-${value}`);
    el.innerHTML = `<span>${label}</span><small>${note}</small>`;
    return el;
  }));
}

function syncInputs() {
  els.question.value = state.question;
  els.text.value = state.text;
  els.signature.value = state.userSignature;
  els.customModel.value = state.customModel || state.customName;
}

function renderAll() {
  renderTemplates();
  renderProviders();
  renderModels();
  renderFonts();
  syncInputs();
  renderCard();
}

function selectHandler(container, callback) {
  container.addEventListener("click", (event) => {
    const target = event.target.closest("button[data-value]");
    if (!target) return;
    callback(target.dataset.value);
  });
}

selectHandler(els.templates, (value) => {
  state.template = value;
  renderTemplates();
  renderCard();
  if (value === "custom" && !state.customBackground) els.backgroundFile.click();
});
selectHandler(els.providers, (value) => {
  state.provider = value;
  state.modelName = "";
  state.customModel = "";
  state.customName = "";
  renderProviders();
  renderModels();
  renderCard();
});
selectHandler(els.models, (value) => { state.modelName = value; renderModels(); renderCard(); });
selectHandler(els.fonts, (value) => {
  state.fontStyle = value;
  renderFonts();
  renderCard();
  if (value === "mingchao") {
    document.fonts.load('38px "Echo Huiwen Mincho"').then(() => {
      if (state.fontStyle === "mingchao") renderCard();
    });
  }
});

els.question.addEventListener("input", (event) => { state.question = event.target.value; renderCard(); });
els.text.addEventListener("input", (event) => { state.text = event.target.value; renderCard(); });
els.signature.addEventListener("input", (event) => { state.userSignature = event.target.value; renderCard(); });
els.customModel.addEventListener("input", (event) => {
  if (state.provider === "custom") state.customName = event.target.value;
  else state.customModel = event.target.value;
  renderCard();
});

els.backgroundButton.addEventListener("click", () => els.backgroundFile.click());
els.backgroundFile.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!["image/png","image/jpeg","image/webp"].includes(file.type)) {
    notice("请选择 PNG、JPG 或 WebP 图片", "error");
    event.target.value = "";
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    notice("背景图不能超过 10MB", "error");
    event.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    state.customBackground = String(reader.result || "");
    state.template = "custom";
    renderTemplates();
    renderCard();
    els.backgroundName.textContent = file.name;
  };
  reader.onerror = () => notice("背景图读取失败，请换一张图片", "error");
  reader.readAsDataURL(file);
});

new ResizeObserver(syncScale).observe(els.viewport);

const dataUrlCache = new Map();
async function toDataUrl(url) {
  if (url.startsWith("data:")) return url;
  if (dataUrlCache.has(url)) return dataUrlCache.get(url);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`资源加载失败：${response.status}`);
  const blob = await response.blob();
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  dataUrlCache.set(url, dataUrl);
  return dataUrl;
}

const imageCache = new Map();
async function loadCanvasImage(url) {
  if (imageCache.has(url)) return imageCache.get(url);
  const promise = toDataUrl(url).then((dataUrl) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = dataUrl;
  }));
  imageCache.set(url, promise);
  return promise;
}

function scaledRect(element, cardRect, scale) {
  const rect = element.getBoundingClientRect();
  return {
    x: (rect.left - cardRect.left) / scale,
    y: (rect.top - cardRect.top) / scale,
    width: rect.width / scale,
    height: rect.height / scale
  };
}

function drawImageCover(context, image, width, height) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

async function drawTintedImage(context, element, cardRect, scale, color) {
  const image = await loadCanvasImage(element.src);
  const rect = scaledRect(element, cardRect, scale);
  const buffer = document.createElement("canvas");
  buffer.width = Math.max(1, Math.ceil(rect.width));
  buffer.height = Math.max(1, Math.ceil(rect.height));
  const bufferContext = buffer.getContext("2d");
  bufferContext.drawImage(image, 0, 0, buffer.width, buffer.height);
  bufferContext.globalCompositeOperation = "source-in";
  bufferContext.fillStyle = color;
  bufferContext.fillRect(0, 0, buffer.width, buffer.height);
  context.save();
  context.globalAlpha = Number.parseFloat(getComputedStyle(element).opacity) || 1;
  context.drawImage(buffer, rect.x, rect.y, rect.width, rect.height);
  context.restore();
}

function drawDomText(context, element, cardRect, scale) {
  const node = [...element.childNodes].find((child) => child.nodeType === Node.TEXT_NODE);
  if (!node?.textContent) return;
  const style = getComputedStyle(element);
  const fontSize = Number.parseFloat(style.fontSize);
  context.save();
  context.fillStyle = style.color;
  context.globalAlpha = Number.parseFloat(style.opacity) || 1;
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = "alphabetic";
  const baselineAscent = context.measureText("国Ag").actualBoundingBoxAscent || fontSize * .82;
  const lines = new Map();
  let offset = 0;

  for (const character of [...node.textContent]) {
    const nextOffset = offset + character.length;
    const range = document.createRange();
    range.setStart(node, offset);
    range.setEnd(node, nextOffset);
    const rect = range.getBoundingClientRect();
    offset = nextOffset;
    if (!rect.width && !rect.height) continue;
    const top = (rect.top - cardRect.top) / scale;
    const key = Math.round(top * 2) / 2;
    if (!lines.has(key)) lines.set(key, []);
    lines.get(key).push({ character, x: (rect.left - cardRect.left) / scale });
  }

  for (const [top, characters] of lines) {
    const baseline = top + baselineAscent;
    for (const item of characters) context.fillText(item.character, item.x, baseline);
  }
  context.restore();
}

function drawRule(context, x, y, width, color, thickness = 1) {
  context.fillStyle = color;
  context.fillRect(x, y, width, Math.max(1, thickness));
}

function drawPseudoRule(context, element, cardRect, scale) {
  const rect = scaledRect(element, cardRect, scale);
  const style = getComputedStyle(element, "::before");
  const width = Number.parseFloat(style.width) || 0;
  const height = Number.parseFloat(style.height) || 1;
  const left = style.left === "auto" ? rect.width - width - (Number.parseFloat(style.right) || 0) : Number.parseFloat(style.left) || 0;
  const top = Number.parseFloat(style.top) || 0;
  context.save();
  context.globalAlpha = (Number.parseFloat(getComputedStyle(element).opacity) || 1) * (Number.parseFloat(style.opacity) || 1);
  drawRule(context, rect.x + left, rect.y + top, width, style.backgroundColor, height);
  context.restore();
}

async function drawCardToCanvas(canvas) {
  const card = els.scaler.querySelector(".share-card");
  const cardRect = card.getBoundingClientRect();
  const scale = cardRect.width / CARD_WIDTH;
  const context = canvas.getContext("2d");
  const cardStyle = getComputedStyle(card);
  context.fillStyle = cardStyle.backgroundColor;
  context.fillRect(0, 0, CARD_WIDTH, currentCardHeight);

  const backgroundPath = state.template === "paper"
    ? "textures/paper-light.jpg"
    : state.template === "ins" ? "textures/ins-silver.jpg" : "";
  if (backgroundPath) drawImageCover(context, await loadCanvasImage(asset(backgroundPath)), CARD_WIDTH, currentCardHeight);
  if (state.template === "custom" && state.customBackground) {
    drawImageCover(context, await loadCanvasImage(state.customBackground), CARD_WIDTH, currentCardHeight);
    context.fillStyle = "rgba(250,248,244,.78)";
    context.fillRect(0, 0, CARD_WIDTH, currentCardHeight);
  }

  if (state.template === "noir") {
    context.strokeStyle = "rgba(234,217,181,.08)";
    context.lineWidth = 4;
    context.strokeRect(2, 2, CARD_WIDTH - 4, currentCardHeight - 4);
  } else if (state.template === "ins") {
    context.strokeStyle = "rgba(20,20,20,.12)";
    context.lineWidth = 2;
    context.strokeRect(1, 1, CARD_WIDTH - 2, currentCardHeight - 2);
  }

  const cardColor = cardStyle.color;
  const question = card.querySelector(".card-question");
  const questionRect = scaledRect(question, cardRect, scale);
  const questionStyle = getComputedStyle(question);
  const borderWidth = Number.parseFloat(questionStyle.borderBottomWidth) || 1;
  drawRule(context, questionRect.x, questionRect.y + questionRect.height - borderWidth, questionRect.width, questionStyle.borderBottomColor, borderWidth);
  await drawTintedImage(context, card.querySelector(".qa-mark"), cardRect, scale, cardColor);
  const questionCopy = card.querySelector(".question-copy");
  if (questionCopy) drawDomText(context, questionCopy, cardRect, scale);
  drawDomText(context, card.querySelector(".card-copy"), cardRect, scale);

  const credit = card.querySelector(".card-credit");
  drawPseudoRule(context, credit, cardRect, scale);
  const signature = card.querySelector(".user-signature");
  if (signature) {
    drawPseudoRule(context, signature, cardRect, scale);
    drawDomText(context, signature, cardRect, scale);
  }

  const logo = card.querySelector(".brand-logo");
  if (logo) {
    await drawTintedImage(context, logo, cardRect, scale, cardColor);
  } else {
    const customMark = card.querySelector(".custom-brand-mark");
    const markRect = scaledRect(customMark, cardRect, scale);
    context.strokeStyle = getComputedStyle(customMark).borderColor;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(markRect.x + markRect.width / 2, markRect.y + markRect.height / 2, markRect.width / 2 - 1, 0, Math.PI * 2);
    context.stroke();
    drawDomText(context, customMark, cardRect, scale);
  }
  drawDomText(context, card.querySelector(".attribution"), cardRect, scale);
}

async function cardBlob() {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = currentCardHeight;
  await drawCardToCanvas(canvas);
  return await new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG 生成失败")), "image/png"));
}

function notice(message, type = "success") {
  document.querySelector(".notice")?.remove();
  const el = document.createElement("div");
  el.className = `notice notice-${type}`;
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}

function downloadBlob(blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `回声卡-${Date.now()}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function withBusy(task) {
  els.copy.disabled = true;
  els.save.disabled = true;
  try { await task(); }
  catch (error) { notice(error?.message || "生成失败，请重试", "error"); }
  finally { renderCard(); }
}

els.copy.addEventListener("click", () => withBusy(async () => {
  const blob = await cardBlob();
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    notice("已复制，去微信粘贴即可");
  } catch {
    downloadBlob(blob);
    notice("无法写入剪贴板，已改为下载 PNG", "info");
  }
}));

els.save.addEventListener("click", () => withBusy(async () => {
  downloadBlob(await cardBlob());
  notice("PNG 已保存");
}));

renderAll();

if (captureMessage) notice(captureMessage, "info");
