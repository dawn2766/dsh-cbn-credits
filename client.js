// dsh-cbn-credits — browser half.
//
// Loaded by dsh-client-modules at /plugins/dsh-cbn-credits/client.js and run
// through the module loader's lazy-CJS table. `react` and `react-dom` resolve
// to the shell's own instances, so no copy is installed here.
//
// The page never holds a CNB token: /__dsh-cbn-credits/api is the Host's own
// route, and it returns only booleans and public account facts. Reads happen on
// mount and on an explicit refresh — there is no polling timer, so the page
// costs nothing while it sits open.
//
// Every mutating flow opens one dialog and closes it before another can start
// (add, edit, remove are exclusive), which is how the shipped Settings pages
// behave: a confirmation is a modal with a title, a consequence sentence and
// Cancel/Confirm, never an inline two-press button.
window.__ModuleLoader__.load({
  id: 'dsh-cbn-credits',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement

    /** Locale namespace this page registers. */
    const NS = 'dsh-cbn-credits'
    /** Host route the page calls. Absolute, so a mount prefix cannot move it. */
    const ROUTE = '/__dsh-cbn-credits/api'
    /** Settings section id; its nav row sits right after Account. */
    const SECTION_ID = 'dsh-cbn-credits'
    /** Account-label grammar, mirroring the Host's credential-key rule. */
    const LABEL_GRAMMAR = /^[a-z][a-z0-9-]*$/
    /** `org/repo`, as the Host stores the optional note. */
    const REPO_GRAMMAR = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/
    /** Longest accepted account label. */
    const LABEL_MAX = 32
    /** Keyboard-reachable nodes inside a dialog, in document order. */
    const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'

    const zh = {
      nav: 'CBN 额度',
      title: 'CBN 额度',
      intro: '多个 CBN 账号的 AI 积分与核时，各账号独立计量。',
      count: '{count} 个账号',
      refresh: '刷新',
      refreshing: '读取中',
      add: '添加账号',
      loading: '读取中…',
      reading: '读取中…',
      notRead: '尚未读取',
      addTitle: '添加 CBN 账号',
      addDescription: '只需要 CNB 个人访问令牌。组织由令牌自动识别，账号标签按组织自动生成。',
      editTitle: '编辑账号',
      editDescription: '正在编辑「{org}」的账号，改动只影响本机记录。',
      fieldToken: 'CNB 个人访问令牌',
      fieldTokenHint: '在 CNB 的「个人设置 → 访问令牌」创建，只保存在本机凭据库。',
      fieldTokenKeep: '留空则保留当前令牌',
      fieldTokenMissing: '这个账号还没有令牌，请填写一个',
      fieldLabel: '账号标签',
      fieldLabelHint: '本机用来区分账号的名字，留空则按组织自动生成。',
      fieldOrg: '组织标识',
      fieldOrgHint: '留空则按令牌自动识别。',
      fieldRepo: '仓库（可选）',
      fieldRepoHint: '只作记录，例如 组织/仓库。',
      advanced: '组织与账号标签',
      pickOrg: '这个令牌可以访问多个组织，请选一个',
      close: '关闭',
      cancel: '取消',
      save: '保存',
      saving: '保存中',
      edit: '编辑',
      remove: '移除',
      removing: '移除中',
      removeTitle: '移除「{org}」？',
      removeDescription: '这个账号的 CNB 令牌会一并删除，本机不再读取它的额度。CNB 上的组织与账户本身不受影响。',
      credits: 'AI 积分',
      used: '已用',
      remaining: '剩余',
      percent: '{value}%',
      dev: '开发核时',
      ci: 'CI 核时',
      inFlight: '在途',
      inFlightHint: 'CNB 在任务进行中按实际消耗预冻结积分，任务结束后才上报为实际用量。这部分不计入「已用」，结束后会并入。',
      statusOk: '正常',
      statusWarn: '偏高',
      statusDanger: '接近上限',
      statusPending: '用量在途',
      statusEmpty: '未开通额度',
      empty: '还没有添加 CBN 账号',
      emptyHint: '添加一个账号后，这里会显示它的 AI 积分已用量与总量。',
      loadFailedTitle: '无法读取账号列表',
      loadFailedHint: '本机服务没有响应，已保存的账号不受影响。',
      retry: '重试',
      asOf: '读取于',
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
      errIdFormat: '账号标签需以小写字母开头，只能包含小写字母、数字和连字符',
      errIdTooLong: '账号标签太长',
      errOrgInvalid: '请填写正确的组织标识',
      errRepoInvalid: '仓库需写成 组织/仓库',
      errDuplicateId: '该账号标签已存在',
      errTooMany: '最多支持 {limit} 个账号',
      errAccountNotFound: '账号不存在，请刷新后重试',
      errOrgUndiscoverable: '这个令牌看不到任何组织，请展开「组织与账号标签」自己填一个',
      errNoCredentials: '本机没有可用的凭据库，无法保存账号',
      errGeneric: '操作失败，请重试',
    }

    const en = {
      nav: 'CBN credits',
      title: 'CBN credits',
      intro: 'AI credits and core-hours of several CBN accounts, each metered separately.',
      count: '{count} accounts',
      refresh: 'Refresh',
      refreshing: 'Reading',
      add: 'Add account',
      loading: 'Reading…',
      reading: 'Reading…',
      notRead: 'Not read yet',
      addTitle: 'Add a CBN account',
      addDescription: 'Only the CNB personal access token is needed. The organization is detected from it and the label is derived from the organization.',
      editTitle: 'Edit account',
      editDescription: 'Editing the account for "{org}". Changes affect this machine\'s record only.',
      fieldToken: 'CNB personal access token',
      fieldTokenHint: 'Create one under CNB personal settings → access tokens. It is stored only in this machine\'s credential store.',
      fieldTokenKeep: 'Leave blank to keep the current token',
      fieldTokenMissing: 'This account has no token yet — enter one',
      fieldLabel: 'Account label',
      fieldLabelHint: 'The name this machine knows the account by; leave blank to derive it from the organization.',
      fieldOrg: 'Organization',
      fieldOrgHint: 'Leave blank to detect it from the token.',
      fieldRepo: 'Repository (optional)',
      fieldRepoHint: 'A note only, as org/repo.',
      advanced: 'Organization and account label',
      pickOrg: 'This token reaches several organizations. Pick one.',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      saving: 'Saving',
      edit: 'Edit',
      remove: 'Remove',
      removing: 'Removing',
      removeTitle: 'Remove "{org}"?',
      removeDescription: 'Its CNB token is deleted with it, and this machine stops reading its allowance. The organization and the account on CNB itself are unaffected.',
      credits: 'AI credits',
      used: 'Used',
      remaining: 'left',
      percent: '{value}%',
      dev: 'Dev core-hours',
      ci: 'CI core-hours',
      inFlight: 'in flight',
      inFlightHint: 'CNB pre-freezes credits from actual consumption while a task runs and reports them as usage once it ends. They are not counted in Used and join it then.',
      statusOk: 'healthy',
      statusWarn: 'high',
      statusDanger: 'near limit',
      statusPending: 'usage in flight',
      statusEmpty: 'no allowance',
      empty: 'No CBN account yet',
      emptyHint: 'Add an account and its AI credit usage and allowance appear here.',
      loadFailedTitle: 'Could not read the account list',
      loadFailedHint: 'The local service did not answer. Saved accounts are unaffected.',
      retry: 'Retry',
      asOf: 'Read at',
      stale: 'out of date',
      errNetwork: 'Could not reach the local service',
      errTimeout: 'The read timed out',
      errForbidden: "The token is invalid or cannot read this org's allowance",
      errNotFound: 'No such org, or the allowance endpoint is unavailable',
      errHttp: 'The allowance endpoint returned an error',
      errBadBody: 'The allowance endpoint returned unexpected content',
      errTokenMissing: 'No token configured',
      errTokenRequired: 'Enter the CNB personal access token',
      errTokenInvalid: 'The token format is not valid',
      errIdFormat: 'An account label starts with a lowercase letter and uses only lowercase letters, digits and hyphens',
      errIdTooLong: 'That account label is too long',
      errOrgInvalid: 'Enter a valid organization',
      errRepoInvalid: 'Write the repository as org/repo',
      errDuplicateId: 'That account label already exists',
      errTooMany: 'At most {limit} accounts',
      errAccountNotFound: 'No such account — refresh and try again',
      errOrgUndiscoverable: 'This token sees no organization; open "Organization and account label" and enter it',
      errNoCredentials: 'This machine has no credential store, so accounts cannot be saved',
      errGeneric: 'The operation did not complete. Please try again.',
    }

    const CSS = `
.cbcr-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  max-width: 760px;
  color: var(--dsw-alias-label-primary);
}
.cbcr-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.cbcr-headCopy { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.cbcr-title { margin: 0; font-size: 18px; line-height: 26px; font-weight: 600; }
.cbcr-intro { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-tertiary); }
.cbcr-headActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cbcr-count { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.cbcr-banner { display: flex; align-items: center; gap: 10px; color: var(--dsw-alias-state-error-primary); font-size: 13px; line-height: 20px; }
.cbcr-cards { display: flex; flex-direction: column; gap: 10px; }
.cbcr-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
}
.cbcr-cardHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; min-height: 28px; }
.cbcr-identity { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
.cbcr-dot {
  flex: none;
  width: 7px;
  height: 7px;
  margin-top: 7px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-state-idle-primary);
}
.cbcr-dot[data-tone="ok"] { background: var(--dsw-alias-state-success-primary); }
.cbcr-dot[data-tone="warn"] { background: var(--dsw-alias-state-warn-primary); }
.cbcr-dot[data-tone="danger"] { background: var(--dsw-alias-state-error-primary); }
.cbcr-identityCopy { display: flex; flex-direction: column; min-width: 0; }
.cbcr-name { font-size: 14px; line-height: 22px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cbcr-status { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.cbcr-statusError { color: var(--dsw-alias-state-error-primary); }
.cbcr-cardActions { display: flex; align-items: center; gap: 4px; flex: none; }
.cbcr-amount { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; font-variant-numeric: tabular-nums; }
.cbcr-amountLabel { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.cbcr-amountMain { font-size: 18px; line-height: 26px; font-weight: 510; }
.cbcr-amountOf { font-size: 13px; color: var(--dsw-alias-label-tertiary); }
.cbcr-meterRow { display: flex; align-items: center; gap: 10px; }
.cbcr-meter {
  position: relative;
  flex: 1 1 auto;
  height: 4px;
  border-radius: 2px;
  overflow: hidden;
  background: var(--dsw-alias-bg-skeleton);
}
.cbcr-meterFill {
  height: 100%;
  border-radius: 2px;
  background: var(--dsw-alias-state-success-primary);
  transition: width 180ms ease;
}
.cbcr-meterFill[data-tone="warn"] { background: var(--dsw-alias-state-warn-primary); }
.cbcr-meterFill[data-tone="danger"] { background: var(--dsw-alias-state-error-primary); }
.cbcr-meterPct { flex: none; min-width: 44px; text-align: right; font-size: 12px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.cbcr-meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.cbcr-metaGroup { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.cbcr-metaVal { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.cbcr-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 24px 16px;
  text-align: center;
  border: 0.5px dashed var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl);
}
.cbcr-emptyTitle { font-size: 14px; line-height: 22px; }
.cbcr-emptyHint { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cbcr-emptyAction { margin-top: 8px; }
.cbcr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 36px;
  padding: 0 14px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
  cursor: pointer;
}
.cbcr-btn:disabled { opacity: 0.4; cursor: default; }
@media (hover: hover) { .cbcr-btn:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); } }
.cbcr-btn:active:not(:disabled) { background: var(--dsw-alias-interactive-bg-active); }
.cbcr-btn:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.cbcr-btnPrimary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
  font-weight: 500;
}
@media (hover: hover) { .cbcr-btnPrimary:not(:disabled):hover { background: var(--dsw-alias-button-primary-hover); } }
.cbcr-btnDanger {
  border-color: transparent;
  background: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font-weight: 500;
}
@media (hover: hover) { .cbcr-btnDanger:not(:disabled):hover { background: var(--dsw-alias-state-error-primary); opacity: 0.9; } }
.cbcr-btnGhost { border-color: transparent; color: var(--dsw-alias-label-secondary); }
.cbcr-btnRemove { border-color: transparent; color: var(--dsw-alias-state-error-primary); }
@media (hover: hover) {
  .cbcr-btnRemove:not(:disabled):hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
}
.cbcr-btnSm {
  height: 28px;
  padding: 0 10px;
  border-radius: var(--dsw-radius-sm);
  font-size: 12px;
  line-height: 18px;
}
.cbcr-modalRoot {
  pointer-events: auto;
  position: fixed;
  inset: 0;
  /* Above the settings panel, which is itself a modal at 1000: the shipped
     precedent for a portal raised over a modal is 1100. */
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
}
.cbcr-modalMask {
  position: absolute;
  /* The window chrome stays above the mask on macOS, as in the shipped Modal. */
  inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  background: var(--dsw-alias-bg-mask-1);
  backdrop-filter: var(--dsw-mask-blur);
  animation: cbcr-fade 160ms ease;
}
.cbcr-modal {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(480px, 100%);
  max-height: calc(100dvh - 48px);
  padding: 0 0 24px;
  overflow: hidden auto;
  border: 0;
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
  animation: cbcr-in 160ms ease;
}
.cbcr-modal:focus { outline: none; }
.cbcr-modalHead { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 22px 14px 12px 24px; }
.cbcr-modalTitle { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.cbcr-modalClose {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
@media (hover: hover) { .cbcr-modalClose:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); } }
.cbcr-modalClose:disabled { opacity: 0.4; cursor: default; }
.cbcr-modalClose:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.cbcr-modalDesc { margin: 0; padding: 0 24px; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-secondary); }
.cbcr-modalBody { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 0 24px; }
.cbcr-modalFoot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 0 24px; }
.cbcr-form { display: flex; flex-direction: column; gap: 14px; }
.cbcr-formGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
.cbcr-span { grid-column: 1 / -1; }
.cbcr-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.cbcr-fieldLabel { font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.cbcr-input {
  box-sizing: border-box;
  width: 100%;
  height: 40px;
  padding: 0 14px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
.cbcr-input::placeholder { color: var(--dsw-alias-label-tertiary); }
.cbcr-input:focus {
  outline: none;
  border-color: var(--dsw-alias-state-business-primary);
  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-state-business-primary);
}
.cbcr-input[aria-invalid="true"] { border-color: var(--dsw-alias-state-error-primary); box-shadow: none; }
.cbcr-input:disabled { color: var(--dsw-alias-label-tertiary); cursor: default; }
.cbcr-hint { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.cbcr-fieldError { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-error-primary); }
.cbcr-formError { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-state-error-primary); }
.cbcr-choices { display: flex; flex-wrap: wrap; gap: 8px; }
.cbcr-choice[data-selected="true"] {
  border-color: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-state-business-primary);
}
.cbcr-disclosure {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font-family: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
@media (hover: hover) { .cbcr-disclosure:hover { color: var(--dsw-alias-label-primary); } }
.cbcr-disclosure:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.cbcr-disclosure svg { transition: transform 140ms ease; }
.cbcr-disclosure[aria-expanded="true"] svg { transform: rotate(90deg); }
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
@keyframes cbcr-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes cbcr-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .cbcr-modalMask, .cbcr-modal { animation: none; }
  .cbcr-meterFill, .cbcr-disclosure svg { transition: none; }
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
    }

    /** Every failure the Host can report that names a form field. */
    const FIELD_OF_CODE = {
      'token-required': 'token',
      'token-invalid': 'token',
      'id-format': 'id',
      'id-too-long': 'id',
      'duplicate-id': 'id',
      'org-invalid': 'org',
      'org-missing': 'org',
      'repo-invalid': 'repo',
    }

    /**
     * Call the Host route.
     * @param {{op: string, [key: string]: unknown}} body - operation and its input.
     * @returns {Promise<Record<string, any>>} the parsed response body, or a body carrying a code.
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
     * One consistent reading: a whole number when it is one, else two decimals.
     * Keeps `used` and `total` in the same units so a reading never appears to
     * exceed its allowance through rounding.
     * @param {number} value - the amount.
     * @returns {string} the formatted amount.
     */
    function amount(value) {
      const number = Number(value)
      if (!Number.isFinite(number)) return '—'
      const rounded = Math.round(number * 100) / 100
      return rounded.toLocaleString(undefined, {
        minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
        maximumFractionDigits: 2,
      })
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

    /**
     * The page's line for one Host error code.
     * @param {(key: string) => string} t - translator.
     * @param {{ code?: string, error?: string, limit?: number } | undefined} body - failure body.
     * @returns {string} the localized sentence.
     */
    function errorText(t, body) {
      const code = body?.code ?? body?.error
      const key = code === undefined ? undefined : ERROR_KEYS[code]
      if (key === undefined) return t('errGeneric')
      if (key === 'errTooMany' && Number.isFinite(body?.limit)) {
        return t('errTooMany').replace('{limit}', String(body.limit))
      }
      return t(key)
    }

    /**
     * The label the Host would derive from an organization, mirrored here so a
     * card can stay quiet about a label that carries no information.
     * @param {string} org - the organization slug.
     * @returns {string} the derived label, or `''`.
     */
    function derivedLabel(org) {
      const base = String(org ?? '')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, LABEL_MAX)
      if (base.length === 0) return ''
      return /^[a-z]/.test(base) ? base : `a-${base}`.slice(0, LABEL_MAX)
    }

    /** The chevron of a disclosure toggle. */
    function Chevron() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 12, height: 12, fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false, style: { display: 'block' },
      }, h('path', { d: 'M6 3.5 10.5 8 6 12.5' }))
    }

    /** The dialog's close cross. */
    function CloseIcon() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.3, strokeLinecap: 'round',
        'aria-hidden': true, focusable: false, style: { display: 'block' },
      }, h('path', { d: 'M3.6 3.6 12.4 12.4M12.4 3.6 3.6 12.4' }))
    }

    /**
     * A modal dialog on the shell's own geometry: portalled to `body`, with the
     * mask colour, panel radius, elevation and paddings the shipped Modal uses.
     *
     * It keeps the three behaviours a dialog has to have: focus moves inside on
     * open and returns to the opener on close, Escape and a mask click close it,
     * and Tab cannot leave it. `[data-modal-autofocus]` names the first target,
     * exactly like the shipped implementation.
     *
     * @param {{
     *   title: string,
     *   description?: string,
     *   children?: unknown,
     *   footer?: unknown,
     *   onClose: () => void,
     *   busy: boolean,
     *   restoreTo: {current: (HTMLElement | null)},
     *   t: (key: string) => string,
     * }} props - dialog content and behaviour.
     * @returns {React.ReactElement} the portalled dialog.
     */
    function Modal({ title, description, children, footer, onClose, busy, restoreTo, t }) {
      const dialogRef = React.useRef(null)
      const titleId = React.useId()
      // The key listener is installed once and reads the latest state, so a
      // busy flip never tears down and re-runs focus restoration.
      const live = React.useRef({ busy, onClose })
      live.current.busy = busy
      live.current.onClose = onClose

      React.useEffect(() => {
        const dialog = dialogRef.current
        if (dialog === null) return undefined
        const doc = dialog.ownerDocument
        const opener = doc.activeElement
        const focusable = () => Array.from(dialog.querySelectorAll(FOCUSABLE))
          .filter(node => node.closest('[inert],[hidden]') === null)
        const start = dialog.querySelector('[data-modal-autofocus]') ?? focusable()[0] ?? dialog
        if (typeof start.focus === 'function') start.focus({ preventScroll: true })

        const onKey = event => {
          if (event.key === 'Escape' && !event.shiftKey) {
            event.preventDefault()
            // A confirmation must not vanish mid-commit.
            if (!live.current.busy) live.current.onClose()
            return
          }
          if (event.key !== 'Tab') return
          const items = focusable()
          const head = items[0] ?? dialog
          const tail = items[items.length - 1] ?? dialog
          const wraps = event.shiftKey ? doc.activeElement === head : doc.activeElement === tail
          if (doc.activeElement === dialog || dialog.contains(doc.activeElement) === false || wraps) {
            event.preventDefault()
            ;(event.shiftKey ? tail : head).focus()
          }
        }
        doc.addEventListener('keydown', onKey, true)
        return () => {
          doc.removeEventListener('keydown', onKey, true)
          const restore = opener instanceof HTMLElement && opener.isConnected && opener.closest('[inert],[hidden]') === null
            ? opener
            : restoreTo?.current
          if (restore !== null && restore !== undefined && typeof restore.focus === 'function') {
            restore.focus({ preventScroll: true })
          }
        }
      }, [restoreTo])

      return createPortal(h('div', { className: 'cbcr-modalRoot', role: 'presentation' },
        h('div', {
          className: 'cbcr-modalMask',
          'aria-hidden': true,
          onClick: () => { if (!busy) onClose() },
        }),
        h('div', {
          className: 'cbcr-modal',
          ref: dialogRef,
          tabIndex: -1,
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': titleId,
        },
          div('cbcr-modalHead', null,
            h('h2', { className: 'cbcr-modalTitle', id: titleId }, title),
            h('button', {
              type: 'button', className: 'cbcr-modalClose', disabled: busy,
              'aria-label': t('close'), onClick: onClose,
            }, h(CloseIcon)),
          ),
          description === undefined ? null : h('p', { className: 'cbcr-modalDesc' }, description),
          children === undefined ? null : div('cbcr-modalBody', null, children),
          footer === undefined ? null : div('cbcr-modalFoot', null, footer),
        ),
      ), document.body)
    }

    /** One account's quota card. */
    function AccountCard({ account, result, reading, busy, t, onEdit, onRemove, onRetry }) {
      const snapshot = result?.ok === true ? result.snapshot : undefined
      const credits = snapshot?.credits
      const percent = credits?.percent ?? 0
      const failed = result !== undefined && result.ok !== true
      const empty = snapshot !== undefined && !(credits.total > 0)
      // CNB reports unsettled charges apart from the settled total. A reading
      // that has in-flight credits but no settled ones is not "healthy 0%": it
      // means the usage has not been billed yet, and saying so prevents the
      // card from looking broken on a freshly created account.
      const pending = snapshot !== undefined && !empty && !(credits.used > 0) && credits.freeze > 0
      const status = (() => {
        if (reading) return { text: t('reading'), tone: 'idle' }
        if (failed) return { text: errorText(t, result), tone: 'danger' }
        if (snapshot === undefined) return { text: t('notRead'), tone: 'idle' }
        if (empty) return { text: t('statusEmpty'), tone: 'idle' }
        if (pending) return { text: t('statusPending'), tone: 'idle' }
        return { text: t(tone(percent) === 'danger' ? 'statusDanger' : tone(percent) === 'warn' ? 'statusWarn' : 'statusOk'), tone: tone(percent) }
      })()
      const name = account.org || account.id
      return div('cbcr-card', { 'data-account': account.id },
        div('cbcr-cardHead', null,
          div('cbcr-identity', null,
            h('span', { className: 'cbcr-dot', 'data-tone': status.tone, role: 'img', 'aria-label': status.text }),
            div('cbcr-identityCopy', null,
              h('span', { className: 'cbcr-name', title: name }, name),
              h('span', {
                className: failed ? 'cbcr-status cbcr-statusError' : 'cbcr-status',
                role: failed ? 'alert' : 'status',
              }, status.text),
            ),
          ),
          div('cbcr-cardActions', null,
            failed
              ? h('button', {
                  type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost',
                  disabled: busy || reading, onClick: event => onRetry(account.id, event.currentTarget),
                }, t('retry'))
              : null,
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost',
              disabled: busy, onClick: event => onEdit(account, event.currentTarget),
            }, t('edit')),
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost cbcr-btnRemove',
              disabled: busy, onClick: event => onRemove(account, event.currentTarget),
            }, t('remove')),
          ),
        ),
        snapshot !== undefined && !empty
          ? div('cbcr-amount', null,
              h('span', { className: 'cbcr-amountLabel' }, t('used')),
              h('span', { className: 'cbcr-amountMain' }, amount(credits.used)),
              h('span', { className: 'cbcr-amountOf' }, `/ ${amount(credits.total)}`),
              h('span', { className: 'cbcr-amountOf' }, `· ${amount(credits.remaining)} ${t('remaining')}`),
            )
          : null,
        snapshot !== undefined && !empty
          ? div('cbcr-meterRow', null,
              div('cbcr-meter', {
                role: 'progressbar',
                'aria-valuenow': Math.round(Math.min(100, Math.max(0, percent))),
                'aria-valuemin': 0,
                'aria-valuemax': 100,
                'aria-valuetext': t('percent').replace('{value}', percent.toFixed(1)),
                'aria-label': `${name} ${t('credits')}`,
              },
                h('div', {
                  className: 'cbcr-meterFill', 'data-tone': tone(percent),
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
            snapshot !== undefined && credits.freeze > 0
              ? h('span', { title: t('inFlightHint') },
                  t('inFlight'),
                  ' ',
                  h('span', { className: 'cbcr-metaVal' }, amount(credits.freeze)),
                )
              : null,
            // The label is only worth a row when it says something the
            // organization does not already say; a derived one is noise.
            account.id !== derivedLabel(account.org)
              ? h('span', null, `${t('fieldLabel')} `, h('span', { className: 'cbcr-metaVal' }, account.id))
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

    /**
     * The add/edit dialog.
     *
     * A new account needs a token and nothing else: the Host detects the
     * organization and derives the label. The explicit fields stay behind a
     * disclosure for the cases that need them, and Save stays disabled until
     * something actually changed — the shipped Settings forms do the same.
     */
    function AccountForm({ mode, account, accounts, busy, error, orgChoices, onSubmit, onCancel, restoreTo, t }) {
      const editing = mode === 'edit'
      const initial = React.useRef(undefined)
      if (initial.current === undefined) {
        initial.current = {
          id: editing ? account.id : '',
          org: editing ? account.org : '',
          repo: editing ? account.repo : '',
        }
      }
      const [id, setId] = React.useState(initial.current.id)
      const [org, setOrg] = React.useState(initial.current.org)
      const [repo, setRepo] = React.useState(initial.current.repo)
      const [token, setToken] = React.useState('')
      const [advanced, setAdvanced] = React.useState(false)
      const tokenRef = React.useRef(null)
      const refs = {
        id: React.useRef(null),
        org: React.useRef(null),
        repo: React.useRef(null),
      }
      const formId = React.useId()
      const changed = token.trim().length > 0
        || id.trim() !== initial.current.id
        || org.trim() !== initial.current.org
        || repo.trim() !== initial.current.repo
      const [localError, setLocalError] = React.useState(undefined)
      const fieldError = error?.field === undefined
        ? undefined
        : { field: error.field, message: errorText(t, error) }
      const generalError = error === undefined || error.field !== undefined ? undefined : errorText(t, error)
      const shown = localError ?? fieldError

      /** Name one field's refusal and move focus there. */
      const refuse = (field, message) => {
        setLocalError({ field, message })
        if (field === 'token') tokenRef.current?.focus?.()
        else refs[field]?.current?.focus?.()
      }

      const submit = event => {
        event.preventDefault()
        const trimmedToken = token.trim()
        const trimmedId = id.trim()
        const trimmedOrg = org.trim()
        const trimmedRepo = repo.trim()
        if (trimmedToken.length === 0) {
          // Creating needs a token; so does an account that never got one, or
          // the edit would silently save a tokenless record that cannot read.
          if (!editing) { refuse('token', t('errTokenRequired')); return }
          if (!account.hasToken) { refuse('token', t('fieldTokenMissing')); return }
        }
        if (trimmedId.length > 0 && !LABEL_GRAMMAR.test(trimmedId)) { refuse('id', t('errIdFormat')); return }
        if (trimmedId.length > 0 && accounts.some(entry => entry.id === trimmedId && (!editing || entry.id !== account.id))) {
          refuse('id', t('errDuplicateId'))
          return
        }
        if (trimmedRepo.length > 0 && !REPO_GRAMMAR.test(trimmedRepo)) { refuse('repo', t('errRepoInvalid')); return }
        setLocalError(undefined)
        onSubmit({
          id: trimmedId,
          org: trimmedOrg,
          repo: trimmedRepo,
          token: trimmedToken,
          ...(editing ? { replaces: account.id } : {}),
        })
      }

      /** One labelled field, its hint and its own error line. */
      const field = (name, label, hint, inputProps) => {
        const message = shown?.field === name ? shown.message : undefined
        const hintId = `${NS}-hint-${name}`
        const errorId = `${NS}-error-${name}`
        return h('div', { className: 'cbcr-field' },
          h('label', { className: 'cbcr-fieldLabel', htmlFor: `${NS}-field-${name}` }, label),
          h('input', {
            ...inputProps,
            id: `${NS}-field-${name}`,
            className: 'cbcr-input',
            disabled: busy || inputProps.disabled === true,
            'aria-invalid': message === undefined ? undefined : 'true',
            'aria-describedby': message === undefined ? (hint === '' ? undefined : hintId) : errorId,
          }),
          message === undefined
            ? (hint === '' ? null : h('p', { className: 'cbcr-hint', id: hintId }, hint))
            : h('p', { className: 'cbcr-fieldError', id: errorId }, message),
        )
      }

      return h(Modal, {
        title: t(editing ? 'editTitle' : 'addTitle'),
        description: editing
          ? t('editDescription').replace('{org}', account.org || account.id)
          : t('addDescription'),
        onClose: onCancel,
        busy,
        restoreTo,
        t,
        footer: [
          h('button', {
            key: 'cancel', type: 'button', className: 'cbcr-btn',
            disabled: busy, onClick: onCancel,
          }, t('cancel')),
          h('button', {
            key: 'save', type: 'submit', form: formId,
            className: 'cbcr-btn cbcr-btnPrimary',
            disabled: busy || !changed,
          }, t(busy ? 'saving' : 'save')),
        ],
      },
        h('form', { className: 'cbcr-form', id: formId, onSubmit: submit, noValidate: true },
          generalError === undefined ? null : h('p', { className: 'cbcr-formError', role: 'alert' }, generalError),
          div('cbcr-formGrid', null,
            div('cbcr-span', null,
              field('token', t('fieldToken'), editing
                ? (account.hasToken ? t('fieldTokenKeep') : t('fieldTokenMissing'))
                : t('fieldTokenHint'), {
                value: token,
                type: 'password',
                autoComplete: 'new-password',
                required: !editing,
                ref: tokenRef,
                'data-modal-autofocus': true,
                onChange: event => { setToken(event.target.value); setLocalError(undefined) },
              }),
            ),
          ),
          orgChoices !== undefined && orgChoices.length > 1
            ? h('div', { className: 'cbcr-field' },
                h('span', { className: 'cbcr-fieldLabel' }, t('pickOrg')),
                div('cbcr-choices', null,
                  orgChoices.map(choice => h('button', {
                    key: choice, type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-choice',
                    'data-selected': org === choice ? 'true' : 'false',
                    'aria-pressed': org === choice ? 'true' : 'false',
                    onClick: () => { setOrg(choice); setLocalError(undefined) },
                  }, choice)),
                ),
              )
            : null,
          h('button', {
            type: 'button',
            className: 'cbcr-disclosure',
            'aria-expanded': advanced ? 'true' : 'false',
            'aria-controls': `${NS}-advanced`,
            onClick: () => setAdvanced(value => !value),
          }, h(Chevron), t('advanced')),
          advanced
            ? div('cbcr-formGrid', { id: `${NS}-advanced` },
                field('org', t('fieldOrg'), t('fieldOrgHint'), {
                  value: org, spellCheck: false, autoComplete: 'off',
                  ref: refs.org,
                  onChange: event => { setOrg(event.target.value); setLocalError(undefined) },
                }),
                field('id', t('fieldLabel'), t('fieldLabelHint'), {
                  value: id, spellCheck: false, autoComplete: 'off', maxLength: LABEL_MAX,
                  ref: refs.id,
                  onChange: event => { setId(event.target.value); setLocalError(undefined) },
                }),
                div('cbcr-span', null,
                  field('repo', t('fieldRepo'), t('fieldRepoHint'), {
                    value: repo, spellCheck: false, autoComplete: 'off',
                    ref: refs.repo,
                    onChange: event => { setRepo(event.target.value); setLocalError(undefined) },
                  }),
                ),
              )
            : null,
        ),
      )
    }

    /** The remove confirmation: title, consequence, Cancel/Remove. */
    function RemoveDialog({ account, busy, error, onConfirm, onClose, restoreTo, t }) {
      const name = account.org || account.id
      return h(Modal, {
        title: t('removeTitle').replace('{org}', name),
        description: t('removeDescription'),
        onClose,
        busy,
        restoreTo,
        t,
        footer: [
          h('button', {
            key: 'cancel', type: 'button', className: 'cbcr-btn',
            'data-modal-autofocus': true, disabled: busy, onClick: onClose,
          }, t('cancel')),
          h('button', {
            key: 'remove', type: 'button', className: 'cbcr-btn cbcr-btnDanger',
            disabled: busy, onClick: onConfirm,
          }, t(busy ? 'removing' : 'remove')),
        ],
      }, error === undefined ? undefined : h('p', { className: 'cbcr-formError', role: 'alert' }, errorText(t, error)))
    }

    /** The settings page. */
    function CreditsPage({ t }) {
      // `undefined` = the first read has not settled; `false` = it failed.
      const [loaded, setLoaded] = React.useState(undefined)
      const [accounts, setAccounts] = React.useState([])
      const [results, setResults] = React.useState({})
      // '' | '*' (the whole page) | one account id.
      const [reading, setReading] = React.useState('')
      // A read that failed after the page had a list; the cards keep their last
      // reading and this line says the numbers are not current.
      const [banner, setBanner] = React.useState(undefined)
      // One open dialog at a time: { kind: 'add' } | { kind: 'edit' | 'remove', account }.
      const [surface, setSurface] = React.useState(undefined)

      const [saving, setSaving] = React.useState(false)
      const [formError, setFormError] = React.useState(undefined)
      const [orgChoices, setOrgChoices] = React.useState(undefined)
      // Every read carries a generation; a response older than the newest one
      // is dropped, so a slow full refresh can never overwrite a newer save.
      const generation = React.useRef(0)
      const accountsRef = React.useRef(accounts)
      accountsRef.current = accounts
      /** The control that opened the current dialog, so focus goes back to it. */
      const openerRef = React.useRef(null)

      const isReading = id => reading === '*' || reading === id

      /** Apply one read response to the page. */
      const applyRead = React.useCallback((body, only) => {
        if (Array.isArray(body.accounts)) setAccounts(body.accounts)
        const readAt = typeof body.readAt === 'number' ? body.readAt : Date.now()
        setResults(current => {
          const next = only === undefined ? {} : { ...current }
          for (const item of body.results ?? []) next[item.id] = { ...item, readAt }
          return next
        })
      }, [])

      /**
       * Read the account list and its quota in one call.
       * @param {string} [only] - one account id, or every account.
       */
      const read = React.useCallback(async only => {
        const mine = generation.current + 1
        generation.current = mine
        setReading(only === undefined ? '*' : only)
        try {
          const body = await callHost({ op: 'read', ...(only === undefined ? {} : { id: only }) })
          if (generation.current !== mine) return
          if (body.ok !== true) {
            // A failed read is a terminal state for the cards it covered, not a
            // silent no-op: name it, and stop claiming those cards are reading.
            const code = body.code ?? body.error ?? 'network'
            const targets = only === undefined ? accountsRef.current.map(entry => entry.id) : [only]
            setResults(current => {
              const next = { ...current }
              for (const id of targets) next[id] = { ok: false, code, readAt: Date.now() }
              return next
            })
            // A page-wide failure gets the page-level line; a single-card retry
            // reports on that card, where the user pressed.
            if (only === undefined) setBanner(code)
            return
          }
          applyRead(body, only)
          setLoaded(true)
          setBanner(undefined)
        } finally {
          if (generation.current === mine) setReading('')
        }
      }, [applyRead])

      // The mount read. One dependency: the page reads once when it appears,
      // and again only when the user asks.
      React.useEffect(() => {
        let live = true
        void (async () => {
          const body = await callHost({ op: 'read' })
          if (!live) return
          if (body.ok !== true) {
            setLoaded(false)
            setBanner(body.code ?? body.error ?? 'network')
            return
          }
          applyRead(body, undefined)
          setLoaded(true)
        })()
        return () => { live = false }
      }, [applyRead])

      /**
       * Open one dialog, clearing whatever the previous one reported.
       * @param {{ kind: string, account?: Record<string, any> }} next - what to show.
       * @param {Element} [opener] - the control that asked for it.
       */
      const open = (next, opener) => {
        openerRef.current = opener ?? null
        setFormError(undefined)
        setOrgChoices(undefined)
        setSurface(next)
      }

      /** Close the open dialog, unless it is mid-write. */
      const close = () => {
        if (saving) return
        setSurface(undefined)
        setFormError(undefined)
        setOrgChoices(undefined)
      }

      const save = async payload => {
        setSaving(true)
        setFormError(undefined)
        const body = await callHost({ op: 'save', ...payload })
        setSaving(false)
        if (body.ok !== true) {
          // A token that reaches several organizations comes back with the list
          // instead of a verdict: ask which one rather than guessing.
          if (body.error === 'org-ambiguous' && Array.isArray(body.orgs) && body.orgs.length > 0) {
            if (body.orgs.length === 1) {
              await save({ ...payload, org: body.orgs[0] })
              return
            }
            // The picker below the field already explains itself, so the form
            // does not also print a sentence saying the same thing.
            setOrgChoices(body.orgs)
            setFormError(undefined)
            return
          }
          const code = body.code ?? body.error
          setFormError({ code, field: body.field ?? FIELD_OF_CODE[code] })
          return
        }
        setSurface(undefined)
        setOrgChoices(undefined)
        setAccounts(body.accounts)
        if (typeof body.id === 'string' && body.id.length > 0) void read(body.id)
      }

      const remove = async account => {
        setSaving(true)
        setFormError(undefined)
        const body = await callHost({ op: 'remove', id: account.id })
        setSaving(false)
        if (body.ok !== true) {
          setFormError({ code: body.code ?? body.error })
          return
        }
        setSurface(undefined)
        setAccounts(body.accounts)
        setResults(current => {
          const next = { ...current }
          delete next[account.id]
          return next
        })
      }

      /** The page header, the same in every state. */
      const head = () => div('cbcr-head', null,
        div('cbcr-headCopy', null,
          h('h2', { className: 'cbcr-title' }, t('title')),
          h('p', { className: 'cbcr-intro' }, t('intro')),
        ),
        div('cbcr-headActions', null,
          loaded === true && accounts.length > 0
            ? h('span', { className: 'cbcr-count' }, t('count').replace('{count}', String(accounts.length)))
            : null,
          loaded === true
            ? h('button', {
                type: 'button', className: 'cbcr-btn', disabled: reading !== '',
                onClick: () => { void read(undefined) },
              }, t(reading === '*' ? 'refreshing' : 'refresh'))
            : null,
          loaded === true
            ? h('button', {
                type: 'button', className: 'cbcr-btn cbcr-btnPrimary',
                disabled: saving, onClick: event => open({ kind: 'add' }, event.currentTarget),
              }, t('add'))
            : null,
        ),
      )

      const page = children => div('cbcr-page', { role: 'region', 'aria-label': t('nav') }, head(), ...children)

      if (loaded === undefined) {
        return page([
          div('cbcr-empty', null, div('cbcr-emptyHint', { role: 'status' }, t('loading'))),
        ])
      }

      if (loaded === false) {
        return page([
          div('cbcr-empty', null,
            div('cbcr-emptyTitle', { role: 'alert' }, t('loadFailedTitle')),
            div('cbcr-emptyHint', null, t('loadFailedHint')),
            div('cbcr-emptyAction', null,
              h('button', {
                type: 'button', className: 'cbcr-btn',
                disabled: reading !== '',
                onClick: () => { void read(undefined) },
              }, t(reading === '*' ? 'refreshing' : 'retry')),
            ),
          ),
        ])
      }

      return page([
        banner === undefined
          ? null
          : h('div', { className: 'cbcr-banner', role: 'alert' }, errorText(t, { code: banner })),
        accounts.length === 0
          ? div('cbcr-empty', null,
              div('cbcr-emptyTitle', null, t('empty')),
              div('cbcr-emptyHint', null, t('emptyHint')),
            )
          : div('cbcr-cards', null,
              accounts.map(account => h(AccountCard, {
                key: account.id,
                account,
                result: results[account.id],
                reading: isReading(account.id),
                busy: saving,
                t,
                onRetry: id => { void read(id) },
                onEdit: (target, opener) => open({ kind: 'edit', account: target }, opener),
                onRemove: (target, opener) => open({ kind: 'remove', account: target }, opener),
              })),
            ),
        surface?.kind === 'add' || surface?.kind === 'edit'
          ? h(AccountForm, {
              key: surface.kind === 'add' ? 'add' : surface.account.id,
              mode: surface.kind,
              account: surface.account,
              accounts,
              busy: saving,
              error: formError,
              orgChoices,
              onSubmit: payload => { void save(payload) },
              onCancel: close,
              restoreTo: openerRef,
              t,
            })
          : null,
        surface?.kind === 'remove'
          ? h(RemoveDialog, {
              key: surface.account.id,
              account: surface.account,
              busy: saving,
              error: formError,
              onConfirm: () => { void remove(surface.account) },
              onClose: close,
              restoreTo: openerRef,
              t,
            })
          : null,
        h('span', { className: 'cbcr-sr', 'aria-live': 'polite' }, reading === '*' ? t('reading') : ''),
      ])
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
