/**
 * dsh-qq-bridge —— 浏览器半（client half）
 *
 * 目标：在**两种设置外壳**里各长到它自己的原生位置，且不碰任何别的插件的行：
 *   ① 原版 DSH：官方插件管理页的 keyed 座位 `plugins.bundle.config`（按**包名**做 key，
 *      渲染在这个 bundle 自己的页面上）；
 *   ② `@linxin666/dsh-web-all` 全家桶：它把官方插件页换成自己的设置页，
 *      座位是列表式的 `web-ui.plugin.item`。
 *
 * 选座判据取自全家桶自己 helper 的结论：**不要探“官方座位有没有被声明”** ——
 * 官方插件面的座位在任何外部插件 apply 之前就声明了，探出来永远为真，会把卡片全推去官方页。
 * 真正的判据是 `webUiSettings` 服务在不在（那是全家桶自己的契约）。
 * 全家桶可能晚于本插件 apply，所以还要听 `slots/changed` 并做**迁移**（先 dispose 再注册，绝不双挂）。
 *
 * 读写统一走客户端服务 `ctx.configForms`（宿主的 Config 镜像 + 修订号栅栏）。
 * ⚠️ 客户端 cordis 有严格访问：不声明 `inject: ['slots']` 就直接抛
 * “cannot get property "slots" without inject”。
 */
window.__ModuleLoader__.load({
  id: 'dsh-qq-bridge',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const react = require('react')
    const h = react.createElement

    /** 设置命名空间 = profile 里这一条插件的 entry id（patchId）。 */
    const NS = 'qq-bridge'
    /** 包名：官方座位按它做 key。 */
    const PACKAGE = 'dsh-qq-bridge'
    const LABEL = 'QQ 桥接'

    const FAMILY_SEAT = 'web-ui.plugin.item'
    const OFFICIAL_SEAT = 'plugins.bundle.config'
    const FAMILY_SERVICE = 'webUiSettings'
    /** loader 内部 id 可能是 `include:<patchId>`，两个都试。 */
    const ENTRY_IDS = [NS, `include:${NS}`]

    // ── 表单字段表 ──────────────────────────────────────────────────────────
    // 只列界面上真会改的字段；schema 里其余的键继续走默认值。
    const FIELDS = [
      { key: 'targetSessionId', label: '目标会话 id', kind: 'text', hint: 'QQ 的一切都注入这个会话；留空 = 不驱动。' },
      { key: 'nicknames', label: '昵称', kind: 'list', hint: '被叫到这些名字必然唤醒，逗号分隔。' },
      { key: 'wakeProbability', label: '唤醒概率', kind: 'number', step: '0.01', hint: '既没 @ 也没叫名字时的唤醒概率（0–1），0.05 = 5%。' },
      { key: 'whitelist', label: '私聊白名单', kind: 'list', hint: '允许唤醒的私聊 QQ 号；空 = 谁都不能唤醒。' },
      { key: 'groupWhitelist', label: '群白名单', kind: 'list', hint: '允许唤醒的群号；空 = 任何群都不唤醒。' },
      { key: 'onebotUrl', label: 'OneBot 地址', kind: 'text', hint: 'NapCat 的正向 WS 地址，如 ws://127.0.0.1:3001；留空 = 不启用传输。' },
      { key: 'selfId', label: '机器人 QQ 号', kind: 'text', hint: '留空 = 连上后自动获取。' },
      { key: 'replyMode', label: '出站方式', kind: 'select', options: ['marker', 'tool', 'always'], hint: 'marker = 只发 [QQ] 块；tool = 只用 qq_bridge_send 工具；always = 整轮都发。' },
      { key: 'delivery', label: '投递方式', kind: 'select', options: ['auto', 'followup', 'steer'], hint: 'auto = 忙时插话、空闲排队。' },
      { key: 'replyMaxChars', label: '出站字数上限', kind: 'number', step: '100', hint: '超过就不发送。' },
      { key: 'visionModel', label: '视觉模型', kind: 'text', hint: 'provider/model；留空 = 自动找第一个支持图片输入的模型。' },
      { key: 'napcatInstallDir', label: 'NapCat 目录', kind: 'text', hint: '留空 = $DSH_HOME/napcat。' },
      { key: 'qqNumber', label: '快速登录 QQ 号', kind: 'text', hint: '需先用 QQ 手动成功登录过一次。' },
    ]

    const CSS = `
.qbWrap{display:flex;flex-direction:column;gap:14px;max-width:760px;color:var(--dsw-alias-label-primary);font-size:13px}
.qbHead{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.qbTitle{margin:0;font-size:15px;font-weight:600}
.qbState{color:var(--dsw-alias-label-tertiary);font-size:12px}
.qbGrid{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}
.qbField{display:flex;flex-direction:column;gap:5px;min-width:0}
.qbField[data-wide=true]{grid-column:1 / -1}
.qbLabel{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:12px}
.qbBadge{color:var(--dsw-alias-state-business-primary);font-size:11px}
.qbInput,.qbSelect{width:100%;box-sizing:border-box;padding:6px 8px;font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-l2,transparent);border:.5px solid var(--dsw-alias-border-l2);border-radius:6px}
.qbInput:focus-visible,.qbSelect:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.qbInput:disabled,.qbSelect:disabled{opacity:.55}
.qbHint{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.qbErr{color:var(--dsw-alias-label-error,var(--dsw-alias-state-error-primary,#e5484d));font-size:12px}
`

    /** 每次挂载插一次样式；返回卸载函数。 */
    function ensureStyle() {
      if (typeof document === 'undefined') return () => {}
      const tagId = 'dsh-qq-bridge/settings.css'
      if (document.querySelector(`style[data-plugin-css=${JSON.stringify(tagId)}]`) !== null) return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = 'dsh-qq-bridge'
      tag.dataset.pluginCss = tagId
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => {
        try {
          tag.remove()
        } catch {
          // 文档已卸载，忽略
        }
      }
    }

    /** 值 → 输入框文本。 */
    function toText(kind, value) {
      if (kind === 'list') return Array.isArray(value) ? value.map((v) => String(v)).join(', ') : ''
      if (value === undefined || value === null) return ''
      return String(value)
    }

    /** 输入框文本 → 值；返回 undefined 表示“不合法，别写”。 */
    function fromText(field, raw) {
      const text = String(raw ?? '').trim()
      if (field.kind === 'list') {
        if (text === '') return []
        return text.split(/[,，]/).map((s) => s.trim()).filter((s) => s !== '')
      }
      if (field.kind === 'number') {
        if (text === '') return undefined
        const n = Number(text)
        return Number.isFinite(n) ? n : undefined
      }
      if (field.kind === 'select') return field.options.includes(text) ? text : undefined
      return text
    }

    function useForm(form) {
      return react.useSyncExternalStore(
        (listener) => form.subscribe(listener),
        () => form.getSnapshot(),
      )
    }

    function Field(props) {
      const { field, value, disabled, overridden, onCommit } = props
      const [draft, setDraft] = react.useState(() => toText(field.kind, value))
      const [error, setError] = react.useState('')
      // 宿主快照变了就同步回来，但不覆盖正在输入的内容。
      const lastValue = react.useRef(value)
      react.useEffect(() => {
        if (lastValue.current === value) return
        lastValue.current = value
        setDraft(toText(field.kind, value))
      }, [value, field.kind])

      const commit = (next) => {
        const parsed = fromText(field, next)
        if (parsed === undefined) {
          setError(field.kind === 'number' ? '要填数字' : '值不合法')
          return
        }
        setError('')
        lastValue.current = parsed
        onCommit(field.key, parsed)
      }

      const common = {
        className: field.kind === 'select' ? 'qbSelect' : 'qbInput',
        value: draft,
        disabled,
        'aria-label': field.label,
        onChange: (e) => setDraft(e.target.value),
        onBlur: (e) => commit(e.target.value),
      }
      return h(
        'div',
        { className: 'qbField', 'data-wide': field.kind === 'list' },
        h(
          'label',
          { className: 'qbLabel' },
          field.label,
          overridden ? h('span', { className: 'qbBadge' }, '·已覆盖') : null,
        ),
        field.kind === 'select'
          ? h('select', { ...common }, field.options.map((o) => h('option', { key: o, value: o }, o)))
          : h('input', {
              ...common,
              type: field.kind === 'number' ? 'number' : 'text',
              step: field.step,
              onKeyDown: (e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              },
            }),
        error !== '' ? h('div', { className: 'qbErr' }, error) : h('div', { className: 'qbHint' }, field.hint ?? ''),
      )
    }

    function BridgeForm(props) {
      const { form } = props
      if (!form || typeof form.getSnapshot !== 'function') {
        return h(
          'div',
          { className: 'qbWrap' },
          h('h3', { className: 'qbTitle' }, LABEL),
          h(
            'div',
            { className: 'qbErr' },
            '这个部署没有提供客户端设置服务（configForms）。请直接改 profile 的 cordis.patch.yml 里 qq-bridge 这一行的 config。',
          ),
        )
      }
      return h(BridgeFormBody, { form })
    }

    function BridgeFormBody(props) {
      const { form } = props
      const snapshot = useForm(form)
      const [error, setError] = react.useState('')

      if (snapshot.status === 'loading') {
        return h('div', { className: 'qbWrap' }, h('div', { className: 'qbState' }, '正在读取设置…'))
      }
      if (snapshot.status === 'unavailable') {
        return h(
          'div',
          { className: 'qbWrap' },
          h('h3', { className: 'qbTitle' }, LABEL),
          h(
            'div',
            { className: 'qbErr' },
            '宿主没有把 qq-bridge 这一条暴露给客户端。确认 profile 的 cordis.patch.yml 里那一行同时写了 id 与 name（name: dsh-qq-bridge），然后重启 dsh web。',
          ),
        )
      }

      const value = snapshot.value ?? {}
      const user = snapshot.user && typeof snapshot.user === 'object' ? snapshot.user : {}
      const disabled = snapshot.writable !== true
      const commit = (key, next) => {
        Promise.resolve(form.set(key, next)).then(
          (ok) => setError(ok ? '' : '宿主拒绝了这次写入（可能已被别处修改），刷新后重试。'),
          (e) => setError(`写入失败：${e?.message ?? e}`),
        )
      }

      return h(
        'div',
        { className: 'qbWrap' },
        h(
          'div',
          { className: 'qbHead' },
          h('h3', { className: 'qbTitle' }, LABEL),
          h('span', { className: 'qbState' }, disabled ? '当前 profile 不接受写入' : `条目 ${NS}`),
        ),
        error !== '' ? h('div', { className: 'qbErr' }, error) : null,
        h(
          'div',
          { className: 'qbGrid' },
          FIELDS.map((field) =>
            h(Field, {
              key: field.key,
              field,
              value: value[field.key],
              disabled,
              overridden: Object.prototype.hasOwnProperty.call(user, field.key),
              onCommit: commit,
            }),
          ),
        ),
        // 一行提示：很多人是让 AI 装的，不知道 NapCat 装在哪、怎么启动。
        // 这里只讲**怎么把它跑起来**（配置在别的页/文件里，能看到这个界面的人不需要）。
        h(
          'div',
          { className: 'qbHint' },
          '怎么启动 NapCat：双击 <NapCat 安装目录>\\launcher-win10.bat' +
            '（默认装在 %USERPROFILE%\\.dsh\\napcat\\NapCat.Shell）；' +
            '首次启动要用手机 QQ 扫码登录，之后可用上面的「快速登录 QQ 号」免扫码。' +
            'WebUI 地址在 <数据目录>\\NapCat\\config\\webui.json 里（host / port / token）。' +
            '也可以直接让 AI 用 qq_bridge_napcat 的 action="launch" 拉起（会弹一次 UAC）。',
        ),
      )
    }

    /**
     * 这一页是不是装了全家桶。
     * 判据是 `webUiSettings` 服务（全家桶自己的契约），不是“官方座位在不在”。
     */
    function familyGroupLoaded(ctx) {
      if (typeof ctx.get !== 'function') return false
      try {
        return ctx.get(FAMILY_SERVICE) !== undefined
      } catch {
        return false
      }
    }

    /** 挑一个宿主真的对外暴露了的表单；都没有就用第一个（渲染“不可用”说明）。 */
    function pickForm(forms) {
      if (!forms || typeof forms.get !== 'function') return undefined
      let fallback
      for (const id of ENTRY_IDS) {
        let form
        try {
          form = forms.get(id)
        } catch {
          continue
        }
        if (!form || typeof form.getSnapshot !== 'function') continue
        if (fallback === undefined) fallback = form
        let status
        try {
          status = form.getSnapshot()?.status
        } catch {
          status = undefined
        }
        if (status !== 'unavailable') return form
      }
      return fallback
    }

    /**
     * 挂到当前宿主真正渲染的座位上，并在座位变化时迁移。
     * `slots/changed` 会在 register / dispose 里同步发出，所以要 latch 防重入。
     */
    function installSeat(ctx, getForms) {
      const slots = ctx.slots
      if (!slots || typeof slots.register !== 'function') return () => {}
      let dispose
      let current
      let reconciling = false
      let announced = false

      const component = () => h(BridgeForm, { form: pickForm(getForms()) })

      const reconcile = () => {
        if (reconciling) return
        const target = familyGroupLoaded(ctx) ? FAMILY_SEAT : OFFICIAL_SEAT
        if (current === target) return
        // 座位还没被任何外壳声明就先不动，等下一次 slots/changed。
        if (typeof slots.spec === 'function') {
          let spec
          try {
            spec = slots.spec(target)
          } catch {
            spec = undefined
          }
          if (spec === undefined) return
        }
        reconciling = true
        const previous = dispose
        dispose = undefined
        current = undefined
        try {
          previous?.()
        } catch {
          // 旧座位已随外壳卸载，忽略
        }
        try {
          dispose = slots.register(
            target === FAMILY_SEAT
              ? { name: FAMILY_SEAT, id: NS, order: 60, label: () => LABEL }
              : { name: OFFICIAL_SEAT, key: PACKAGE },
            component,
          )
          if (typeof dispose !== 'function') dispose = undefined
          current = target
          if (!announced && typeof console !== 'undefined') {
            announced = true
            console.info(`[qq-bridge] 设置卡片已注册到 ${target}`)
          }
        } catch (error) {
          if (typeof console !== 'undefined') {
            console.warn(`[qq-bridge] 注册到 ${target} 被拒绝，卡片不会显示`, error)
          }
        } finally {
          reconciling = false
        }
      }

      if (typeof ctx.on === 'function') {
        try {
          ctx.on('slots/changed', () => reconcile())
        } catch {
          // 忽略
        }
      }
      reconcile()
      return () => {
        try {
          dispose?.()
        } catch {
          // 忽略
        }
      }
    }

    exports.name = PACKAGE
    // ⚠️ 必须声明 slots：客户端 cordis 的严格访问没有它会直接抛错。
    exports.inject = ['slots']

    exports.apply = (ctx) => {
      const cleanupStyle = ensureStyle()
      let forms = typeof ctx.get === 'function' ? ctx.get('configForms') : undefined
      const getForms = () => forms
      let stopSeat = installSeat(ctx, getForms)

      // configForms 可能晚于本方 apply 就绪：等一次注入后重新选座。
      if ((!forms || typeof forms.get !== 'function') && typeof ctx.inject === 'function') {
        ctx.inject(['configForms'], (scoped) => {
          const later = typeof scoped.get === 'function' ? scoped.get('configForms') : undefined
          if (!later || typeof later.get !== 'function') return
          forms = later
          stopSeat()
          stopSeat = installSeat(ctx, getForms)
        })
      }

      ctx.effect(() => () => {
        try {
          stopSeat()
        } catch {
          // 忽略
        }
        cleanupStyle()
      })
    }

    return module.exports
  },
})
