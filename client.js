window.__ModuleLoader__.load({
  id: 'dsh-opencode-go-switcher',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'opencode-go-switcher';
    const SETTINGS_NS = 'llm-pi-ai';
    const PROVIDER_ID = 'opencode-go';
    const ACTIVE_REF_PATH = ['providers', PROVIDER_ID, 'apiKeyEnv'];
    const KEY_REFS = [
      'OPENCODE_GO_API_KEY',
      'OPENCODE_GO_API_KEY_2',
      'OPENCODE_GO_API_KEY_3',
      'OPENCODE_GO_API_KEY_4',
      'OPENCODE_GO_API_KEY_5',
      'OPENCODE_GO_API_KEY_6',
    ];
    const BASE_REFS = KEY_REFS.slice(0, 3);
    const WINDOWS = ['rolling', 'weekly', 'monthly'];
    const USAGE_ROUTE = '/opencode-go-usage';
    const KEY_SET_ROUTE = '/opencode-go-key';
    const KEY_DELETE_ROUTE = '/opencode-go-key-delete';
    const KEY_VALUE_ROUTE = '/opencode-go-key-value';
    const MASKED_KEY_VALUE = '••••••••••••';
    const POLL_INTERVAL_MS = 60_000;
    const LABEL_STORAGE_KEY = 'opencode-go-switcher:labels';
    const MAX_LABEL_LENGTH = 32;

    const MESSAGES = {
      en: {
        button: 'OpenCode Go',
        triggerAria: 'OpenCode Go key menu',
        triggerTooltip: 'OpenCode Go key switching and remaining usage',
        title: 'OpenCode Go keys',
        subtitle: 'Switch the active key and check remaining usage',
        activeRef: 'Active: {ref}',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loading: 'Loading quotas…',
        updated: 'Updated {time}',
        notUpdated: 'Not updated yet',
        remaining: '{value}% left',
        ringAria: 'Remaining {remaining}%, used {used}%',
        unavailable: 'Unavailable',
        resets: 'Resets {time}',
        resetUnknown: 'Reset time unavailable',
        notConfigured: 'Not configured',
        active: 'Active',
        switch: 'Use this key',
        switchAria: 'Use {ref}',
        switching: 'Switching…',
        close: 'Close',
        rolling: '5-hour rolling',
        weekly: 'Weekly',
        monthly: 'Monthly',
        invalidKey: 'Invalid key',
        noSubscription: 'No Go subscription or access denied',
        upstreamError: 'Upstream request failed',
        credentialError: 'Credential resolution failed',
        keyError: 'Usage check failed',
        loadFailed: 'Could not load quotas. Check the DSH connection and try again.',
        settingsLoading: 'Checking settings…',
        settingsReadFailed: 'Could not read DSH settings.',
        namespaceMissing: 'The llm-pi-ai settings namespace is not available.',
        providerMissing: 'The opencode-go provider or its apiKeyEnv setting is missing.',
        settingsReadOnly: 'DSH settings are read-only; key switching is disabled.',
        unknownActive: 'The active key is not in this list.',
        switchFailed: 'Could not switch the key.',
        switchRejected: 'The settings service rejected the change ({code}).',
        settingsConflict: 'Settings changed elsewhere. Refreshed; try again.',
        switched: 'Active key updated.',
        addKey: 'Add key',
        addKeyLabel: 'New API key(s)',
        addKeyPlaceholder: 'Paste one or more API keys (one per line)',
        addKeySubmit: 'Add',
        addKeyCancel: 'Cancel',
        addingKey: 'Adding…',
        addedKey: 'Key added to {ref}.',
        addedKeys: 'Keys added: {refs}.',
        allSlotsFilled: 'All six key slots are configured.',
        addEmpty: 'Enter an API key.',
        addNoSlot: 'All six key slots are configured.',
        addUnavailable: 'Could not check the key slots.',
        addRejected: 'The credentials service rejected the key.',
        addFailed: 'Could not add the key.',
        addTooMany: 'At most six keys can be added at once.',
        addNotEnoughSlots: 'Not enough free key slots for all entered keys.',
        menu: 'More actions',
        menuAria: 'More actions for {ref}',
        collapse: 'Collapse',
        expand: 'Expand',
        collapseAria: 'Collapse key list',
        expandAria: 'Expand key list',
        noKeysHint: 'No keys configured yet. Use "Add key" below to paste one or more keys.',
        providerHint: 'Could not configure it automatically. Add an opencode-go provider in Settings → Models, or add this to the profile cordis.patch.yml:',
        rename: 'Rename',
        renameAria: 'Rename {ref}',
        renameLabel: 'Display name for {ref}',
        renamePlaceholder: 'Friendlier name (optional)',
        renameSave: 'Save',
        renameCancel: 'Cancel',
        renameReset: 'Reset name',
        renameResetAria: 'Reset display name for {ref}',
        showValue: 'Show value',
        showValueAria: 'Show value for {ref}',
        hideValue: 'Hide value',
        hideValueAria: 'Hide value for {ref}',
        copyValue: 'Copy',
        copyValueAria: 'Copy value for {ref}',
        copied: 'Copied',
        revealFailed: 'Could not read the key value.',
        copyFailed: 'Could not copy to the clipboard.',
        addSlotTaken: 'That slot was taken by another change. Try again.',
        deleteKey: 'Delete',
        deleteKeyAria: 'Delete {ref}',
        deleteConfirmPrompt: 'Delete this key?',
        deleteConfirm: 'Confirm delete',
        deleteCancel: 'Cancel',
        deletingKey: 'Deleting…',
        deletedKey: 'Key deleted from {ref}.',
        deleteFailed: 'Could not delete the key.',
        deleteActive: 'The active key cannot be deleted. Switch to another key first.',
        deleteNotConfigured: 'This key slot is not configured.',
        deleteUnavailable: 'This key slot is not writable.',
        deleteRejected: 'The credentials service rejected the deletion.',
      },
      zh: {
        button: 'OpenCode Go',
        triggerAria: 'OpenCode Go Key 菜单',
        triggerTooltip: '切换 OpenCode Go Key 并查看剩余额度',
        title: 'OpenCode Go Keys',
        subtitle: '切换当前生效的 Key，并查看各 Key 的剩余额度',
        activeRef: '当前生效：{ref}',
        refresh: '刷新',
        refreshing: '刷新中…',
        loading: '加载额度中…',
        updated: '更新于 {time}',
        notUpdated: '尚未更新',
        remaining: '剩余 {value}%',
        ringAria: '剩余 {remaining}%，已用 {used}%',
        unavailable: '不可用',
        resets: '重置时间：{time}',
        resetUnknown: '重置时间不可用',
        notConfigured: '未配置',
        active: '当前',
        switch: '切换到此 Key',
        switchAria: '使用 {ref}',
        switching: '切换中…',
        close: '关闭',
        rolling: '5 小时滚动',
        weekly: '每周',
        monthly: '每月',
        invalidKey: 'Key 无效',
        noSubscription: '无 Go 订阅或无权限',
        upstreamError: '上游请求失败',
        credentialError: '凭据解析失败',
        keyError: '额度检查失败',
        loadFailed: '加载额度失败，请检查 DSH 连接后重试。',
        settingsLoading: '正在检查设置…',
        settingsReadFailed: '无法读取 DSH 设置。',
        namespaceMissing: '设置分区 llm-pi-ai 不可用。',
        providerMissing: '缺少 opencode-go 提供方或其 apiKeyEnv 设置。',
        settingsReadOnly: 'DSH 设置只读，无法切换 Key。',
        unknownActive: '当前生效的 Key 不在本列表中。',
        switchFailed: '切换 Key 失败。',
        switchRejected: '设置服务拒绝了修改（{code}）。',
        settingsConflict: '设置在别处发生了变化，已重新读取，请重试。',
        switched: 'Key 已切换。',
        addKey: '添加 Key',
        addKeyLabel: '新的 API Key（可多个）',
        addKeyPlaceholder: '粘贴 API Key，每行一个（最多 6 个）',
        addKeySubmit: '添加',
        addKeyCancel: '取消',
        addingKey: '添加中…',
        addedKey: '已添加 Key：{ref}。',
        addedKeys: '已添加 Key：{refs}。',
        allSlotsFilled: '六个 Key 槽位均已配置。',
        addEmpty: '请输入 API Key。',
        addNoSlot: '六个 Key 槽位均已配置。',
        addUnavailable: '无法检查 Key 槽位。',
        addRejected: '凭据服务拒绝了该 Key。',
        addFailed: '添加 Key 失败。',
        addTooMany: '一次最多添加 6 个 Key。',
        addNotEnoughSlots: '空闲 Key 槽位不足，无法添加全部 Key。',
        menu: '更多操作',
        menuAria: '{ref} 的更多操作',
        collapse: '收起',
        expand: '展开',
        collapseAria: '收起 Key 列表',
        expandAria: '展开 Key 列表',
        noKeysHint: '还没有配置 Key；点击下方“添加 Key”粘贴一个或多个 Key。',
        providerHint: '未能自动补全配置。请在「设置 → 模型」中添加 opencode-go 提供方，或在 profile 的 cordis.patch.yml 中加入：',
        rename: '重命名',
        renameAria: '重命名 {ref}',
        renameLabel: '{ref} 的显示名称',
        renamePlaceholder: '便于区分的名称（可选）',
        renameSave: '保存',
        renameCancel: '取消',
        renameReset: '重置名称',
        renameResetAria: '重置 {ref} 的显示名称',
        showValue: '显示值',
        showValueAria: '显示 {ref} 的值',
        hideValue: '隐藏值',
        hideValueAria: '隐藏 {ref} 的值',
        copyValue: '复制',
        copyValueAria: '复制 {ref} 的值',
        copied: '已复制',
        revealFailed: '无法读取 Key 值。',
        copyFailed: '无法复制到剪贴板。',
        addSlotTaken: '该槽位刚被其他更改占用，请重试。',
        deleteKey: '删除',
        deleteKeyAria: '删除 {ref}',
        deleteConfirmPrompt: '确认删除该 Key？',
        deleteConfirm: '确认删除',
        deleteCancel: '取消',
        deletingKey: '删除中…',
        deletedKey: '已删除 Key：{ref}。',
        deleteFailed: '删除 Key 失败。',
        deleteActive: '当前生效的 Key 不能删除，请先切换到其他 Key。',
        deleteNotConfigured: '该 Key 槽位未配置。',
        deleteUnavailable: '该 Key 槽位不可写。',
        deleteRejected: '凭据服务拒绝了删除请求。',
      },
    };

    const STYLE = `
.ogs-root{position:relative;display:inline-flex;align-items:center;font:inherit;color:var(--ogs-fg);--ogs-bg:var(--dsw-alias-bg-layer-2,#fff);--ogs-bg-raised:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.06));--ogs-fg:var(--dsw-alias-label-primary,#111);--ogs-fg-2:var(--dsw-alias-label-secondary,#444);--ogs-fg-muted:var(--dsw-alias-label-tertiary,#777);--ogs-border:var(--dsw-alias-border-l2,rgba(127,127,127,.35));--ogs-border-soft:var(--dsw-alias-border-l1,rgba(127,127,127,.2));--ogs-accent:var(--dsw-alias-brand-primary,#4d6bfe);--ogs-success:var(--dsw-alias-state-success-primary,#2e9e6a);--ogs-danger-color:var(--dsw-alias-state-error-primary,#e05252);--ogs-warning:var(--dsw-alias-state-warning-primary,#d97706);--ogs-btn-bg:var(--ogs-bg);--ogs-btn-fg:var(--ogs-fg);--ogs-accent-bg:var(--ogs-fg);--ogs-accent-fg:var(--ogs-bg)}
.ogs-trigger{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 9px;border:1px solid var(--ogs-border);border-radius:999px;background:var(--ogs-btn-bg);color:var(--ogs-btn-fg);font:inherit;font-size:12px;line-height:1.2;cursor:pointer}
.ogs-trigger:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--ogs-btn-fg)}
.ogs-trigger-label{white-space:nowrap}
.ogs-trigger:focus-visible,.ogs-icon-btn:focus-visible,.ogs-switch:focus-visible,.ogs-link-btn:focus-visible,.ogs-add-btn:focus-visible,.ogs-text-btn:focus-visible,.ogs-input:focus-visible,.ogs-menu-toggle:focus-visible,.ogs-menu-item:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#4c8dff);outline-offset:2px}
.ogs-trigger-mark{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d6bfe);color:#fff;font-size:10px;font-weight:700;line-height:1}
.ogs-panel{position:fixed;left:12px;bottom:104px;z-index:1000;box-sizing:border-box;width:min(380px,calc(100vw - 24px));max-height:min(70vh,calc(100vh - 140px),560px);overflow:auto;padding:14px;border:1px solid var(--ogs-border);border-radius:var(--dsw-radius-lg,12px);background:var(--ogs-bg);color:var(--ogs-fg);box-shadow:0 12px 32px rgba(0,0,0,.35);font-size:12px;line-height:1.4}
.ogs-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:8px}
.ogs-head-text{min-width:0}
.ogs-head-actions{display:flex;align-items:center;gap:4px;flex:none}
.ogs-title{font-size:13px;font-weight:600;color:var(--ogs-fg)}
.ogs-sub{margin-top:2px;color:var(--ogs-fg-muted);font-size:11px;word-break:break-all}
.ogs-icon-btn,.ogs-link-btn,.ogs-text-btn{font:inherit;color:var(--ogs-btn-fg);background:var(--ogs-btn-bg);border:1px solid var(--ogs-border);border-radius:var(--dsw-radius-sm,6px);cursor:pointer}
.ogs-icon-btn{flex:none;width:26px;height:26px;font-size:14px}
.ogs-link-btn,.ogs-text-btn{min-height:26px;padding:2px 7px;font-size:11px}
.ogs-icon-btn:hover:not(:disabled),.ogs-link-btn:hover:not(:disabled),.ogs-text-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--ogs-btn-fg)}
.ogs-text-btn:disabled,.ogs-add-btn:disabled,.ogs-switch:disabled,.ogs-menu-item:disabled{opacity:.5;cursor:default}
.ogs-icon-btn:disabled{opacity:.5;cursor:default}
.ogs-summary{margin:0 0 8px;padding:10px;border:1px solid var(--ogs-border-soft);border-radius:var(--dsw-radius-md,8px);background:var(--ogs-bg-raised)}
.ogs-summary-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ogs-summary-ref{min-width:0;overflow-wrap:anywhere;color:var(--ogs-fg);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:11px}
.ogs-summary-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}
.ogs-summary-stat{display:flex;flex-direction:column;gap:1px;min-width:0}
.ogs-summary-stat-name{color:var(--ogs-fg-muted);font-size:10px}
.ogs-summary-stat-value{color:var(--ogs-fg);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.ogs-summary-empty{margin-top:6px;color:var(--ogs-fg-muted);font-size:11px}
.ogs-toast{margin:0 0 8px;padding:6px 8px;border:1px solid var(--ogs-border-soft);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-bg-raised);color:var(--ogs-success);font-size:11px}
.ogs-messages{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}
.ogs-note{color:var(--ogs-fg-muted);font-size:11px}
.ogs-empty{margin:0 0 8px;color:var(--ogs-fg-muted);font-size:11px}
.ogs-config{margin:4px 0 0;padding:6px 8px;border:1px solid var(--ogs-border-soft);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-bg-raised);color:var(--ogs-fg-2);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:10px;line-height:1.5;white-space:pre-wrap;user-select:text}
.ogs-list{display:block;overflow-y:auto;max-height:70vh;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none;transition:height .22s cubic-bezier(.22,.8,.3,1)}
.ogs-list::-webkit-scrollbar{display:none}
.ogs-page{display:flex;flex-direction:column;gap:6px;padding-bottom:6px;scroll-snap-align:start;scroll-snap-stop:always}
.ogs-row{position:relative;padding:10px;border:1px solid var(--ogs-border-soft);border-radius:var(--dsw-radius-md,8px);background:var(--ogs-bg-raised)}
.ogs-row.ogs-row-active{border-color:var(--ogs-accent)}
.ogs-row-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding-right:30px}
.ogs-row-title{display:flex;align-items:flex-start;gap:7px;min-width:0}
.ogs-row-text{display:flex;flex-direction:column;min-width:0;gap:1px}
.ogs-dot{flex:none;width:7px;height:7px;margin-top:5px;border-radius:50%;background:var(--ogs-border)}
.ogs-dot-ok{background:var(--ogs-success)}
.ogs-dot-active{background:var(--ogs-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--ogs-accent) 18%,transparent)}
.ogs-dot-error{background:var(--ogs-danger-color)}
.ogs-badge{display:inline-flex;align-items:center;flex:none;min-height:22px;padding:0 8px;border:1px solid var(--ogs-border);border-radius:999px;background:var(--ogs-bg);color:var(--ogs-fg-2);font-size:11px;white-space:nowrap}
.ogs-badge-active{border-color:var(--ogs-accent);color:var(--ogs-accent)}
.ogs-menu{margin:0}
.ogs-menu-toggle{position:absolute;top:10px;right:10px;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border:1px solid var(--ogs-border);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-btn-bg);color:var(--ogs-btn-fg);cursor:pointer;list-style:none;font-size:14px;line-height:1}
.ogs-menu-toggle::-webkit-details-marker{display:none}
.ogs-menu-toggle::marker{content:''}
.ogs-menu-toggle:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.ogs-menu-items{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-top:6px;padding:6px;border:1px solid var(--ogs-border-soft);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-bg)}
.ogs-menu-item{min-height:24px;padding:2px 7px;border:1px solid var(--ogs-border);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-btn-bg);color:var(--ogs-btn-fg);font:inherit;font-size:11px;cursor:pointer}
.ogs-menu-item:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.ogs-key-block{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:6px}
.ogs-key-value{min-width:0;max-width:100%;overflow-wrap:anywhere;word-break:break-all;padding:2px 6px;border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-bg);color:var(--ogs-fg-2);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:11px}
.ogs-label{min-width:0;overflow-wrap:anywhere;color:var(--ogs-fg);font-size:12px;font-weight:600}
.ogs-row-actions{display:flex;align-items:center;gap:4px;flex:none;flex-wrap:wrap;justify-content:flex-end}
.ogs-ref{min-width:0;overflow-wrap:anywhere;color:var(--ogs-fg);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:11px}
.ogs-ref.ogs-ref-secondary{color:var(--ogs-fg-muted);font-size:10px}
.ogs-rename-form,.ogs-add-form{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.ogs-confirm{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:6px}
.ogs-add{margin-top:10px;padding-top:8px;border-top:1px solid var(--ogs-border-soft)}
.ogs-input{box-sizing:border-box;width:100%;min-height:26px;padding:3px 6px;border:1px solid var(--ogs-border);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-bg);color:var(--ogs-fg);font:inherit;font-size:12px}
.ogs-secret{-webkit-text-security:disc;resize:vertical;min-height:44px;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace)}
.ogs-form-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.ogs-add-btn{flex:none;min-height:26px;padding:0 9px;border:1px solid var(--ogs-border);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-btn-bg);color:var(--ogs-btn-fg);font:inherit;font-size:11px;cursor:pointer}
.ogs-add-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--ogs-btn-fg)}
.ogs-switch{flex:none;min-height:26px;padding:0 9px;border:1px solid var(--ogs-border);border-radius:var(--dsw-radius-sm,6px);background:var(--ogs-btn-bg);color:var(--ogs-btn-fg);font:inherit;font-size:11px;cursor:pointer}
.ogs-switch:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--ogs-btn-fg)}
.ogs-switch:disabled{opacity:.55;cursor:default}
.ogs-switch.ogs-switch-active{border-color:var(--ogs-accent);background:var(--ogs-btn-bg);color:var(--ogs-btn-fg);opacity:1}
.ogs-add-btn.ogs-danger,.ogs-text-btn.ogs-danger,.ogs-switch.ogs-danger,.ogs-menu-item.ogs-danger{background:var(--ogs-accent-bg);border-color:var(--ogs-accent-bg);color:var(--ogs-accent-fg)}
.ogs-add-btn.ogs-danger:hover:not(:disabled),.ogs-text-btn.ogs-danger:hover:not(:disabled),.ogs-switch.ogs-danger:hover:not(:disabled),.ogs-menu-item.ogs-danger:hover:not(:disabled){background:var(--dsw-alias-label-secondary,var(--ogs-accent-bg));color:var(--ogs-accent-fg)}
.ogs-quotas{display:flex;flex-direction:column;gap:3px;margin-top:6px}
.ogs-quota{display:flex;align-items:center;flex-wrap:wrap;gap:2px 8px}
.ogs-quota-name{color:var(--ogs-fg-muted);font-size:11px}
.ogs-quota-meter{display:inline-flex;align-items:center;gap:5px;margin-left:auto}
.ogs-ring{flex:none;width:18px;height:18px}
.ogs-ring circle{fill:none;stroke-width:6}
.ogs-ring-track{stroke:var(--ogs-border-soft)}
.ogs-ring-used{stroke:var(--ogs-danger-color)}
.ogs-ring-free{stroke:var(--ogs-success)}
.ogs-quota-value{color:var(--ogs-fg);font-variant-numeric:tabular-nums;font-weight:600}
.ogs-quota-reset{color:var(--ogs-fg-muted);font-size:10px}
.ogs-muted,.ogs-updated{color:var(--ogs-fg-muted);font-size:11px}
.ogs-error{color:var(--ogs-danger-color);font-size:11px}
.ogs-success{color:var(--ogs-success);font-size:11px}
.ogs-muted{margin-top:6px}
.ogs-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid var(--ogs-border-soft)}
.ogs-link-btn{padding:2px 7px;font-size:11px}
.ogs-skeleton{display:flex;flex-direction:column;gap:5px;margin-top:6px}
.ogs-skeleton span{display:block;height:8px;border-radius:4px;background:var(--ogs-border-soft);opacity:.6}
.ogs-skeleton span:nth-child(2){width:72%}
.ogs-skeleton span:nth-child(3){width:86%}
.ogs-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media (max-width:600px){
  .ogs-panel{left:0!important;right:0;bottom:0!important;width:100%!important;max-height:80vh;border-radius:14px 14px 0 0;border-left:0;border-right:0;border-bottom:0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px))}
  .ogs-trigger{min-height:34px;padding:0 11px}
  .ogs-switch,.ogs-add-btn,.ogs-icon-btn,.ogs-link-btn,.ogs-text-btn,.ogs-menu-item{min-height:36px}
  .ogs-menu-toggle{width:30px;height:30px}
}
`;

    function isRecord(value) {
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    function finiteNumber(value, fallback) {
      return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
    }

    /**
     * Trim, collapse whitespace/control characters and cap a non-secret display
     * label. C0/C1 controls, DEL, bidi/isolate/zero-width format characters and
     * the BOM are stripped so nothing invisible can ride along into storage or
     * the rendered UI. Returns null when nothing meaningful remains.
     */
    function normalizeLabel(value) {
      if (typeof value !== 'string') return null;
      const cleaned = value
        .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060\u2066-\u206f\ufeff]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length === 0) return null;
      return cleaned.slice(0, MAX_LABEL_LENGTH).trim();
    }

    function sanitizeStoredLabels(raw) {
      if (!isRecord(raw)) return {};
      const labels = {};
      for (const ref of KEY_REFS) {
        const label = normalizeLabel(raw[ref]);
        if (label !== null) labels[ref] = label;
      }
      return labels;
    }

    function readStoredLabels(raw) {
      if (typeof raw !== 'string' || raw.length === 0) return {};
      try {
        return sanitizeStoredLabels(JSON.parse(raw));
      } catch {
        return {};
      }
    }

    function defaultLabelStorage() {
      try {
        return typeof globalThis !== 'undefined' && globalThis.localStorage
          ? globalThis.localStorage
          : null;
      } catch {
        return null;
      }
    }

    /**
     * Non-secret label persistence: namespaced localStorage when available,
     * otherwise (or after any storage failure) an in-memory fallback.
     */
    function createLabelStore(storage = defaultLabelStorage()) {
      const usable = isRecord(storage)
        && typeof storage.getItem === 'function'
        && typeof storage.setItem === 'function';
      let memory = {};
      let storageBroken = false;

      return {
        load() {
          if (!usable || storageBroken) return { ...memory };
          try {
            memory = readStoredLabels(storage.getItem(LABEL_STORAGE_KEY));
          } catch {
            storageBroken = true;
          }
          return { ...memory };
        },
        save(labels) {
          memory = sanitizeStoredLabels(labels);
          if (!usable || storageBroken) return;
          try {
            storage.setItem(LABEL_STORAGE_KEY, JSON.stringify(memory));
          } catch {
            storageBroken = true;
          }
        },
      };
    }

    function loadInitialLabels(labelStore) {
      try {
        return sanitizeStoredLabels(labelStore.load());
      } catch {
        return {};
      }
    }

    /** Read a key input synchronously and clear it before any async work. */
    function readAndClearInput(input) {
      if (!isRecord(input) || typeof input.value !== 'string') return '';
      const value = input.value;
      try {
        input.value = '';
      } catch {
        // The value was captured; clearing is best effort.
      }
      return value;
    }

    function clearInput(input) {
      if (!isRecord(input)) return;
      try {
        input.value = '';
      } catch {
        // Best-effort cleanup of a transient secret field.
      }
    }

    /**
     * Keep only configured/writable flags from a credentials.describe envelope.
     * A missing or malformed entry is treated as unavailable, never as free.
     */
    function parseCredentialDescribe(response) {
      if (!isRecord(response) || response.ok !== true || !isRecord(response.value)) return null;
      const slots = {};
      for (const ref of KEY_REFS) {
        const info = response.value[ref];
        slots[ref] = isRecord(info)
          ? {
            configured: typeof info.configured === 'boolean' ? info.configured : null,
            writable: info.writable === true,
            source: typeof info.source === 'string' ? info.source : undefined,
          }
          : null;
      }
      return slots;
    }

    /** Map a failed credentials write to a fixed, non-sensitive message key. */
    function mapAddError(response) {
      const code = isRecord(response)
        && isRecord(response.error)
        && typeof response.error.code === 'string'
        ? response.error.code
        : '';
      if (code === 'slot_taken' || code === 'slot_unavailable') return 'addSlotTaken';
      if (code.includes('unavailable') || code === 'gateway/internal' || code === 'gateway/bad-request') {
        return 'addUnavailable';
      }
      return code.length > 0 ? 'addRejected' : 'addFailed';
    }

    /** Map a failed credentials deletion to a fixed, non-sensitive message key. */
    function mapDeleteError(response) {
      const code = isRecord(response)
        && isRecord(response.error)
        && typeof response.error.code === 'string'
        ? response.error.code
        : '';
      if (code === 'active_key') return 'deleteActive';
      if (code === 'not_configured') return 'deleteNotConfigured';
      if (code === 'slot_unavailable') return 'deleteUnavailable';
      if (code === 'credential_rejected') return 'deleteRejected';
      return 'deleteFailed';
    }

    /** Split an add-key input into one or more trimmed, non-empty key values. */
    function parseKeyValues(rawValue) {
      if (typeof rawValue !== 'string') return [];
      return rawValue
        .split(/[\s,]+/)
        .map((value) => value.trim())
        .filter((value) => value.length > 0);
    }

    function allSlotsConfigured(state) {
      if (!isRecord(state) || !isRecord(state.refs)) return false;
      return KEY_REFS.every((ref) => isRecord(state.refs[ref]) && state.refs[ref].configured !== false);
    }

    function rowVisible(ref, state) {
      if (BASE_REFS.includes(ref)) return true;
      const entry = isRecord(state) && isRecord(state.refs) ? state.refs[ref] : null;
      if (isRecord(entry) && entry.configured !== false) return true;
      return isRecord(state)
        && isRecord(state.settings)
        && state.settings.status === 'ready'
        && state.settings.activeRef === ref;
    }

    function interpolate(template, params) {
      if (!params) return template;
      return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
        const value = params[key];
        return value === undefined || value === null ? match : String(value);
      });
    }

    function translate(key, params, language) {
      const messages = MESSAGES[language] || MESSAGES.en;
      const template = messages[key] ?? MESSAGES.en[key] ?? key;
      return interpolate(template, params);
    }

    function detectLanguage() {
      const htmlLang = typeof document !== 'undefined' && document.documentElement
        ? String(document.documentElement.lang || '')
        : '';
      if (htmlLang) return htmlLang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
      const navLang = typeof navigator !== 'undefined' && navigator.language ? String(navigator.language) : '';
      return navLang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }

    function resolveT(t) {
      if (typeof t === 'function') return t;
      const language = detectLanguage();
      return (key, params) => translate(key, params, language);
    }

    function remainingPercent(usedPercent) {
      if (typeof usedPercent !== 'number' || !Number.isFinite(usedPercent)) return null;
      const used = Math.min(100, Math.max(0, usedPercent));
      return Math.round((100 - used) * 100) / 100;
    }

    function formatPercentNumber(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return null;
      const rounded = Math.round(value * 10) / 10;
      return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    }

    function formatResetTime(resetsAt) {
      if (typeof resetsAt !== 'string' || resetsAt.length === 0) return null;
      const date = new Date(resetsAt);
      if (Number.isNaN(date.getTime())) return null;
      try {
        return new Intl.DateTimeFormat(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(date);
      } catch {
        return date.toLocaleString();
      }
    }

    function formatUpdatedTime(timestamp) {
      if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return null;
      try {
        return new Date(timestamp).toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
      } catch {
        return new Date(timestamp).toLocaleString();
      }
    }

    function computePanelPlacement(triggerRect, viewport, preferredWidth = 360, panelHeight = null) {
      if (!isRecord(triggerRect) || !isRecord(viewport)) return null;
      const viewportWidth = finiteNumber(viewport.width, 0);
      const viewportHeight = finiteNumber(viewport.height, 0);
      const width = Math.min(preferredWidth, Math.max(160, viewportWidth - 24));
      const maxLeft = Math.max(12, viewportWidth - width - 12);
      // With a measured panel height the top edge is clamped inside the
      // viewport too; before the first measurement the CSS max-height keeps
      // the panel on screen.
      const usableHeight = finiteNumber(panelHeight, 0) > 0 ? panelHeight : 0;
      const maxBottom = Math.max(12, viewportHeight - 12 - usableHeight);
      const triggerLeft = finiteNumber(triggerRect.left, 12);
      const triggerTop = finiteNumber(triggerRect.top, viewportHeight);
      const triggerWidth = finiteNumber(triggerRect.width, 0);
      const triggerHeight = finiteNumber(triggerRect.height, 0);
      const triggerRight = finiteNumber(triggerRect.right, triggerLeft + triggerWidth);

      // A zero-size rect means layout is not available yet: fall back to the
      // CSS anchor instead of collapsing the panel against the viewport edge.
      if (triggerWidth <= 0 && triggerHeight <= 0) {
        return {
          left: 12,
          bottom: Math.round(Math.min(104, maxBottom)),
          width: Math.round(width),
        };
      }

      // Anchor the panel's right edge to the trigger's right edge so it opens
      // toward the upper-left (top-left) instead of the upper-right.
      const left = Math.min(Math.max(triggerRight - width, 12), maxLeft);
      const bottom = Math.min(Math.max(viewportHeight - triggerTop + 8, 12), maxBottom);
      return {
        left: Math.round(left),
        bottom: Math.round(bottom),
        width: Math.round(width),
      };
    }

    function mapHostError(raw) {
      const code = isRecord(raw) && typeof raw.errorCode === 'string' ? raw.errorCode : null;
      switch (code) {
        case 'invalid_key':
          return 'invalidKey';
        case 'access_denied':
          return 'noSubscription';
        case 'upstream_error':
        case 'upstream_http':
          return 'upstreamError';
        case 'credential_error':
          return 'credentialError';
        default:
          return 'keyError';
      }
    }

    function normalizeBucket(raw) {
      if (!isRecord(raw)) return { status: null, percent: null, resetsAt: null };
      return {
        status: typeof raw.status === 'string' ? raw.status : null,
        percent: typeof raw.percent === 'number' && Number.isFinite(raw.percent) ? raw.percent : null,
        resetsAt: typeof raw.resetsAt === 'string' ? raw.resetsAt : null,
      };
    }

    function normalizeUsage(raw) {
      if (!isRecord(raw) || !WINDOWS.some((name) => isRecord(raw[name]))) return null;
      const usage = {};
      for (const name of WINDOWS) usage[name] = normalizeBucket(raw[name]);
      return usage;
    }

    function normalizeEntry(raw) {
      if (!isRecord(raw)) {
        return { configured: true, ok: false, errorKey: 'upstreamError', usage: null, fetchedAt: null };
      }
      const fetchedAt = typeof raw.fetchedAt === 'string' ? raw.fetchedAt : null;
      if (raw.configured === false) {
        return { configured: false, ok: false, errorKey: null, usage: null, fetchedAt: null };
      }
      if (raw.configured !== true) {
        return { configured: true, ok: false, errorKey: 'upstreamError', usage: null, fetchedAt };
      }
      if (raw.ok === true) {
        const usage = normalizeUsage(raw.usage);
        if (!usage) {
          return { configured: true, ok: false, errorKey: 'upstreamError', usage: null, fetchedAt };
        }
        return { configured: true, ok: true, errorKey: null, usage, fetchedAt };
      }
      return {
        configured: true,
        ok: false,
        errorKey: mapHostError(raw),
        usage: null,
        fetchedAt,
      };
    }

    function normalizeRefs(raw) {
      const refs = {};
      for (const ref of KEY_REFS) refs[ref] = normalizeEntry(raw[ref]);
      return refs;
    }

    function readNamespace(describeView, namespaceId) {
      if (!isRecord(describeView) || !Array.isArray(describeView.namespaces)) return null;
      const found = describeView.namespaces.find(
        (entry) => isRecord(entry) && entry.ns === namespaceId,
      );
      return found || null;
    }

    function providerOf(namespace) {
      if (!isRecord(namespace) || !isRecord(namespace.value)) return null;
      const providers = namespace.value.providers;
      if (!isRecord(providers)) return null;
      const provider = providers[PROVIDER_ID];
      return isRecord(provider) ? provider : null;
    }

    function activeRefOf(namespace) {
      const provider = providerOf(namespace);
      return provider && typeof provider.apiKeyEnv === 'string' && provider.apiKeyEnv.length > 0
        ? provider.apiKeyEnv
        : null;
    }

    function inspectProviderSettings(response) {
      if (!isRecord(response) || response.ok !== true || !isRecord(response.value)) {
        return { ok: false, errorKey: 'settingsReadFailed' };
      }
      const namespace = readNamespace(response.value, SETTINGS_NS);
      if (!namespace) return { ok: false, errorKey: 'namespaceMissing' };
      return {
        ok: true,
        writable: response.value.writable === true,
        revision: namespace.revision,
        provider: providerOf(namespace),
        activeRef: activeRefOf(namespace),
      };
    }

    function parseDescribe(response) {
      const info = inspectProviderSettings(response);
      if (!info.ok) return { ok: false, errorKey: info.errorKey };
      if (!info.provider || info.activeRef === null) {
        return { ok: false, errorKey: 'providerMissing' };
      }
      return {
        ok: true,
        writable: info.writable,
        activeRef: info.activeRef,
        revision: info.revision,
      };
    }

    function defaultVisibility() {
      const doc = typeof document !== 'undefined' ? document : null;
      return {
        isVisible: () => (doc ? doc.visibilityState !== 'hidden' : true),
        subscribe: (listener) => {
          if (!doc || typeof doc.addEventListener !== 'function') return () => {};
          doc.addEventListener('visibilitychange', listener);
          return () => doc.removeEventListener('visibilitychange', listener);
        },
      };
    }

    function createInitialState() {
      return {
        open: false,
        collapsed: true,
        loading: false,
        refreshing: false,
        errorKey: null,
        refs: null,
        lastUpdatedAt: null,
        settings: {
          status: 'idle',
          writable: false,
          activeRef: null,
          errorKey: null,
        },
        switchingRef: null,
        switchError: null,
        notice: null,
        labels: {},
        addOpen: false,
        adding: false,
        addError: null,
        addedRef: null,
        addedRefs: [],
        confirmDeleteRef: null,
        deletingRef: null,
        deleteError: null,
        deletedRef: null,
        renamingRef: null,
        revealed: null,
        revealingRef: null,
        revealError: null,
      };
    }

    function createController(options = {}) {
      const fetchImpl = options.fetchImpl
        || ((url, init) => globalThis.fetch(url, init));
      const settings = options.settings;
      if (!settings || typeof settings.describe !== 'function' || typeof settings.mutate !== 'function') {
        throw new TypeError('createController requires settings.describe and settings.mutate');
      }
      const timers = options.timers || {
        setInterval: globalThis.setInterval.bind(globalThis),
        clearInterval: globalThis.clearInterval.bind(globalThis),
      };
      const visibility = options.visibility || defaultVisibility();
      const now = typeof options.clock === 'function' ? options.clock : () => Date.now();
      const credentials = options.credentials;
      const keyApi = isRecord(options.keyApi)
        && typeof options.keyApi.set === 'function'
        && typeof options.keyApi.resolve === 'function'
        ? options.keyApi
        : null;
      const copyText = typeof options.copyText === 'function'
        ? options.copyText
        : (value) => {
          const clipboard = globalThis.navigator && globalThis.navigator.clipboard;
          if (!clipboard || typeof clipboard.writeText !== 'function') {
            return Promise.reject(new Error('clipboard unavailable'));
          }
          return clipboard.writeText(value);
        };
      const labelStore = options.labels
        && typeof options.labels.load === 'function'
        && typeof options.labels.save === 'function'
        ? options.labels
        : createLabelStore();

      let state = { ...createInitialState(), labels: loadInitialLabels(labelStore) };
      let disposed = false;
      const listeners = new Set();
      let inFlight = null;
      let queuedForce = false;
      let intervalId = null;
      let visibilityUnsubscribe = null;
      let activeAbort = null;
      let settingsSequence = 0;
      let providerSetupInFlight = null;
      let loadGeneration = 0;
      const startCollapsed = options.startCollapsed !== false;

      function emit() {
        for (const listener of [...listeners]) listener();
      }

      function patch(changes) {
        state = { ...state, ...changes };
        emit();
      }

      function patchSettings(changes) {
        state = { ...state, settings: { ...state.settings, ...changes } };
        emit();
      }

      function getSnapshot() {
        return state;
      }

      function subscribe(listener) {
        if (typeof listener !== 'function') return () => {};
        listeners.add(listener);
        return () => listeners.delete(listener);
      }

      function startPolling() {
        if (intervalId !== null || disposed || !state.open || !visibility.isVisible()) return;
        intervalId = timers.setInterval(() => {
          if (disposed || !state.open || !visibility.isVisible()) return;
          void loadQuotas({ quiet: true });
          if (state.settings.status !== 'ready') void syncSettings(true);
        }, POLL_INTERVAL_MS);
      }

      function stopPolling() {
        if (intervalId === null) return;
        timers.clearInterval(intervalId);
        intervalId = null;
      }

      function handleVisibility() {
        if (disposed || !state.open) return;
        if (visibility.isVisible()) {
          startPolling();
          void loadQuotas({ quiet: true });
          void syncSettings(true);
        } else {
          stopPolling();
        }
      }

      function attachVisibility() {
        if (visibilityUnsubscribe !== null) return;
        const unsubscribe = typeof visibility.subscribe === 'function'
          ? visibility.subscribe(handleVisibility)
          : null;
        visibilityUnsubscribe = typeof unsubscribe === 'function' ? unsubscribe : () => {};
      }

      function detachVisibility() {
        if (visibilityUnsubscribe !== null) {
          const unsubscribe = visibilityUnsubscribe;
          visibilityUnsubscribe = null;
          unsubscribe();
        }
      }

      async function preferredSetupRef() {
        try {
          if (credentials && typeof credentials.describe === 'function') {
            const described = await credentials.describe(KEY_REFS);
            const slots = parseCredentialDescribe(described);
            if (slots !== null) {
              const configured = KEY_REFS.find(
                (ref) => isRecord(slots[ref]) && slots[ref].configured === true,
              );
              if (configured !== undefined) return configured;
            }
          }
        } catch {
          // Fall back to the base reference; the provider can still be created.
        }
        return KEY_REFS[0];
      }

      /**
       * Fill only a missing opencode-go provider/apiKeyEnv. Existing provider
       * configuration is never replaced, and the default model is untouched.
       */
      async function setupProviderIfMissing(response) {
        if (providerSetupInFlight !== null) return providerSetupInFlight;
        const info = inspectProviderSettings(response);
        if (!info.ok || !info.writable) return { ok: false };
        if (info.provider && info.activeRef !== null) {
          return { ok: true, activeRef: info.activeRef, alreadyConfigured: true };
        }
        const run = (async () => {
          const targetRef = await preferredSetupRef();
          if (disposed) return { ok: false };
          let mutated = null;
          try {
            mutated = await settings.mutate(
              SETTINGS_NS,
              [{ op: 'set', path: ACTIVE_REF_PATH, value: targetRef }],
              info.revision,
            );
          } catch {
            mutated = null;
          }
          if (disposed) return { ok: false };
          const active = isRecord(mutated) && mutated.ok === true ? activeRefOf(mutated.value) : null;
          if (active === null) return { ok: false };
          return { ok: true, activeRef: active, alreadyConfigured: false };
        })();
        providerSetupInFlight = run;
        try {
          return await run;
        } finally {
          if (providerSetupInFlight === run) providerSetupInFlight = null;
        }
      }

      async function ensureProvider() {
        if (disposed) return { ok: false };
        if (providerSetupInFlight !== null) return providerSetupInFlight;
        let response = null;
        try {
          response = await settings.describe();
        } catch {
          response = null;
        }
        if (disposed) return { ok: false };
        const info = inspectProviderSettings(response);
        if (!info.ok) return { ok: false };
        if (info.provider && info.activeRef !== null) {
          return { ok: true, activeRef: info.activeRef, alreadyConfigured: true };
        }
        const setup = await setupProviderIfMissing(response);
        if (disposed || !setup.ok) return setup;
        settingsSequence += 1;
        patchSettings({
          status: 'ready',
          writable: true,
          activeRef: setup.activeRef,
          errorKey: null,
        });
        return setup;
      }

      async function syncSettings(quiet = false) {
        if (disposed) return;
        const sequence = ++settingsSequence;
        if (state.settings.status !== 'ready' || !quiet) {
          patchSettings({ status: 'loading', errorKey: null });
        }
        let response = null;
        try {
          response = await settings.describe();
        } catch {
          response = null;
        }
        if (disposed || sequence !== settingsSequence) return;
        const parsed = parseDescribe(response);
        if (!parsed.ok) {
          if (parsed.errorKey === 'providerMissing') {
            const setup = await setupProviderIfMissing(response);
            if (disposed || sequence !== settingsSequence) return;
            if (setup.ok) {
              settingsSequence += 1;
              patchSettings({
                status: 'ready',
                writable: true,
                activeRef: setup.activeRef,
                errorKey: null,
              });
              return;
            }
          }
          patchSettings({
            status: 'error',
            writable: false,
            activeRef: null,
            errorKey: parsed.errorKey,
          });
          return;
        }
        patchSettings({
          status: 'ready',
          writable: parsed.writable,
          activeRef: parsed.activeRef,
          errorKey: null,
        });
      }

      function abortActiveRequest() {
        loadGeneration += 1;
        if (activeAbort && typeof activeAbort.abort === 'function') {
          try {
            activeAbort.abort();
          } catch {
            // Best-effort cancellation only.
          }
        }
        activeAbort = null;
        inFlight = null;
        queuedForce = false;
      }

      function loadQuotas({ force = false, quiet = false } = {}) {
        if (disposed) return Promise.resolve();
        if (inFlight) {
          if (force) queuedForce = true;
          return inFlight;
        }
        const generation = loadGeneration;
        const hasRefs = state.refs !== null;
        const nextLoading = !hasRefs;
        const nextRefreshing = hasRefs && !quiet;
        const nextError = quiet && hasRefs ? state.errorKey : null;
        if (state.loading !== nextLoading || state.refreshing !== nextRefreshing || state.errorKey !== nextError) {
          state = {
            ...state,
            loading: nextLoading,
            refreshing: nextRefreshing,
            errorKey: nextError,
          };
          emit();
        }

        const request = (async () => {
          await Promise.resolve();
          let requestController = null;
          let aborted = false;
          try {
            if (typeof AbortController === 'function') {
              requestController = new AbortController();
              activeAbort = requestController;
            }
            const url = force ? `${USAGE_ROUTE}?refresh=1` : USAGE_ROUTE;
            const init = {
              method: 'GET',
              headers: { Accept: 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
            };
            if (requestController) init.signal = requestController.signal;
            const response = await fetchImpl(url, init);
            if (!response || response.ok !== true) throw new Error('quota request failed');
            const payload = await response.json();
            if (!isRecord(payload) || payload.ok !== true || !isRecord(payload.refs)) {
              throw new Error('invalid quota payload');
            }
            const refs = normalizeRefs(payload.refs);
            if (disposed || generation !== loadGeneration) return;
            state = { ...state, refs, lastUpdatedAt: now(), errorKey: null };
          } catch {
            if (disposed || generation !== loadGeneration) return;
            aborted = requestController !== null && requestController.signal.aborted;
            if (aborted) return;
            state = { ...state, errorKey: 'loadFailed' };
          } finally {
            if (activeAbort === requestController) activeAbort = null;
            if (disposed || generation !== loadGeneration) return;
            if (inFlight === request) inFlight = null;
            state = { ...state, loading: false, refreshing: false };
            emit();
            if (queuedForce) {
              queuedForce = false;
              void loadQuotas({ force: true, quiet: false });
            }
          }
        })();
        inFlight = request;
        return request;
      }

      function open() {
        if (disposed || state.open) return;
        patch({
          open: true,
          collapsed: startCollapsed,
          switchError: null,
          notice: null,
          addOpen: false,
          addError: null,
          addedRef: null,
          addedRefs: [],
          confirmDeleteRef: null,
          deleteError: null,
          deletedRef: null,
          renamingRef: null,
          revealed: null,
          revealingRef: null,
          revealError: null,
        });
        attachVisibility();
        if (visibility.isVisible()) startPolling();
        void syncSettings(true);
        void loadQuotas();
      }

      function close() {
        if (disposed || !state.open) return;
        stopPolling();
        detachVisibility();
        abortActiveRequest();
        patch({
          open: false,
          loading: false,
          refreshing: false,
          switchError: null,
          addOpen: false,
          addError: null,
          addedRef: null,
          addedRefs: [],
          confirmDeleteRef: null,
          deleteError: null,
          deletedRef: null,
          renamingRef: null,
          revealed: null,
          revealingRef: null,
          revealError: null,
        });
      }

      function toggle() {
        if (state.open) close();
        else open();
      }

      function toggleCollapsed() {
        if (disposed || !state.open) return;
        patch({ collapsed: !state.collapsed });
      }

      function refresh() {
        if (disposed) return Promise.resolve();
        void syncSettings(true);
        return loadQuotas({ force: true, quiet: false });
      }

      async function choose(ref) {
        if (disposed || !KEY_REFS.includes(ref) || state.switchingRef !== null) return;
        if (state.settings.status !== 'ready') {
          patch({ switchError: { key: 'switchFailed' } });
          return;
        }
        if (!state.settings.writable) {
          patch({ switchError: { key: 'settingsReadOnly' } });
          return;
        }

        settingsSequence += 1;
        patch({
          switchingRef: ref,
          switchError: null,
          notice: null,
          confirmDeleteRef: null,
          deleteError: null,
          deletedRef: null,
          revealed: null,
          revealingRef: null,
          revealError: null,
        });
        try {
          let described;
          try {
            described = await settings.describe();
          } catch {
            described = null;
          }
          if (disposed) return;
          const parsed = parseDescribe(described);
          if (!parsed.ok) {
            patchSettings({
              status: 'error',
              writable: false,
              activeRef: null,
              errorKey: parsed.errorKey,
            });
            patch({ switchError: { key: 'switchFailed' } });
            return;
          }
          patchSettings({
            status: 'ready',
            writable: parsed.writable,
            activeRef: parsed.activeRef,
            errorKey: null,
          });
          if (!parsed.writable) {
            patch({ switchError: { key: 'settingsReadOnly' } });
            return;
          }
          if (parsed.activeRef === ref) {
            patch({ switchError: null });
            return;
          }

          let response = null;
          try {
            response = await settings.mutate(
              SETTINGS_NS,
              [{ op: 'set', path: ACTIVE_REF_PATH, value: ref }],
              parsed.revision,
            );
          } catch {
            response = null;
          }
          if (disposed) return;
          if (!isRecord(response) || response.ok !== true) {
            const code = isRecord(response) && isRecord(response.error) && typeof response.error.code === 'string'
              ? response.error.code
              : null;
            if (code === 'settings/conflict') {
              patch({ switchError: { key: 'settingsConflict' } });
              await syncSettings(false);
            } else {
              patch({ switchError: { key: 'switchRejected', code: code || 'unknown' } });
            }
            return;
          }

          const active = activeRefOf(response.value);
          if (active !== null) {
            settingsSequence += 1;
            patchSettings({
              status: 'ready',
              writable: true,
              activeRef: active,
              errorKey: null,
            });
            if (active === ref) patch({ notice: 'switched', switchError: null });
            else patch({ switchError: { key: 'switchFailed' } });
            return;
          }

          await syncSettings(false);
          if (disposed) return;
          if (state.settings.activeRef === ref) patch({ notice: 'switched', switchError: null });
          else patch({ switchError: { key: 'switchFailed' } });
        } catch {
          if (!disposed) patch({ switchError: { key: 'switchFailed' } });
        } finally {
          if (!disposed) patch({ switchingRef: null });
        }
      }

      function persistLabels(labels) {
        try {
          labelStore.save(labels);
        } catch {
          // state.labels remains the in-memory fallback for this session
        }
      }

      function beginRename(ref) {
        if (disposed || !KEY_REFS.includes(ref)) return;
        patch({
          renamingRef: ref,
          addOpen: false,
          addError: null,
          confirmDeleteRef: null,
          deleteError: null,
        });
      }

      function cancelRename() {
        if (disposed) return;
        patch({ renamingRef: null });
      }

      function saveLabel(ref, value) {
        if (disposed || !KEY_REFS.includes(ref)) return false;
        const label = normalizeLabel(value);
        const labels = { ...state.labels };
        if (label === null) delete labels[ref];
        else labels[ref] = label;
        state = { ...state, labels, renamingRef: null };
        persistLabels(labels);
        emit();
        return true;
      }

      function resetLabel(ref) {
        if (disposed || !KEY_REFS.includes(ref)) return false;
        if (!Object.prototype.hasOwnProperty.call(state.labels, ref)) return false;
        const labels = { ...state.labels };
        delete labels[ref];
        state = {
          ...state,
          labels,
          renamingRef: state.renamingRef === ref ? null : state.renamingRef,
        };
        persistLabels(labels);
        emit();
        return true;
      }

      function openAdd() {
        if (disposed || !state.open) return;
        patch({
          addOpen: true,
          addError: null,
          addedRef: null,
          addedRefs: [],
          confirmDeleteRef: null,
          deleteError: null,
          deletedRef: null,
          renamingRef: null,
        });
      }

      function cancelAdd() {
        if (disposed) return;
        patch({ addOpen: false, addError: null });
      }

      function hideKey() {
        if (disposed) return;
        patch({ revealed: null, revealingRef: null, revealError: null });
      }

      /**
       * Explicit user-authorized reveal: fetch the raw value for one ref and
       * hold it only in transient state for display. It is cleared on hide,
       * close, switch, reopen, and dispose, and never persisted or logged.
       */
      async function showKey(ref) {
        if (disposed || !state.open || !KEY_REFS.includes(ref)) return;
        if (isRecord(state.revealed) && state.revealed.ref === ref) {
          hideKey();
          return;
        }
        if (state.revealingRef !== null) return;
        patch({
          revealed: null,
          revealingRef: ref,
          revealError: null,
          confirmDeleteRef: null,
          deleteError: null,
        });
        let response = null;
        if (keyApi !== null) {
          try {
            response = await keyApi.resolve(ref);
          } catch {
            response = null;
          }
        }
        if (disposed || !state.open) return;
        const value = isRecord(response)
          && response.ok === true
          && typeof response.value === 'string'
          ? response.value
          : null;
        if (value === null) {
          patch({ revealed: null, revealingRef: null, revealError: { ref, key: 'revealFailed' } });
          return;
        }
        patch({ revealed: { ref, value, copied: false }, revealingRef: null, revealError: null });
      }

      async function copyKey(ref) {
        if (disposed) return;
        const revealed = state.revealed;
        if (!isRecord(revealed) || revealed.ref !== ref || typeof revealed.value !== 'string') return;
        try {
          await copyText(revealed.value);
        } catch {
          if (!disposed) patch({ revealError: { ref, key: 'copyFailed' } });
          return;
        }
        if (!disposed && isRecord(state.revealed) && state.revealed.ref === ref) {
          const revealError = isRecord(state.revealError) && state.revealError.ref === ref
            ? null
            : state.revealError;
          patch({ revealed: { ...state.revealed, copied: true }, revealError });
        }
      }

      async function addKey(rawValue) {
        if (disposed || state.adding) return;
        const values = parseKeyValues(rawValue);
        if (values.length === 0) {
          patch({ addOpen: false, addError: 'addEmpty', addedRef: null, addedRefs: [] });
          return;
        }
        if (values.length > KEY_REFS.length) {
          patch({ addOpen: false, addError: 'addTooMany', addedRef: null, addedRefs: [] });
          return;
        }
        patch({
          adding: true,
          addError: null,
          addedRef: null,
          addedRefs: [],
          confirmDeleteRef: null,
          deleteError: null,
          deletedRef: null,
        });
        const added = [];
        try {
          let described = null;
          if (credentials && typeof credentials.describe === 'function') {
            try {
              described = await credentials.describe(KEY_REFS);
            } catch {
              described = null;
            }
          }
          if (disposed) return;
          const slots = parseCredentialDescribe(described);
          if (slots === null) {
            patch({ addOpen: false, addError: 'addUnavailable', addedRef: null, addedRefs: [] });
            return;
          }
          const freeRefs = KEY_REFS.filter((candidate) => isRecord(slots[candidate])
            && slots[candidate].configured === false
            && slots[candidate].writable === true);
          if (freeRefs.length === 0) {
            patch({ addOpen: false, addError: 'addNoSlot', addedRef: null, addedRefs: [] });
            return;
          }
          if (freeRefs.length < values.length) {
            patch({ addOpen: false, addError: 'addNotEnoughSlots', addedRef: null, addedRefs: [] });
            return;
          }

          let failure = null;
          for (let index = 0; index < values.length; index += 1) {
            const ref = freeRefs[index];
            let response = null;
            if (keyApi !== null) {
              try {
                response = await keyApi.set(ref, values[index]);
              } catch {
                response = null;
              }
            }
            if (disposed) return;
            if (!isRecord(response) || response.ok !== true) {
              failure = mapAddError(response);
              break;
            }
            added.push(ref);
          }

          // Record only refs; the raw values are never stored, persisted or
          // logged. Adding credentials must not change the active key.
          patch({
            addOpen: false,
            addError: failure,
            addedRef: added.length > 0 ? added[0] : null,
            addedRefs: added.slice(),
          });
          if (added.length > 0) await loadQuotas({ force: true, quiet: false });
        } catch {
          if (!disposed) {
            patch({
              addOpen: false,
              addError: 'addFailed',
              addedRef: added.length > 0 ? added[0] : null,
              addedRefs: added.slice(),
            });
          }
        } finally {
          values.fill('');
          if (!disposed) patch({ adding: false });
        }
      }

      function beginDelete(ref) {
        if (disposed || !state.open || !KEY_REFS.includes(ref)) return;
        if (state.settings.status === 'ready' && state.settings.activeRef === ref) {
          patch({ confirmDeleteRef: null, deleteError: { ref, key: 'deleteActive' } });
          return;
        }
        patch({
          confirmDeleteRef: ref,
          deleteError: null,
          deletedRef: null,
          renamingRef: null,
          addOpen: false,
          addError: null,
          addedRef: null,
          addedRefs: [],
          revealed: null,
          revealingRef: null,
          revealError: null,
          switchError: null,
          notice: null,
        });
      }

      function cancelDelete() {
        if (disposed) return;
        patch({ confirmDeleteRef: null, deleteError: null });
      }

      async function confirmDelete(ref) {
        if (disposed || !KEY_REFS.includes(ref) || state.deletingRef !== null) return;
        if (state.settings.status === 'ready' && state.settings.activeRef === ref) {
          patch({ confirmDeleteRef: null, deleteError: { ref, key: 'deleteActive' } });
          return;
        }
        const entry = isRecord(state.refs) ? state.refs[ref] : null;
        if (!isRecord(entry) || entry.configured === false) {
          patch({ confirmDeleteRef: null, deleteError: { ref, key: 'deleteNotConfigured' } });
          return;
        }
        patch({ deletingRef: ref, confirmDeleteRef: null, deleteError: null, deletedRef: null });
        let response = null;
        if (keyApi !== null && typeof keyApi.remove === 'function') {
          try {
            response = await keyApi.remove(ref);
          } catch {
            response = null;
          }
        }
        if (disposed) return;
        try {
          if (!isRecord(response) || response.ok !== true) {
            patch({ deleteError: { ref, key: mapDeleteError(response) } });
            return;
          }
          const labels = { ...state.labels };
          const hadLabel = Object.prototype.hasOwnProperty.call(labels, ref);
          if (hadLabel) delete labels[ref];
          const refs = isRecord(state.refs)
            ? { ...state.refs, [ref]: { configured: false } }
            : state.refs;
          patch({
            deleteError: null,
            deletedRef: ref,
            revealed: null,
            revealingRef: null,
            revealError: null,
            refs,
            ...(hadLabel ? { labels } : {}),
          });
          if (hadLabel) persistLabels(labels);
          await loadQuotas({ force: true, quiet: false });
        } catch {
          if (!disposed) patch({ deletedRef: null, deleteError: { ref, key: 'deleteFailed' } });
        } finally {
          if (!disposed) patch({ deletingRef: null });
        }
      }

      function clearStatus() {
        if (disposed) return;
        if (state.notice === null
          && state.addedRef === null
          && (!Array.isArray(state.addedRefs) || state.addedRefs.length === 0)
          && state.deletedRef === null) return;
        patch({ notice: null, addedRef: null, addedRefs: [], deletedRef: null });
      }

      function dispose() {
        if (disposed) return;
        disposed = true;
        stopPolling();
        detachVisibility();
        abortActiveRequest();
        listeners.clear();
        state = createInitialState();
      }

      return {
        open,
        close,
        toggle,
        toggleCollapsed,
        refresh,
        ensureProvider,
        choose,
        addKey,
        openAdd,
        cancelAdd,
        beginDelete,
        cancelDelete,
        confirmDelete,
        clearStatus,
        showKey,
        hideKey,
        copyKey,
        beginRename,
        cancelRename,
        saveLabel,
        resetLabel,
        dispose,
        getSnapshot,
        subscribe,
      };
    }

    function quotaText(bucket, t) {
      const remaining = remainingPercent(bucket && bucket.percent);
      if (remaining === null) return t('unavailable');
      return t('remaining', { value: formatPercentNumber(remaining) });
    }

    function resetText(bucket, t) {
      const resetsAt = formatResetTime(bucket && bucket.resetsAt);
      return resetsAt === null ? t('resetUnknown') : t('resets', { time: resetsAt });
    }

    function quotaRing(bucket, t) {
      const remaining = remainingPercent(bucket && bucket.percent);
      if (remaining === null) return null;
      const used = Math.round((100 - remaining) * 100) / 100;
      return h('svg', {
        className: 'ogs-ring',
        viewBox: '0 0 36 36',
        role: 'img',
        'aria-label': t('ringAria', {
          remaining: formatPercentNumber(remaining),
          used: formatPercentNumber(used),
        }),
      },
        h('circle', { className: 'ogs-ring-track', cx: 18, cy: 18, r: 14 }),
        h('circle', {
          className: 'ogs-ring-used',
          cx: 18,
          cy: 18,
          r: 14,
          pathLength: 100,
          strokeDasharray: `${used} ${100 - used}`,
          transform: 'rotate(-90 18 18)',
        }),
        h('circle', {
          className: 'ogs-ring-free',
          cx: 18,
          cy: 18,
          r: 14,
          pathLength: 100,
          strokeDasharray: `${remaining} ${100 - remaining}`,
          strokeDashoffset: -used,
          transform: 'rotate(-90 18 18)',
        }),
      );
    }

    function switchErrorText(error, t) {
      if (!isRecord(error)) return t('switchFailed');
      switch (error.key) {
        case 'settingsConflict':
          return t('settingsConflict');
        case 'settingsReadOnly':
          return t('settingsReadOnly');
        case 'switchRejected':
          return t('switchRejected', { code: error.code || 'unknown' });
        default:
          return t('switchFailed');
      }
    }

    function renderSummary(state, t) {
      const settings = state.settings;
      if (!isRecord(settings) || settings.status !== 'ready'
        || typeof settings.activeRef !== 'string' || settings.activeRef.length === 0) return null;
      const ref = settings.activeRef;
      const entry = isRecord(state.refs) ? state.refs[ref] : null;
      const customLabel = isRecord(state.labels) && typeof state.labels[ref] === 'string'
        ? state.labels[ref]
        : null;
      let stats;
      if (!isRecord(entry) || entry.configured === false) {
        stats = h('div', { className: 'ogs-summary-empty' }, t('unavailable'));
      } else if (!entry.ok) {
        stats = h('div', { className: 'ogs-summary-empty' }, t(entry.errorKey || 'keyError'));
      } else {
        stats = h('div', { className: 'ogs-summary-stats' }, WINDOWS.map((name) => {
          const bucket = entry.usage ? entry.usage[name] : null;
          const remaining = remainingPercent(bucket && bucket.percent);
          return h('div', { className: 'ogs-summary-stat', key: name },
            h('span', { className: 'ogs-summary-stat-name' }, t(name)),
            h('span', { className: 'ogs-summary-stat-value' },
              remaining === null ? t('unavailable') : t('remaining', { value: formatPercentNumber(remaining) })),
          );
        }));
      }
      return h('div', { className: 'ogs-summary' },
        h('div', { className: 'ogs-summary-head' },
          customLabel ? h('span', { className: 'ogs-label' }, customLabel) : null,
          h('span', { className: 'ogs-summary-ref' }, t('activeRef', { ref })),
        ),
        stats,
      );
    }

    function renderQuotaRow(ref, state, actions, t, renameRefs, restoreRename) {
      const entry = state.refs ? state.refs[ref] : null;
      const active = state.settings.status === 'ready' && state.settings.activeRef === ref;
      const switching = state.switchingRef === ref;
      const rowUnconfigured = entry !== null && entry.configured === false;
      const rowConfigured = entry !== null && entry.configured !== false;
      // A known-unconfigured slot must never be switched to: an empty ref
      // would break model calls. Rows without quota data stay switchable so
      // a failed quota load cannot block switching.
      const canSwitch = state.settings.status === 'ready'
        && state.settings.writable
        && state.switchingRef === null
        && !rowUnconfigured;
      const rowClass = active ? 'ogs-row ogs-row-active' : 'ogs-row';
      const customLabel = isRecord(state.labels) && typeof state.labels[ref] === 'string'
        ? state.labels[ref]
        : null;
      const editing = state.renamingRef === ref;
      const revealed = isRecord(state.revealed) && state.revealed.ref === ref ? state.revealed : null;
      const revealing = state.revealingRef === ref;
      const revealError = isRecord(state.revealError) && state.revealError.ref === ref
        ? state.revealError
        : null;
      const confirmingDelete = state.confirmDeleteRef === ref;
      const deleting = state.deletingRef === ref;
      const deleteError = isRecord(state.deleteError) && state.deleteError.ref === ref
        ? state.deleteError
        : null;

      let body;
      if (entry === null) {
        body = state.loading || state.refreshing
          ? h('div', { className: 'ogs-skeleton-wrap' },
              h('span', { className: 'ogs-sr-only' }, t('loading')),
              h('div', { className: 'ogs-skeleton', 'aria-hidden': 'true' },
                h('span'), h('span'), h('span')),
            )
          : h('div', { className: 'ogs-muted' }, t('unavailable'));
      } else if (entry.configured === false) {
        body = h('div', { className: 'ogs-muted' }, t('notConfigured'));
      } else if (!entry.ok) {
        body = h('div', { className: 'ogs-error' }, t(entry.errorKey || 'keyError'));
      } else {
        body = h('div', { className: 'ogs-quotas' }, WINDOWS.map((name) => {
          const bucket = entry.usage ? entry.usage[name] : null;
          return h('div', { className: 'ogs-quota', key: name },
            h('span', { className: 'ogs-quota-name' }, t(name)),
            h('span', { className: 'ogs-quota-meter' },
              quotaRing(bucket, t),
              h('span', { className: 'ogs-quota-value' }, quotaText(bucket, t)),
            ),
            h('span', { className: 'ogs-quota-reset' }, resetText(bucket, t)),
          );
        }));
      }

      const renameForm = editing
        ? h('form', {
          className: 'ogs-rename-form',
          onSubmit: (event) => {
            event.preventDefault();
            const input = event.currentTarget && event.currentTarget.elements
              ? event.currentTarget.elements.ogsLabel
              : null;
            const value = input && typeof input.value === 'string' ? input.value : '';
            if (actions.saveLabel(ref, value) === true) restoreRename(ref);
          },
        },
          h('label', { className: 'ogs-note', htmlFor: `ogs-label-${ref}` }, t('renameLabel', { ref })),
          h('input', {
            id: `ogs-label-${ref}`,
            name: 'ogsLabel',
            type: 'text',
            className: 'ogs-input',
            defaultValue: customLabel || '',
            maxLength: MAX_LABEL_LENGTH,
            autoComplete: 'off',
            autoFocus: true,
            'aria-label': t('renameLabel', { ref }),
            placeholder: t('renamePlaceholder'),
            onKeyDown: (event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                actions.cancelRename();
                restoreRename(ref);
              }
            },
          }),
          h('div', { className: 'ogs-form-actions' },
            h('button', { type: 'submit', className: 'ogs-add-btn' }, t('renameSave')),
            h('button', {
              type: 'button',
              className: 'ogs-add-btn',
              onClick: () => {
                actions.cancelRename();
                restoreRename(ref);
              },
            }, t('renameCancel')),
            customLabel
              ? h('button', {
                type: 'button',
                className: 'ogs-add-btn',
                onClick: () => {
                  actions.resetLabel(ref);
                  restoreRename(ref);
                },
              }, t('renameReset'))
              : null,
          ),
        )
        : null;

      // The value is masked by default; the raw value renders only after an
      // explicit Show action and lives exclusively in transient state.
      const keyBlock = rowConfigured
        ? h('div', { className: 'ogs-key-block' },
            revealed !== null && typeof revealed.value === 'string'
              ? [
                h('code', { className: 'ogs-key-value' }, revealed.value),
                h('button', {
                  type: 'button',
                  className: 'ogs-text-btn',
                  'aria-label': t('copyValueAria', { ref }),
                  onClick: () => actions.copyKey(ref),
                }, revealed.copied ? t('copied') : t('copyValue')),
                h('button', {
                  type: 'button',
                  className: 'ogs-text-btn',
                  'aria-label': t('hideValueAria', { ref }),
                  onClick: () => actions.showKey(ref),
                }, t('hideValue')),
              ]
              : h('code', { className: 'ogs-key-value', 'aria-hidden': 'true' }, MASKED_KEY_VALUE))
        : null;

      const revealErrorNode = revealError !== null
        ? h('div', { className: 'ogs-error' }, t(revealError.key === 'copyFailed' ? 'copyFailed' : 'revealFailed'))
        : null;

      const deleteConfirmNode = confirmingDelete
        ? h('div', { className: 'ogs-confirm' },
            h('span', { className: 'ogs-note' }, t('deleteConfirmPrompt')),
            h('button', {
              type: 'button',
              className: 'ogs-add-btn ogs-danger',
              disabled: state.deletingRef !== null,
              onClick: () => actions.confirmDelete(ref),
            }, deleting ? t('deletingKey') : t('deleteConfirm')),
            h('button', {
              type: 'button',
              className: 'ogs-add-btn',
              disabled: state.deletingRef !== null,
              onClick: () => actions.cancelDelete(),
            }, t('deleteCancel')),
          )
        : null;

      const deleteErrorNode = deleteError !== null
        ? h('div', { className: 'ogs-error', role: 'alert' }, t(deleteError.key || 'deleteFailed'))
        : null;

      const dotClass = active
        ? 'ogs-dot ogs-dot-active'
        : entry === null || rowUnconfigured
          ? 'ogs-dot'
          : entry.ok
            ? 'ogs-dot ogs-dot-ok'
            : 'ogs-dot ogs-dot-error';

      const closeMenu = (event) => {
        if (event && event.currentTarget && typeof event.currentTarget.closest === 'function') {
          const details = event.currentTarget.closest('details');
          if (details) details.open = false;
        }
      };

      const menuNode = editing
        ? null
        : h('details', { className: 'ogs-menu' },
          h('summary', {
            className: 'ogs-menu-toggle',
            'aria-label': t('menuAria', { ref }),
            title: t('menu'),
          }, '⋯'),
          h('div', { className: 'ogs-menu-items', role: 'menu' },
            h('button', {
              type: 'button',
              className: 'ogs-menu-item',
              role: 'menuitem',
              'aria-label': t('renameAria', { ref }),
              ref: renameRefs ? (el) => { renameRefs[ref] = el; } : undefined,
              onClick: (event) => {
                closeMenu(event);
                actions.beginRename(ref);
              },
            }, t('rename')),
            customLabel
              ? h('button', {
                type: 'button',
                className: 'ogs-menu-item',
                role: 'menuitem',
                'aria-label': t('renameResetAria', { ref }),
                onClick: (event) => {
                  closeMenu(event);
                  actions.resetLabel(ref);
                  restoreRename(ref);
                },
              }, t('renameReset'))
              : null,
            rowConfigured
              ? h('button', {
                type: 'button',
                className: 'ogs-menu-item',
                role: 'menuitem',
                'aria-label': t(revealed ? 'hideValueAria' : 'showValueAria', { ref }),
                disabled: state.revealingRef !== null,
                onClick: (event) => {
                  closeMenu(event);
                  actions.showKey(ref);
                },
              }, t(revealed ? 'hideValue' : 'showValue'))
              : null,
            rowConfigured
              ? h('button', {
                type: 'button',
                className: 'ogs-menu-item ogs-danger',
                role: 'menuitem',
                disabled: active || state.deletingRef !== null || confirmingDelete,
                title: active ? t('deleteActive') : undefined,
                'aria-label': active ? t('deleteActive') : t('deleteKeyAria', { ref }),
                onClick: (event) => {
                  closeMenu(event);
                  actions.beginDelete(ref);
                },
              }, deleting ? t('deletingKey') : t('deleteKey'))
              : null,
          ),
        );

      const actionControl = active
        ? h('span', { className: 'ogs-badge ogs-badge-active' }, t('active'))
        : rowUnconfigured
          ? h('span', { className: 'ogs-badge' }, t('notConfigured'))
          : h('button', {
            type: 'button',
            className: switching ? 'ogs-switch ogs-switch-active' : 'ogs-switch',
            disabled: !canSwitch || switching,
            'aria-label': t('switchAria', { ref }),
            onClick: () => actions.choose(ref),
          }, switching ? t('switching') : t('switch'));

      return h('div', { className: rowClass, role: 'listitem', key: ref },
        h('div', { className: 'ogs-row-head' },
          h('div', { className: 'ogs-row-title' },
            h('span', { className: dotClass, 'aria-hidden': 'true' }),
            h('div', { className: 'ogs-row-text' },
              customLabel ? h('span', { className: 'ogs-label' }, customLabel) : null,
              h('span', { className: customLabel ? 'ogs-ref ogs-ref-secondary' : 'ogs-ref' }, ref),
            ),
          ),
          h('div', { className: 'ogs-row-actions' }, actionControl),
        ),
        menuNode,
        renameForm,
        keyBlock,
        deleteConfirmNode,
        deleteErrorNode,
        revealErrorNode,
        body,
      );
    }

    function renderControl({
      state,
      actions,
      t,
      wide,
      panelPlacement,
      triggerRef,
      addInputRef,
      panelRef,
      addButtonRef,
      renameButtonRefs,
      focusRestore,
      listRef,
    }) {
      const tr = resolveT(t);
      const restore = isRecord(focusRestore) ? focusRestore : null;
      const restoreRename = (ref) => {
        if (restore && typeof restore.rename === 'function') restore.rename(ref);
      };
      const restoreAdd = () => {
        if (restore && typeof restore.add === 'function') restore.add();
      };
      const renameRefs = isRecord(renameButtonRefs) ? renameButtonRefs : null;
      const messages = [];
      const settings = state.settings;
      const allConfigured = allSlotsConfigured(state);

      if (settings.status === 'loading') {
        messages.push(h('div', { key: 'settings-loading', className: 'ogs-note' }, tr('settingsLoading')));
      }
      if (settings.status === 'error') {
        messages.push(h('div', { key: 'settings-error', className: 'ogs-error' }, tr(settings.errorKey || 'settingsReadFailed')));
      }
      if (settings.status === 'ready' && !settings.writable) {
        messages.push(h('div', { key: 'settings-readonly', className: 'ogs-note' }, tr('settingsReadOnly')));
      }
      if (settings.status === 'ready' && settings.activeRef && !KEY_REFS.includes(settings.activeRef)) {
        messages.push(h('div', { key: 'unknown-active', className: 'ogs-note' }, tr('unknownActive')));
      }
      if (state.switchError) {
        messages.push(h('div', { key: 'switch-error', className: 'ogs-error', role: 'alert' }, switchErrorText(state.switchError, tr)));
      }
      const addedRefs = Array.isArray(state.addedRefs) ? state.addedRefs : [];
      let toastText = null;
      if (state.deletedRef) {
        toastText = tr('deletedKey', { ref: state.deletedRef });
      } else if (addedRefs.length > 1) {
        toastText = tr('addedKeys', { refs: addedRefs.join(', ') });
      } else if (state.addedRef) {
        toastText = tr('addedKey', { ref: state.addedRef });
      } else if (state.notice === 'switched') {
        toastText = tr('switched');
      }
      if (state.addError) {
        messages.push(h('div', { key: 'add-error', className: 'ogs-error', role: 'alert' }, tr(state.addError)));
      }
      if (state.errorKey) {
        messages.push(h('div', { key: 'quota-error', className: 'ogs-error', role: 'alert' }, tr(state.errorKey)));
      }
      if (settings.status === 'error' && settings.errorKey === 'providerMissing') {
        messages.push(h('div', { key: 'provider-hint', className: 'ogs-note' },
          tr('providerHint'),
          h('pre', { className: 'ogs-config' }, '- id: llm-pi-ai\n  config:\n    providers:\n      opencode-go:\n        apiKeyEnv: OPENCODE_GO_API_KEY'),
        ));
      }

      const showLabel = wide !== false;
      const collapsed = state.collapsed === true;
      const summaryNode = collapsed ? renderSummary(state, tr) : null;
      const toastNode = toastText === null
        ? null
        : h('div', { className: 'ogs-toast', role: 'status' }, toastText);
      const anyConfigured = isRecord(state.refs)
        && KEY_REFS.some((ref) => isRecord(state.refs[ref]) && state.refs[ref].configured !== false);
      const visibleRefs = KEY_REFS.filter((ref) => rowVisible(ref, state));
      const pages = [];
      for (let index = 0; index < visibleRefs.length; index += 2) {
        pages.push(visibleRefs.slice(index, index + 2));
      }
      const updatedTime = formatUpdatedTime(state.lastUpdatedAt);
      const updatedLine = updatedTime === null ? tr('notUpdated') : tr('updated', { time: updatedTime });

      const panelStyle = isRecord(panelPlacement)
        ? {
          left: `${panelPlacement.left}px`,
          bottom: `${panelPlacement.bottom}px`,
          width: `${panelPlacement.width}px`,
        }
        : undefined;
      const panel = h('div', {
        id: 'ogs-panel',
        className: 'ogs-panel',
        role: 'dialog',
        ref: panelRef,
        style: panelStyle,
        'aria-label': tr('title'),
      },
        h('div', { className: 'ogs-head' },
          h('div', { className: 'ogs-head-text' },
            h('div', { className: 'ogs-title' }, tr('title')),
            h('div', { className: 'ogs-sub' }, tr('subtitle')),
          ),
          h('div', { className: 'ogs-head-actions' },
            h('button', {
              type: 'button',
              className: 'ogs-icon-btn',
              onClick: actions.refresh,
              disabled: state.loading || state.refreshing,
              'aria-label': tr('refresh'),
              title: tr('refresh'),
            }, state.loading || state.refreshing ? '…' : '↻'),
            h('button', {
              type: 'button',
              className: 'ogs-icon-btn ogs-collapse-btn',
              onClick: actions.toggleCollapsed,
              'aria-label': tr(collapsed ? 'expandAria' : 'collapseAria'),
              'aria-expanded': !collapsed,
              title: tr(collapsed ? 'expand' : 'collapse'),
            }, collapsed ? '▾' : '▴'),
          ),
        ),
        summaryNode,
        toastNode,
        messages.length > 0
          ? h('div', { className: 'ogs-messages', 'aria-live': 'polite' }, messages)
          : null,
        !collapsed && isRecord(state.refs) && !anyConfigured
          ? h('div', { className: 'ogs-empty' }, tr('noKeysHint'))
          : null,
        collapsed
          ? null
          : h('div', { className: 'ogs-list', role: 'list', ref: listRef },
            pages.map((pageRefs, pageIndex) => h('div', {
              className: 'ogs-page',
              role: 'presentation',
              key: pageIndex,
            }, pageRefs.map((ref) => renderQuotaRow(ref, state, actions, tr, renameRefs, restoreRename)))),
          ),
        collapsed
          ? null
          : h('div', { className: 'ogs-add' },
          state.addOpen && !allConfigured
            ? h('form', {
              className: 'ogs-add-form',
              onSubmit: (event) => {
                event.preventDefault();
                if (state.adding) return;
                const input = addInputRef ? addInputRef.current : null;
                const value = readAndClearInput(input);
                Promise.resolve(actions.submitAdd(value)).then(restoreAdd, restoreAdd);
              },
            },
              h('label', { className: 'ogs-note', htmlFor: 'ogs-add-key' }, tr('addKeyLabel')),
              h('textarea', {
                id: 'ogs-add-key',
                name: 'ogsKey',
                ref: addInputRef,
                rows: 3,
                className: 'ogs-input ogs-secret',
                autoComplete: 'off',
                autoCapitalize: 'off',
                autoCorrect: 'off',
                spellCheck: false,
                autoFocus: true,
                disabled: state.adding,
                placeholder: tr('addKeyPlaceholder'),
                'aria-label': tr('addKeyLabel'),
              }),
              h('div', { className: 'ogs-form-actions' },
                h('button', { type: 'submit', className: 'ogs-add-btn', disabled: state.adding },
                  state.adding ? tr('addingKey') : tr('addKeySubmit')),
                h('button', {
                  type: 'button',
                  className: 'ogs-add-btn',
                  disabled: state.adding,
                  onClick: () => {
                    clearInput(addInputRef ? addInputRef.current : null);
                    actions.cancelAdd();
                    restoreAdd();
                  },
                }, tr('addKeyCancel')),
              ),
            )
            : h('button', {
              type: 'button',
              className: 'ogs-add-btn',
              ref: addButtonRef,
              disabled: allConfigured || state.adding,
              title: allConfigured ? tr('allSlotsFilled') : undefined,
              onClick: actions.openAdd,
            }, state.adding ? tr('addingKey') : tr('addKey')),
        ),
        h('div', { className: 'ogs-foot' },
          h('span', { className: 'ogs-updated' }, updatedLine),
          h('button', { type: 'button', className: 'ogs-link-btn', onClick: actions.close }, tr('close')),
        ),
      );

      return h('div', { className: 'ogs-root' },
        h('style', null, STYLE),
        h('button', {
          type: 'button',
          ref: triggerRef,
          className: 'ogs-trigger',
          onClick: () => {
            // Toggling closed from the trigger must clear the transient Add
            // input too; the outside-pointer handler cannot see this click.
            if (state.open) clearInput(addInputRef ? addInputRef.current : null);
            actions.toggle();
          },
          'aria-label': tr('triggerAria'),
          'aria-haspopup': 'dialog',
          'aria-expanded': state.open,
          'aria-controls': state.open ? 'ogs-panel' : undefined,
          title: tr('triggerTooltip'),
        },
          h('span', { className: 'ogs-trigger-mark', 'aria-hidden': 'true' }, 'Go'),
          showLabel ? h('span', { className: 'ogs-trigger-label' }, tr('button')) : null,
        ),
        state.open ? panel : null,
      );
    }

    function KeyControl(props) {
      const { controller } = props;
      const t = resolveT(props.t);
      const state = React.useSyncExternalStore(
        controller.subscribe,
        controller.getSnapshot,
        controller.getSnapshot,
      );
      const rootRef = React.useRef(null);
      const triggerRef = React.useRef(null);
      const panelRef = React.useRef(null);
      const listRef = React.useRef(null);
      const addInputRef = React.useRef(null);
      const addButtonRef = React.useRef(null);
      const renameButtonRefs = React.useRef({});
      const [panelPlacement, setPanelPlacement] = React.useState(null);
      const closeAndFocus = React.useCallback(() => {
        clearInput(addInputRef.current);
        controller.close();
        const trigger = triggerRef.current;
        if (trigger && typeof trigger.focus === 'function') trigger.focus();
      }, [controller]);
      const focusRestore = React.useMemo(() => {
        const focusElement = (element) => {
          if (element && typeof element.focus === 'function') element.focus();
        };
        return {
          // After a successful add the Add button may be gone (all slots
          // configured); fall back to the trigger to keep keyboard focus.
          add: () => focusElement(addButtonRef.current || triggerRef.current),
          rename: (ref) => focusElement(renameButtonRefs.current[ref]),
        };
      }, []);

      React.useLayoutEffect(() => {
        if (!state.open) {
          setPanelPlacement(null);
          return undefined;
        }
        const update = () => {
          if (!rootRef.current || typeof window === 'undefined') return;
          const triggerEl = rootRef.current.querySelector('.ogs-trigger');
          if (!triggerEl) return;
          const panelEl = panelRef.current;
          const panelHeight = panelEl && panelEl.offsetHeight > 0 ? panelEl.offsetHeight : null;
          const next = computePanelPlacement(
            triggerEl.getBoundingClientRect(),
            { width: window.innerWidth, height: window.innerHeight },
            380,
            panelHeight,
          );
          setPanelPlacement((previous) => {
            if (previous && next
              && previous.left === next.left
              && previous.bottom === next.bottom
              && previous.width === next.width) return previous;
            return next;
          });
        };
        update();
        window.addEventListener('resize', update);
        let observer = null;
        if (typeof ResizeObserver === 'function' && panelRef.current) {
          observer = new ResizeObserver(update);
          observer.observe(panelRef.current);
        }
        return () => {
          window.removeEventListener('resize', update);
          if (observer !== null) observer.disconnect();
        };
      }, [state.open]);

      React.useLayoutEffect(() => {
        if (!state.open || state.collapsed === true) return undefined;
        const container = listRef.current;
        if (!container || typeof window === 'undefined') return undefined;
        let timer = null;
        let observer = null;
        const pages = () => Array.from(container.querySelectorAll('.ogs-page'));
        const topOf = (page) => page.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
        const applyHeight = (page) => {
          if (!page) return;
          container.style.height = `${page.offsetHeight}px`;
        };
        const nearest = () => {
          const all = pages();
          if (all.length === 0) return null;
          let best = all[0];
          let bestDistance = Infinity;
          for (const page of all) {
            const distance = Math.abs(topOf(page) - container.scrollTop);
            if (distance < bestDistance) {
              best = page;
              bestDistance = distance;
            }
          }
          return best;
        };
        const snap = () => {
          const page = nearest();
          if (!page) return;
          applyHeight(page);
          const target = topOf(page);
          if (Math.abs(container.scrollTop - target) > 1) {
            if (typeof container.scrollTo === 'function') {
              container.scrollTo({ top: target, behavior: 'smooth' });
            } else {
              container.scrollTop = target;
            }
          }
        };
        const onScroll = () => {
          if (timer !== null) clearTimeout(timer);
          timer = setTimeout(snap, 140);
        };
        applyHeight(nearest() || pages()[0]);
        container.addEventListener('scroll', onScroll, { passive: true });
        if (typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(() => {
            const page = nearest();
            if (page) applyHeight(page);
          });
          for (const page of pages()) observer.observe(page);
        }
        return () => {
          container.removeEventListener('scroll', onScroll);
          if (timer !== null) clearTimeout(timer);
          if (observer !== null) observer.disconnect();
          container.style.height = '';
        };
      }, [
        state.open,
        state.collapsed,
        state.refs,
        state.settings.status,
        state.settings.activeRef,
        state.labels,
        state.renamingRef,
        state.revealed,
        state.confirmDeleteRef,
        state.deletingRef,
        state.adding,
      ]);

      React.useEffect(() => {
        if (!state.open) return undefined;
        const doc = document;
        const onPointerDown = (event) => {
          if (rootRef.current && !rootRef.current.contains(event.target)) {
            clearInput(addInputRef.current);
            controller.close();
          }
        };
        const onKeyDown = (event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) closeAndFocus();
        };
        doc.addEventListener('pointerdown', onPointerDown, true);
        doc.addEventListener('keydown', onKeyDown);
        return () => {
          doc.removeEventListener('pointerdown', onPointerDown, true);
          doc.removeEventListener('keydown', onKeyDown);
        };
      }, [state.open, controller, closeAndFocus]);

      React.useEffect(() => () => controller.close(), [controller]);

      React.useEffect(() => {
        const hasStatus = state.notice === 'switched'
          || state.addedRef !== null
          || (Array.isArray(state.addedRefs) && state.addedRefs.length > 0)
          || state.deletedRef !== null;
        if (!hasStatus) return undefined;
        const timer = setTimeout(() => controller.clearStatus(), 4000);
        return () => clearTimeout(timer);
      }, [state.notice, state.addedRef, state.addedRefs, state.deletedRef, controller]);

      const actions = React.useMemo(() => ({
        toggle: controller.toggle,
        toggleCollapsed: controller.toggleCollapsed,
        close: closeAndFocus,
        refresh: controller.refresh,
        choose: controller.choose,
        submitAdd: controller.addKey,
        openAdd: controller.openAdd,
        cancelAdd: controller.cancelAdd,
        beginDelete: controller.beginDelete,
        cancelDelete: controller.cancelDelete,
        confirmDelete: controller.confirmDelete,
        clearStatus: controller.clearStatus,
        showKey: controller.showKey,
        copyKey: controller.copyKey,
        beginRename: controller.beginRename,
        cancelRename: controller.cancelRename,
        saveLabel: controller.saveLabel,
        resetLabel: controller.resetLabel,
      }), [controller, closeAndFocus]);

      const element = renderControl({
        state,
        actions,
        t,
        wide: props.wide,
        panelPlacement,
        triggerRef,
        addInputRef,
        panelRef,
        addButtonRef,
        renameButtonRefs: renameButtonRefs.current,
        focusRestore,
        listRef,
      });
      return h('div', { ref: rootRef, style: { display: 'contents' } }, element);
    }

    /**
     * Host-mediated key writes and reveals. Values cross the wire only in the
     * POST request body (add) and the GET response (explicit Show) — never in
     * error text, storage, or logs.
     */
    function createHostKeyApi(fetchImpl) {
      const requestJson = async (url, init) => {
        let response;
        try {
          response = await fetchImpl(url, init);
        } catch {
          return { payload: null, ok: false };
        }
        if (!isRecord(response)) return { payload: null, ok: false };
        let payload;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        return { payload: isRecord(payload) ? payload : null, ok: response.ok === true };
      };

      return {
        async set(ref, value) {
          const { payload, ok } = await requestJson(KEY_SET_ROUTE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
            body: JSON.stringify({ ref, value }),
          });
          if (!ok || payload === null || payload.ok !== true) {
            const code = payload !== null && typeof payload.errorCode === 'string'
              ? payload.errorCode
              : 'request_failed';
            return { ok: false, error: { code, message: 'Key write failed' } };
          }
          return { ok: true };
        },
        async remove(ref) {
          const { payload, ok } = await requestJson(KEY_DELETE_ROUTE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
            body: JSON.stringify({ ref }),
          });
          if (ok && payload !== null && payload.ok === true) return { ok: true };
          const code = payload !== null && typeof payload.errorCode === 'string'
            ? payload.errorCode
            : 'request_failed';
          return { ok: false, error: { code, message: 'Key delete failed' } };
        },
        async resolve(ref) {
          const { payload, ok } = await requestJson(
            `${KEY_VALUE_ROUTE}?ref=${encodeURIComponent(ref)}`,
            {
              method: 'GET',
              headers: { Accept: 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
            },
          );
          if (ok && payload !== null && payload.ok === true && typeof payload.value === 'string') {
            return { ok: true, value: payload.value };
          }
          return { ok: false, error: { code: 'reveal_failed' } };
        },
      };
    }

    const inject = ['slots', 'locale', 'remote', 'remote.settings', 'remote.credentials'];

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, MESSAGES), 'opencode-go-switcher: locale');
      const controller = createController({
        settings: {
          describe: () => ctx.remote.settings.describe(),
          mutate: (namespace, operations, revision) => ctx.remote.settings.mutate(namespace, operations, revision),
        },
        credentials: {
          describe: (refs) => ctx.remote.credentials.describe(refs),
        },
        keyApi: createHostKeyApi((url, init) => globalThis.fetch(url, init)),
        labels: createLabelStore(),
      });
      // Auto-provision a missing opencode-go provider as soon as the plugin loads.
      void controller.ensureProvider();
      ctx.effect(() => () => controller.dispose(), 'opencode-go-switcher: controller');
      ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'opencode-go-switcher',
        order: 21,
        locale: NS,
        inject: () => ({ controller }),
      }, KeyControl));
    }

    const testing = {
      createController,
      renderControl,
      computePanelPlacement,
      createHostKeyApi,
      remainingPercent,
      formatPercentNumber,
      normalizeEntry,
      normalizeRefs,
      parseDescribe,
      inspectProviderSettings,
      parseCredentialDescribe,
      allSlotsConfigured,
      rowVisible,
      normalizeLabel,
      createLabelStore,
      readAndClearInput,
      mapAddError,
      mapDeleteError,
      parseKeyValues,
      translate,
    };

    return { inject, apply, __testing: testing };
  },
});
