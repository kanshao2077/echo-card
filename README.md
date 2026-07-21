# 回声卡

把值得分享的 AI 回答优先排成 1080 × 1440 的文字卡片；长内容会自动延长，不再裁切，并可复制到剪切板或下载 PNG。

在线使用：<https://kanshao2077.github.io/echo-card/>

## 功能

- 编辑提问、AI 回答和用户署名
- 米白、黑金、纸张、INS 白和自定义背景五种模板
- ChatGPT、Claude、Gemini、DeepSeek 与自定义来源
- 热门模型选项与多种中文字体
- 复制到剪切板或下载 PNG

所有内容只在当前浏览器页面中处理，不会上传服务器，也不会保存对话历史。

## 本地运行

```bash
npm run serve
```

打开 <http://127.0.0.1:4173/>。

## 验证与构建

```bash
npm test
npm run build
```

推送到 `main` 分支后，GitHub Actions 会自动将 `dist` 发布到 GitHub Pages。
