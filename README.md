# dsh-opencode-go-switcher

一个 DSH（DeepSeek Harness）Web 插件：在对话页底部的状态栏（composer dock）放一个按钮，点开后可以切换当前 `opencode-go` 使用的 API Key，一次添加或删除多个 Key，并同时查看所有 Key 的 OpenCode Go 剩余额度。

## 功能

- 在 DSH Web 对话页底部状态栏（`conversation.composer.dock`）添加“OpenCode Go”按钮；点击后面板从**左上角**展开（面板右缘对齐触发按钮右缘、向上向左展开并钳制在视口内），不占用侧边栏底部的余额控件位置。
- 固定白名单支持六个凭据引用：`OPENCODE_GO_API_KEY`、`OPENCODE_GO_API_KEY_2`、`OPENCODE_GO_API_KEY_3`、`OPENCODE_GO_API_KEY_4`、`OPENCODE_GO_API_KEY_5`、`OPENCODE_GO_API_KEY_6`。基础三个始终显示，`_4`–`_6` 仅在已配置或当前生效时显示。
- 同时显示所有已配置 Key 的 OpenCode Go 五小时滚动、每周、每月用量（接口返回的是已用百分比，界面显示剩余百分比，并把各自的重置时间显示在该额度后面）；Host 并行拉取所有已配置 Key，一次刷新即可看到全部 Key 的额度。每个额度旁有一个小圆环：绿色表示剩余可用额度，红色表示已用额度。
- 一键切换当前生效的 Key：通过 DSH 的 `llm-pi-ai` 设置把 `providers.opencode-go.apiKeyEnv` 指向对应的凭据引用，下一次模型请求生效，无需重启。
- 自动配置提供方：插件加载、打开面板或刷新设置时，如果当前 profile 缺少 `opencode-go` 提供方或其 `apiKeyEnv`，会自动补上最小配置（优先指向已经保存了 Key 的白名单引用，没有 Key 时使用 `OPENCODE_GO_API_KEY`）；已有提供方配置不会被覆盖，默认模型也不会被修改。
- 一次添加多个 Key：面板内粘贴一个或多个 API Key（每行一个，或用空格/逗号分隔）后，通过 `remote.credentials.describe` 重新读取槽位，按顺序写入空闲且可写的槽位；空闲槽位不足时整批拒绝，写入中途失败会报告已写入的槽位；绝不覆盖已有槽位。
- 删除 Key：已配置且非当前生效的 Key 可删除；先内联确认，再通过 Host 路由调用 `credentials.unset` 清除凭据并移除该 Key 的本地显示别名。当前生效的 Key 不能删除，需先切换到其他 Key；失败时显示安全文案，不回显 Key 值。
- 给任意 Key（包括当前生效的 Key）设置仅用于显示的别名；别名保存在浏览器 `localStorage` 的插件命名空间（`opencode-go-switcher:labels`）中，可重置。
- 当前生效的 Key 在面板顶部以摘要卡展示三个窗口的剩余额度；面板默认收起，只显示当前 Key 状态，右上角按钮可展开/收起完整 Key 列表（重新打开面板会回到默认收起状态）。展开后完整列表**一次最多显示两行**，按两行一页分组，滚动后平滑吸附到最近的一页（带高度过渡，类似机械旋钮的档位感）。每行的重命名、显示/复制、删除等次要操作收进“更多操作（⋯）”菜单，窄屏（≤600px）自动改为底部抽屉式面板。
- 单个 Key 的额度请求失败只影响该 Key 所在行，不会让整个面板失效；只要设置可用，其他 Key 仍可切换。设置本身不可读时显示横幅并禁用切换。
- 面板打开且页面可见时每 60 秒刷新一次额度；设置只在打开、手动刷新、恢复可见和操作后读取；Host 为每个 Key 缓存 90 秒并合并并发请求；关闭面板或离开时收敛定时器并中止在途请求。
- 所有远端额度请求由 Host 侧同源路由代理；浏览器不读取凭据文件，也不持久化或记录 Key 明文。添加或删除 Key 时输入框只在提交瞬间使用输入值，提交时同步清空。

## 安装

适用于 DSH Desktop 和 DSH Web（`dsh web`），支持 DSH 0.2.1-rc.3 以及 0.3.0-rc.5 及以上版本（插件会自动适配两个版本的路由准入方式）。DSH Desktop 使用 `desktop` profile，`dsh web` 默认使用 `web` profile；使用自定义 profile 时，把下面示例中的 `desktop` / `web` 换成实际 profile 名称。

在 DSH Desktop 的「插件 → 添加插件」中填入仓库地址：

```text
https://github.com/kyl126/dsh-opencode-go-switcher
```

Desktop 也可以使用 DSH 自带 CLI（Desktop 的 `desktop` profile 由应用管理，建议优先使用应用内安装）：

```powershell
dsh plugin --profile desktop add https://github.com/kyl126/dsh-opencode-go-switcher
```

DSH Web 使用 CLI 安装到当前 Web profile（默认 `web`）：

```powershell
dsh plugin --profile web add https://github.com/kyl126/dsh-opencode-go-switcher
```

安装后插件会通过 HMR 加载；如果界面未出现，请刷新 DSH 页面或重启 DSH。不同 profile 的提供方配置互不影响；Key 凭据库是共享的，一个 profile 里添加的 Key 可以被另一个 profile 引用。

### 首次使用：自动配置 opencode-go 提供方

安装并加载插件后，如果当前 profile 还没有 `opencode-go` 提供方，或提供方缺少 `apiKeyEnv`，插件会在加载、打开面板或刷新设置时自动补上最小配置，不需要手工改 `cordis.patch.yml`。已经用插件或 DSH 在某个白名单引用（`OPENCODE_GO_API_KEY` 或 `_2`–`_6`）下保存了 Key 时，会自动指向已有的引用；还没有任何 Key 时使用 `OPENCODE_GO_API_KEY`，之后在插件里添加 Key 即可。

插件只补缺失的提供方或 `apiKeyEnv`：**不会覆盖已有提供方配置，也不会修改默认模型**。如果当前 profile 的设置只读、自动写入失败，或你希望手工配置，可以在「设置 → 模型」中添加 `opencode-go` 提供方，或在当前 profile 的 `cordis.patch.yml` 中加入下面的配置（`apiKeyEnv` 替换成已配置的引用；如果已经有 `id: llm-pi-ai` 条目，把 `providers.opencode-go` 合并进去即可，不要重复追加整段）：

```yaml
- id: llm-pi-ai
  config:
    providers:
      opencode-go:
        apiKeyEnv: OPENCODE_GO_API_KEY
```

DSH Desktop 的配置路径是 `%USERPROFILE%\.dsh\profiles\desktop\cordis.patch.yml`，`dsh web` 默认是 `%USERPROFILE%\.dsh\profiles\web\cordis.patch.yml`；自定义 profile 使用对应目录。`opencode-go` 提供方不会自动修改默认模型，请在「设置 → 模型」或模型选择器里选择需要的 OpenCode Go 模型。若自动补全失败且没有手动配置，面板会提示“缺少 opencode-go 提供方或其 apiKeyEnv 设置”。

## 使用

1. 点击对话页底部状态栏的“OpenCode Go”按钮；面板默认收起，只显示当前生效 Key 的摘要；点击右上角展开按钮查看完整列表。
2. 展开后列表一次最多显示两行，可滚动查看其余 Key，滚动结束后会平滑吸附到最近的两个 Key；面板中会列出基础三个 Key，以及已配置或当前生效的额外 Key，同时显示各自剩余的五小时/每周/每月百分比，并在每个额度后面显示对应的重置时间；每个额度旁的小圆环以绿色表示剩余可用额度、红色表示已用额度。
3. 点击某个 Key 旁的“切换”按钮，插件会更新设置；切换成功后当前 Key 高亮，后续模型请求使用新 Key。仅这一显式按钮会调用 `settings.mutate`，插件不会自动切换 Key。
4. 点击“添加 Key”粘贴一个或多个新的 Key 并提交：插件重新检查六个槽位，按顺序写入空闲且可写的槽位，然后刷新所有 Key 的额度；不会切换当前 Key，也不会修改 `apiKeyEnv`。输入框在提交前清空，Key 明文不进入控制器状态、页面文本、存储或日志。
5. 点击某个已配置且非当前生效 Key 旁的“删除”：先在行内确认，再清除该槽位的凭据；该 Key 的本地显示别名一并移除，随后刷新额度。当前生效的 Key 的删除按钮处于禁用状态，请先切换到其他 Key。
6. 点击 Key 所在行的“重命名”可设置显示别名（最长 32 个字符）；别名仅用于区分 Key，不改变凭据、当前 Key 或设置，可点击“重置名称”恢复显示引用名。
7. 点击刷新按钮立即重新获取所有已配置 Key 的用量；状态栏会显示最近刷新时间或错误信息。
8. 点击空白处、按 Escape 或再次点击按钮关闭面板。重命名输入框内按 Escape 只取消重命名。

六个 Key 可能属于不同的 OpenCode 账户/工作区，Go 额度彼此独立，因此插件分别展示，不做求和。OpenCode Go 的额度窗口为：五小时滚动窗口（占月度额度的 20%）、每周窗口（占月度额度的 50%）和月度周期；百分比是该周期的**已用比例**，界面显示的剩余比例为 `100 - 已用百分比`。

## 安全与隐私

- 浏览器只请求同源地址 `GET /opencode-go-usage` 获取额度；该路由只允许 GET，不接受客户端传入的上游 URL 或凭据引用，不添加 CORS 头。
- Host 仅通过 `ctx.credentials.resolve(ref)` 读取六个白名单引用，每个请求实时解析；Key 只发送给 `https://opencode.ai/zen/go/v1/usage`。
- 额度路由只返回清洗后的 `rolling`/`weekly`/`monthly` 的 `status`、`percent`、`resetsAt`，不返回 Key、上游原始响应或任意未知字段。Host 永不读取凭据文件。
- 客户端同样永不读取凭据文件。添加 Key 时客户端先通过 `remote.credentials.describe` 检查槽位，再经同源 `POST /opencode-go-key` 由 Host 调用 `ctx.credentials.set(ref, value)` 写入；Host 会重新检查槽位，响应不包含 Key 值。输入值在提交时同步从输入框读取并清空，不进入控制器状态、React 状态、存储、标签、DOM 文本、ARIA 或日志。
- 删除 Key 只通过同源 `POST /opencode-go-key-delete`：Host 重新检查该引用已配置且可写，拒绝删除当前生效的 Key，然后调用 `ctx.credentials.unset(ref)`；响应不包含任何 Key 值，也不回显被删除的值。
- 切换 Key 只通过 `remote.settings.mutate` 修改 `apiKeyEnv` 引用名；此外，仅当当前 profile 缺少 `opencode-go` 提供方或其 `apiKeyEnv` 时，插件会在加载、打开面板或刷新设置时自动补上这项配置（不覆盖已有配置）。添加、删除 Key 和重命名都不调用 `settings.mutate`，也不会改变已有 `apiKeyEnv` 或自动切换当前 Key。
- 在 DSH 0.3 及以上版本中，四个路由声明 DSH WebServer 的 `auth: 'required'` 准入，只接受已认证的同源请求；在 DSH 0.2.x 中沿用 `connection.requestRejection` 校验受信任连接。`GET /opencode-go-key-value` 只在用户显式点击“显示值”后返回所选单个白名单引用的当前值，值仅保存在瞬时状态，关闭面板、隐藏或切换后立即清除。
- 显示别名是非敏感数据，只保存到 `localStorage` 的 `opencode-go-switcher:labels` 命名空间（异常时回退到内存）；标签经过 trim、去控制字符和长度上限处理，由 React 作为纯文本渲染。

## 限制

- OpenCode Go 当前提供的是 API Key 的 Go 用量接口，没有可用于 API Key 认证的账户余额/积分接口；本插件只显示 Go 用量，不显示账户余额。
- 不提供覆盖已有 Key 值或编辑已存 Key 值的功能；可删除已配置且非当前生效的 Key；也不做自动轮换或并发额度汇总。重命名只改变本地显示别名。
- 不改变模型、地址或 provider 的其他配置；如果 `opencode-go` provider 不存在或设置不可写，界面会显示错误；设置只读时仍可添加/删除 Key（它们不修改设置）。
- 上游错误码 401（Key 无效）、403（无 Go 订阅或无权限）和其他错误会以安全文案显示；单个 Key 的额度错误只显示在该行，不会阻断其他 Key 的切换。
- 删除当前生效的 Key 被禁止，需先显式切换到另一个 Key；这是为了避免留下指向空凭据的 provider 配置。

## 文件

- `index.js`：Host 侧路由（`/opencode-go-usage`、`/opencode-go-key`、`/opencode-go-key-delete`、`/opencode-go-key-value`）、六个白名单引用的凭据解析、上游请求、清洗、缓存与删除保护。
- `client.js`：浏览器侧 DSH 客户端插件（对话底栏按钮、左上展开面板、多 Key 添加、删除确认、显示别名、切换与轮询）。
- `cordis.patch.yml`、`package.json`：DSH bundle 声明。
- `test/host.test.mjs`、`test/client.test.mjs`：使用 Node 内置测试运行器的离线测试（注入假 fetch/时钟/定时器，不访问真实网络）。
- `SPEC.md`、`AGENTS.md`：需求规格与开发约束。
- `LICENSE`：MIT 许可证。

## 开发与测试

在插件目录使用 Node 24：

```powershell
node --check index.js
node --check client.js
node --test test/host.test.mjs test/client.test.mjs
deslop-please --lang js
```

离线测试使用注入的假 fetch、假时钟和假定时器，不读取真实凭据，也不访问网络。`deslop-please` 为仓库要求的静态检查；如果环境未安装可在 DSH 仓库构建工具目录中运行。
