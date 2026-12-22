# 回声卡

将网页摘录或 AI 回答制成分享卡片。默认尺寸为 1080 × 1440，长文会自动增加卡片高度，支持复制图片和下载 PNG。

[使用网页版](https://kanshao2077.github.io/echo-card/) · [下载 Chrome 扩展](https://github.com/kanshao2077/echo-card/releases/latest) · [扩展隐私政策](./PRIVACY.md)

## 使用 Chrome 扩展

1. 使用 Chrome 112 或更高版本。下载 `EchoCard-0.1.0.zip`，解压到固定的文件夹。
2. 打开 `chrome://extensions/`，开启「开发者模式」，点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的文件夹。
3. 在网页上选中文字，右键选择「用回声卡制作图片」。也可以点击工具栏图标，自己输入文字。
4. 检查来源、提问、正文与署名，选择样式，再点击「复制图片」或「下载」。单张卡片最多导出 2000 字。

扩展会根据支持的对话网页域名预选来源。选文通过浏览器会话存储临时传递，编辑页读取后移除。提问和具体型号可以手动填写。扩展使用本机字体，外观会随设备有所差异。

## 功能

- 编辑提问、AI 回答和用户署名
- 米白、黑金、纸张、INS 白和自定义背景五种模板
- ChatGPT、Claude、Gemini、DeepSeek 与自定义来源
- 热门模型选项与多种中文字体
- 复制到剪贴板或下载 PNG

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

`npm run build` 生成网页版。推送到 `main` 后，GitHub Actions 会将网页版发布到 GitHub Pages。

运行 `npm run build:extension` 可生成 Chrome 扩展，构建完成后在 Chrome 加载 `dist` 文件夹。两种构建都会重新生成 `dist`，打包扩展时请确认 `manifest.json` 位于 ZIP 根目录。
