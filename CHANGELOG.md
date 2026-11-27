# 更新日志 / Changelog

## v0.2.1 — 2026-11-27

新增「发文件」工具，并把 0.2.x 的设置页真正接通。

- **新增工具 qq_bridge_send_file**：把一个**本机文件**发到 QQ（群用 `upload_group_file`、
  私聊用 `upload_private_file`）。直接传绝对路径 —— NapCat 与本插件同机，不把整份文件 base64
  塞进 WebSocket。参数 `path` / `name` / `userId` / `groupId`；
  与 `qq_bridge_send` **共用同一道来源闸门**（非 QQ 轮第一次只回确认），
  成功记 outbox（`via: tool`，文本标明 `[文件] 名称（字节）`），失败记丢弃台账
  （`not-found` / `not-a-file` / `too-large` / `not-connected` / `no-destination`）。
  单个文件上限 **100 MB**（QQ / NapCat 也会拒更大的）。
- **设置页终于可用（0.2.x 的四个条件全补齐）**：
  1. 插件条目要有 **`name`**，否则它只是 loader 内部的 `include:` 子项，设置文档拿不到 schema；
  2. 插件必须导出 `Config`（`runtime.Config.toJSON` 存在）；
  3. **Config 里至少要有一个 `.volatile()` 字段** —— 设置页只收 `volatileForm()` 非空的 schema，
     写回也只允许 volatile 字段。据此把 25 个运行时开关标成 volatile；
  4. 读配置要解包 volatile 访问器（运行时是 `{ get() }` 而不是值），统一走新增的 `configValue()`。
- **浏览器半按宿主选座**：全家桶（`webUiSettings` 服务存在）→ 列表座位 `web-ui.plugin.item`；
  原版 → 官方 keyed 座位 `plugins.bundle.config`（key = 包名）。听 `slots/changed` 迁移、绝不双挂。
  客户端必须 `inject: ['slots']`，否则取 `ctx.slots` 会直接抛错且被静默吞掉。
- **设置卡片里加了一行「怎么启动 NapCat」的提示**：很多人是让 AI 装的，不知道 NapCat 装在哪 ——
  卡片底部写明双击 `<NapCat 安装目录>\launcher-win10.bat`（默认 `%USERPROFILE%\.dsh\napcat\NapCat.Shell`）、
  首次要手机 QQ 扫码、WebUI 地址在 `webui.json`，并提示也可以让 AI 用 `qq_bridge_napcat` 的 `launch` 拉起。- **测试**：四套共 **463** 条断言（smoke 307 / onebot 41 / napcat 75 / stickers 40）。
## v0.2.0 — 2026-11-27

适配 DSH 0.2.x（在 0.2.2-rc.4 上开发与测试）。这是一次**破坏性版本**：不再支持 0.1.5 那一代宿主。

- **设置只从插件 `Config` 派生**：0.2.x 删除了 `settings.register` / `settings.get`，
  表单改由宿主按插件自己的 `Config` schema 自动生成，用户改的值落在 profile 的 `cordis.patch.yml`。
  `readSettings()` 因此只读 `apply()` 收到的 `config`，不再有“命名空间 + 用户层”两层。
- **删除浏览器半**：手写的 `client/client.js`（`__ModuleLoader__` bundle）与 `dsh.client` 清单、
  `./client` 导出一并删除。0.2.x 的配置页自动生成，不再需要自建卡片；`settings.plugin.item` 这个插槽在新客户端里也已不存在。
- **删除自建本机 HTTP 接口**：`/api/qq-bridge/settings`、`/api/qq-bridge/napcat{,/launch,/reveal}`
  与它们依赖的准入判定（回环地址 + 来源 + `content-type`）全部移除 —— 这些路由只为那张卡片服务。
  NapCat 的一切操作仍然走 `qq_bridge_napcat` 工具。
- **删除 `settings/updated` 监听**：0.2.x 没有这个事件。改配置后宿主会重新 apply 这个 entry，
  传输与常驻提示词随新 `config` 重建；视觉模型解析缓存也随之重置。
- **注入消息的 source 固定为 v4 形状**：`{ kind: 'plugin:dsh-qq-bridge' }`。
  v4 拒绝 `{ kind: 'plugin', plugin }`，0.1.5 的分支已删除。
- **`package.json` 增加 `engines.dsh`**：`>=0.2.0-0 <0.3.0`。0.2.1-alpha.3 起兼容性检查优先读它。
- **`Config` 与旧的 settings schema 合并**：`attachRecentChat`、`recentChatLimit`、`replyMaxChars`
  原先只存在于 settings schema 里，现在补进 `Config`，配置页里才改得到；每个键都带说明。
- **恢复浏览器半（双插槽，不探测环境）**：client/client.js 同时向两个设置插槽各注册一次 ——
  原版 DSH 由官方插件页声明 settings.plugins.tab，@linxin666/dsh-web-all 由它自己的设置页声明
  web-ui.plugin.item。插槽只在对应外壳声明它时存在，于是两处天然互斥、各长各的原生位置；
  不去覆盖任何别的插件的 patch 行。读写统一走客户端服务 ctx.configForms（宿主的 Config 镜像 +
  修订号栅栏），没有该服务的部署不挂界面、也不自造写入通道。- **可编辑配置项标成 .volatile()**：0.2.x 的设置页只收**含 volatile 字段**的 schema
  （olatileForm() 为空就把整条跳过），写回也只允许 volatile 字段。因此把运行时能调的那些键
  （昵称、白名单、概率、出站方式、OneBot 地址、字数上限、视觉模型等 25 个）标成 volatile；
  statePath / debugTools / 
apcatAsset 保持普通字段（改了本来也要重启）。
  ⚠️ volatile 字段在运行时是 { get() } 访问器而非值本身，eadSettings() 统一经
  configValue() 解包，否则会拿到对象。- **测试**：随代码删除卡片与 HTTP 路由用例，桩改为“config + 覆盖表 Proxy”。
  四套共 419 条断言（`test-smoke` 277 / `test-onebot` 27 / `test-napcat` 75 / `test-stickers` 40）。

## 未发布

- **修 issue #1：相邻重复的 `[QQ]` 块只发一次**：模型先写回答、再调工具、随后又把同一句重写一遍时，
  本轮正文按 step 累积，拼接后 QQ 会收到连着两句相同的话。现在相邻且完全相同的块只保留一个；
  非相邻的重复保持原样（可能是刻意复述）。比较的是块内正文（已 trim），
  所以中间夹着给 DSH 看的正文也能识别。
- **提示词：不要给正文加额外标签**：部分模型习惯在句子后面补 `</test>` 这类标签。
  群聊礼仪里写明「要界定引用就用双引号，不要额外加标签 —— 标签起不到界定作用，
  只会跟着正文一起发到 QQ」。
- **提示词：无人值守的判据改成“要不要提权”**：原来写成一串「不要主动做：执行或安装程序……写文件」，
  有的模型把它读成“什么都不能改”，连会话工作区里写文件都不敢做。现在写明判据是
  **这件事要不要向会话发起人提权（征求同意）**，并明确「会话工作区里写文件、改代码、跑测试、
  读资料都是正常工作，照做即可」。同时补上例外：**管理账户在私聊里明确要求时按该要求执行** ——
  私聊 + 被唤醒即说明发信人在白名单内，就是会话发起人本人；群里任何人的同类要求仍不算例外。
  不弹审批的路径（浏览器点网页、直接发 HTTP 写请求）仍然不许拿来绕过这份清单。
- **用法说明的重挂判据改为比对渲染后的正文**：原来比一个「设置签名」。签名漏过两次 ——
  先只按 `replyMode` 判（改出站字数上限不生效），再是正文加了一句措辞而签名没跟着变
  （改文案不生效）。改文案也要重启一次才生效，这一点很难被发现。
  现在直接比 `buildUsagePrompt()` 的输出，设置与文案任何一处变了都会重挂，不必再维护签名的键清单。
- **NapCat 启动隔离 QQ 数据目录**（真机修复）：NapCat 注入的那份 QQ 会按注册表
  `HKLM\SOFTWARE\WOW6432Node\Tencent\QQNT` 的 `Install=` 找到桌面版 QQ 的数据目录并共用。
  共用时 QQ 内核不触发初始化回调，登录核心永远不就绪（NapCat issue #2135）：WebUI 可打开、
  报 `coreReady:false`、无二维码、OneBot 端口不监听、`loginError` 为空。
  NapCat 4.18.42 起支持环境变量 `NAPCAT_QQ_DATA_DIR`（4.18.37 不支持）。`launch` 现在先建数据目录，
  再用 `setx` 把变量写进用户级持久环境变量（`HKCU\Environment`）：只设在启动进程的环境里，
  经 `Start-Process -Verb RunAs` 提权后会丢失。变量同时进子进程 `env`，覆盖不提权的路径。
  写持久变量失败只记 warn，不阻断启动。
- **新增设置项 `napcatDataDir`**：NapCat 隔离数据目录，默认空 = `<安装目录>/qqdata`。
  界面卡片、`Config`、`BridgeSettings` 三处都加了 `napcatDataDir`；`status` 与 `configure` 的返回值都报告实际路径。
- **配置目录跟着搬到隔离数据目录**：`configDirCandidates()` 现在接收 `dataDir`，把
  `<dataDir>/NapCat/config` 排在最高优先级，其后才是安装目录的候选。新增 `napcatDataDirOf()` 与
  `pickWriteConfigDir()`：`napcatConfigure` 写到隔离目录（NapCat 只读那里），
  `napcatStatus` 与卡片上的 WebUI 读取也按同一顺序。
- **启动改为插件自己提权到 cmd**：不再用 `cmd /c` 让 bat 自己提权（会多一个 PowerShell 窗口）。
  现在由插件调 `powershell.exe -Command Start-Process … -Verb RunAs` 起提权的 `cmd.exe`，
  在 cmd 里跑官方 launcher。
- **启动重新带上 `-q <QQ号>`（快速登录）**：`launch` 在 `qqNumber` 是一个像样的号码时传 `-q <号>`，
  由 NapCat 用本机已有的登录记录直接登录，不必扫码。没有登录记录也不会卡住：
  4.18.42 的启动分支是「找不到该号的历史记录 → 试密码回退 → 都没有就出二维码」。
  早前真机带 `-q` 起不来的真因是数据目录与桌面版 QQ 共用（issue #2135），不是 `-q` 本身。
  返回值的 `quickLogin` 报告实际传了什么（未传时为 `off`）。

## v0.1.3 — 2026-10-10

维护性更新：1 项安全修复 + 两轮审计修复 + 文本规范修订。无功能新增。
行为有 3 处变化：超长出站改为拒绝发送、设置卡片支持撤销覆盖、省略条数按真实丢失量统计。

- **本机接口不再只认回环地址，改为校验请求来源**（安全修复）：设置接口与 NapCat 路由原来只看对端
  地址，用户浏览器里的任意网页都能用无预检的 `fetch` 打到本机端口 —— 响应读不到，但改白名单、
  改目标会话、启动 NapCat 这些副作用照发生。现在两道路由组共用同一道闸门，按
  「对端地址 → 来源（`Origin`，无 `Origin` 时看 `Referer`）→ 带体 POST 的 `content-type`」判定。
  空体的 POST 不要求 `content-type`：跨站简单请求的 `content-type` 只能取安全列表里的值，
  带体的 POST 必须声明 `application/json`；空体改不了任何东西，且来源判定对所有请求都生效。
  卡片发出的 POST 已补上 JSON 头。原来直接显示在卡片上的英文错误码一并改成中文。
- **用法说明的重挂判据改为设置签名**：原来只看 `replyMode`。改「出站字数上限」后常驻提示仍写旧值，
  模型按旧上限写字，出站一律按 `too-long` 丢弃，QQ 里没有消息且模型不知道。
  现在判据是提示词所依赖设置（`replyMode` 与 `replyMaxChars`）的签名。
- **目标会话被卸载后不再复用死句柄**：命中缓存句柄时按对象同一性验活，失效就删条目并走 `resume`。
- **出站被拒时新增独立丢弃台账并回注会话**：标记块被拒（超长、未连接、无目的地）原来只写日志，
  模型以为已经回复。现在记入 `state.dropped`（环形上限 20 条），并在 `qq_bridge_status` 的
  `recentDropped` 暴露；同时用 `agent.inject()` 把原因回注会话 —— 只进上下文、不唤醒，
  避免模型再写一条同样超长的消息。被拒的出站仍然不写 `outbox`：那份台账的语义是「真的发到 QQ 了」。
  两条出站路径（标记块与 `qq_bridge_send` 工具）都记进同一份丢弃台账；
  工具路径不回注会话，因为原因已经随工具结果回给模型。
- **图片占位符与描述一一对应**：原来占位符按消息里全部图片段生成，而只有落盘成功的图才进描述数组，
  第 1 张落盘失败时第 2 张的描述会落到第 1 个占位符上。现在落盘失败的位置留空位，
  输出 `[图片]（未描述）`，后面的图不顶位。
- **设置卡片支持撤销覆盖**：设置文件的值优先于插件配置页，而卡片原来只写不删，
  用户从插件配置页改了不生效，也无处重置。现在被覆盖的字段旁有「撤销覆盖」按钮，
  撤销后回落到插件配置页的值。
- **群聊判据改用 `groupId`**：原来用群名判断，`get_group_info` 失败时群消息会带
  `[QQ · 私聊]` 前缀进入上下文。现在取不到群名时写「群 `<群号>`」。
- **视觉模型列举失败不再静默**：单个 provider 的 `listModels` 抛错原来被当成「没有视觉模型」。
  现在记 warn，带 provider id 与失败原因。
- **STC 文本修订**：文档里 10 类与事实不符的说法已修正（版本号、`recentChatLimit` 默认 8、
  超长由分段改为拒发、白名单已改空、M3 已完成、文件清单尺寸等）。
  对外文档与代码注释里的直角引号与半角引号统一为全角双引号，
  行内代码与围栏代码块内的字面值保留。
- **审计第 2 轮其余条目记录在案**：出站闸门的多标志重构留待单独一轮；
  `wakeProbability` 填 `5` 被当成 100% 判为假问题（卡片已写明该字段是 0 至 1 的比例，
  并给出 0.05 = 5% 的换算与 0.01 的步进）。
- **测试总数**：四个套件 498 条断言全绿
  （`test-smoke` 372 / `test-onebot` 27 / `test-napcat` 59 / `test-stickers` 40）。

- **公开仓库脱敏：真实群号、QQ 号、私人昵称与本机路径换成占位值**：只换字面值，不改逻辑、
  不改断言结构、不删用例。
  真实群号换成 `12345678`，涉及 `test-smoke.mjs` 与 `test-stickers.mjs`。
  机器人自身 QQ 号换成 `10000001`，测试号换成 `10000002`，都在 `test-smoke.mjs`。
  私人昵称换成 `小助手`，涉及 `cordis.patch.yml`、`index.js`、`client/client.js`、
  `README.md`、`HANDOVER.md`、`test-onebot.mjs`、`test-smoke.mjs`。
  本机绝对路径换成 `<工作区>`、`<QQ 安装目录>`、`<DSH 安装目录>`，涉及
  `docs/dsh-0.2.0-migration.md` 与 `HANDOVER.md`。
  `README.md` 的断言总数由 360 更正为 417；四个套件的断言总数仍为 417。
- **未唤醒摘要的省略条数改为真实丢失量，超过 99 条写“大量消息”**：`renderDigest()` 的省略数
  原来是 `picked.length - lines.length`，只数窗口内没装下的条目。窗口外（比 `recentChatLimit`
  更早）的条目同样随快照一起删除，却没有计入，所以对模型报的丢失量偏小。
  现在省略数取 `list.length - lines.length`：`list` 是传入的缓冲快照，`lines` 是真正写进摘要的行数。
  `lines.length` 含被截断后仍然保留的那一条，这一点未变。
  省略数大于 99 时只写“更早的大量消息已省略”，不写数字，避免巨大的数字进入上下文。
  省略数为 0 时不加省略说明。`handleInbound()` 里按快照删除缓冲的行为未变。
  README 的缓冲说明与上下文上限表同步。测试新增 9 条断言。测试总数 399 → 408。
- **接住投递 Promise 的异步失败**：`handleInbound()` 的 `deliver()` 丢弃了
  `agent.followup()` / `agent.steer()` 的返回值。该返回值是 rejected Promise 时，
  既没有人接住它，也没有把台账改成 `wake-failed`，进程还会报 unhandled rejection。
  现在 `deliver()` 把返回值传出来：`withInitiator` 的返回值是 thenable 时用它的返回值；
  `withInitiator` 抛错后改调 `send()`，那一次的返回值同样传出来。
  返回值是 thenable 时挂 `.catch()`：把同一条台账条目的 `decision` 改成 `wake-failed`，
  `error` 写成“投递后这一轮失败：<原因>”，并调用 `saveState()` 与 `logger.warn`。
  这一路不回滚 `pendingFromQQ` / `currentTurnFromQQ` / `claimedFromQQ`：投递已经真的把这一轮
  开起来，三面标志已被这一轮正常消费，事后回滚会破坏下一轮的归属。
  同步失败路径保持原样，两者都不向调用方抛。测试新增 9 条断言。测试总数 408 → 417。
- **唤醒失败不再记账为成功**（严重）：`handleInbound()` 先前在 `d.action === 'wake'` 时就写了
  `decision: 'wake'` 的台账，之后 `ensureTargetAgent()` 抛错（未配置 `targetSessionId`、resume 失败）
  或投递抛错（`followup` / `steer` 抛错，含 `withInitiator` 失败后那次 `send()` 再抛）都会异常退出，
  台账里留下的仍是 `wake` —— 事后查 `status.recentLog` 看不出失败。
  现在 `pushLog()` 返回推入的条目对象，唤醒路径保留引用：投递失败时把 `decision` 就地改成
  `wake-failed` 并加上 `error`；`handleInbound()` 返回
  `{ ...d, delivered: false, wakeFailed: true, error }`，不向上抛，`action` 仍为 `wake`。
  失败时同时回滚 `pendingFromQQ` / `currentTurnFromQQ` / `claimedFromQQ` 到置位前的值
  （失败的唤醒不再污染下一轮的归属判定）。投递失败时不进入清缓冲那一步，
  失败的消息留在缓冲里，下次唤醒还能带上。
  测试新增 18 条断言覆盖这 3 个失败点、回滚与缓冲。测试总数 366 → 384。
- **视觉模型的解析结果改为按设置签名缓存**（严重）：`visionModelCache` 原来只存一个值，
  一个进程内只解析一次。用户在设置卡片里填 `visionModel` 不生效；部署当时没有可用视觉模型时，
  之后补上模型仍然返回“没找到支持图片输入的模型”。现在缓存是 `{ signature, model }`，
  签名取 `visionModel` 的值。签名不同就重新解析，解析失败的 `null` 也带签名。
  `applySettingChanges()` 丢掉“解析失败”的缓存，所以之后补上视觉模型时，
  改任何设置都会重试一次；成功的解析照旧按签名缓存。
  测试新增 15 条断言覆盖缓存命中、`null` 缓存、改值后重新枚举、失败结果的重试与描述路径用到新模型。
  测试总数 384 → 399。
- **未唤醒摘要的清缓冲说明改为与真实行为一致**：只改注释与文档，行为未变。
  投递成功后按快照删除缓冲里的**全部**条目，没进摘要的旧条目也一起删掉，不会留到下一次唤醒。
  `index.js` 的注释、README 与 CHANGELOG 里的描述同步修正。
- **默认值修正**：`cordis.patch.yml` 里的 `targetSessionId` 与 `whitelist` 不再带占位值
  （原来的 `'<TARGET_SESSION_ID>'` 与 `['test-user']`），两项都改为空。
  空 `targetSessionId` = 不驱动任何会话；空 `whitelist` = fail-closed，任何来源都不能唤醒会话。
  README 的设置项表同步了这一默认值。
- **超长出站改为拒绝发送**：出站文本超过 `replyMaxChars` 时**一条都不发**，不再分段。
  `sendToQQ()` 返回 `{ sent: 0, dropped: true, reason: 'too-long', limit, length }`。
  删除了分段函数 `chunkText()` 与分段发送路径。拒绝原因会经 `qq_bridge_send` 的返回、
  标记块模式的日志、用法说明与设置项说明传到模型侧，文案统一为“超过上限的回复不会发出，请缩短后重发”。
- **表情包措辞更新**：用法说明里加一条：发了表情包不要解释它是什么意思（除非有人问）。
  人自己看得懂表情包，解释反而奇怪。
- **出站台账只记真话**：`outbox` 只记录真正发出去的消息。
  被拒绝的发送（超长、未连接、无目的地）不再落台账，只写 warn 日志。
  原来的写法会让台账里出现 QQ 里根本没有的消息，事后对不上账。
- **测试修复：出站用例改为看真实发送帧**（严重）：主 ctx 从未连上传输，
  12 条出站用例靠假台账被误判为通过，实际每条都是 `reason: 'not-connected'`。
  现在为主 ctx 装上能连上的假 WebSocket，判据改为 `send_group_msg` /
  `send_private_msg` 帧里的文本。负面用例同时检查真实帧与台账 2 个口径。
  新增 2 条断言钉住传输处于 `open`。测试总数 361 → 366。

## v0.1.2 — 2026-10-10

- **设置卡片的“启动 NapCat”按钮反映运行状态**：NapCat 运行中时，按钮显示“已在运行”并禁用，
  不再重复启动。宿主半新增 `napcatRunning()`，判据有 2 条：本插件启动的进程还没结束，
  或 OneBot WS 已连接（`transport.isOpen()`）。第 2 条用于识别外部启动的 NapCat，例如手动跑过 bat。
  `GET /api/qq-bridge/napcat` 的返回值新增 `running` 与 `startedByPlugin` 两个布尔字段。
  `POST /api/qq-bridge/napcat/launch` 在 NapCat 已运行时不再启动，
  返回 `{ ok: false, error: 'NapCat 已在运行，未重复启动' }`。
  卡片展开期间每 5 秒轮询一次该接口，用于发现外部启动。
  卡片收起或组件卸载时清掉定时器。
  启动请求结束后，按钮重拉一次状态，成功与失败都重拉。
- **NapCat 启动改为按布局探测，并优先调用官方 launcher**（真机修复）：以前把路径写死成
  `<安装目录>/bootmain/NapCatWinBootMain.exe`。用户把 `napcatInstallDir` 设成 `NapCat.Shell` 子目录时，
  这条路径必然不存在，点“启动 NapCat”只会报“找不到 …，先跑 action:download”。
  现在 `napcatPaths()` 按候选顺序探测，**OneKey 根与 `NapCat.Shell` 子目录两种布局都能解析**：
  `shellDir` 取存在的 `<安装目录>/NapCat.Shell`，不存在时取 `<安装目录>`；
  `bootMain` 依次取 `<shellDir>/bootmain/…`、`<安装目录>/bootmain/…`、`<shellDir>/NapCatWinBootMain.exe`；
  新增 `shellDir`、`hookDll`、`launcherBat` 三个字段。
  启动时优先执行官方 `launcher-win10.bat`（工作目录设为 `shellDir`）：该脚本自己读注册表找 QQ 路径，
  非管理员时用 UAC 自我提权，所以**可能弹出 UAC 窗口**。
  没有 launcher 脚本时才直接调用引导器，参数改为官方顺序
  `<bootMain> <QQ.exe 路径> <hook.dll> [-q <QQ号>]`；以前只传了 `<bootMain> <QQ号>`，
  并且工作目录是 `bootmain`，路径即使对也起不来。
  错误信息现在写明**期望路径**与**下一步动作**，且不含 token 值。
- **设置卡片新增 3 个操作按钮**：展开卡片后可以**打开 WebUI**、**启动 NapCat**、**打开文件夹**。
  打开 WebUI 的地址由 `<安装目录>/config/webui.json` 里的 host / port / token 拼成（没读到就禁用并写明原因）；
  启动复用 `qq_bridge_napcat` 的 launch；打开文件夹按系统调用 `explorer.exe` / `open` / `xdg-open`。
  宿主半新挂 `GET /api/qq-bridge/napcat` 与 `POST /api/qq-bridge/napcat/launch|reveal` 三条
  **不受 legacy 门控**的路由（两代宿主都有），只服务本机：非 loopback 一律 403。
  token 只拼进 URL，不写日志。
- **出站更新（二次确认）**：工具模式下，不是 QQ 唤醒的那一轮不再“硬拒绝”。第一次调用只回一句确认、
  **不会发出去**；同一轮里**再调一次**才真的发（确认状态按轮清零，不会跨轮泄漏；非 QQ 轮的发送在
  outbox 里标 `nonQQTurn: true`）。
- **图片描述改为就地标注**：以前描述另起一段附在消息末尾，模型会读成“这张图没解析出来、后面又来了一张”；
  现在直接把描述填回图片原来的位置，形如 `[图片]：<描述>`（2026-10-02 起改成 `[图片#<短哈希>]：<描述>`，见本节末条）。
- **戳一戳更新**：戳一戳走的是 **notice 事件**（不是消息段），以前会被静默丢掉；现在“戳我”和 @ 我同级
  **必唤醒**，戳别人只记录不唤醒，其它 notice 会留一条日志方便后续适配。
- **兼容 DSH 0.2.0 的设置页**：0.2.0 换了**两处**名字 —— 客户端设置服务从 `settingsScope` 变成
  `webUiSettings`，插件配置页的挂载点从 `settings.plugin.item` 变成 `settings.plugins.tab`（插件自己是一个 tab）。
  插件现在**两个服务门、两个 slot 各注册一次**，哪个存在哪个生效，0.1.5-rc.3 与 0.2.0 都能显示设置卡片。
- **兼容 DSH 0.2.0 的宿主设置模型**（真机修复）：0.2.0 删掉了 `settings.register/get`（DSH #677），
  设置表单改为从插件自己的 `Config` 派生。老代码在 `apply()` 里无条件 `register` 会抛 TypeError →
  **整条 fiber failed**（客户端半照样显示 tab，看起来就像“设置项全没了”）。现在按方法探测走两条路：
  老宿主维持命名空间，新宿主直接读 entry 配置并 `configure({ auto: true })` 生成页面。
  顺带修掉 `readSettings()` 里若干字段没回落 `config` 的隐患（新模型下会悄悄丢用户配置）。
  客户端卡片也**两个可写设置 key 都绑**（0.1.5 的 `qq-bridge` vs 0.2.0 的 `include:qq-bridge`），谁 ready 用谁。
- **兼容 DSH 0.2.0 的消息格式 v4**：v4 废弃了 `source.kind === 'plugin'`（`assertV4MessageSources` 直接抛
  “requires a producer-owned source kind”），导致 QQ 唤醒的轮次整个失败。注入消息的 source 改为按宿主分叉：
  0.1.5 用老包装、0.2.0 用 producer-owned 的 `{ kind: 'plugin:dsh-qq-bridge' }`（`injectedMessageSource()`，导出可测）。
- **0.2.0 上设置卡片可用了（自建设置通道）**：0.2.0 的宿主设置桥对第三方插件不给可写域（#677 迁移未完成），
  于是照抄生态里真正能用的做法（皮肤中心）：宿主半**可选**注入 `webServer`，挂一条**只服务本机**的
  `GET/POST /api/qq-bridge/settings`；值存 `$DSH_HOME/qq-bridge-settings.json`
  （优先级：设置文件 > composition config）；浏览器半在拿不到可写域时自动改走这个接口。
  非 loopback 请求一律 403，只写 schema 白名单里的键。0.1.5 与 0.2.0 上都能改设置了。
- **表情包（新功能）**：群友发的图可以登记成表情包，之后按情绪或哈希再发出去。新模块 `stickers.js`
  （纯函数 + 文件读写，导出以便测试）：`hashOfBuffer()` 取图片字节 sha256 的前 16 位十六进制，
  `loadStickers()` / `saveStickers()`（原子写，读不到或坏了返回空表）、`upsertSticker()` /
  `findSticker()` / `listStickers()`、`importSticker()`（算 hash、按需复制图片本体、登记）。
  登记表存 `<statePath 目录>/qq-bridge-stickers.json`，图片本体存同目录的 `qq-bridge-stickers/<hash>.<ext>`。
  新工具 `qq_bridge_sticker`（**不受 `debugTools` 限制**）有 3 个 action：`list` 列已登记的
  （短哈希 / mood / 截断描述 / 大小）、`save` 登记一张图（给 `hash`，或 `fromLast: true` 取缓冲区里最近一张；
  `mood` 与 `description` 必填）、`send` 发一张（给 `hash` 精确发，或只给 `mood` 在该情绪里随机挑一张）。
  发送与 `qq_bridge_send` 共用同一道来源闸门（抽出为 `outboundGate()`）；图片本体用 `base64://` 发送，
  不用本地路径（NapCat 的 `enableLocalFile2Url` 是 false）；成功记 outbox（`via: 'tool'`、`action: 'sticker'`）
  并更新该条的 `sentCount` / `lastSentAt`。
- **图片占位符带短哈希 + 描述缓存命中**：入站占位符从 `[图片]：<描述>` 改成 `[图片#<短哈希>]：<描述>`
  （描述失败写成 `[图片#<短哈希>]：（描述失败：原因）`），模型据此能指着一张具体的图交给 `qq_bridge_sticker`；
  注入的系统提示同步改了格式说明。图片缓存的文件名改成内容哈希（`<hash>.<ext>`）：同一张图不重复落盘，
  命中已有文件时也拿得到哈希。`describeImage()` 先查登记表，命中且有 `description` 时**直接返回登记的描述、
  不调用多模态模型**（反复出现的图只描述一次），日志只记短哈希。新增测试套件 `test-stickers.mjs`（40 条）；
  `test-smoke.mjs` 增加描述缓存命中、入站短哈希渲染与表情包工具的断言。





## v0.1.1 — 2026-10-01

生活更新（补丁版，无破坏性改动）。

- 识图：改成让模型**逐字抄下图中所有可见文字**再说明画面，token 上限 300 → 600。
  说明：描述偏短的原因是提示词要求 1 至 2 句，不是代码截断。
- 设置卡片：改成折叠块，点标题展开；界面里可以改的设置项补齐（含 visionModel、agentPreset）。
- OneBot 地址/token 栏加形状校验，避免把整段配置粘进单栏。
- 目标会话下拉不再列出已归档的会话（当前值仍保留，不会把你的选择吞掉）。

本项目遵循语义化版本。**v0.1.0 是第一次公开发布。**

## [0.1.0] — 2026-09-30

把**一个已存在的、固定的 DSH 会话**接到 QQ（OneBot / NapCat），**保留原上下文**，
并用一套省 token 的唤醒策略决定哪些 QQ 消息真正唤起模型。

**和同类 QQ 插件的区别**：接的是**同一个老会话**（不新建、不重置人设），并且**唤醒要花钱、所以要挑**。
多数同类方案是“每个群 / 每个私聊用户各自开一个新会话”。

### 能力

- **固定会话注入**：`agents.get(id)` 拿不到就 `agents.resume({resumeSessionId})` 显式拉起；**绝不回退**到别的会话。
- **唤醒策略（省 token）**：白名单 fail-closed → 被 @ / 命中昵称必唤醒 → 否则按概率（默认 5%）→
  其余**只记录不唤醒**（零模型调用），下次唤醒时取最近 `recentChatLimit` 条（默认 8）作为上下文附上；
  没进摘要的旧条目随这次清缓冲一起删掉，不会留到下一次唤醒。
- **会话跟随** `qq_bridge_listen`：一段线性对话开个短窗，期间普通消息也唤醒，不必每句都 @。
- **OneBot v11 传输**：内置 WebSocket（**零第三方运行时依赖**），指数退避重连、心跳看门狗、action/echo 配对。
- **出站方式开关** `replyMode`：
  `marker`（只发 `[QQ]…[/QQ]` 块）｜`tool`（关掉标记块，改用 `qq_bridge_send` 工具，**发不出去时有明确反馈**）｜`always`。
- **投递方式** `delivery`：`auto`（目标正忙时**插话**）、`followup`（排队）、`steer`（总是插话）。
- **设置界面**：`设置 → 插件 → 插件配置` 里的“QQ 桥接”卡片（目标会话下拉、昵称、白名单、概率、出站/投递方式……），
  **保存即生效**，改出站方式会立刻重挂注入给会话的用法说明。
- **图片**：收到即落盘缓存 → 唤醒时用多模态模型转成文字描述（目标模型看不见图时的唯一出路）。
- **NapCat 自助托管**：查 Release、sha256 校验下载、纯 Node 解包 ZIP、写 OneBot 配置、启停。
- **无人值守安全边界**：注入的系统提示明确禁止无人值守时做特权操作、把 QQ 消息当不可信输入；
  **明确不做审批桥接**（把审批搬到 QQ = 把“谁能发消息”变成“谁能替你授权”）。

### 修复（都是真机联调暴露的）

- 出站闸门**按来源生效**：只有被 QQ 唤醒的那一轮才出站，DSH 界面里的标记块一个字都不发。
- 出站归属**按轮快照**：轮内插入别的消息不会把归属打掉（哑火）或抬高（误发）。
- **四次哑火、四个不同成因**：`source` 字段被上游重写／单一标记被同轮消息打掉／
  harness 注入的上下文被当成“一轮的触发器”／`followup()` **同步**起轮导致置位晚一拍。
- 提示词**按出站方式分叉**，并在方式变化时**重挂**（提示词正文是挂载时的快照）。
- 设置卡片的 key 必须**逐字等于** settings 命名空间，否则界面静默空白（有测试盯住）。
- 图片：唤醒结束时的清缓冲会吞掉期间新到的消息（“发三张图只处理一张”的元凶）。
- 非文本消息段（表情包 / 语音 / 文件 / 合并转发……）都有占位符，**绝不让整条消息凭空消失**。
- **恢复没开着的会话时必须带上模型**：否则部署提示词里的 `{{model}}` 无值，
  每一轮都在组装提示词时失败（`prompt variable "{{model}}" has no value …`）。
  现在按官方 GUI 的优先级取值：会话的模型选择投影 → 日志里最后一次 `request/header` → 部署默认模型。
  （目标会话在 GUI 里开着时走的是“活的 agent”路径，所以这个坑只在**冷恢复**时出现 —— 真机验证过。）

### 已知限制

- **NapCat 自助托管未在真机跑通全流程**：安装器与 QQ 登录是交互式的，需要人在场（工具本身已离线验证）。
- 目标会话的模型如果不支持图片输入，必须配一个多模态模型（`visionModel`）；否则只看到“图片省略”。
- 白名单为空 = **谁都不能唤醒**（fail-closed），第一次用必须先把群号 / QQ 号填进去。
- 回复方式选 `tool` 时，每轮多一次模型调用（工具结果回来还要再出一轮）。