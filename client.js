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
    /** How long an armed Remove stays armed before it disarms itself. */
    const CONFIRM_MS = 6000

    const zh = {
      nav: 'CBN 额度',
      title: 'CBN 额度',
      subtitle: '多个 CBN 账号的 AI 积分，按账号独立计量',
      totalAccounts: '账号',
      refresh: '刷新',
      refreshing: '读取中',
      add: '添加账号',
      addTitle: '添加 CBN 账号',
      editTitle: '编辑 CBN 账号',
      fieldToken: 'CNB 个人访问令牌',
      fieldTokenHint: '仅保存在本机凭据库，页面不会读取',
      fieldTokenKeep: '留空则沿用当前令牌',
      fieldRepo: '仓库（可选）',
      fieldRepoHint: '组织/仓库',
      fieldOrg: '组织标识',
      fieldOrgHint: '留空则按令牌自动识别',
      fieldOrgAuto: '自动识别',
      fieldId: '账号 ID',
      fieldIdHint: '留空则按组织自动生成',
      fieldIdAuto: '自动生成',
      advancedAdd: '手动指定组织与账号 ID',
      advancedEdit: '组织与账号 ID',
      pickOrg: '这个令牌可以访问多个组织，请选一个',
      tokenHelp: '在 CNB 的「个人设置 → 访问令牌」创建；只需这一项，组织会自动识别。',
      save: '保存',
      saving: '保存中',
      cancel: '取消',
      remove: '移除',
      removeAgain: '确认移除',
      removeConfirm: '移除「{id}」并删除它的令牌？',
      edit: '编辑',
      credits: 'AI 积分',
      used: '已用',
      total: '总量',
      remaining: '剩余',
      percent: '{value}%',
      dev: '开发核时',
      ci: 'CI 核时',
      loading: '读取中…',
      empty: '还没有添加 CBN 账号',
      emptyHint: '添加一个账号后，这里会显示它的 AI 积分已用量与总量。',
      notConfigured: '未配置令牌',
      failed: '读取失败',
      retry: '重试',
      frozen: '结算中',
      frozenLabel: '在途',
      frozenHint: '尚未结算的积分：请求已发生但还没有计入「已用」，结算后会并入已用量。',
      accountLabel: '本机标签',
      asOf: '更新于',
      statusOk: '正常',
      statusWarn: '偏高',
      statusDanger: '接近上限',
      statusEmpty: '未开通额度',
      loadFailedTitle: '无法读取账号列表',
      loadFailedHint: '本机服务没有响应，已保存的账号不受影响。',
      stale: '数值已过期',
      errNetwork: '无法连接本机服务',
      errTimeout: '读取超时',
      errForbidden: '令牌无效或无权读取该组织额度',
      errNotFound: '组织不存在，或额度接口不可用',
      errHttp: '额度接口报错',
      errBadBody: '额度接口返回了意外的内容',
      errTokenMissing: '未配置令牌',
      errTokenRequired: '请填写 CNB 个人访问令牌',
      errTokenInvalid: '令牌格式不正确',
      errIdFormat: '账号 ID 需以小写字母开头，只能包含小写字母、数字和连字符',
      errIdTooLong: '账号 ID 太长',
      errOrgInvalid: '请填写正确的组织标识',
      errRepoInvalid: '仓库需写成 组织/仓库',
      errDuplicateId: '该账号 ID 已存在',
      errTooMany: '最多支持 {limit} 个账号',
      errAccountNotFound: '账号不存在，请刷新后重试',
      errOrgUndiscoverable: '这个令牌看不到任何组织，请手动填写组织标识',
      errNoCredentials: '本机没有可用的凭据库，无法保存账号',
      errGeneric: '操作失败，请重试',
    }

    const en = {
      nav: 'CBN credits',
      title: 'CBN credits',
      subtitle: 'AI credits of several CBN accounts, each metered separately',
      totalAccounts: 'Accounts',
      refresh: 'Refresh',
      refreshing: 'Reading',
      add: 'Add account',
      addTitle: 'Add a CBN account',
      editTitle: 'Edit CBN account',
      fieldToken: 'CNB personal access token',
      fieldTokenHint: "kept in this machine's credential store; the page never reads it",
      fieldTokenKeep: 'leave blank to keep the current token',
      fieldRepo: 'Repository (optional)',
      fieldRepoHint: 'org/repo',
      fieldOrg: 'Organization',
      fieldOrgHint: 'leave blank to detect it from the token',
      fieldOrgAuto: 'detected automatically',
      fieldId: 'Account ID',
      fieldIdHint: 'leave blank to derive it from the organization',
      fieldIdAuto: 'derived automatically',
      advancedAdd: 'Choose the organization and account ID myself',
      advancedEdit: 'Organization and account ID',
      pickOrg: 'This token reaches several organizations. Pick one.',
      tokenHelp: 'Create one under CNB personal settings → access tokens. That is the only field required — the organization is detected.',
      save: 'Save',
      saving: 'Saving',
      cancel: 'Cancel',
      remove: 'Remove',
      removeAgain: 'Confirm remove',
      removeConfirm: 'Remove "{id}" and delete its token?',
      edit: 'Edit',
      credits: 'AI credits',
      used: 'Used',
      total: 'Total',
      remaining: 'Left',
      percent: '{value}%',
      dev: 'Dev core-hours',
      ci: 'CI core-hours',
      loading: 'Reading…',
      empty: 'No CBN account yet',
      emptyHint: 'Add an account and its AI credit usage and allowance appear here.',
      notConfigured: 'No token configured',
      failed: 'Could not read',
      retry: 'Retry',
      frozen: 'settling',
      frozenLabel: 'in flight',
      frozenHint: 'Credits not yet settled: the requests happened but are not counted in Used yet. They join it once settled.',
      accountLabel: 'local label',
      asOf: 'Updated',
      statusOk: 'healthy',
      statusWarn: 'high',
      statusDanger: 'near limit',
      statusEmpty: 'no allowance',
      loadFailedTitle: 'Could not read the account list',
      loadFailedHint: 'The local service did not answer. Saved accounts are unaffected.',
      stale: 'out of date',
      errNetwork: 'Could not reach the local service',
      errTimeout: 'The read timed out',
      errForbidden: 'The token is invalid or cannot read this org\'s allowance',
      errNotFound: 'No such org, or the allowance endpoint is unavailable',
      errHttp: 'The allowance endpoint returned an error',
      errBadBody: 'The allowance endpoint returned unexpected content',
      errTokenMissing: 'No token configured',
      errTokenRequired: 'Enter the CNB personal access token',
      errTokenInvalid: 'The token format is not valid',
      errIdFormat: 'An account ID starts with a lowercase letter and uses only lowercase letters, digits and hyphens',
      errIdTooLong: 'That account ID is too long',
      errOrgInvalid: 'Enter a valid organization',
      errRepoInvalid: 'Write the repository as org/repo',
      errDuplicateId: 'That account ID already exists',
      errTooMany: 'At most {limit} accounts',
      errAccountNotFound: 'No such account — refresh and try again',
      errOrgUndiscoverable: 'This token sees no organization; enter it yourself',
      errNoCredentials: 'This machine has no credential store, so accounts cannot be saved',
      errGeneric: 'The operation did not complete. Please try again.',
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
.cbcr-count { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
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
.cbcr-amount { display: flex; align-items: baseline; gap: 6px; font-variant-numeric: tabular-nums; flex-wrap: wrap; }
.cbcr-amountLabel { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.cbcr-amountMain { font-size: 18px; line-height: 28px; font-weight: 510; }
.cbcr-amountOf { color: var(--dsw-alias-label-tertiary); font-size: 13px; }
.cbcr-meterRow { display: flex; align-items: center; gap: 10px; }
.cbcr-meter { position: relative; flex: 1 1 auto; height: 4px; border-radius: 2px; background: var(--dsw-alias-bg-skeleton); overflow: hidden; }
.cbcr-meterFill { height: 100%; border-radius: 2px; background: var(--dsw-alias-state-success-primary); transition: width 180ms ease; }
.cbcr-meterFill[data-tone="warn"] { background: var(--dsw-alias-state-warn-primary); }
.cbcr-meterFill[data-tone="danger"] { background: var(--dsw-alias-state-error-primary); }
.cbcr-meterPct { flex: none; min-width: 44px; text-align: right; color: var(--dsw-alias-label-tertiary); font-size: 12px; font-variant-numeric: tabular-nums; }
.cbcr-meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.cbcr-metaGroup { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.cbcr-metaVal { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.cbcr-actions { display: flex; align-items: center; gap: 4px; flex: none; }
.cbcr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 36px;
  min-width: 58px;
  padding: 0 14px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 22px;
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
.cbcr-btnQuiet { min-width: 0; height: 32px; padding: 0 10px; border-color: transparent; color: var(--dsw-alias-label-tertiary); font-size: 13px; }
@media (hover: hover) { .cbcr-btnQuiet:not(:disabled):hover { color: var(--dsw-alias-label-primary); } }
.cbcr-btnDanger { min-width: 0; height: 32px; padding: 0 10px; color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); font-size: 13px; }
.cbcr-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }
.cbcr-empty { display: flex; flex-direction: column; gap: 4px; padding: 24px 16px; text-align: center; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-xl); }
.cbcr-emptyTitle { font-size: 14px; }
.cbcr-emptyHint { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.cbcr-form { display: flex; flex-direction: column; gap: 12px; padding: 12px 16px; border: 0.5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill); }
.cbcr-formTitle { font-size: 14px; font-weight: 500; }
.cbcr-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.cbcr-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.cbcr-label { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cbcr-input {
  box-sizing: border-box;
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-family: inherit;
}
.cbcr-input[aria-invalid="true"] { border-color: var(--dsw-alias-state-error-primary); }
.cbcr-input:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.cbcr-input:disabled { opacity: 0.6; }
.cbcr-hint { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cbcr-choices { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cbcr-btnInline { align-self: flex-start; min-width: 0; height: 28px; padding: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; }
.cbcr-formActions { display: flex; justify-content: flex-end; align-items: center; gap: 10px; }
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
@media (prefers-reduced-motion: reduce) {
  .cbcr-meterFill { transition: none; }
}
`

    /** Host error codes this page can name; anything else falls back to a generic line. */
    const ERROR_KEYS = {
      'network': 'errNetwork',
      'timeout': 'errTimeout',
      'forbidden': 'errForbidden',
      'not-found': 'errNotFound',
      'http': 'errHttp',
      'bad-body': 'errBadBody',
      'token-missing': 'errTokenMissing',
      'token-required': 'errTokenRequired',
      'token-invalid': 'errTokenInvalid',
      'id-format': 'errIdFormat',
      'id-too-long': 'errIdTooLong',
      'org-invalid': 'errOrgInvalid',
      'org-missing': 'errOrgInvalid',
      'repo-invalid': 'errRepoInvalid',
      'duplicate-id': 'errDuplicateId',
      'too-many-accounts': 'errTooMany',
      'account-not-found': 'errAccountNotFound',
      'org-undiscoverable': 'errOrgUndiscoverable',
      'org-ambiguous': 'pickOrg',
      'no-credentials': 'errNoCredentials',
      'id-missing': 'errGeneric',
    }

    /**
     * Call the Host route.
     * @param {{op: string, [key: string]: unknown}} body - operation and its input.
     * @returns {Promise<Record<string, any>>} the parsed response body, or a body carrying `transport`.
     */
    async function callHost(body) {
      let response
      try {
        response = await fetch(ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(body),
        })
      } catch {
        return { ok: false, code: 'network' }
      }
      if (!response.ok) return { ok: false, code: 'network', status: response.status }
      try {
        const parsed = await response.json()
        if (parsed === null || typeof parsed !== 'object') return { ok: false, code: 'network' }
        return parsed
      } catch {
        return { ok: false, code: 'network' }
      }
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
     * One consistent reading: a whole number when it is one, else one decimal.
     * Keeps `used` and `total` in the same units so a reading never appears to
     * exceed its allowance through rounding.
     * @param {number} value - the amount.
     * @returns {string} the formatted amount.
     */
    function amount(value) {
      const number = Number(value)
      if (!Number.isFinite(number)) return '—'
      return Number.isInteger(Math.round(number * 10) / 10)
        ? number.toLocaleString(undefined, { maximumFractionDigits: 0 })
        : number.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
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
      if (!Number.isFinite(timestamp)) return ''
      try {
        return new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      } catch {
        return ''
      }
    }

    /** @param {string} name - css class list. @param {Record<string, unknown>} [props] - element props. @param {...unknown} children - children. @returns {React.ReactElement} the div. */
    const div = (name, props, ...children) => h('div', { ...props, className: name }, ...children)

    /** The page's error line for one Host code. */
    function errorText(t, body) {
      if (body === undefined || body === null) return t('errGeneric')
      const key = ERROR_KEYS[body.code ?? body.error]
      if (key === undefined) return t('errGeneric')
      if (key === 'errTooMany' && Number.isFinite(body.limit)) {
        return t('errTooMany').replace('{limit}', String(body.limit))
      }
      return t(key)
    }

    /** One account's quota card. */
    function AccountCard({ account, result, reading, onRefresh, onEdit, onRemove, confirming, busy, t }) {
      const snapshot = result?.ok === true ? result.snapshot : undefined
      const credits = snapshot?.credits
      const percent = credits?.percent ?? 0
      const failed = result !== undefined && result.ok !== true
      const tone_ = snapshot === undefined ? undefined : tone(percent)
      const empty = snapshot !== undefined && !(credits.total > 0)
      const statusText = (() => {
        if (failed) return errorText(t, result)
        if (snapshot === undefined) return t(reading ? 'loading' : 'notConfigured')
        if (empty) return t('statusEmpty')
        return t(tone_ === 'danger' ? 'statusDanger' : tone_ === 'warn' ? 'statusWarn' : 'statusOk')
      })()
      return div('cbcr-card', { 'data-account': account.id },
        div('cbcr-cardHead', null,
          div('cbcr-id', null,
            h('span', { className: 'cbcr-dot', 'data-tone': tone_ ?? 'idle', role: 'img', 'aria-label': statusText }),
            // The organization is the account's real identity; the local id is
            // only a label this plugin needs for its own record key, so it stays
            // secondary instead of becoming the card's title.
            h('span', { title: account.org }, account.org || account.id),
            account.id ? h('span', { className: 'cbcr-org', title: t('accountLabel') }, account.id) : null,
          ),
          div('cbcr-actions', null,
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnQuiet', disabled: busy || reading,
              onClick: () => onRefresh(account.id),
            }, t(reading ? 'refreshing' : 'refresh')),
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnQuiet', disabled: busy,
              onClick: () => onEdit(account),
            }, t('edit')),
            h('button', {
              type: 'button',
              className: confirming ? 'cbcr-btn cbcr-btnDanger' : 'cbcr-btn cbcr-btnQuiet',
              disabled: busy,
              'aria-expanded': confirming ? 'true' : undefined,
              onClick: () => onRemove(account),
            }, t(confirming ? 'removeAgain' : 'remove')),
          ),
        ),
        // The reading is replaced by exactly one status line when there is no
        // reading to show, so a failure is never printed twice.
        credits !== undefined && !empty
          ? div('cbcr-amount', null,
              h('span', { className: 'cbcr-amountLabel' }, t('used')),
              h('span', { className: 'cbcr-amountMain' }, amount(credits.used)),
              h('span', { className: 'cbcr-amountOf' }, `/ ${amount(credits.total)}`),
              h('span', { className: 'cbcr-amountOf' }, `· ${amount(credits.remaining)} ${t('remaining')}`),
            )
          : h('div', { className: 'cbcr-amount' },
              h('span', {
                className: `cbcr-amountOf${failed ? ' cbcr-error' : ''}`,
                role: failed ? 'alert' : 'status',
              }, statusText)),
        credits !== undefined && !empty
          ? div('cbcr-meterRow', null,
              div('cbcr-meter', {
                role: 'progressbar',
                'aria-valuenow': Math.round(Math.min(100, Math.max(0, percent))),
                'aria-valuemin': 0, 'aria-valuemax': 100,
                'aria-valuetext': t('percent').replace('{value}', percent.toFixed(1)),
                'aria-label': `${account.id} ${t('credits')}`,
              },
                h('div', {
                  className: 'cbcr-meterFill', 'data-tone': tone_,
                  style: { width: `${Math.min(100, Math.max(percent > 0 ? 1 : 0, percent))}%` },
                }),
              ),
              h('span', { className: 'cbcr-meterPct' }, t('percent').replace('{value}', percent.toFixed(1))),
            )
          : null,
        div('cbcr-meta', null,
          div('cbcr-metaGroup', null,
            snapshot !== undefined && !empty
              ? h('span', null, `${t('dev')} `, h('span', { className: 'cbcr-metaVal' }, `${amount(snapshot.dev.used)} / ${amount(snapshot.dev.total)}`))
              : null,
            snapshot !== undefined && snapshot.ci.total > 0
              ? h('span', null, `${t('ci')} `, h('span', { className: 'cbcr-metaVal' }, `${amount(snapshot.ci.used)} / ${amount(snapshot.ci.total)}`))
              : null,
            // CNB reports unsettled, in-flight charges separately from the
            // settled total. Spelling that out prevents the raw "201.2 结算中"
            // from reading like a second allowance or a second used amount.
            snapshot !== undefined && credits.freeze > 0
              ? h('span', { title: t('frozenHint') },
                  t('frozenLabel'),
                  ' ',
                  h('span', { className: 'cbcr-metaVal' }, fmt(credits.freeze)),
                  ` ${t('frozen')}`,
                )
              : null,
          ),
          // `result.readAt` is written once per read, so this label changes only
          // when a read lands — not on every re-render.
          snapshot !== undefined
            ? h('span', null, `${t('asOf')} ${clock(result.readAt)}`)
            : result !== undefined && result.readAt !== undefined
              ? h('span', null, `${t('asOf')} ${clock(result.readAt)} · ${t('stale')}`)
              : null,
        ),
      )
    }

    /** The add/edit form. A new account needs only a token. */
    function AccountForm({ initial, accounts, onSubmit, onCancel, busy, orgChoices: givenChoices, t }) {
      const editing = initial !== undefined
      const [id, setId] = React.useState(initial?.id ?? '')
      const [org, setOrg] = React.useState(initial?.org ?? '')
      const [token, setToken] = React.useState('')
      const [repo, setRepo] = React.useState(initial?.repo ?? '')
      const [error, setError] = React.useState('')
      const [badField, setBadField] = React.useState('')
      const [advanced, setAdvanced] = React.useState(editing)
      const tokenRef = React.useRef(null)
      const fieldRefs = { id: React.useRef(null), org: React.useRef(null), token: React.useRef(null), repo: React.useRef(null) }
      const errorId = `${NS}-form-error`
      const orgChoices = givenChoices

      // Opening the form is a navigation step: put the caret where typing starts
      // and bring the form into view, so editing a lower card is not silent.
      React.useEffect(() => {
        const node = tokenRef.current
        if (node !== null && typeof node.focus === 'function') {
          node.focus({ preventScroll: true })
          node.scrollIntoView?.({ block: 'nearest' })
        }
      }, [])

      /** Refuse one field: name it, and move focus there. */
      const refuse = (field, message) => {
        setError(message)
        setBadField(field)
        fieldRefs[field]?.current?.focus?.()
      }

      const submit = event => {
        event?.preventDefault?.()
        const trimmedToken = token.trim()
        if (!editing && trimmedToken.length === 0) { refuse('token', t('errTokenRequired')); return }
        const trimmedId = id.trim()
        if (trimmedId.length > 0 && !/^[a-z][a-z0-9-]*$/.test(trimmedId)) { refuse('id', t('errIdFormat')); return }
        if (!editing && trimmedId.length > 0 && accounts.some(account => account.id === trimmedId)) {
          refuse('id', t('errDuplicateId'))
          return
        }
        setError('')
        setBadField('')
        onSubmit({
          id: trimmedId,
          org: org.trim(),
          token: trimmedToken,
          repo: repo.trim(),
          ...(editing ? { replaces: initial.id } : {}),
        })
      }

      /** One labelled field. */
      const field = (name, label, hint, inputProps) => h('label', { className: 'cbcr-field' },
        h('span', { className: 'cbcr-label' }, label),
        h('input', {
          ...inputProps,
          className: 'cbcr-input',
          ref: inputProps.ref ?? fieldRefs[name],
          disabled: busy || inputProps.disabled === true,
          'aria-invalid': badField === name ? 'true' : undefined,
          'aria-describedby': badField === name ? errorId : (name === 'org' && orgChoices !== undefined ? orgId : undefined),
        }),
        hint === '' ? null : h('span', { className: 'cbcr-hint' }, hint),
      )

      return h('form', { className: 'cbcr-form', onSubmit: submit, noValidate: true },
        div('cbcr-formTitle', null, t(editing ? 'editTitle' : 'addTitle')),
        div('cbcr-grid', null,
          field('token', t('fieldToken'), editing ? t('fieldTokenKeep') : t('fieldTokenHint'), {
            value: token, type: 'password', autoComplete: 'new-password', required: !editing,
            ref: tokenRef,
            onChange: event => setToken(event.target.value),
          }),
        ),
        editing ? null : h('div', { className: 'cbcr-hint' }, t('tokenHelp')),
        orgChoices !== undefined && orgChoices.length > 1
          ? h('div', { className: 'cbcr-field', id: `${NS}-form-orgs` },
              h('span', { className: 'cbcr-label' }, t('pickOrg')),
              h('div', { className: 'cbcr-choices' },
                orgChoices.map(choice => h('button', {
                  key: choice, type: 'button',
                  className: org === choice ? 'cbcr-btn cbcr-btnPrimary' : 'cbcr-btn',
                  onClick: () => setOrg(choice),
                }, choice)),
              ),
            )
          : null,
        advanced
          ? div('cbcr-grid', null,
              field('org', t('fieldOrg'), t('fieldOrgHint'), {
                value: org, spellCheck: false, autoComplete: 'off', placeholder: t('fieldOrgAuto'),
                onChange: event => setOrg(event.target.value),
              }),
              field('id', t('fieldId'), t('fieldIdHint'), {
                value: id, disabled: editing, spellCheck: false, autoComplete: 'off', maxLength: 32,
                placeholder: t('fieldIdAuto'),
                onChange: event => setId(event.target.value),
              }),
              field('repo', t('fieldRepo'), t('fieldRepoHint'), {
                value: repo, spellCheck: false, autoComplete: 'off',
                onChange: event => setRepo(event.target.value),
              }),
            )
          : h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnQuiet cbcr-btnInline',
              onClick: () => setAdvanced(true),
              'aria-expanded': 'false',
            }, t(editing ? 'advancedEdit' : 'advancedAdd')),
        error.length > 0 ? h('div', { className: 'cbcr-error', id: errorId, role: 'alert' }, error) : null,
        div('cbcr-formActions', null,
          h('button', { type: 'button', className: 'cbcr-btn', disabled: busy, onClick: onCancel }, t('cancel')),
          h('button', { type: 'submit', className: 'cbcr-btn cbcr-btnPrimary', disabled: busy }, t(busy ? 'saving' : 'save')),
        ),
      )
    }

    /** The settings page. */
    function CreditsPage({ t }) {
      // `undefined` = the first read has not settled; `null` = it failed.
      const [accounts, setAccounts] = React.useState(undefined)
      const [results, setResults] = React.useState({})
      const [readingIds, setReadingIds] = React.useState([])
      const [saving, setSaving] = React.useState(false)
      const [form, setForm] = React.useState(undefined)
      const [error, setError] = React.useState(undefined)
      const [confirming, setConfirming] = React.useState('')
      const [orgChoices, setOrgChoices] = React.useState(undefined)
      // Every read carries a generation; a response older than the newest one
      // is dropped, so a slow full refresh can never overwrite a newer save.
      const generation = React.useRef(0)

      const list = accounts ?? []
      const reading = readingIds.length > 0

      /** Apply one read response to the page. */
      const applyRead = React.useCallback((body, only) => {
        if (body.accounts !== undefined) setAccounts(body.accounts)
        const readAt = typeof body.readAt === 'number' ? body.readAt : Date.now()
        setResults(current => {
          const next = only === undefined ? {} : { ...current }
          for (const item of body.results ?? []) next[item.id] = { ...item, readAt }
          return next
        })
        setError(undefined)
      }, [])

      /**
       * Read the account list and its quota in one call.
       * @param {string} [only] - one account id, or every account.
       */
      const read = React.useCallback(async only => {
        const mine = generation.current + 1
        generation.current = mine
        setReadingIds(only === undefined ? ['*'] : [only])
        try {
          const body = await callHost({ op: 'read', ...(only === undefined ? {} : { id: only }) })
          if (generation.current !== mine) return
          if (body.ok !== true) {
            // A failed read is a terminal state for the page, not a silent no-op:
            // name it, and mark the accounts it covered so no card keeps saying
            // "reading" forever.
            const targets = only === undefined ? list.map(account => account.id) : [only]
            setResults(current => {
              const next = { ...current }
              for (const id of targets) {
                next[id] = { ok: false, code: body.code ?? body.error, readAt: Date.now() }
              }
              return next
            })
            setError(body.code ?? body.error ?? 'network')
            return
          }
          applyRead(body, only)
        } finally {
          if (generation.current === mine) setReadingIds([])
        }
      }, [applyRead, list])

      // The mount read. An empty dependency list: the page reads once when it
      // appears, and again only when the user asks.
      React.useEffect(() => {
        let live = true
        void (async () => {
          const body = await callHost({ op: 'read' })
          if (!live) return
          if (body.ok !== true) {
            setAccounts(null)
            setError(body.code ?? body.error ?? 'network')
            return
          }
          applyRead(body, undefined)
        })()
        return () => { live = false }
      }, [applyRead])

      // An armed Remove disarms on its own, and on Escape: it is a confirmation,
      // not a mode.
      React.useEffect(() => {
        if (confirming === '') return undefined
        const timer = setTimeout(() => setConfirming(''), CONFIRM_MS)
        const onKey = event => { if (event.key === 'Escape') setConfirming('') }
        document.addEventListener('keydown', onKey)
        return () => {
          clearTimeout(timer)
          document.removeEventListener('keydown', onKey)
        }
      }, [confirming])

      const save = async payload => {
        setSaving(true)
        setError(undefined)
        const body = await callHost({ op: 'save', ...payload })
        setSaving(false)
        if (body.ok !== true) {
          // A token that reaches several organizations comes back with the list
          // instead of a verdict: re-run the save against the chosen one rather
          // than making the user discover the name themselves.
          if (body.error === 'org-ambiguous' && Array.isArray(body.orgs) && body.orgs.length > 0) {
            if (body.orgs.length === 1) {
              await save({ ...payload, org: body.orgs[0] })
              return
            }
            setOrgChoices(body.orgs)
            setError('org-ambiguous')
            return
          }
          setError(body.code ?? body.error)
          return
        }
        setOrgChoices(undefined)
        setAccounts(body.accounts)
        setForm(undefined)
        void read(payload.id)
      }

      const remove = async account => {
        if (confirming !== account.id) {
          setConfirming(account.id)
          return
        }
        setConfirming('')
        setSaving(true)
        setError(undefined)
        const body = await callHost({ op: 'remove', id: account.id })
        setSaving(false)
        if (body.ok !== true) { setError(body.code ?? body.error); return }
        setAccounts(body.accounts)
        setResults(current => {
          const next = { ...current }
          delete next[account.id]
          return next
        })
        if (form !== undefined && form !== null && form.id === account.id) setForm(undefined)
      }

      // The first read has not settled: say so instead of claiming there are no
      // accounts, which is a different fact.
      if (accounts === undefined) {
        return div('cbcr-page', { role: 'region', 'aria-label': t('title') },
          div('cbcr-head', null,
            div('cbcr-headCopy', null,
              div('cbcr-title', null, t('title')),
              div('cbcr-subtitle', null, t('subtitle')),
            ),
          ),
          div('cbcr-empty', null, div('cbcr-emptyHint', { role: 'status' }, t('loading'))),
        )
      }

      if (accounts === null) {
        return div('cbcr-page', { role: 'region', 'aria-label': t('title') },
          div('cbcr-head', null,
            div('cbcr-headCopy', null,
              div('cbcr-title', null, t('title')),
              div('cbcr-subtitle', null, t('subtitle')),
            ),
            div('cbcr-headActions', null,
              h('button', { type: 'button', className: 'cbcr-btn', onClick: () => { void read(undefined) } }, t('retry')),
            ),
          ),
          div('cbcr-empty', null,
            div('cbcr-emptyTitle', { role: 'alert' }, t('loadFailedTitle')),
            div('cbcr-emptyHint', null, t('loadFailedHint')),
          ),
        )
      }

      return div('cbcr-page', { role: 'region', 'aria-label': t('title') },
        div('cbcr-head', null,
          div('cbcr-headCopy', null,
            div('cbcr-title', null, t('title')),
            div('cbcr-subtitle', null, t('subtitle')),
          ),
          div('cbcr-headActions', null,
            list.length > 0 ? h('span', { className: 'cbcr-count' }, `${t('totalAccounts')} ${list.length}`) : null,
            h('button', {
              type: 'button', className: 'cbcr-btn', disabled: reading || list.length === 0,
              onClick: () => { void read(undefined) },
            }, t(reading ? 'refreshing' : 'refresh')),
            // Toggling rather than disabling keeps focus on a control that is
            // still there; an open form shows its own Cancel.
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnPrimary',
              'aria-expanded': form !== undefined ? 'true' : 'false',
              disabled: saving || form !== undefined,
              onClick: () => { setConfirming(''); setError(undefined); setForm(null) },
            }, t('add')),
          ),
        ),
        error !== undefined
          ? h('div', { className: 'cbcr-error', role: 'alert' }, errorText(t, { code: error }))
          : null,
        form !== undefined
          ? h(AccountForm, {
              key: form === null ? 'new' : form.id,
              initial: form === null ? undefined : form,
              accounts: list, busy: saving, t,
              orgChoices,
              onSubmit: participant => { void save(participant) },
              onCancel: () => { setForm(undefined); setOrgChoices(undefined) },
            })
          : null,
        list.length === 0
          ? div('cbcr-empty', null,
              div('cbcr-emptyTitle', null, t('empty')),
              div('cbcr-emptyHint', null, t('emptyHint')),
            )
          : list.map(account => h(AccountCard, {
              key: account.id,
              account,
              result: results[account.id],
              reading: readingIds.includes(account.id) || readingIds.includes('*'),
              busy: saving,
              t,
              onRefresh: id => { void read(id) },
              onEdit: target => { setConfirming(''); setError(undefined); setForm(target) },
              onRemove: target => { void remove(target) },
              confirming: confirming === account.id,
            })),
        h('span', { className: 'cbcr-sr', 'aria-live': 'polite' }, reading ? t('loading') : ''),
      )
    }

    /**
     * The settings-nav glyph.
     *
     * The shell draws a default gear for any section id it does not recognize,
     * so without this every third-party page shares one icon.
     *
     * Subject: a payment card — what a credit allowance is. Checked against all
     * 100 shipped glyphs by name and by geometry: there is no card, wallet,
     * credit or coin among them, and the nearest shapes are told apart by
     * silhouette (the shipped `database` is a cylinder, `archive` a box under a
     * lid, `compare-split` two tall panels; this is one wide rounded card cut by
     * a single band and carrying a chip).
     *
     * Geometry follows the shipped convention exactly — a 16-unit box at the
     * size the nav passes, `stroke-width` 1.3 (the shipped "medium" weight),
     * round joins, `currentColor` — and the card spans ~80% of the width and
     * ~58% of the height, so it sits at the same optical weight as its
     * neighbours instead of reading small beside them.
     */
    function NavIcon({ size = 16 }) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
        // The card.
        h('rect', { x: 1.5, y: 3.4, width: 13, height: 9.2, rx: 1.8 }),
        // The band across it: what makes the shape read as a card and not a box.
        h('path', { d: 'M1.5 6.6h13' }),
        // The chip.
        h('rect', { x: 3.9, y: 8.5, width: 3.2, height: 2.1, rx: 0.6, strokeWidth: 1.1 }),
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
        // The nav glyph is addressed by the section id; an unmatched id never
        // renders, and the shell keeps its default gear without this row.
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: SECTION_ID,
          locale: NS,
        }, NavIcon))
      },
    }
  },
})
