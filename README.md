# opencode-go-switcher

一个本地 DSH（DeepSeek Harness）Web 插件：在对话页底部的状态栏（composer dock）放一个按钮，点开后可以切换当前 `opencode-go` 使用的 API Key，并实时查看每个 Key 的 OpenCode Go 剩余额度。

## 功能

- 在 DSH Web 对话页底部状态栏（`conversation.composer.dock`）添加“OpenCode Go”按钮；点击展开下拉面板，不占用侧边栏底部的余额控件位置。
- 列出三个预置 Key：`OPENCODE_GO_API_KEY`、`OPENCODE_GO_API_KEY_2`、`OPENCODE_GO_API_KEY_3`。
- 显示每个 Key 的 OpenCode Go 五小时滚动、每周、每月用量（接口返回的是已用百分比，界面显示剩余百分比，并显示周期重置时间）。
- 一键切换当前生效的 Key：通过 DSH 的 `llm-pi-ai` 设置把 `providers.opencode-go.apiKeyEnv` 指向对应的凭据引用，下一次模型请求生效，无需重启。
- 面板打开且页面可见时定时刷新（30 秒），可手动刷新；请求过程中不会并发重叠；关闭面板或离开时清理定时器。
- 所有远端请求由 Host 侧同源路由代理，浏览器不接触 Key 明文；接口不返回上游原始响应和 Key 值。

## 安装

前提：DSH Desktop 已安装并正在使用 `desktop` profile。以下命令使用 DSH 自带 CLI（以 `link:` 方式链接本地目录，便于修改后重新加载）：

```powershell
D:\DSH\resources\runtime\cli\bin\dsh.cmd plugin --profile desktop add 'link:C:/Users/k/Desktop/desktop_clear/opencode-go-switcher'
```

安装会更新 `C:\Users\k\.dsh\profiles\desktop\package.json` 的依赖与 profile bundles，由插件管理器完成兼容性校验。安装后插件会通过 HMR 加载；在本机实测中，修改以 `link:` 安装的 `client.js` 也被 HMR 自动应用了，如果界面未出现，重新加载 DSH 页面或重启 DSH Desktop。

## 使用

1. 点击对话页底部状态栏的“OpenCode Go”按钮。
2. 面板中会列出三个 Key，以及各自剩余的五小时/每周/每月百分比和重置时间。
3. 点击某个 Key 旁的“切换”按钮，插件会更新设置；切换成功后当前 Key 高亮，后续模型请求使用新 Key。
4. 点击刷新按钮立即重新获取三个 Key 的用量；状态栏会显示最近刷新时间或错误信息。
5. 点击空白处、按 Escape 或再次点击按钮关闭面板。

三个 Key 可能属于不同的 OpenCode 账户/工作区，Go 额度彼此独立，因此插件分别展示，不做求和。OpenCode Go 的额度窗口为：五小时滚动窗口（占月度额度的 20%）、每周窗口（占月度额度的 50%）和月度周期；百分比是该周期的**已用比例**，界面显示的剩余比例为 `100 - 已用百分比`。

## 安全与隐私

- 浏览器只请求同源地址 `GET /opencode-go-usage`，该路由只允许 GET，不接受客户端传入的上游 URL 或凭据引用，不添加 CORS 头。
- Host 仅通过 `ctx.credentials.resolve(ref)` 读取三个白名单引用，每个请求实时解析；Key 只发送给 `https://opencode.ai/inference/go/v1/usage`。
- 路由只返回清洗后的 `rolling`/`weekly`/`monthly` 的 `status`、`percent`、`resetsAt`，不返回 Key、上游原始响应或任意未知字段。
- 客户端不读取凭据文件，不把 Key 或凭据写入浏览器存储、DOM 或日志；切换 Key 只通过 `remote.settings.mutate` 修改 `apiKeyEnv` 引用名。

## 限制

- OpenCode Go 当前提供的是 API Key 的 Go 用量接口，没有可用于 API Key 认证的账户余额/积分接口；本插件只显示 Go 用量，不显示账户余额。
- 不管理 Key 的添加/删除/编辑，也不做自动轮换或并发额度汇总；只切换三个预置引用。
- 不改变模型、地址或 provider 的其他配置；如果 `opencode-go` provider 不存在或设置不可写，界面会显示错误。
- 上游错误码 401（Key 无效）、403（无 Go 订阅或无权限）和其他错误会以安全文案显示。

## 文件

- `index.js`：Host 侧路由（`/opencode-go-usage`）、凭据解析、上游请求、清洗和缓存。
- `client.js`：浏览器侧 DSH 客户端插件（对话底栏按钮和下拉面板）。
- `cordis.patch.yml`、`package.json`：DSH 本地 bundle 声明。
- `test/host.test.mjs`、`test/client.test.mjs`：使用 Node 内置测试运行器的离线测试（注入假 fetch/时钟/定时器，不访问真实网络）。
- `SPEC.md`、`AGENTS.md`：需求规格与开发约束。

## 开发与测试

在插件目录使用 Node 24：

```powershell
node --check index.js
node --check client.js
node --test test/host.test.mjs test/client.test.mjs
deslop-please --lang js
```

离线测试使用注入的假 fetch、假时钟和假定时器，不读取真实凭据，也不访问网络。`deslop-please` 为仓库要求的静态检查；如果环境未安装可在 DSH 仓库构建工具目录中运行。
