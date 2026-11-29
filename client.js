// dsh-cbn-credits — browser half.
//
// Loaded by dsh-client-modules at /plugins/dsh-cbn-credits/client.js and run
// through the module loader's lazy-CJS table. `react` resolves to the shell's
// own instance, so no React copy is installed here.
//
// The page never holds a CNB token: /__dsh-cbn-credits/api is the Host's own
// route, and it returns only booleans and public account facts. Reads happen on
// mount and on an explicit refresh — there is no polling timer, so the page
// costs nothing while it sits open.
window.__ModuleLoader__.load({
  id: 'dsh-cbn-credits',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace this page registers. */
    const NS = 'dsh-cbn-credits'
    /** Host route the page calls. Absolute, so a mount prefix cannot move it. */
    const ROUTE = '/__dsh-cbn-credits/api'
    /** Settings section id; its nav row sits right after Account. */
    const SECTION_ID = 'dsh-cbn-credits'

    const zh = {
      nav: 'CBN 额度',
      title: 'CBN AI 积分',
      subtitle: '多账号额度，按账号独立计量',
      totalAccounts: '账号',
      totalRemaining: '剩余积分',
      refresh: '刷新',
      refreshing: '读取中',
      add: '添加账号',
      addTitle: '添加 CBN 账号',
      editTitle: '编辑 CBN 账号',
      fieldId: '账号 ID',
      fieldIdHint: '小写字母、数字、连字符',
      fieldOrg: '组织标识',
      fieldOrgHint: '例如 dawn2766',
      fieldToken: 'CNB 令牌',
      fieldTokenHint: '仅保存在本机凭据库',
      fieldTokenKeep: '留空则沿用当前令牌',
      fieldRepo: '仓库（可选）',
      fieldRepoHint: '组织/仓库',
      save: '保存',
      saving: '保存中',
      cancel: '取消',
      remove: '移除',
      removeAgain: '确认移除',
      removeConfirm: '移除账号「{id}」？令牌会一并删除。',
      edit: '编辑',
      credits: 'AI 积分',
      used: '已用',
      total: '总量',
      remaining: '剩余',
      dev: '开发核时',
      ci: 'CI 核时',
      loading: '读取中…',
      empty: '还没有添加 CBN 账号',
      emptyHint: '添加一个账号后，这里会显示它的 AI 积分用量与总量。',
      notConfigured: '未配置令牌',
      failed: '读取失败',
      retry: '重试',
      retryAll: '重新读取',
      frozen: '结算中',
      asOf: '更新于',
      statusOk: '正常',
      statusWarn: '偏高',
      statusDanger: '接近上限',
      statusEmpty: '无额度',
      errorNetwork: '无法连接本机服务',
      invalidId: '账号 ID 只能用「小写字母开头，包含小写字母、数字、连字符」',
      invalidOrg: '请填写组织标识',
      invalidToken: '请填写 CNB 令牌',
      duplicateId: '该账号 ID 已存在',
    }

    const en = {
      nav: 'CBN credits',
      title: 'CBN AI credits',
      subtitle: 'Per-account credits, each metered separately',
      totalAccounts: 'Accounts',
      totalRemaining: 'Credits left',
      refresh: 'Refresh',
      refreshing: 'Reading',
      add: 'Add account',
      addTitle: 'Add a CBN account',
      editTitle: 'Edit CBN account',
      fieldId: 'Account ID',
      fieldIdHint: 'lowercase letters, digits, hyphens',
      fieldOrg: 'Organization',
      fieldOrgHint: 'for example dawn2766',
      fieldToken: 'CNB token',
      fieldTokenHint: 'stored only in the local credential store',
      fieldTokenKeep: 'leave blank to keep the current token',
      fieldRepo: 'Repository (optional)',
      fieldRepoHint: 'org/repo',
      save: 'Save',
      saving: 'Saving',
      cancel: 'Cancel',
      remove: 'Remove',
      removeAgain: 'Confirm remove',
      removeConfirm: 'Remove account "{id}"? Its token is deleted too.',
      edit: 'Edit',
      credits: 'AI credits',
      used: 'Used',
      total: 'Total',
      remaining: 'Left',
      dev: 'Dev core-hours',
      ci: 'CI core-hours',
      loading: 'Reading…',
      empty: 'No CBN account yet',
      emptyHint: 'Add an account and its AI credit usage and allowance appear here.',
      notConfigured: 'No token configured',
      failed: 'Could not read',
      retry: 'Retry',
      retryAll: 'Read again',
      frozen: 'settling',
      asOf: 'Updated',
      statusOk: 'healthy',
      statusWarn: 'high',
      statusDanger: 'near limit',
      statusEmpty: 'no allowance',
      errorNetwork: 'Could not reach the local service',
      invalidId: 'Account ID must start with a lowercase letter and use only lowercase letters, digits and hyphens',
      invalidOrg: 'Enter the organization',
      invalidToken: 'Enter the CNB token',
      duplicateId: 'That account ID already exists',
    }

    const CSS = `
.cbcr-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px 0;
  font-size: 13px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}
.cbcr-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.cbcr-headCopy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cbcr-title { font-size: 14px; font-weight: 500; }
.cbcr-subtitle { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cbcr-headActions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.cbcr-summary { display: flex; align-items: center; gap: 10px; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.cbcr-summary b { color: var(--dsw-alias-label-primary); font-weight: 510; font-variant-numeric: tabular-nums; }
.cbcr-card {
  padding: 12px 16px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.cbcr-cardHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 24px; }
.cbcr-id { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 14px; font-weight: 500; }
.cbcr-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; corner-shape: round; background: var(--dsw-alias-state-idle-primary); }
.cbcr-dot[data-tone="ok"] { background: var(--dsw-alias-state-success-primary); }
.cbcr-dot[data-tone="warn"] { background: var(--dsw-alias-state-warn-primary); }
.cbcr-dot[data-tone="danger"] { background: var(--dsw-alias-state-error-primary); }
.cbcr-org { color: var(--dsw-alias-label-tertiary); font-size: 12px; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cbcr-amount { display: flex; align-items: baseline; gap: 6px; font-variant-numeric: tabular-nums; }
.cbcr-amountMain { font-size: 18px; line-height: 28px; font-weight: 510; }
.cbcr-amountOf { color: var(--dsw-alias-label-tertiary); font-size: 13px; }
.cbcr-meter { position: relative; height: 4px; border-radius: 2px; background: var(--dsw-alias-bg-skeleton); overflow: hidden; }
.cbcr-meterFill { height: 100%; border-radius: 2px; background: var(--dsw-alias-state-success-primary); transition: width 180ms ease; }
.cbcr-meterFill[data-tone="warn"] { background: var(--dsw-alias-state-warn-primary); }
.cbcr-meterFill[data-tone="danger"] { background: var(--dsw-alias-state-error-primary); }
.cbcr-meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.cbcr-metaGroup { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.cbcr-metaVal { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.cbcr-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.cbcr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 32px;
  min-width: 56px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
  font-family: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.cbcr-btn:disabled { opacity: 0.5; cursor: default; }
@media (hover: hover) { .cbcr-btn:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); } }
.cbcr-btn:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.cbcr-btnPrimary {
  color: var(--dsw-alias-label-primary-foreground);
  background: var(--dsw-alias-button-primary-fill);
  border-color: transparent;
  font-weight: 500;
}
@media (hover: hover) { .cbcr-btnPrimary:not(:disabled):hover { background: var(--dsw-alias-button-primary-hover); } }
.cbcr-btnQuiet { min-width: 0; height: 28px; padding: 0 8px; border-color: transparent; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
@media (hover: hover) { .cbcr-btnQuiet:not(:disabled):hover { color: var(--dsw-alias-label-primary); } }
.cbcr-btnQuiet[data-confirming="true"] { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.cbcr-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.cbcr-empty { display: flex; flex-direction: column; gap: 4px; padding: 24px 16px; text-align: center; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-xl); }
.cbcr-emptyTitle { font-size: 14px; }
.cbcr-emptyHint { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.cbcr-form { display: flex; flex-direction: column; gap: 12px; padding: 12px 16px; border: 0.5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill); }
.cbcr-formTitle { font-size: 14px; font-weight: 500; }
.cbcr-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px 12px; }
.cbcr-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.cbcr-label { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cbcr-input {
  box-sizing: border-box;
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-family: inherit;
}
.cbcr-input:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.cbcr-input:disabled { opacity: 0.6; }
.cbcr-formActions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
.cbcr-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
`

    /**
     * Call the Host route.
     * @param {{op: string, [key: string]: unknown}} body - operation and its input.
     * @returns {Promise<Record<string, any>>} the parsed response body.
     */
    async function callHost(body) {
      const response = await fetch(ROUTE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const parsed = await response.json()
      if (parsed === null || typeof parsed !== 'object') throw new Error('bad-response')
      return parsed
    }

    /**
     * @param {number} value - credit amount.
     * @param {number} [digits] - fraction digits.
     * @returns {string} the grouped number.
     */
    function fmt(value, digits = 1) {
      const number = Number(value)
      if (!Number.isFinite(number)) return '—'
      return number.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })
    }

    /**
     * @param {number} percent - usage share.
     * @returns {'ok' | 'warn' | 'danger'} the traffic-light tone.
     */
    function tone(percent) {
      if (!(percent > 0)) return 'ok'
      if (percent >= 85) return 'danger'
      if (percent >= 60) return 'warn'
      return 'ok'
    }

    /**
     * @param {number} timestamp - epoch milliseconds.
     * @returns {string} a short local clock time.
     */
    function clock(timestamp) {
      try {
        return new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      } catch {
        return ''
      }
    }

    /** @param {string} name - css class list. @param {Record<string, unknown>} [props] - element props. @param {...unknown} children - children. @returns {React.ReactElement} the div. */
    const div = (name, props, ...children) => h('div', { ...props, className: name }, ...children)

    /** One account's quota card. */
    function AccountCard({ account, result, onRefresh, onEdit, onRemove, onCancelRemove, confirming, busy, t }) {
      const snapshot = result?.ok === true ? result.snapshot : undefined
      const credits = snapshot?.credits
      const percent = credits?.percent ?? 0
      const cardTone = snapshot === undefined ? undefined : tone(percent)
      const state = (() => {
        if (!account.hasToken) return t('notConfigured')
        if (result === undefined) return t('loading')
        if (result.ok !== true) return result.error || t('failed')
        if (snapshot === undefined) return t('failed')
        return t(cardTone === 'danger' ? 'statusDanger' : cardTone === 'warn' ? 'statusWarn' : 'statusOk')
      })()
      return div('cbcr-card', { 'data-account': account.id },
        div('cbcr-cardHead', null,
          div('cbcr-id', null,
            h('span', { className: 'cbcr-dot', 'data-tone': cardTone ?? 'idle', 'aria-hidden': true }),
            h('span', { title: account.id }, account.id),
            account.org ? h('span', { className: 'cbcr-org', title: account.org }, account.org) : null,
          ),
          div('cbcr-actions', null,
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnQuiet', disabled: busy,
              onClick: () => onRefresh(account.id),
            }, t('refresh')),
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnQuiet',
              onClick: () => onEdit(account),
            }, t('edit')),
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnQuiet', disabled: busy,
              onClick: () => onRemove(account),
              ...(confirming ? { 'data-confirming': 'true' } : {}),
            }, t(confirming ? 'removeAgain' : 'remove')),
          ),
        ),
        credits !== undefined
          ? div('cbcr-amount', null,
              h('span', { className: 'cbcr-amountMain' }, fmt(credits.used)),
              h('span', { className: 'cbcr-amountOf' }, `/ ${fmt(credits.total, 0)}`),
              h('span', { className: 'cbcr-amountOf' }, `${t('remaining')} ${fmt(credits.remaining)}`),
            )
          : h('div', { className: 'cbcr-amount' },
              h('span', { className: `cbcr-amountOf${result !== undefined && result.ok !== true ? ' cbcr-error' : ''}` }, state)),
        credits !== undefined
          ? div('cbcr-meter', { role: 'progressbar', 'aria-valuenow': Math.round(percent), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': `${account.id} ${t('credits')}` },
              h('div', { className: 'cbcr-meterFill', 'data-tone': cardTone, style: { width: `${Math.max(1, Math.min(100, percent))}%` } }),
            )
          : null,
        div('cbcr-meta', null,
          div('cbcr-metaGroup', null,
            snapshot !== undefined
              ? h('span', null, `${t('dev')} `, h('span', { className: 'cbcr-metaVal' }, `${fmt(snapshot.dev.used, 1)} / ${fmt(snapshot.dev.total, 0)}`))
              : null,
            snapshot !== undefined && snapshot.ci.total > 0
              ? h('span', null, `${t('ci')} `, h('span', { className: 'cbcr-metaVal' }, `${fmt(snapshot.ci.used, 1)} / ${fmt(snapshot.ci.total, 0)}`))
              : null,
            snapshot !== undefined && snapshot.credits.freeze > 0
              ? h('span', null, `${fmt(snapshot.credits.freeze)} ${t('frozen')}`)
              : null,
            snapshot === undefined && result !== undefined && result.ok !== true
              ? h('span', { className: 'cbcr-error' }, state)
              : null,
          ),
          snapshot !== undefined
            ? h('span', null, `${t('asOf')} ${clock(clockSource(result))}`)
            : null,
        ),
      )
    }

    /** @param {Record<string, any>} result - one account result. @returns {number} when it was read. */
    function clockSource(result) {
      return typeof result?.readAt === 'number' ? result.readAt : Date.now()
    }

    /** The add/edit form. */
    function AccountForm({ initial, accounts, onSubmit, onCancel, busy, t }) {
      const editing = initial !== undefined
      const [id, setId] = React.useState(initial?.id ?? '')
      const [org, setOrg] = React.useState(initial?.org ?? '')
      const [token, setToken] = React.useState('')
      const [repo, setRepo] = React.useState(initial?.repo ?? '')
      const [error, setError] = React.useState('')

      const submit = event => {
        event?.preventDefault?.()
        const trimmedId = id.trim()
        const trimmedOrg = org.trim()
        if (!/^[a-z][a-z0-9-]*$/.test(trimmedId)) { setError(t('invalidId')); return }
        if (!editing && accounts.some(account => account.id === trimmedId)) { setError(t('duplicateId')); return }
        if (trimmedOrg.length === 0) { setError(t('invalidOrg')); return }
        if (!editing && token.trim().length === 0) { setError(t('invalidToken')); return }
        setError('')
        onSubmit({
          id: trimmedId,
          org: trimmedOrg,
          token: token.trim(),
          repo: repo.trim(),
          ...(editing ? { replaces: initial.id } : {}),
        })
      }

      return h('form', { className: 'cbcr-form', onSubmit: submit },
        div('cbcr-formTitle', null, t(editing ? 'editTitle' : 'addTitle')),
        div('cbcr-grid', null,
          h('label', { className: 'cbcr-field' },
            h('span', { className: 'cbcr-label' }, t('fieldId')),
            h('input', {
              className: 'cbcr-input', value: id, disabled: editing || busy, spellCheck: false,
              placeholder: t('fieldIdHint'), autoComplete: 'off',
              onChange: event => setId(event.target.value),
            }),
          ),
          h('label', { className: 'cbcr-field' },
            h('span', { className: 'cbcr-label' }, t('fieldOrg')),
            h('input', {
              className: 'cbcr-input', value: org, disabled: busy, spellCheck: false,
              placeholder: t('fieldOrgHint'), autoComplete: 'off',
              onChange: event => setOrg(event.target.value),
            }),
          ),
          h('label', { className: 'cbcr-field' },
            h('span', { className: 'cbcr-label' }, t('fieldToken')),
            h('input', {
              className: 'cbcr-input', value: token, disabled: busy, type: 'password',
              placeholder: editing ? t('fieldTokenKeep') : t('fieldTokenHint'), autoComplete: 'new-password',
              onChange: event => setToken(event.target.value),
            }),
          ),
          h('label', { className: 'cbcr-field' },
            h('span', { className: 'cbcr-label' }, t('fieldRepo')),
            h('input', {
              className: 'cbcr-input', value: repo, disabled: busy, spellCheck: false,
              placeholder: t('fieldRepoHint'), autoComplete: 'off',
              onChange: event => setRepo(event.target.value),
            }),
          ),
        ),
        error.length > 0 ? h('div', { className: 'cbcr-error', role: 'alert' }, error) : null,
        div('cbcr-formActions', null,
          h('button', { type: 'button', className: 'cbcr-btn', disabled: busy, onClick: onCancel }, t('cancel')),
          h('button', { type: 'submit', className: 'cbcr-btn cbcr-btnPrimary', disabled: busy }, t(busy ? 'saving' : 'save')),
        ),
      )
    }

    /** The settings page. */
    function CreditsPage({ t }) {
      const [state, setState] = React.useState(undefined)
      const [results, setResults] = React.useState({})
      const [reading, setReading] = React.useState(false)
      const [saving, setSaving] = React.useState(false)
      const [form, setForm] = React.useState(undefined)
      const [error, setError] = React.useState('')
      const [confirming, setConfirming] = React.useState('')

      const accounts = state?.accounts ?? []

      const loadQuota = React.useCallback(async only => {
        setReading(true)
        setError('')
        try {
          const body = await callHost({ op: 'quota', ...(only === undefined ? {} : { id: only }) })
          if (body.ok !== true) throw new Error(body.error || 'failed')
          const readAt = typeof body.readAt === 'number' ? body.readAt : Date.now()
          setResults(current => {
            const next = only === undefined ? {} : { ...current }
            for (const item of body.results ?? []) next[item.id] = { ...item, readAt }
            return next
          })
        } catch {
          setError(t('errorNetwork'))
        } finally {
          setReading(false)
        }
      }, [t])

      const loadState = React.useCallback(async () => {
        try {
          const body = await callHost({ op: 'state' })
          if (body.ok !== true) throw new Error(body.error || 'failed')
          setState({ accounts: body.accounts ?? [], base: body.base ?? '' })
          return body
        } catch {
          setError(t('errorNetwork'))
          setState({ accounts: [], base: '' })
          return undefined
        }
      }, [t])

      React.useEffect(() => {
        let live = true
        void (async () => {
          const body = await loadState()
          if (!live || body === undefined) return
          if ((body.accounts ?? []).length > 0) await loadQuota(undefined)
        })()
        return () => { live = false }
      }, [loadState, loadQuota])

      const save = async payload => {
        setSaving(true)
        setError('')
        try {
          const body = await callHost({ op: 'save', ...payload })
          if (body.ok !== true) { setError(body.error || t('failed')); return }
          setState({ accounts: body.accounts ?? [], base: body.base ?? '' })
          setForm(undefined)
          await loadQuota(payload.id)
        } catch {
          setError(t('errorNetwork'))
        } finally {
          setSaving(false)
        }
      }

      const remove = async account => {
        if (confirming !== account.id) {
          setConfirming(account.id)
          return
        }
        setConfirming('')
        setSaving(true)
        setError('')
        try {
          const body = await callHost({ op: 'remove', id: account.id })
          if (body.ok !== true) { setError(body.error || t('failed')); return }
          setState({ accounts: body.accounts ?? [], base: body.base ?? '' })
          setResults(current => {
            const next = { ...current }
            delete next[account.id]
            return next
          })
        } catch {
          setError(t('errorNetwork'))
        } finally {
          setSaving(false)
        }
      }

      const remaining = accounts.reduce((sum, account) => {
        const snapshot = results[account.id]?.ok === true ? results[account.id].snapshot : undefined
        return sum + (snapshot?.credits?.remaining ?? 0)
      }, 0)
      const anySnapshot = accounts.some(account => results[account.id]?.ok === true)

      return div('cbcr-page', { 'aria-label': t('title') },
        div('cbcr-head', null,
          div('cbcr-headCopy', null,
            div('cbcr-title', null, t('title')),
            div('cbcr-subtitle', null, t('subtitle')),
          ),
          div('cbcr-headActions', null,
            accounts.length > 0
              ? div('cbcr-summary', null,
                  h('span', null, t('totalAccounts'), ' ', h('b', null, String(accounts.length))),
                  anySnapshot ? h('span', null, t('totalRemaining'), ' ', h('b', null, fmt(remaining))) : null,
                )
              : null,
            h('button', {
              type: 'button', className: 'cbcr-btn', disabled: reading || accounts.length === 0,
              onClick: () => { void loadQuota(undefined) },
            }, t(reading ? 'refreshing' : 'refresh')),
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnPrimary',
              disabled: saving || form !== undefined,
              onClick: () => { setConfirming(''); setForm(null) },
            }, t('add')),
          ),
        ),
        error.length > 0 ? h('div', { className: 'cbcr-error', role: 'alert' }, error) : null,
        form !== undefined
          ? h(AccountForm, {
              key: form === null ? 'new' : form.id,
              initial: form === null ? undefined : form,
              accounts, busy: saving, t,
              onSubmit: participant => { void save(participant) },
              onCancel: () => { setForm(undefined) },
            })
          : null,
        accounts.length === 0
          ? div('cbcr-empty', null,
              div('cbcr-emptyTitle', null, t('empty')),
              div('cbcr-emptyHint', null, t('emptyHint')),
            )
          : accounts.map(account => h(AccountCard, {
              key: account.id,
              account,
              result: results[account.id],
              busy: saving || reading,
              t,
              onRefresh: id => { void loadQuota(id) },
              onEdit: target => { setConfirming(''); setForm(target) },
              onRemove: target => { void remove(target) },
              onCancelRemove: () => { setConfirming('') },
              confirming: confirming === account.id,
            })),
        h('span', { className: 'cbcr-sr', 'aria-live': 'polite' }, reading ? t('loading') : ''),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh, en }),
          'dsh-cbn-credits: dictionaries',
        )
        const t = ctx.locale.bind(NS)
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-plugin', SECTION_ID)
          style.textContent = CSS
          ;(document.head || document.documentElement).appendChild(style)
          return () => { style.remove() }
        }, 'dsh-cbn-credits: styles')
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: SECTION_ID,
          order: -9,
          label: () => t('nav'),
          locale: NS,
          inject: () => ({ t }),
        }, CreditsPage))
      },
    }
  },
})
