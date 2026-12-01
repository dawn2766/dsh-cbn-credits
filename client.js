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
    /** Organization grammar, mirroring the Host's admission rule. */
    const ORG_GRAMMAR = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/
    /** Keyboard-reachable nodes inside a dialog, in document order. */
    const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'

    const zh = {
      nav: 'CBN 额度',
      title: 'CBN 额度',
      summary: '全部账号',
      summaryTotal: '总额度',
      summaryUsed: '已用',
      summaryLeft: '剩余',
      summaryPartial: '{settled}/{count} 个账号已读取',
      summaryNoReading: '暂无可用的额度读数',
      count: '{count} 个账号',
      refresh: '刷新',
      refreshing: '读取中…',
      add: '添加账号',
      loading: '读取中…',
      reading: '读取中…',
      addTitle: '添加 CBN 账号',
      addDescription: '只需要 CNB 个人访问令牌。组织由令牌自动识别，一个组织就是一项额度。',
      editTitle: '编辑账号',
      editDescription: '正在编辑「{org}」，改动写入本机记录。',
      fieldToken: 'CNB 个人访问令牌',
      fieldTokenHint: '在 CNB 的「个人设置 → 访问令牌」创建，只保存在本机凭据库。',
      fieldTokenKeep: '留空则保留当前令牌',
      fieldTokenMissing: '这个账号还没有令牌，请填写一个',
      fieldOrg: '组织',
      fieldOrgHint: '留空则按令牌自动识别。',
      advanced: '手动指定组织',
      pickOrg: '这个令牌可以访问多个组织，请选一个',
      close: '关闭',
      cancel: '取消',
      save: '保存',
      saving: '保存中',
      edit: '编辑',
      remove: '移除',
      removing: '移除中',
      removeTitle: '移除「{org}」？',
      removeDescription: '这个账号的 CNB 令牌会一并删除，本机不再读取它的额度；CNB 上的组织与账户不受影响。',
      credits: 'AI 积分',
      used: '已用',
      actual: '实际用量',
      actualHint: '进度条、百分比与剩余都按实际用量计算：已用加上冻结。',
      remaining: '剩余',
      percent: '{value}%',
      dev: '开发核时',
      ci: 'CI 核时',
      freeze: '冻结',
      freezeHint: 'AI 积分在任务进行中按消耗预冻结，任务结束后才计入已用；这一部分已经包含在实际用量里。',
      empty: '还没有添加 CBN 账号',
      emptyHint: '添加一个账号后，这里会显示它的 AI 积分已用量与总量。',
      loadFailedTitle: '无法读取账号列表',
      loadFailedHint: '本机服务没有响应，已保存的账号不受影响。',
      retry: '重试',
      asOf: '读取于',
      errNetwork: '无法连接本机服务',
      errTimeout: '读取超时',
      errForbidden: '令牌无效或无权读取该组织额度',
      errNotFound: '组织不存在，或额度接口不可用',
      errHttp: '额度接口报错',
      errBadBody: '额度接口返回了意外的内容',
      errTokenMissing: '未配置令牌',
      errTokenRequired: '请填写 CNB 个人访问令牌',
      errTokenInvalid: '令牌格式不正确',
      errOrgInvalid: '请填写正确的组织标识',
      errOrgRequired: '请填写组织',
      errDuplicateOrg: '这个组织已经在列表里',
      errTooMany: '最多支持 {limit} 个账号',
      errAccountNotFound: '账号不存在，请刷新后重试',
      errOrgUndiscoverable: '这个令牌看不到任何组织，请展开「手动指定组织」自己填一个',
      errNoCredentials: '本机没有可用的凭据库，无法保存账号',
      errBusy: '本机服务正在启动或繁忙，请稍后重试',
      errTooLarge: '提交的内容过大',
      errGeneric: '操作失败，请重试',
      poolTitle: 'CBN 调用链路',
      poolNotSet: '还没有导入系统级 API Key',
      poolNotSetHint: '填写中转地址与系统级 API Key 后，这里会显示当前在用的账号与优先级。',
      poolImport: '导入系统级 Key',
      poolEdit: '修改接入',
      poolForget: '移除接入',
      poolAddress: '中转地址',
      poolAddressHint: '中转服务的 https 地址，末尾的 /v1 可写可不写。',
      poolKey: '系统级 API Key',
      poolKeyHint: '只保存在本机凭据库，保存后页面不再显示它。',
      poolKeyKeep: '留空则保留当前的系统级 API Key。',
      poolReading: '正在读取调用链路…',
      poolReadFailed: '读取调用链路失败',
      poolEmpty: '调用链路是空的',
      poolEmptyHint: '在中转端为这个系统级 Key 配置优先级顺序。',
      poolActive: '当前在用',
      poolActiveNone: '没有在用的账号',
      poolSwitchTo: '改用',
      poolOrder: '优先级',
      poolGrip: '拖动排序，或按 ↑ ↓ 调整',
      poolGripFor: '拖动排序「{org}」，或用 ↑ ↓ 键调整',
      poolUnregistered: '未就绪',
      poolEditTitle: '导入系统级 API Key',
      poolEditExistingTitle: '修改调用链路接入',
      poolEditDescription: '填写中转地址与系统级 API Key，用来查看并调整这条调用链路。',
      poolForgetTitle: '移除调用链路接入？',
      poolForgetDescription: '本机会忘记这个系统级 API Key；中转端的账号与额度不受影响。',
      errPoolNetwork: '连不上中转服务',
      errPoolTimeout: '中转服务响应超时',
      errPoolUnauthorized: '系统级 API Key 无效，或中转端还没配置这条链路',
      errPoolForbidden: '中转服务拒绝了这个请求',
      errPoolNotConfigured: '中转端还没有配置积分池',
      errPoolBadRequest: '中转服务认为这次改动不合法',
      errPoolBadResponse: '中转服务的响应无法识别',
      errPoolHttp: '中转服务返回了错误',
      errPoolUrlRequired: '请填写中转地址',
      errPoolUrlInvalid: '中转地址必须是不带路径的 https 地址',
      errPoolKeyRequired: '请填写系统级 API Key',
      errPoolKeyInvalid: '系统级 API Key 的格式不对',
      errPoolChainRequired: '调用链路不能为空',
      errPoolAccountRequired: '请选择一个账号',
      errPoolUnknownAccount: '中转端没有这个账号',
    }

    const en = {
      nav: 'CBN credits',
      title: 'CBN credits',
      summary: 'All accounts',
      summaryTotal: 'Total',
      summaryUsed: 'Used',
      summaryLeft: 'Left',
      summaryPartial: '{settled}/{count} accounts read',
      summaryNoReading: 'No allowance reading yet',
      count: '{count} accounts',
      refresh: 'Refresh',
      refreshing: 'Reading…',
      add: 'Add account',
      loading: 'Reading…',
      reading: 'Reading…',
      addTitle: 'Add a CBN account',
      addDescription: 'Only the CNB personal access token is needed. The organization is detected from it, and one organization is one allowance.',
      editTitle: 'Edit account',
      editDescription: 'Editing "{org}". Changes are written to this machine\'s record.',
      fieldToken: 'CNB personal access token',
      fieldTokenHint: 'Create one under CNB personal settings → access tokens. It is stored only in this machine\'s credential store.',
      fieldTokenKeep: 'Leave blank to keep the current token',
      fieldTokenMissing: 'This account has no token yet — enter one',
      fieldOrg: 'Organization',
      fieldOrgHint: 'Leave blank to detect it from the token.',
      advanced: 'Enter the organization',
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
      actual: 'Actual usage',
      actualHint: 'The bar, the percentage and what is left all follow actual usage: used plus frozen.',
      remaining: 'Remaining',
      percent: '{value}%',
      dev: 'Dev core-hours',
      ci: 'CI core-hours',
      freeze: 'Frozen',
      freezeHint: 'CNB freezes AI credits from your consumption while a task runs and books them as used only when it ends; they are already part of actual usage.',
      empty: 'No CBN account yet',
      emptyHint: 'Add an account and its AI credit usage and allowance appear here.',
      loadFailedTitle: 'Could not read the account list',
      loadFailedHint: 'The local service did not answer. Saved accounts are unaffected.',
      retry: 'Retry',
      asOf: 'Read at',
      errNetwork: 'Could not reach the local service',
      errTimeout: 'The read timed out',
      errForbidden: "The token is invalid or cannot read this org's allowance",
      errNotFound: 'No such org, or the allowance endpoint is unavailable',
      errHttp: 'The allowance endpoint returned an error',
      errBadBody: 'The allowance endpoint returned unexpected content',
      errTokenMissing: 'No token configured',
      errTokenRequired: 'Enter the CNB personal access token',
      errTokenInvalid: 'The token format is not valid',
      errOrgInvalid: 'Enter a valid organization',
      errOrgRequired: 'Enter the organization',
      errDuplicateOrg: 'That organization is already in the list',
      errTooMany: 'At most {limit} accounts',
      errAccountNotFound: 'No such account — refresh and try again',
      errOrgUndiscoverable: 'This token sees no organization; open "Enter the organization" and type it',
      errNoCredentials: 'This machine has no credential store, so accounts cannot be saved',
      errBusy: 'The local service is starting or busy. Try again in a moment.',
      errTooLarge: 'The submitted data is too large',
      errGeneric: 'The operation did not complete. Please try again.',
      poolTitle: 'CBN call chain',
      poolNotSet: 'No system key imported yet',
      poolNotSetHint: 'Add the relay address and system key to see which account is in use and the priority order.',
      poolImport: 'Import system key',
      poolEdit: 'Change',
      poolForget: 'Remove',
      poolAddress: 'Relay address',
      poolAddressHint: 'The https address of the relay; a trailing /v1 is optional.',
      poolKey: 'System API key',
      poolKeyHint: 'Kept in this machine\'s credential store; the page never sees it.',
      poolKeyKeep: 'Leave blank to keep the current system key',
      poolReading: 'Reading the call chain…',
      poolReadFailed: 'Could not read the call chain',
      poolEmpty: 'The call chain is empty',
      poolEmptyHint: 'Configure its priority order on the relay.',
      poolActive: 'In use',
      poolActiveNone: 'No account in use',
      poolSwitchTo: 'Use',
      poolOrder: 'Priority',
      poolGrip: 'Drag to reorder, or press ArrowUp / ArrowDown',
      poolGripFor: 'Reorder {org} by dragging, or with ArrowUp / ArrowDown',
      poolUnregistered: 'Not ready',
      poolEditTitle: 'Import a system key',
      poolEditExistingTitle: 'Change the call-chain connection',
      poolEditDescription: 'Add the relay address and system key to view and adjust this call chain.',
      poolForgetTitle: 'Remove the call-chain connection?',
      poolForgetDescription: 'This machine forgets the system key; the accounts and allowances on the relay are untouched.',
      errPoolNetwork: 'Cannot reach the relay',
      errPoolTimeout: 'The relay timed out',
      errPoolUnauthorized: 'The system key is not accepted, or the relay has no pool configured',
      errPoolForbidden: 'The relay refused this request',
      errPoolNotConfigured: 'The relay has no pool configured',
      errPoolBadRequest: 'The relay rejected this change',
      errPoolBadResponse: 'The relay sent an unreadable answer',
      errPoolHttp: 'The relay returned an error',
      errPoolUrlRequired: 'Enter the relay address',
      errPoolUrlInvalid: 'The relay address must be an https origin without a path',
      errPoolKeyRequired: 'Enter the system key',
      errPoolKeyInvalid: 'That system key is not in a usable form',
      errPoolChainRequired: 'The call chain cannot be empty',
      errPoolAccountRequired: 'Choose an account',
      errPoolUnknownAccount: 'The relay does not have that account',
    }

    const CSS = `
.cbcr-page {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  max-width: 760px;
  color: var(--dsw-alias-label-primary);
}
/* The title stands alone. The page's two actions belong to the account list, so
   they sit in that card's head, next to the count they act on. */
.cbcr-head { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
.cbcr-title { margin: 0; font-size: 18px; line-height: 26px; font-weight: 600; }
/* The totals card: one reading of the whole list. It costs one card and saves
   reading four, and it is where the list's own two actions live. */
.cbcr-summary {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 14px 11px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
}
.cbcr-summaryHead { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.cbcr-summaryTitle { font-size: 13px; line-height: 20px; font-weight: 600; }
.cbcr-summaryCount { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cbcr-summaryActions { display: flex; align-items: center; gap: 8px; margin-left: auto; }
/* One allowance, its figures on one row: 已用 and 冻结 are what it has been spent
   on, 总额度 is all of it. 剩余 — the only derived figure here — is pushed to the
   far end, so the row reads left to right as parts, whole, then what the whole
   still has. Every card prints the same labels in the same order, so the figures
   line up from card to card without a grid. */
.cbcr-figures {
  display: flex;
  align-items: baseline;
  gap: 16px;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
}
.cbcr-figure { display: inline-flex; align-items: baseline; gap: 4px; }
.cbcr-figureLabel { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.cbcr-figureVal { font-size: 14px; line-height: 20px; font-weight: 510; color: var(--dsw-alias-label-primary); }
/* Pushed to the far end: it is the answer to the row, not a fourth part of it. */
.cbcr-figureLeft { margin-left: auto; }
/* The bar's row: the word that names what it draws, the bar, then the share.
   The label comes first because a bar means nothing until it is named — and it
   is the only thing on the card that says which reading the bar is a picture
   of, since 已用 and 实际用量 are two different numbers of one allowance. */
.cbcr-bar { display: flex; align-items: center; gap: 8px; }
.cbcr-barLabel { flex: none; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.cbcr-bar .cbcr-meter { flex: 1 1 auto; }
.cbcr-barPct { flex: none; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.cbcr-summaryEmpty { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.cbcr-summaryAsOf { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cbcr-summaryHead .cbcr-summaryActions { margin-left: auto; }
.cbcr-banner { display: flex; align-items: center; gap: 10px; color: var(--dsw-alias-state-error-primary); font-size: 13px; line-height: 20px; }
.cbcr-cards { display: flex; flex-direction: column; gap: 8px; }
.cbcr-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 14px 11px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
}
.cbcr-cardHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 24px; }
.cbcr-name { font-size: 14px; line-height: 20px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cbcr-cardActions { display: flex; align-items: center; gap: 4px; flex: none; }
.cbcr-cardBody { display: flex; flex-direction: column; gap: 6px; }
.cbcr-cardError { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-state-error-primary); }
.cbcr-cardLoading { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-tertiary); }
.cbcr-meter {
  position: relative;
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
/* 开发核时 and CI 核时: separate allowances in separate units on one quiet line,
   each actual-against-whole. They are second-order readings, so they stay at
   caption weight and never compete with the credit row above. */
.cbcr-meta {
  display: flex;
  align-items: baseline;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
.cbcr-metaItem { display: inline-flex; align-items: baseline; gap: 4px; }
.cbcr-metaLabel { color: var(--dsw-alias-label-tertiary); }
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
  height: 32px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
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
  height: 26px;
  padding: 0 9px;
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
.cbcr-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.cbcr-fieldLabel { font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary); }
/* The required marker sits inside the label so it reads as part of the name and
   never as another control. */
.cbcr-fieldRequired { margin-left: 2px; color: var(--dsw-alias-state-error-primary); }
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
.cbcr-pool {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 14px 10px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
}

.cbcr-poolHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 28px;
}

.cbcr-poolTitles {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.cbcr-poolTitle {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}

.cbcr-poolActive {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}

.cbcr-poolActiveLabel {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

.cbcr-poolActiveName {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-state-success-primary);
}

.cbcr-poolActiveName[data-tone="muted"] {
  font-weight: 400;
  color: var(--dsw-alias-label-tertiary);
}

.cbcr-poolChain {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cbcr-poolRow {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 26px;
  padding: 0 6px 0 4px;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-2);
  transition: box-shadow 120ms ease, opacity 120ms ease;
}

.cbcr-poolRow[data-active="true"] {
  background: var(--dsw-alias-interactive-bg-active);
}

.cbcr-poolRow[data-dragging="true"] {
  opacity: 0.45;
}

.cbcr-poolRow[data-mark="before"] {
  box-shadow: inset 0 2px 0 0 var(--dsw-alias-label-primary);
}

.cbcr-poolRow[data-mark="after"] {
  box-shadow: inset 0 -2px 0 0 var(--dsw-alias-label-primary);
}

.cbcr-poolGrip {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: none;
  color: var(--dsw-alias-label-tertiary);
  cursor: grab;
  touch-action: none;
}

.cbcr-poolGrip:hover {
  color: var(--dsw-alias-label-secondary);
}

.cbcr-poolGrip:active {
  cursor: grabbing;
}

.cbcr-poolGrip:focus-visible {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}

.cbcr-poolRank {
  flex: none;
  min-width: 11px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}

.cbcr-poolOrg {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: var(--dsw-alias-label-primary);
}

.cbcr-poolFlag {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.cbcr-poolFlag[data-tone="active"] {
  color: var(--dsw-alias-state-success-primary);
}

.cbcr-poolStatus {
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}

.cbcr-poolActions {
  display: flex;
  gap: 2px;
  flex: none;
}

.cbcr-poolActions[data-place="head"] {
  gap: 6px;
}

`

    /** Host error codes this page can name; anything else falls back to a generic line. */
    const ERROR_KEYS = {
      'network': 'errNetwork',
      'timeout': 'errTimeout',
      'forbidden': 'errForbidden',
      'busy': 'errBusy',
      'too-large': 'errTooLarge',
      'not-found': 'errNotFound',
      'http': 'errHttp',
      'bad-body': 'errBadBody',
      'token-missing': 'errTokenMissing',
      'token-required': 'errTokenRequired',
      'token-invalid': 'errTokenInvalid',
      'org-invalid': 'errOrgInvalid',
      'org-missing': 'errOrgRequired',
      'duplicate-org': 'errDuplicateOrg',
      'too-many-accounts': 'errTooMany',
      'account-not-found': 'errAccountNotFound',
      'org-undiscoverable': 'errOrgUndiscoverable',
      'org-ambiguous': 'pickOrg',
      'no-credentials': 'errNoCredentials',
      'internal': 'errGeneric',
      'pool-network': 'errPoolNetwork',
      'pool-timeout': 'errPoolTimeout',
      'pool-unauthorized': 'errPoolUnauthorized',
      'pool-forbidden': 'errPoolForbidden',
      'pool-not-configured': 'errPoolNotConfigured',
      'pool-bad-request': 'errPoolBadRequest',
      'pool-bad-response': 'errPoolBadResponse',
      'pool-http': 'errPoolHttp',
      'pool-url-required': 'errPoolUrlRequired',
      'pool-url-invalid': 'errPoolUrlInvalid',
      'pool-key-required': 'errPoolKeyRequired',
      'pool-key-invalid': 'errPoolKeyInvalid',
      'pool-chain-required': 'errPoolChainRequired',
      'pool-account-required': 'errPoolAccountRequired',
      'pool-unknown-account': 'errPoolUnknownAccount',
    }

    /** Every failure the Host can report that names a form field. */
    const FIELD_OF_CODE = {
      'token-required': 'token',
      'token-invalid': 'token',
      'org-invalid': 'org',
      'org-missing': 'org',
      'duplicate-org': 'org',
      'pool-url-required': 'baseUrl',
      'pool-url-invalid': 'baseUrl',
      'pool-key-required': 'key',
      'pool-key-invalid': 'key',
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
      if (!response.ok) {
        // Distinguish a refused session from an unreachable Host: both used to
        // render as "Could not reach the local service", which hid the real cause.
        if (response.status === 401 || response.status === 403) return { ok: false, code: 'forbidden', status: response.status }
        if (response.status === 503) return { ok: false, code: 'busy', status: response.status }
        if (response.status === 413) return { ok: false, code: 'too-large', status: response.status }
        return { ok: false, code: 'network', status: response.status }
      }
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
     * The colour of the usage bar. This is the bar's fill only — the page names
     * no status in words, so a reading is reported, not judged.
     * @param {number} percent - the share actually used.
     * @returns {'ok' | 'warn' | 'danger'} the bar's tone.
     */
    function tone(percent) {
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

    /**
     * One account's quota card.
     *
     * The card reports; it does not judge. There is no status word: a percentage
     * and a bar say how much of the allowance is gone, and a word would only
     * repeat them. The states that are not readings — reading, failed — are said
     * plainly where the numbers would be.
     *
     * One allowance has two readings and the card keeps them apart, because
     * confusing them is how a reader ends up trusting the wrong number:
     *
     *   已用     the credits CNB has booked. This is what CNB's own pages print.
     *   实际用量  booked plus frozen: what the account has really consumed, and
     *            the only reading the bar, the percentage and 剩余 answer to.
     *
     * So the card is three rows and no more: one row of figures — 已用, 冻结 when
     * it is not zero, 总额度, with 剩余 at the far end — then the bar's row, which
     * names 实际用量 on its left and carries the percentage on its right, then a
     * quiet line for 开发核时 and CI 核时. The bar is the only place the actual
     * figure is named: it is 已用 + 冻结 on sight, so printing it as a fifth
     * number would only lengthen the row. When nothing is frozen the two
     * readings are the same number, so 冻结 is left out rather than printing a
     * zero to explain a distinction that does not exist.
     */
    function AccountCard({ account, result, reading, busy, t, onEdit, onRemove, onRetry }) {
      const snapshot = result?.ok === true ? result.snapshot : undefined
      const credits = snapshot?.credits
      const percent = credits?.percent ?? 0
      const freeze = Number(credits?.freeze) || 0
      const failed = result !== undefined && result.ok !== true
      return div('cbcr-card', { 'data-org': account.org },
        div('cbcr-cardHead', null,
          h('span', { className: 'cbcr-name', title: account.org }, account.org),
          div('cbcr-cardActions', null,
            failed
              ? h('button', {
                  type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost',
                  disabled: busy, onClick: event => onRetry(account.org, event.currentTarget),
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
        div('cbcr-cardBody', null,
          failed
            ? h('p', { className: 'cbcr-cardError', role: 'alert' }, errorText(t, result))
            : snapshot === undefined
              ? h('p', { className: 'cbcr-cardLoading' }, t(reading ? 'reading' : 'loading'))
              : [
                  // The allowance on one line: 已用 and 冻结 are the parts that
                  // are gone, 总额度 is the whole, and 剩余 sits at the far end
                  // as the answer. Every figure keeps the same label-then-value
                  // shape, so the row reads as a table row and lines up from
                  // card to card. 冻结 appears only when something is frozen: a
                  // "冻结 0" would announce nothing.
                  div('cbcr-figures', { key: 'figures' },
                    h('span', { key: 'used', className: 'cbcr-figure' },
                      h('span', { className: 'cbcr-figureLabel' }, t('used')),
                      h('span', { className: 'cbcr-figureVal' }, amount(credits.used)),
                    ),
                    freeze > 0
                      ? h('span', { key: 'freeze', className: 'cbcr-figure' },
                          h('span', { className: 'cbcr-figureLabel', title: t('freezeHint') }, t('freeze')),
                          h('span', { className: 'cbcr-figureVal' }, amount(freeze)),
                        )
                      : null,
                    h('span', { key: 'total', className: 'cbcr-figure' },
                      h('span', { className: 'cbcr-figureLabel' }, t('summaryTotal')),
                      h('span', { className: 'cbcr-figureVal' }, amount(credits.total)),
                    ),
                    h('span', { key: 'left', className: 'cbcr-figure cbcr-figureLeft' },
                      h('span', { className: 'cbcr-figureLabel' }, t('remaining')),
                      h('span', { className: 'cbcr-figureVal' }, amount(credits.remaining)),
                    ),
                  ),
                  // The bar's own row: it names the reading it draws on the left,
                  // draws it across the middle, and puts the share on the right.
                  // 实际用量 is the only word here, and it is what settles which
                  // of the figures above the bar is being pictured.
                  credits.total > 0
                    ? div('cbcr-bar', { key: 'bar' },
                        h('span', { className: 'cbcr-barLabel', title: t('actualHint') }, t('actual')),
                        h(Meter, {
                          percent,
                          label: `${account.org} ${t('credits')} ${t('actual')}`,
                          t,
                        }),
                        h('span', { className: 'cbcr-barPct' },
                          t('percent').replace('{value}', percent.toFixed(1))),
                      )
                    : null,
                  // 开发核时 and CI 核时 are separate allowances in separate
                  // units, so they never join the credit row. Both read the same
                  // way — actual against the whole — and each keeps its share
                  // beside it. Same label-then-value shape as the credit figures
                  // so the eye scans one column of numbers down the card.
                  div('cbcr-meta', { key: 'meta' },
                    h('span', { className: 'cbcr-metaItem' },
                      h('span', { className: 'cbcr-metaLabel' }, t('dev')),
                      h('span', { className: 'cbcr-metaVal' },
                        `${amount(snapshot.dev.actual)} / ${amount(snapshot.dev.total)}`),
                    ),
                    snapshot.ci.total > 0
                      ? h('span', { className: 'cbcr-metaItem' },
                          h('span', { className: 'cbcr-metaLabel' }, t('ci')),
                          h('span', { className: 'cbcr-metaVal' },
                            `${amount(snapshot.ci.actual)} / ${amount(snapshot.ci.total)}`),
                        )
                      : null,
                  ),
                ],
        ),
      )
    }

    /**
     * The usage bar. It carries the same meaning wherever it appears: how much
     * of this allowance is really spent, frozen credits included. The page names
     * no status in words, so the bar is a reading, not a judgement.
     * @param {{ percent: number, label: string, t: (key: string) => string }} props -
     *   the share actually used, the accessible name, and the translator.
     * @returns {React.ReactElement} the bar.
     */
    function Meter({ percent, label, t }) {
      return h('div', {
        className: 'cbcr-meter',
        role: 'progressbar',
        'aria-valuenow': Math.round(Math.min(100, Math.max(0, percent))),
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuetext': t('percent').replace('{value}', percent.toFixed(1)),
        'aria-label': label,
      },
        h('div', {
          className: 'cbcr-meterFill', 'data-tone': tone(percent),
          // A non-zero share keeps a sliver of fill so the bar cannot read as empty.
          style: { width: `${Math.min(100, Math.max(percent > 0 ? 1 : 0, percent))}%` },
        }),
      )
    }

    /**
     * The list's own head: the whole list in one reading, and the two actions
     * that change it.
     *
     * Only the accounts whose reading settled are counted. A failed or not-yet
     * read account is named by the count line, so a total can never look like it
     * covers an account it does not — the page does not fill a gap with a zero.
     *
     * The two readings of one allowance are summed separately and never merged
     * into one number: 已用 is the booked sum, 实际用量 is booked plus frozen, and
     * the bar and the percentage follow the actual sum. 剩余 answers to it too,
     * so 已用 + 冻结 + 剩余 is the total allowance on the nose.
     *
     * @param {{
     *   accounts: Array<Record<string, any>>,
     *   results: Record<string, Record<string, any>>,
     *   reading: boolean,
     *   busy: boolean,
     *   t: (key: string) => string,
     *   onRefresh: () => void,
     *   onAdd: (opener: HTMLElement) => void,
     * }} props - the list and its two actions.
     * @returns {React.ReactElement} the totals card.
     */
    function SummaryCard({ accounts, results, reading, busy, t, onRefresh, onAdd }) {
      let settled = 0
      let used = 0
      let total = 0
      let freeze = 0
      // Every account's reading is stamped by the same read, so the page shows
      // the clock once here instead of repeating it on every card.
      let readAt
      for (const account of accounts) {
        const result = results[account.org]
        // An account that is still reading, or whose read failed, is not counted:
        // the count beside the title says how many readings the sum covers.
        if (result?.ok !== true) continue
        settled += 1
        used += Number(result.snapshot.credits.used) || 0
        total += Number(result.snapshot.credits.total) || 0
        freeze += Number(result.snapshot.credits.freeze) || 0
        if (typeof result.readAt === 'number' && (readAt === undefined || result.readAt > readAt)) {
          readAt = result.readAt
        }
      }
      const actual = used + freeze
      const percent = total > 0 ? (actual / total) * 100 : 0
      const counted = settled === accounts.length
        ? t('count').replace('{count}', String(accounts.length))
        : t('summaryPartial').replace('{settled}', String(settled)).replace('{count}', String(accounts.length))
      return div('cbcr-summary', null,
        div('cbcr-summaryHead', null,
          h('span', { className: 'cbcr-summaryTitle' }, t('summary')),
          h('span', { className: 'cbcr-summaryCount' }, counted),
          // Every account's reading is stamped by the same read, so the clock is
          // said once here instead of being repeated on every card.
          readAt === undefined
            ? null
            : h('span', { className: 'cbcr-summaryAsOf' }, `${t('asOf')} ${clock(readAt)}`),
          div('cbcr-summaryActions', null,
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost',
              disabled: reading, onClick: onRefresh,
            }, t(reading ? 'refreshing' : 'refresh')),
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnPrimary',
              disabled: busy, onClick: event => onAdd(event.currentTarget),
            }, t('add')),
          ),
        ),
        settled === 0
          ? h('p', { className: 'cbcr-summaryEmpty', role: 'status' }, t('summaryNoReading'))
          : [
              // The same one row as an account card, so the totals are read the
              // same way: parts that are gone, the whole, then what is left.
              div('cbcr-figures', { key: 'figures' },
                h('span', { key: 'used', className: 'cbcr-figure' },
                  h('span', { className: 'cbcr-figureLabel' }, t('summaryUsed')),
                  h('span', { className: 'cbcr-figureVal' }, amount(used)),
                ),
                freeze > 0
                  ? h('span', { key: 'freeze', className: 'cbcr-figure' },
                      h('span', { className: 'cbcr-figureLabel', title: t('freezeHint') }, t('freeze')),
                      h('span', { className: 'cbcr-figureVal' }, amount(freeze)),
                    )
                  : null,
                h('span', { key: 'total', className: 'cbcr-figure' },
                  h('span', { className: 'cbcr-figureLabel' }, t('summaryTotal')),
                  h('span', { className: 'cbcr-figureVal' }, amount(total)),
                ),
                h('span', { key: 'left', className: 'cbcr-figure cbcr-figureLeft' },
                  h('span', { className: 'cbcr-figureLabel' }, t('summaryLeft')),
                  h('span', { className: 'cbcr-figureVal' }, amount(total - actual)),
                ),
              ),
              total > 0
                ? div('cbcr-bar', { key: 'bar' },
                    h('span', { className: 'cbcr-barLabel', title: t('actualHint') }, t('actual')),
                    h(Meter, { percent, label: `${t('summary')} ${t('credits')} ${t('actual')}`, t }),
                    h('span', { className: 'cbcr-barPct' },
                      t('percent').replace('{value}', percent.toFixed(1))),
                  )
                : null,
            ],
      )
    }

    /**
     * The add/edit dialog.
     *
     * A new account needs a token and nothing else: the Host detects the
     * organization. The explicit organization field stays behind a disclosure
     * for the two cases that need it — a token that reaches several
     * organizations, and one that sees none. Save stays disabled until
     * something actually changed, as the shipped Settings forms do.
     */
    function AccountForm({ mode, account, busy, error, orgChoices, onSubmit, onCancel, restoreTo, t }) {
      const editing = mode === 'edit'
      const initial = React.useRef(undefined)
      if (initial.current === undefined) initial.current = { org: editing ? account.org : '' }
      const [org, setOrg] = React.useState(initial.current.org)
      const [token, setToken] = React.useState('')
      const [advanced, setAdvanced] = React.useState(false)
      const tokenRef = React.useRef(null)
      const orgRef = React.useRef(null)
      const formId = React.useId()
      const changed = token.trim().length > 0 || org.trim() !== initial.current.org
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
        else orgRef.current?.focus?.()
      }

      const submit = event => {
        event.preventDefault()
        const trimmedToken = token.trim()
        const trimmedOrg = org.trim()
        if (trimmedToken.length === 0) {
          // Creating needs a token; so does an account that never got one, or
          // the edit would silently save a tokenless record that cannot read.
          if (!editing) { refuse('token', t('errTokenRequired')); return }
          if (!account.hasToken) { refuse('token', t('fieldTokenMissing')); return }
        }
        if (trimmedOrg.length > 0 && !ORG_GRAMMAR.test(trimmedOrg)) { refuse('org', t('errOrgInvalid')); return }
        setLocalError(undefined)
        onSubmit({
          org: trimmedOrg,
          token: trimmedToken,
          ...(editing ? { replaces: account.org } : {}),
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
        description: editing ? t('editDescription').replace('{org}', account.org) : t('addDescription'),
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
            ? div('cbcr-field', { id: `${NS}-advanced` },
                field('org', t('fieldOrg'), t('fieldOrgHint'), {
                  value: org, spellCheck: false, autoComplete: 'off',
                  ref: orgRef,
                  onChange: event => { setOrg(event.target.value); setLocalError(undefined) },
                }),
              )
            : null,
        ),
      )
    }

    /** The remove confirmation: title, consequence, Cancel/Remove. */
    function RemoveDialog({ account, busy, error, onConfirm, onClose, restoreTo, t }) {
      return h(Modal, {
        title: t('removeTitle').replace('{org}', account.org),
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
      // Keyed by organization, the account's identity.
      const [results, setResults] = React.useState({})
      // '' | '*' (the whole page) | one organization.
      const [reading, setReading] = React.useState('')
      // A read that failed after the page had a list; the cards keep their last
      // reading and this line says the numbers are not current.
      const [banner, setBanner] = React.useState(undefined)
      // One open dialog at a time: { kind: 'add' } | { kind: 'edit' | 'remove', account }
      // | { kind: 'pool-edit' } | { kind: 'pool-forget' }.
      const [surface, setSurface] = React.useState(undefined)

      // The call chain: its stored coordinates, the live view from the relay, and
      // the reason a read failed. `pool` stays undefined until the first read
      // lands — that undefined is the whole point: the page cannot tell an
      // imported key from an absent one before the Host answers, and guessing
      // "not imported" would flash the import invitation on every mount.
      const [pool, setPool] = React.useState(undefined)
      const [poolView, setPoolView] = React.useState(undefined)
      const [poolViewError, setPoolViewError] = React.useState(undefined)
      // True until the first pool read settles, whatever it settles to. This is
      // separate from `poolReading`, which belongs to the panel's own refresh:
      // the first read is the mount's, and the panel is not yet on screen.
      const [poolLoaded, setPoolLoaded] = React.useState(false)
      // The panel's own read in flight, after it is already showing a pool.
      const [poolReading, setPoolReading] = React.useState(false)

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

      /** Apply one read response to the page. */
      const applyRead = React.useCallback((body, only) => {
        if (Array.isArray(body.accounts)) setAccounts(body.accounts)
        const readAt = typeof body.readAt === 'number' ? body.readAt : Date.now()
        setResults(current => {
          const next = only === undefined ? {} : { ...current }
          for (const item of body.results ?? []) next[item.org] = { ...item, readAt }
          return next
        })
      }, [])

      /**
       * Read the account list and its quota in one call.
       * @param {string} [only] - one organization, or every account.
       */
      const read = React.useCallback(async only => {
        const mine = generation.current + 1
        generation.current = mine
        setReading(only === undefined ? '*' : only)
        try {
          const body = await callHost({ op: 'read', ...(only === undefined ? {} : { org: only }) })
          if (generation.current !== mine) return
          if (body.ok !== true) {
            // A failed read is a terminal state for the cards it covered, not a
            // silent no-op: name it, and stop claiming those cards are reading.
            const code = body.code ?? body.error ?? 'network'
            const targets = only === undefined ? accountsRef.current.map(entry => entry.org) : [only]
            setResults(current => {
              const next = { ...current }
              for (const org of targets) next[org] = { ok: false, code, readAt: Date.now() }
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
        // The call chain is a separate subject with its own failure mode, so one
        // read never blocks the other.
        void readPool()
        return () => { live = false }
      }, [applyRead])

      /**
       * Apply one pool response to the page.
       *
       * The Host answers `ok:true` even when the relay read failed, carrying
       * `viewError`; that is deliberate, because the stored coordinates are still
       * useful to show and fix. So the view is keyed off the shape, not `ok`.
       */
      const applyPool = body => {
        if (body?.pool !== undefined) setPool(body.pool)
        setPoolView(body?.view)
        setPoolViewError(body?.viewError)
        setPoolLoaded(true)
      }

      /** Read the pool's live state. Independent of the account cards. */
      const readPool = async () => {
        setPoolReading(true)
        try {
          const body = await callHost({ op: 'pool', action: 'read' })
          if (body.ok !== true) {
            setPoolViewError(body.code ?? body.error ?? 'network')
            // A refused read still settles the mount: the panel must stop
            // claiming it is waiting and name the reason instead.
            setPoolLoaded(true)
            return
          }
          applyPool(body)
        } finally {
          setPoolReading(false)
        }
      }

      /** Run one pool write, then apply whatever the Host sent back. */
      const writePool = async input => {
        setSaving(true)
        setFormError(undefined)
        try {
          const body = await callHost({ op: 'pool', ...input })
          if (body.ok !== true) {
            setFormError({ code: body.code ?? body.error, field: body.field })
            if (body.pool !== undefined) setPool(body.pool)
            if (body.viewError !== undefined) setPoolViewError(body.viewError)
            return false
          }
          applyPool(body)
          return true
        } finally {
          setSaving(false)
        }
      }

      /** Move one chain entry to `to`, reordering the rest around it. */
      const movePool = async (from, to) => {
        if (poolView === undefined) return
        const order = poolView.accounts.map(entry => entry.account)
        if (to < 0 || to >= order.length) return
        order.splice(to, 0, ...order.splice(from, 1))
        await writePool({ action: 'order', chain: order })
      }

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
        // A rename leaves the old organization's reading behind, keyed by the
        // slug that no longer exists. Drop it, or adding that organization again
        // in this session would show the stale number and timestamp as fresh.
        if (typeof payload.replaces === 'string' && payload.replaces.length > 0) {
          const stale = payload.replaces
          setResults(current => {
            if (!(stale in current)) return current
            const next = { ...current }
            delete next[stale]
            return next
          })
        }
        if (typeof body.org === 'string' && body.org.length > 0) void read(body.org)
      }

      const remove = async account => {
        setSaving(true)
        setFormError(undefined)
        const body = await callHost({ op: 'remove', org: account.org })
        setSaving(false)
        if (body.ok !== true) {
          setFormError({ code: body.code ?? body.error })
          return
        }
        setSurface(undefined)
        setAccounts(body.accounts)
        setResults(current => {
          const next = { ...current }
          delete next[account.org]
          return next
        })
      }

      /**
       * The page-level add control. The empty state and the totals card both use
       * it, so the two never drift apart.
       * @param {string} className - button classes.
       * @returns {React.ReactElement} the button.
       */
      const addButton = className => h('button', {
        type: 'button', className, disabled: saving,
        onClick: event => open({ kind: 'add' }, event.currentTarget),
      }, t('add'))

      /** The title: the same in every state, on its own row. */
      const head = div('cbcr-head', null, h('h2', { className: 'cbcr-title' }, t('title')))

      const page = children => div('cbcr-page', { role: 'region', 'aria-label': t('nav') }, head, ...children)

      if (loaded === undefined) {
        return page([div('cbcr-empty', { key: 'loading' }, div('cbcr-emptyHint', { role: 'status' }, t('loading')))])
      }

      if (loaded === false) {
        return page([
          div('cbcr-empty', { key: 'failed' },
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
        h(PoolSection, {
          key: 'pool',
          pool,
          loaded: poolLoaded,
          view: poolView,
          viewError: poolViewError,
          reading: poolReading,
          busy: saving,
          t,
          onImport: opener => open({ kind: 'pool-edit' }, opener),
          onForget: opener => open({ kind: 'pool-forget' }, opener),
          onRetry: () => { void readPool() },
          onSelect: account => { void writePool({ action: 'select', active: account }) },
          onMove: (from, to) => { void movePool(from, to) },
        }),
        banner === undefined
          ? null
          : h('div', { className: 'cbcr-banner', key: 'banner', role: 'alert' }, errorText(t, { code: banner })),
        accounts.length === 0
          ? div('cbcr-empty', { key: 'empty' },
              div('cbcr-emptyTitle', null, t('empty')),
              div('cbcr-emptyHint', null, t('emptyHint')),
              div('cbcr-emptyAction', null,
                addButton('cbcr-btn cbcr-btnPrimary'),
              ),
            )
          : [
              h(SummaryCard, {
                key: 'summary',
                accounts,
                results,
                reading: reading !== '',
                busy: saving,
                t,
                onRefresh: () => { void read(undefined) },
                onAdd: opener => open({ kind: 'add' }, opener),
              }),
              div('cbcr-cards', { key: 'cards' },
                accounts.map(account => h(AccountCard, {
                  key: account.org,
                  account,
                  result: results[account.org],
                  reading: reading === '*' || reading === account.org,
                  busy: saving,
                  t,
                  onRetry: org => { void read(org) },
                  onEdit: (target, opener) => open({ kind: 'edit', account: target }, opener),
                  onRemove: (target, opener) => open({ kind: 'remove', account: target }, opener),
                })),
              ),
            ],
        surface?.kind === 'add' || surface?.kind === 'edit'
          ? h(AccountForm, {
              key: surface.kind === 'add' ? 'add' : surface.account.org,
              mode: surface.kind,
              account: surface.account,
              busy: saving,
              error: formError,
              orgChoices,
              onSubmit: payload => { void save(payload) },
              onCancel: close,
              restoreTo: openerRef,
              t,
            })
          : null,
        surface?.kind === 'pool-edit'
          ? h(PoolForm, {
              key: 'pool-edit',
              mode: pool?.hasKey === true ? 'edit' : 'add',
              pool,
              busy: saving,
              error: formError,
              onSubmit: async payload => {
                const ok = await writePool({ action: 'save', ...payload })
                if (ok) close()
              },
              onCancel: close,
              restoreTo: openerRef,
              t,
            })
          : null,
        surface?.kind === 'pool-forget'
          ? h(PoolForgetDialog, {
              key: 'pool-forget',
              busy: saving,
              error: formError,
              onConfirm: async () => {
                const ok = await writePool({ action: 'forget' })
                if (ok) close()
              },
              onClose: close,
              restoreTo: openerRef,
              t,
            })
          : null,
        surface?.kind === 'remove'
          ? h(RemoveDialog, {
              key: surface.account.org,
              account: surface.account,
              busy: saving,
              error: formError,
              onConfirm: () => { void remove(surface.account) },
              onClose: close,
              restoreTo: openerRef,
              t,
            })
          : null,
        h('span', { className: 'cbcr-sr', key: 'live', 'aria-live': 'polite' }, reading === '*' ? t('reading') : ''),
      ])
    }


    /** The grip a row is dragged by: six dots, read as a handle by its label. */
    function GripIcon() {
      return h('svg', {
        viewBox: '0 0 10 16', width: 10, height: 16, fill: 'currentColor',
        'aria-hidden': true, focusable: false, style: { display: 'block' },
      },
        [1, 5, 9].map(x => [3, 8, 13].map(y =>
          h('circle', { key: `${x}-${y}`, cx: x, cy: y, r: 1.15 }))),
      )
    }

    /**
     * One entry in the call chain.
     *
     * The row is the priority: its position in the list is the order, so no
     * separate rank editing control exists. The grip reorders it by pointer and,
     * from the keyboard, by ArrowUp/ArrowDown — a drag-only control would be
     * unusable without a mouse.
     */
    function PoolRow({
      entry, position, total, busy, dragging, mark, t, onSelect, onMove, onDragStart, onDragMove, onDragEnd,
      onDragCancel,
    }) {
      const onKeyDown = event => {
        const to = event.key === 'ArrowUp' ? position - 1
          : event.key === 'ArrowDown' ? position + 1
            : undefined
        if (to === undefined || to < 0 || to >= total || busy) return
        event.preventDefault()
        onMove(position, to)
      }
      return h('li', {
        className: 'cbcr-poolRow',
        'data-active': entry.active ? 'true' : 'false',
        'data-dragging': dragging ? 'true' : 'false',
        'data-mark': mark,
      },
        h('button', {
          type: 'button',
          className: 'cbcr-poolGrip',
          disabled: busy,
          title: t('poolGrip'),
          'aria-label': t('poolGripFor').replace('{org}', entry.org === '' ? entry.account : entry.org),
          onKeyDown,
          onPointerDown: event => onDragStart(position, event),
          onPointerMove: onDragMove,
          onPointerUp: onDragEnd,
          onPointerCancel: onDragCancel,
          onLostPointerCapture: onDragCancel,
        }, h(GripIcon)),
        h('span', { className: 'cbcr-poolRank', 'aria-hidden': 'true' }, String(position + 1)),
        h('span', { className: 'cbcr-poolOrg', title: entry.org || entry.account },
          entry.org === '' ? entry.account : entry.org),
        entry.active
          ? h('span', { className: 'cbcr-poolFlag', 'data-tone': 'active' }, t('poolActive'))
          : null,
        entry.registered
          ? null
          : h('span', { className: 'cbcr-poolFlag' }, t('poolUnregistered')),
        entry.active
          ? null
          : h('button', {
              type: 'button',
              className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost',
              disabled: busy,
              onClick: () => onSelect(entry.account),
            }, t('poolSwitchTo')),
      )
    }

    /**
     * The chain as an ordered list that can be reordered in place.
     *
     * Dragging is pointer-based rather than HTML5 drag-and-drop: the rows live
     * inside the shell's own scroll container, where a native drag image and
     * `dragenter` semantics add nothing the lines below do not give. The drop
     * index counts the *other* rows whose midpoint the pointer passed, which is
     * both what the highlight promises and the index the move expects — the
     * dragged row is taken out before it is put back.
     */
    function PoolChain({ accounts, busy, t, onSelect, onMove }) {
      const listRef = React.useRef(null)
      // The drag state is read from the ref inside the pointer handlers (which
      // can fire twice before React re-renders) and mirrored to state only so
      // the rows can show the drag.
      const dragRef = React.useRef(undefined)
      const [drag, setDragState] = React.useState(undefined)
      const setDrag = next => {
        dragRef.current = next
        setDragState(next)
      }

      /** Where the dragged row would land, counting the rows it passed. */
      const dropIndexAt = (clientY, from) => {
        const list = listRef.current
        if (list === null || list.children.length === 0) return undefined
        let passed = 0
        for (let index = 0; index < list.children.length; index += 1) {
          if (index === from) continue
          const box = list.children[index].getBoundingClientRect()
          if (clientY > box.top + box.height / 2) passed += 1
        }
        return passed
      }
      /**
       * Which row's edge to mark while dragging.
       *
       * The list is reordered only on release, so the landing slot is named by
       * the row the dragged entry will sit beside: just after the row it passed
       * on the way down, or just before the row it passed on the way up. Both
       * spellings are always valid, so the end of the list needs no special case.
       */
      const dropMark = (from, to) => {
        if (drag === undefined || from === to) return undefined
        return { row: to, edge: from < to ? 'after' : 'before' }
      }
      const mark = drag === undefined ? undefined : dropMark(drag.from, drag.to)
      const onDragStart = (position, event) => {
        if (busy || event.button !== 0) return
        event.preventDefault()
        event.currentTarget.setPointerCapture?.(event.pointerId)
        setDrag({ from: position, to: position })
      }
      const onDragMove = event => {
        const current = dragRef.current
        if (current === undefined) return
        const to = dropIndexAt(event.clientY, current.from)
        if (to === undefined || to === current.to) return
        setDrag({ from: current.from, to })
      }
      const onDragEnd = () => {
        const current = dragRef.current
        setDrag(undefined)
        if (current === undefined || current.from === current.to) return
        onMove(current.from, current.to)
      }
      // A cancelled pointer (a dropped touch, the window losing the gesture)
      // means the operator abandoned the drag: clear it without writing an order
      // they never released.
      const onDragCancel = () => setDrag(undefined)

      return h('ul', { className: 'cbcr-poolChain', ref: listRef, 'aria-label': t('poolOrder') },
        accounts.map((entry, position) => h(PoolRow, {
          key: entry.account,
          entry,
          position,
          total: accounts.length,
          busy,
          dragging: drag !== undefined && drag.from === position,
          mark: mark !== undefined && mark.row === position ? mark.edge : undefined,
          t,
          onSelect,
          onMove,
          onDragStart,
          onDragMove,
          onDragEnd,
          onDragCancel,
        })),
      )
    }

    /**
     * The call-chain panel: which account is spending, in what order, and the two
     * edits an operator needs (`select` and reorder).
     *
     * States, in the order they are decided: not read yet -> one reading line with
     * no controls; unconfigured -> an invitation; loading -> one line; read
     * failure -> the reason plus a retry; configured -> the chain.
     *
     * The first state exists because the page cannot know whether a key is stored
     * before the Host answers. Treating "not answered" as "not imported" cost a
     * visible import invitation on every mount and every page switch — a control
     * that contradicted the stored key for as long as the read took. Nothing is
     * decided until the answer lands.
     */
    function PoolSection({
      pool, loaded, view, viewError, reading, busy, t,
      onImport, onForget, onRetry, onSelect, onMove,
    }) {
      const configured = pool?.configured === true
      let body = null
      if (!loaded && !configured) {
        // The header stays, so the panel does not appear and disappear; only its
        // body says the read is still out, and no button is offered until it is.
        body = h('p', { className: 'cbcr-poolStatus', role: 'status' }, t('poolReading'))
      } else if (viewError !== undefined && !configured) {
        // The read failed before it said whether a key exists. Claiming "nothing
        // imported" here would be a guess dressed as a fact — and it would offer
        // the import control to an operator who may already have one.
        body = div('cbcr-empty', null,
          div('cbcr-emptyTitle', null, t('poolReadFailed')),
          div('cbcr-emptyHint', null, errorText(t, { code: viewError })),
          div('cbcr-emptyAction', null,
            h('button', {
              type: 'button', className: 'cbcr-btn', disabled: busy,
              onClick: event => onRetry(event.currentTarget),
            }, t('retry')),
          ),
        )
      } else if (!configured) {
        body = div('cbcr-empty', null,
          div('cbcr-emptyTitle', null, t('poolNotSet')),
          div('cbcr-emptyHint', null, t('poolNotSetHint')),
          div('cbcr-emptyAction', null,
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnPrimary',
              disabled: busy, onClick: event => onImport(event.currentTarget),
            }, t('poolImport')),
          ),
        )
      } else if (reading) {
        body = h('p', { className: 'cbcr-poolStatus', role: 'status' }, t('poolReading'))
      } else if (viewError !== undefined) {
        body = div('cbcr-empty', null,
          div('cbcr-emptyTitle', null, t('poolReadFailed')),
          div('cbcr-emptyHint', null, errorText(t, { code: viewError })),
          div('cbcr-emptyAction', null,
            h('button', {
              type: 'button', className: 'cbcr-btn', disabled: busy,
              onClick: event => onRetry(event.currentTarget),
            }, t('retry')),
            h('button', {
              type: 'button', className: 'cbcr-btn cbcr-btnGhost', disabled: busy,
              onClick: event => onImport(event.currentTarget),
            }, t('poolEdit')),
          ),
        )
      } else if (view === undefined || view.accounts.length === 0) {
        body = div('cbcr-empty', null,
          div('cbcr-emptyTitle', null, t('poolEmpty')),
          div('cbcr-emptyHint', null, t('poolEmptyHint')),
        )
      }

      const active = configured && view !== undefined ? view.accounts.find(entry => entry.active) : undefined
      // `unread` is its own state on the element, so a stylesheet (and a test)
      // can tell "not decided yet" from "decided: nothing imported". A refused
      // read is `unknown`: we did not learn that nothing is stored, only that we
      // could not ask, so the panel must not advertise the import control.
      const state = configured
        ? 'configured'
        : (pool === undefined ? (loaded && viewError !== undefined ? 'unknown' : 'unread') : 'unconfigured')
      return div('cbcr-pool', { 'data-pool': state },
        div('cbcr-poolHead', null,
          div('cbcr-poolTitles', null,
            h('span', { className: 'cbcr-poolTitle' }, t('poolTitle')),
            configured
              ? div('cbcr-poolActive', null,
                  h('span', { className: 'cbcr-poolActiveLabel' }, t('poolActive')),
                  active === undefined
                    ? h('span', { className: 'cbcr-poolActiveName', 'data-tone': 'muted' }, t('poolActiveNone'))
                    : h('span', { className: 'cbcr-poolActiveName' },
                        active.org === '' ? active.account : active.org),
                )
              : null,
          ),
          configured
            ? div('cbcr-poolActions', { 'data-place': 'head' },
                h('button', {
                  type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost',
                  disabled: busy || reading, onClick: event => onImport(event.currentTarget),
                }, t('poolEdit')),
                h('button', {
                  type: 'button', className: 'cbcr-btn cbcr-btnSm cbcr-btnGhost cbcr-btnRemove',
                  disabled: busy, onClick: event => onForget(event.currentTarget),
                }, t('poolForget')),
              )
            : null,
        ),
        configured && body === null
          ? h(PoolChain, { accounts: view.accounts, busy, t, onSelect, onMove })
          : body,
      )
    }

    /**
     * The import/edit dialog: the relay origin and the system key.
     *
     * Both fields are required for a first import and both are shown at once —
     * a required field hidden behind a click reads as optional and is the one
     * thing a first-time operator skips. On an edit the key field is honestly
     * optional: the page never receives the stored key, so blank means "keep it",
     * which the field says in its own hint.
     *
     * The key input is a password field and is never pre-filled.
     */
    function PoolForm({ mode, pool, busy, error, onSubmit, onCancel, restoreTo, t }) {
      const editing = mode === 'edit'
      const keepKey = editing && (pool?.hasKey ?? false)
      const [baseUrl, setBaseUrl] = React.useState(editing ? (pool?.baseUrl ?? '') : '')
      const [key, setKey] = React.useState('')
      const [localError, setLocalError] = React.useState(undefined)
      const formId = `${NS}-pool-form`
      const shown = error ?? localError
      // An edit that keeps the key changes the origin only; without either change
      // there is nothing to save.
      const changed = baseUrl !== (pool?.baseUrl ?? '') || key.length > 0
      const submit = event => {
        event.preventDefault()
        if (baseUrl.trim().length === 0) {
          setLocalError({ code: 'pool-url-required', field: 'baseUrl' })
          return
        }
        // A key is only optional when one is already stored and left untouched.
        if (!keepKey && key.trim().length === 0) {
          setLocalError({ code: 'pool-key-required', field: 'key' })
          return
        }
        setLocalError(undefined)
        onSubmit({ baseUrl: baseUrl.trim(), key: key.trim() })
      }
      const field = (name, label, required, hint, inputProps) => {
        const message = shown?.field === name ? errorText(t, shown) : undefined
        const hintId = `${NS}-pool-hint-${name}`
        const errorId = `${NS}-pool-error-${name}`
        return h('div', { className: 'cbcr-field' },
          h('label', { className: 'cbcr-fieldLabel', htmlFor: `${NS}-pool-${name}` },
            label,
            required ? h('span', { className: 'cbcr-fieldRequired', 'aria-hidden': 'true' }, '*') : null,
          ),
          h('input', {
            ...inputProps,
            id: `${NS}-pool-${name}`,
            className: 'cbcr-input',
            disabled: busy,
            required,
            'aria-invalid': message === undefined ? undefined : 'true',
            'aria-describedby': message === undefined ? hintId : errorId,
          }),
          message === undefined
            ? h('p', { className: 'cbcr-hint', id: hintId }, hint)
            : h('p', { className: 'cbcr-fieldError', id: errorId }, message),
        )
      }
      return h(Modal, {
        title: t(editing ? 'poolEditExistingTitle' : 'poolEditTitle'),
        description: t('poolEditDescription'),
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
        h('form', { id: formId, className: 'cbcr-form', onSubmit: submit, noValidate: true },
          field('baseUrl', t('poolAddress'), true, t('poolAddressHint'), {
            type: 'url',
            autoComplete: 'url',
            spellCheck: false,
            'data-modal-autofocus': true,
            placeholder: 'https://relay.example.com',
            value: baseUrl,
            onChange: event => { setBaseUrl(event.target.value); setLocalError(undefined) },
          }),
          field('key', t('poolKey'), !keepKey, keepKey ? t('poolKeyKeep') : t('poolKeyHint'), {
            type: 'password',
            autoComplete: 'off',
            spellCheck: false,
            value: key,
            onChange: event => { setKey(event.target.value); setLocalError(undefined) },
          }),
        ),
        shown === undefined || shown.field !== undefined
          ? null
          : h('p', { className: 'cbcr-formError', role: 'alert' }, errorText(t, shown)),
      )
    }

    /**
     * Confirmation before forgetting the system key.
     */
    function PoolForgetDialog({ busy, error, onConfirm, onClose, restoreTo, t }) {
      return h(Modal, {
        title: t('poolForgetTitle'),
        description: t('poolForgetDescription'),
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
          }, t(busy ? 'saving' : 'poolForget')),
        ],
      }, error === undefined ? undefined : h('p', { className: 'cbcr-formError', role: 'alert' }, errorText(t, error)))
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
