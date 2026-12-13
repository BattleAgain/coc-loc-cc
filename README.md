# MeNav · 个人导航

[在线使用](https://coc.loc.cc/) · [MIT 许可](LICENSE) · [源码](src/)

静态导航页，支持多引擎搜索、站点筛选、拖动或点选交换顺序、明暗主题与本地二维码识别。按 `/` 聚焦，`E` 整理，`Esc` 退出。输入 `bd 天气` 可临时使用百度。排序与偏好保存在当前浏览器。相机需要 HTTPS 或 localhost。

## 发布与维护

首次将本包全部内容（包括隐藏的 `.github`、`.gitignore`、`.nojekyll`）复制到原仓库根目录，不要套子目录，不要覆盖原 `.git`。保留 Pages 的 `main` / 根目录和 `CNAME`。建议使用 Git 提交，避免网页上传遗漏隐藏文件。不要把 ZIP 本身上传代替源码。

**每次发布必须把可读源码与对应生成物一起提交。** 修改链接和搜索引擎用 `src/data.js`，页面和样式在 `src/page.html`、`src/style.css`，交互逻辑在 `src/main.js`、`src/scanner.js`，构建逻辑及图标映射在 `build.mjs`。不要直接修改根目录的生成文件。

Node.js 22，仓库根目录执行：

```sh
npm ci
npm run build
git add -A
git diff --cached --stat
npm run check
```

检查暂存内容后提交并发起 PR。用 `python3 -m http.server 8080 --bind 127.0.0.1` 在 localhost 预览。不要提交密钥或私有链接。

每次 push 和 PR，GitHub Actions 都会重新构建，比较 `index.html`、`scanner.js`、`decode.js` 和两份第三方许可文件。首次运行后，管理员请在 Settings → Rules → Rulesets 为 main 建立启用的分支规则，要求通过 PR 合并，要求状态检查 `verify-source` 通过，不允许绕过。未启用规则时检查只报告失败，不会阻止直接发布。回滚请整次 revert，勿单独替换首页。

## 许可

项目原创部分采用 MIT。jsQR 采用 Apache-2.0（见 jsQR-LICENSE.txt，构建时打包压缩为 Worker），Lucide 图标见 Lucide-LICENSE.txt。外部网站和商标不在本项目授权范围内。
