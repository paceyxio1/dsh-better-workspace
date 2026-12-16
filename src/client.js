/**
 * dsh-better-workspace — client half (plain JavaScript, no build step).
 *
 * Registrations:
 *  1. sidebar.workspaces (priority -1): replaces the shipped workspace
 *     browser with a two-layer hierarchy — disk nesting (a workspace row
 *     nests under its nearest registered ancestor directory, the official
 *     0.1.6-alpha.2 workspace-tree semantics) plus "/"-segment name groups
 *     inside each level (this plugin's founding feature). The registration
 *     declares the sidebar.workspaces.directoryFlow child hole without
 *     occupying it, so the official composed picker (OS chooser or in-app
 *     browser, whichever the Host serves) drives the add-workspace flow.
 *  2. plugins.bundle.config (the Plugins panel's bundle page, dsh
 *     0.1.6-alpha.2+; keyed by package name): the settings card — the single
 *     settings seat since the host floor was raised past the old list seat.
 *
 * Every require below is a dsh client baseline module (see
 * @deepseek-ai/dsh-client-web seed.ts): react, @deepseek-ai/dsh-client-store,
 * @deepseek-ai/dsh-client-ui-primitives.
 */
window.__ModuleLoader__.load({
  id: 'dsh-better-workspace',
  factory: (require) => {
    const React = require('react')
    const storeKit = require('@deepseek-ai/dsh-client-store')
    const ui = require('@deepseek-ai/dsh-client-ui-primitives')

    const E = React.createElement
    const NS = 'betterWorkspace'
    // Official transient banner (dsh 0.2.1-alpha.5 primitives Toast; body
    // portal, self-fading). Absent on older hosts — the copy-session-id
    // notice then falls back to this plugin's own chip.
    const officialToast = typeof ui.Toast === 'function' ? ui.Toast : null

    /* ============================== i18n ============================== */

    const zh = {
      'title': '工作区',
      'search.placeholder': '搜索工作区或会话',
      'add': '添加工作区',
      'rail.search': '搜索',
      'rail.add': '添加工作区',
      'action.reveal': '定位当前会话',
      'action.collapseAll': '收起全部分组与会话列表',
      'empty': '暂无工作区',
      'empty.search': '没有匹配的结果',
      'empty.noneArchived': '暂无已归档会话',
      'empty.viewOthers': '查看其他会话',
      'shortcut.forkFailed': '无法分叉会话，请重试',
      'shortcut.noCompletedTurn': '当前会话没有已结束的轮次',
      'workspace.defaultName': '默认工作区',
      'session.new': '新会话',
        'viewOptions.label': '视图选项',
        'viewOptions.groupBy': '分组方式',
        'viewOptions.byWorkspace': '按工作区',
        'viewOptions.byWorkspaceTree': '按工作区树',
        'viewOptions.flat': '单列表',
        'viewOptions.orderBy': '排序方式',
        'viewOptions.manualOrder': '手动排序',
        'viewOptions.updatedOrder': '最近更新',
        'viewOptions.sessionSlash': '会话按"/"分组',
        'viewOptions.wsGroupBy': "工作区分组",
        'viewOptions.wsByDisk': "磁盘目录",
        'viewOptions.wsByDiskSlash': "磁盘 + 名称",
        'viewOptions.wsBySlash': "仅名称",
      'group.ungrouped': '未分组',
      'sessions.expand': '展开 {n} 个会话',
      'rows.more': "更多 {n} 项",
      'sessions.collapse': '收起',
      'time.now': '刚刚',
      'time.minutes': '{n} 分钟',
      'time.hours': '{n} 小时',
      'time.days': '{n} 天',
      'time.months': '{n} 个月',
      'time.years': '{n} 年',
      'status.running': '生成中',
      'status.completed': '已完成',
      'status.approval': '等待批准',
      'status.planReview': '等待计划确认',
      'status.question': '等待回答',
      'status.subagents': '{n} 个子任务运行中',
      'schedule.active': '有活动定时任务',
      'menu.rename': '重命名',
      'menu.wsAlias': '设置简称…',
      'menu.delete': '删除',
      'menu.revealInExplorer': '在资源管理器中打开',
      'menu.fork': '分叉',
      'menu.archive': '归档',
      'menu.renameFolder': '重命名分组',
      'menu.renameSgroup': '重命名会话分组',
      'menu.moveToGroup': '移动到分组…',
      'menu.moveOutGroup': '移出分组',
      'menu.moveToPgroup': '移动到项目组…',
      'menu.moveOutPgroup': '移出项目组',
      'menu.renamePgroup': '重命名项目组',
      'menu.deletePgroup': '删除项目组',
      'menu.newChildPgroup': '新建子分组…',
      'menu.reparentPgroup': '移动到上层分组…',
      'pgroup.newChild.title': '新建子分组',
      'pgroup.newChild.hint': '名称中的 / 即嵌套层级，将建在本项目组之下',
      'pgroup.reparent.title': '移动到上层分组',
      'pgroup.reparent.hint': '输入上层项目组名称，用 / 分隔可建多级；留空则移到顶层',
      'pgroup.reparent.self': '不能移动到项目组自己或它的子组里',
      'pgroup.move.title': '移动到项目组',
      'pgroup.move.hint': '输入项目组名称，用 / 分隔可建多级；留空则移出项目组',
      'pgroup.rename.title': '重命名项目组',
      'pgroup.delete.title': '删除项目组',
      'pgroup.delete.empty': '确定删除项目组「{name}」吗？',
      'pgroup.delete.full': '确定删除项目组「{name}」吗？其中的 {n} 个工作区将回到未分组。',
      'menu.sessionId': '复制 Session ID',
      'menu.workspacePreset': '修改工作区默认预设…',
      'wsPreset.title': '修改工作区默认预设',
      'wsPreset.current': '当前默认预设',
      'wsPreset.currentUnknown': '当前预设未知',
      'presetStandardName': '标准模式',
      'presetPtcName': 'PTC 模式',
      'presetMinimalName': '极简模式',
      'presetCordisName': '创造模式',
      'wsPreset.createHint': '该工作区暂无待命的新会话，确认后将预备一个使用所选预设的新会话作为工作区默认',
      'wsPreset.empty': '没有可用的预设',
      'wsPreset.loadFailed': '预设列表读取失败',
      'wsPreset.done': '已更新工作区默认预设',
      'wsPreset.globalDefault': '全局默认',
      'toast.sessionIdCopied': 'Session ID 已复制',
      'toast.sessionIdCopyFailed': '复制失败，请重试',
      'settings.title': '更好的工作区',
      'settings.desc': '工作区树的外观与折叠偏好',
      'settings.expand': '展开',
      'settings.collapse': '收起',
      'settings.group.tree': '树与列表',
      'settings.group.interaction': '会话交互',
      'settings.group.appearance': '外观',
      'settings.group.sync': '跨端同步',
      'settings.compactChains': '单链分组折叠显示',
      'settings.compactChains.hint': '单层链合并为一行,出现多个子级时自动展开为树状;拖拽工作区期间单链临时展开回文件夹树,可放入任意一级;展开状态与自定义外观保存在当前浏览器。',
      'settings.statusPulse': '状态呼吸灯',
      'settings.statusPulse.hint': '被折叠藏起的状态灯(完成绿 / 运行蓝 / 待交互琥珀)沿层级向外冒泡:工作区与分组行以图标呼吸发光(颜色随状态,自定义过发光的标题一起呼吸),会话分组行显示呼吸状态灯;默认开启,可在此关闭。',
      'settings.density': '行密度',
      'settings.density.compact': '紧凑',
      'settings.density.comfortable': '舒适(默认)',
      'settings.density.roomy': '宽松',
      'settings.density.hint': '行高跟随官方侧栏:舒适 = 官方默认行高;紧凑更省纵向空间,宽松有更大的点击范围。改动立即生效,保存在当前浏览器。',
      'settings.showCount': '会话数角标',
      'settings.showCount.hint': '官方侧栏已移除工作区行尾的会话计数;开启后在本插件行尾恢复显示(悬停时让位给操作按钮)。默认关闭。',
      'settings.workspaceGroup': "工作区分组",
      'settings.workspaceGroup.hint': "磁盘目录 = 只按官方文件夹(磁盘目录)嵌套;磁盘 + 名称 = 在磁盘层之上再按标题里的 / 分组;仅名称 = 只按标题里的 / 分组,完全不理会磁盘目录的嵌套关系。旧版本的开关状态会自动迁移。",
      'settings.sessionLimit': "展开时显示的条目数",
      'settings.sessionLimit.all': "全部",
      'settings.sessionLimit.hint': "展开文件夹或工作区时先只显示前几项,其余收进「更多 {n} 项」一行,点击展开该处全部;置顶、进行中和等待你的会话始终显示。全部 = 不限量。",
      'settings.graft.title': "自动标题保留分组前缀",
      'settings.graft.hint': "「随对话更新的标题」实验功能会把会话改名成不带「/」分组的新名字,分组会因此丢失。开启后本插件视图保留原「/」前缀、只替换最后一段(如 A/xxx 自动变成 A/yyyy)。手动重命名不受影响。默认开启。",
      'settings.rowActions': "会话行悬停按钮",
      'settings.rowActions.hint': "悬停会话行时在行尾显示置顶 / 归档快捷按钮,与官方行保持一致;关闭后这些动作只保留在菜单里。默认开启。",
      'settings.autoStyle': '新增项自动配色',
      'settings.autoStyle.hint': '开启后,新创建的会话会自动分到一个内置色,新工作区还会分到一个图标;颜色从固定的 13 个槽位按「洗牌 + 近期去重」抽取,连续新增不会撞色。每个槽位配了两色 —— 浅色主题用深色系、深色主题用亮色系 —— 每个色在**对应主题**背景下的对比度都 ≥4.5,达到 WCAG 正文级 AA;切换主题时同一个槽位会自动换成另一套色,不需要重新设置。只影响开启之后新建的项;你手动设置过外观的行永不被覆盖,关闭开关也不回收已分配的样式。默认关闭。',
      'settings.appearance': '默认外观',
      'settings.appearance.hint': '没有单独自定义过的行使用这套外观;字体描边新安装默认关闭——干净主题下描边更像浮凸噪点,配背景图时再打开。字体颜色留空即跟随主题。',
      'settings.appearance.reset': '恢复默认外观',
      'custom.title': '自定义外观',
      'custom.color': '颜色',
      'custom.glow': '发光',
      'custom.preview': '实时预览',
      'custom.preview.sample': '工作区示例',
      'custom.weight': '字体粗细',
      'custom.weight.regular': '常规',
      'custom.weight.medium': '中',
      'custom.weight.semibold': '半粗',
      'custom.weight.bold': '粗',
      'custom.shadow': '字体阴影',
      'custom.stroke': '字体描边',
      'custom.stroke.hint': '描边颜色默认灰色,可改黑 / 白 / 任意取色,或选「自动」按字体颜色取反差色(浅色字配黑边、深色字配白边);自动模式跟随主题明暗与背景插件的界面明暗。',
      'custom.strokeWidth': '描边粗细',
      'custom.strokeColor': '描边颜色',
      'custom.strokeColor.auto': '自动',
      'custom.pulse': '状态呼吸色',
      'custom.pulse.auto': '跟随状态',
      'custom.pulse.warning': '待审批',
      'custom.pulse.ongoing': '运行中',
      'custom.pulse.done': '已完成',
      'custom.pulse.recurse': '应用到子目录',
      'custom.pulse.hint': '折叠的会话有状态灯时,工作区 / 分组行按状态呼吸;每个状态可单独设色,未设置的状态跟随官方色;勾选「应用到子目录」后,分组下面的子分组与工作区沿用同一设置。',
      'custom.sort': "排序",
      'custom.sort.inherit': "跟随上级",
      'custom.sort.manual': "手动排序",
      'custom.sort.updated': "最近更新",
      'custom.sort.recurse': '应用到子目录',
      'custom.sort.hint': "按最后更新时间 = 该目录下最近有对话的排在最上面;递归 = 子目录 / 子分组也按同一规则排序。",
      'custom.weak': '弱',
      'custom.medium': '中',
      'custom.strong': '强',
      'custom.icon': '图标',
      'custom.icon.solid': '实心文件夹',
      'custom.icon.outline': '空心文件夹',
      'custom.icon.none': '不显示',
      'custom.none': '不显示',
      'custom.reset': '清除自定义',
      'custom.done': '完成',
      'settings.on': '开',
      'settings.off': '关',
      'sync.desc': "外观自定义与开关保存在本设备的浏览器里;通过宿主设置存储与另一端互传。平时的新修改会自动写入宿主,另一端点「获取」即可拿到;旧版本的历史数据首次需要点一次「发送」。",
      'sync.mode.overwrite': '覆盖本设备',
      'sync.mode.merge': '合并两端',
      'sync.pull.desktop': '从客户端获取',
      'sync.pull.web': '从 Web 获取',
      'sync.push': '发送本设备数据',
      'sync.done': '已同步',
      'sync.empty': '另一端暂无数据可获取',
      'sync.off': '当前环境不支持同步(需要宿主设置服务)',
      'sync.loading': '正在连接宿主设置…',
      'flow.creating': '正在创建…',
      'add.guide.title': "应用内添加工作区",
      'add.guide': "此主机不提供桌面目录选择器。请到「新会话」页,用官方的「添加工作区」打开应用内浏览器。",
      'heroPicker.error.title': "无法添加工作区",
      'heroPicker.retry': "重试",
      'error.title': '出错了',
      'cancel': '取消',
      'create': '创建',
      'confirm': '确定',
      'close': '关闭',
      'ws.rename.title': '重命名工作区',
      'ws.rename.hint': '名称中的 / 即层级分组,例如 web/前端',
      'ws.alias.title': '设置项目简称',
      'ws.alias.hint': '简称显示在名称前面并自动加【】,留空即清除',
      'ws.delete.title': '删除工作区',
      'ws.delete.body': '仅移除工作区登记,目录和会话记录都会保留。确定删除「{name}」?',
      'folder.rename.title': '重命名分组',
      'folder.rename.hint': '重命名会同步更新组内所有工作区名称',
      'folder.error.empty': '分组路径不能为空',
      'group.move.title': '移动到分组',
      'group.pick': '选择已有分组',
      'group.delete.title': "删除分组",
      'group.delete.body': "「{name}」是空分组,删除后不可恢复。",
      'menu.deleteGroup': "删除分组",
    }

    const en = {
      'title': 'Workspaces',
      'search.placeholder': 'Search workspaces or sessions',
      'add': 'Add workspace',
      'rail.search': 'Search',
      'rail.add': 'Add workspace',
      'action.reveal': 'Reveal current session',
      'action.collapseAll': 'Collapse all groups and session lists',
      'empty': 'No workspaces yet',
      'empty.search': 'No matches',
      'empty.noneArchived': 'No archived sessions yet',
      'empty.viewOthers': 'View other sessions',
      'shortcut.forkFailed': 'Could not fork the session. Try again.',
      'shortcut.noCompletedTurn': 'This session has no completed turn',
      'workspace.defaultName': 'Default workspace',
      'session.new': 'New session',
        'viewOptions.label': 'View options',
        'viewOptions.groupBy': 'Group by',
        'viewOptions.byWorkspace': 'Workspaces',
        'viewOptions.byWorkspaceTree': 'Workspace tree',
        'viewOptions.flat': 'In one list',
        'viewOptions.orderBy': 'Order by',
        'viewOptions.manualOrder': 'Manual',
        'viewOptions.updatedOrder': 'Last updated',
        'viewOptions.sessionSlash': 'Group sessions by "/"',
        'viewOptions.wsGroupBy': "Group workspaces",
        'viewOptions.wsByDisk': "Disk folders",
        'viewOptions.wsByDiskSlash': "Disk + names",
        'viewOptions.wsBySlash': "Names only",
      'group.ungrouped': 'Ungrouped',
      'sessions.expand': 'Show {n} more sessions',
      'rows.more': "Show {n} more",
      'sessions.collapse': 'Collapse',
      'time.now': 'now',
      'time.minutes': '{n}min',
      'time.hours': '{n}h',
      'time.days': '{n}d',
      'time.months': '{n}mo',
      'time.years': '{n}y',
      'status.running': 'Running',
      'status.completed': 'Completed',
      'status.approval': 'Waiting for approval',
      'status.planReview': 'Waiting for plan review',
      'status.question': 'Waiting for answer',
      'status.subagents': '{n} subagent(s) running',
      'schedule.active': 'Has active scheduled task',
      'menu.rename': 'Rename',
      'menu.wsAlias': 'Set alias…',
      'menu.delete': 'Delete',
      'menu.revealInExplorer': 'Show in Explorer',
      'menu.fork': 'Fork',
      'menu.archive': 'Archive',
      'menu.renameFolder': 'Rename folder',
      'menu.renameSgroup': 'Rename session group',
      'menu.moveToGroup': 'Move to group…',
      'menu.moveOutGroup': 'Move out of group',
      'menu.moveToPgroup': 'Move to project group…',
      'menu.moveOutPgroup': 'Move out of project group',
      'menu.renamePgroup': 'Rename project group',
      'menu.deletePgroup': 'Delete project group',
      'menu.newChildPgroup': 'New child group…',
      'menu.reparentPgroup': 'Move to parent group…',
      'pgroup.newChild.title': 'New child group',
      'pgroup.newChild.hint': 'A "/" nests further — the group is created under this project group',
      'pgroup.reparent.title': 'Move to parent group',
      'pgroup.reparent.hint': 'Type a parent group; use / for nesting; leave empty for the top level',
      'pgroup.reparent.self': 'A group cannot move into itself or its own child groups',
      'pgroup.move.title': 'Move to project group',
      'pgroup.move.hint': 'Type a project group name; use / for nesting levels; leave empty to move out of project groups',
      'pgroup.rename.title': 'Rename project group',
      'pgroup.delete.title': 'Delete project group',
      'pgroup.delete.empty': 'Delete project group "{name}"?',
      'pgroup.delete.full': 'Delete project group "{name}"? Its {n} workspaces will move back to Ungrouped.',
      'menu.sessionId': 'Copy Session ID',
      'menu.workspacePreset': 'Workspace default preset…',
      'wsPreset.title': 'Change workspace default preset',
      'wsPreset.current': 'Current default preset',
      'wsPreset.currentUnknown': 'Current preset unknown',
      'presetStandardName': 'Standard mode',
      'presetPtcName': 'PTC mode',
      'presetMinimalName': 'Minimal mode',
      'presetCordisName': 'Creator mode',
      'wsPreset.createHint': 'No standing draft in this workspace; confirming prepares a new draft with the picked preset as the workspace default',
      'wsPreset.empty': 'No presets available',
      'wsPreset.loadFailed': 'Failed to load the preset list',
      'wsPreset.done': 'Workspace default preset updated',
      'wsPreset.globalDefault': 'global default',
      'toast.sessionIdCopied': 'Session ID copied',
      'toast.sessionIdCopyFailed': 'Copy failed. Try again.',
      'settings.title': 'Better Workspaces',
      'settings.desc': 'Workspace tree appearance and folding preferences',
      'settings.expand': 'Expand',
      'settings.collapse': 'Collapse',
      'settings.group.tree': 'Tree & list',
      'settings.group.interaction': 'Session interaction',
      'settings.group.appearance': 'Appearance',
      'settings.group.sync': 'Cross-device sync',
      'settings.compactChains': 'Merge single-child chains',
      'settings.compactChains.hint': 'Single-child chains merge into one row; levels with multiple children expand as a tree. Chains re-expand into folder rows while you drag a workspace, so it can drop into any level. State and custom styling persist in this browser.',
      'settings.statusPulse': 'Status breathing light',
      'settings.statusPulse.hint': 'Status dots hidden by collapse (done green / running blue / pending amber) bubble outward: workspace and folder rows breathe on their icon in the status color (custom-glow labels breathe along), session-group rows show a breathing dot; on by default, turn it off here.',
      'settings.density': 'Row density',
      'settings.density.compact': 'Compact',
      'settings.density.comfortable': 'Comfortable (default)',
      'settings.density.roomy': 'Roomy',
      'settings.density.hint': 'Row heights follow the shipped sidebar: Comfortable is the official default; Compact saves vertical space, Roomy adds larger hit targets. Applies immediately, stored in this browser.',
      'settings.showCount': 'Session count badge',
      'settings.showCount.hint': 'The shipped sidebar retired the per-workspace session count; turn this on to restore it at the row tail (it yields to the row actions on hover). Off by default.',
      'settings.workspaceGroup': "Workspace grouping",
      'settings.workspaceGroup.hint': "Disk folders: nest only by the official folders (disk directories). Disk + names: layer slash-name groups on top of the disk tree. Names only: group purely by slashes in titles and ignore disk nesting entirely. A previous version's switch state migrates automatically.",
      'settings.sessionLimit': "Entries shown when expanded",
      'settings.sessionLimit.all': "All",
      'settings.sessionLimit.hint': "An expanded folder or workspace first shows only its first entries, the rest behind one more row; pinned, running and waiting-for-you sessions always stay visible. All = no limit.",
      'settings.graft.title': "Auto titles keep the group prefix",
      'settings.graft.hint': "The 'titles that follow the conversation' experiment renames sessions to names without the '/' group, which dissolves the grouping. On, this view keeps the original '/' prefix and swaps only the last segment (A/xxx becomes A/yyyy). Manual renames are unaffected. On by default.",
      'settings.rowActions': "Session row hover buttons",
      'settings.rowActions.hint': "Show pin / archive quick buttons at the end of a hovered session row, matching the official rows. Off: these actions stay in the menu only. On by default.",
      'settings.autoStyle': 'Auto color & icon for new items',
      'settings.autoStyle.hint': "When on, every newly created session gets a built-in color and every new workspace also gets an icon. Colors come from 13 fixed slots drawn with shuffle + recent-dedup, so consecutive items never look alike. Every slot ships two colors — a darker one for the light theme, a lighter one for the dark theme — and each clears WCAG normal-text AA (contrast ≥4.5) on its own theme's background; switching themes repaints the same slot automatically, with nothing to redo. Only items created after you turn it on are touched; rows you styled by hand are never overwritten, and turning it off does not undo what was already assigned. Off by default.",
      'settings.appearance': 'Default appearance',
      'settings.appearance.hint': 'Rows that were never customized use this appearance; the outline ships off on fresh installs — on a clean theme it reads as embossed noise, so turn it on when a background image needs it. Leave the color empty to follow the theme.',
      'settings.appearance.reset': 'Reset to default',
      'custom.title': 'Customize',
      'custom.color': 'Color',
      'custom.glow': 'Glow',
      'custom.preview': 'Live preview',
      'custom.preview.sample': 'Workspace sample',
      'custom.weight': 'Font weight',
      'custom.weight.regular': 'Regular',
      'custom.weight.medium': 'Medium',
      'custom.weight.semibold': 'Semi-bold',
      'custom.weight.bold': 'Bold',
      'custom.shadow': 'Font shadow',
      'custom.stroke': 'Font outline',
      'custom.stroke.hint': 'The outline is gray by default — pick black, white, any color, or Auto to derive the contrasting pole from the font color (light text gets a black rim, dark text a white one); Auto follows the theme and a background plugin\'s light/dark switch.',
      'custom.strokeWidth': 'Outline width',
      'custom.strokeColor': 'Outline color',
      'custom.strokeColor.auto': 'Auto',
      'custom.pulse': 'Status glow color',
      'custom.pulse.auto': 'Follow status',
      'custom.pulse.warning': 'Pending approval',
      'custom.pulse.ongoing': 'Running',
      'custom.pulse.done': 'Done',
      'custom.pulse.recurse': 'Apply to subfolders',
      'custom.pulse.hint': 'When a collapsed workspace holds sessions with a status, its icon breathes per state; color each state separately — unset states follow the official colors. "Apply to subfolders" extends the settings to the subfolders and workspaces below.',
      'custom.sort': "Sort",
      'custom.sort.inherit': "Inherit",
      'custom.sort.manual': "Manual",
      'custom.sort.updated': "Latest activity",
      'custom.sort.recurse': 'Apply to subfolders',
      'custom.sort.hint': "Latest activity puts the entries with the most recent conversation on top; recurse applies the same rule to subfolders and subgroups.",
      'custom.weak': 'Subtle',
      'custom.medium': 'Medium',
      'custom.strong': 'Strong',
      'custom.icon': 'Icon',
      'custom.icon.solid': 'Solid folder',
      'custom.icon.outline': 'Outline folder',
      'custom.icon.none': 'Hidden',
      'custom.none': 'None',
      'custom.reset': 'Clear custom style',
      'custom.done': 'Done',
      'settings.on': 'On',
      'settings.off': 'Off',
      'sync.desc': "Appearance customization and toggles live in this device's browser; they exchange with the other surface (web / desktop app) through the host settings store. New edits are written to the host automatically — the other surface just pulls. History created before this version needs one explicit Send.",
      'sync.mode.overwrite': 'Overwrite this device',
      'sync.mode.merge': 'Merge both sides',
      'sync.pull.desktop': 'Pull from desktop app',
      'sync.pull.web': 'Pull from web',
      'sync.push': "Send this device's data",
      'sync.done': 'Synced',
      'sync.empty': 'No data on the other surface yet',
      'sync.off': 'Sync unavailable here (requires the host settings service)',
      'sync.loading': 'Connecting to host settings…',
      'flow.creating': 'Creating…',
      'add.guide.title': "Add workspace in-app",
      'add.guide': "This host has no desktop directory chooser. Use the official \"Add workspace\" entry on the New Session page.",
      'heroPicker.error.title': "Could not add workspace",
      'heroPicker.retry': "Retry",
      'error.title': 'Something went wrong',
      'cancel': 'Cancel',
      'create': 'Create',
      'confirm': 'OK',
      'close': 'Close',
      'ws.rename.title': 'Rename workspace',
      'ws.rename.hint': 'Use / inside the name to nest, e.g. web/frontend',
      'ws.alias.title': 'Set workspace alias',
      'ws.alias.hint': 'The alias shows before the name wrapped in 【】; leave empty to clear',
      'ws.delete.title': 'Delete workspace',
      'ws.delete.body': 'Only the workspace registration is removed; the directory and session logs remain. Delete "{name}"?',
      'folder.rename.title': 'Rename folder',
      'folder.rename.hint': 'Renaming updates every workspace title inside the folder',
      'folder.error.empty': 'Folder path must not be empty',
      'group.move.title': 'Move to group',
      'group.pick': 'Pick an existing group',
      'group.delete.title': "Delete group",
      'group.delete.body': "\"{name}\" is an empty group; deleting it cannot be undone.",
      'menu.deleteGroup': "Delete group",
    }

    /* Third-language dictionaries, keyed by BCP 47 tag. Every entry must carry
       the SAME key set as zh: a key missing here falls back to English at
       lookup time, which is exactly the silent half-translated panel that
       tests/smoke.mjs refuses. This plugin does not resolve dictionaries
       itself — `t` arrives as a slot seat bound to NS by the host renderer,
       so one entry below is all a new language needs. */
    const LOCALES = {
      /* locale: ar */
      'ar': {
        'title': 'مساحات العمل',
        'search.placeholder': 'ابحث في مساحات العمل أو الجلسات',
        'add': 'إضافة مساحة عمل',
        'rail.search': 'بحث',
        'rail.add': 'إضافة مساحة عمل',
        'action.reveal': 'الانتقال إلى الجلسة الحالية',
        'action.collapseAll': 'طيّ جميع المجموعات وقوائم الجلسات',
        'empty': 'لا توجد مساحات عمل بعد',
        'empty.search': 'لا توجد نتائج مطابقة',
        'empty.noneArchived': 'لا توجد جلسات مؤرشفة بعد',
        'empty.viewOthers': 'عرض الجلسات الأخرى',
        'shortcut.forkFailed': 'تعذّر تفريع الجلسة. أعد المحاولة.',
        'shortcut.noCompletedTurn': 'لا توجد جولة مكتملة في هذه الجلسة',
        'workspace.defaultName': 'مساحة العمل الافتراضية',
        'session.new': 'جلسة جديدة',
        'viewOptions.label': 'خيارات العرض',
        'viewOptions.groupBy': 'التجميع حسب',
        'viewOptions.byWorkspace': 'مساحات العمل',
        'viewOptions.byWorkspaceTree': 'شجرة مساحات العمل',
        'viewOptions.flat': 'قائمة واحدة',
        'viewOptions.orderBy': 'الترتيب حسب',
        'viewOptions.manualOrder': 'يدوي',
        'viewOptions.updatedOrder': 'آخر تحديث',
        'viewOptions.sessionSlash': 'تجميع الجلسات حسب "/"',
        'viewOptions.wsGroupBy': "تجميع مساحات العمل",
        'viewOptions.wsByDisk': "مجلدات القرص",
        'viewOptions.wsByDiskSlash': "القرص + الأسماء",
        'viewOptions.wsBySlash': "الأسماء فقط",
        'group.ungrouped': 'بلا مجموعة',
        'sessions.expand': 'عرض {n} جلسات إضافية',
        'rows.more': "عرض {n} إضافية",
        'sessions.collapse': 'طيّ',
        'time.now': 'الآن',
        'time.minutes': '{n} دقيقة',
        'time.hours': '{n} ساعة',
        'time.days': '{n} يوم',
        'time.months': '{n} شهر',
        'time.years': '{n} سنة',
        'status.running': 'قيد التوليد',
        'status.completed': 'مكتمل',
        'status.approval': 'بانتظار الموافقة',
        'status.planReview': 'بانتظار تأكيد الخطة',
        'status.question': 'بانتظار الرد',
        'status.subagents': '{n} من الوكلاء الفرعيين قيد التشغيل',
        'schedule.active': 'توجد مهمة مجدولة نشطة',
        'menu.rename': 'إعادة التسمية',
        'menu.wsAlias': 'تعيين اسم مختصر…',
        'menu.delete': 'حذف',
        'menu.revealInExplorer': 'فتح في مستكشف الملفات',
        'menu.fork': 'تفريع',
        'menu.archive': 'أرشفة',
        'menu.renameFolder': 'إعادة تسمية المجلد',
        'menu.renameSgroup': 'إعادة تسمية مجموعة الجلسات',
        'menu.moveToGroup': 'نقل إلى مجموعة…',
        'menu.moveOutGroup': 'إخراج من المجموعة',
        'menu.moveToPgroup': 'نقل إلى مجموعة المشروع…',
        'menu.moveOutPgroup': 'إخراج من مجموعة المشروع',
        'menu.renamePgroup': 'إعادة تسمية مجموعة المشروع',
        'menu.deletePgroup': 'حذف مجموعة المشروع',
        'menu.newChildPgroup': 'إنشاء مجموعة فرعية…',
        'menu.reparentPgroup': 'نقل إلى المجموعة الأصل…',
        'pgroup.newChild.title': 'إنشاء مجموعة فرعية',
        'pgroup.newChild.hint': 'الشرطة المائلة "/" تنشئ مستوى أعمق — تُنشأ المجموعة ضمن مجموعة المشروع هذه',
        'pgroup.reparent.title': 'نقل إلى المجموعة الأصل',
        'pgroup.reparent.hint': 'أدخل المجموعة الأصل؛ استخدم / للتداخل؛ اتركه فارغًا للمستوى الأعلى',
        'pgroup.reparent.self': 'لا يمكن نقل المجموعة إلى نفسها أو إلى مجموعاتها الفرعية',
        'pgroup.move.title': 'نقل إلى مجموعة المشروع',
        'pgroup.move.hint': 'أدخل اسم مجموعة المشروع؛ استخدم / لبناء مستويات؛ اتركه فارغًا للإخراج من مجموعات المشروع',
        'pgroup.rename.title': 'إعادة تسمية مجموعة المشروع',
        'pgroup.delete.title': 'حذف مجموعة المشروع',
        'pgroup.delete.empty': 'حذف مجموعة المشروع "{name}"؟',
        'pgroup.delete.full': 'حذف مجموعة المشروع "{name}"؟ سيعود {n} من مساحات العمل إلى غير المجمعة.',
        'menu.sessionId': 'نسخ معرّف الجلسة',
        'menu.workspacePreset': 'الإعداد المسبق الافتراضي لمساحة العمل…',
        'wsPreset.title': 'تغيير الإعداد المسبق الافتراضي لمساحة العمل',
        'wsPreset.current': 'الإعداد المسبق الافتراضي الحالي',
        'wsPreset.currentUnknown': 'الإعداد المسبق الحالي غير معروف',
        'presetStandardName': 'الوضع القياسي',
        'presetPtcName': 'وضع PTC',
        'presetMinimalName': 'الوضع البسيط',
        'presetCordisName': 'وضع المبدع',
        'wsPreset.createHint': 'لا توجد جلسة جديدة بانتظار في مساحة العمل هذه؛ عند التأكيد سيُجهَّز جلسة جديدة بالإعداد المسبق المختار كافتراضي لمساحة العمل',
        'wsPreset.empty': 'لا توجد إعدادات مسبقة متاحة',
        'wsPreset.loadFailed': 'فشل تحميل قائمة الإعدادات المسبقة',
        'wsPreset.done': 'تم تحديث الإعداد المسبق الافتراضي لمساحة العمل',
        'wsPreset.globalDefault': 'الافتراضي العام',
        'toast.sessionIdCopied': 'تم نسخ معرّف الجلسة',
        'toast.sessionIdCopyFailed': 'فشل النسخ، حاول مجددًا',
        'settings.title': 'مساحات عمل أفضل',
        'settings.desc': 'مظهر شجرة مساحات العمل وتفضيلات الطيّ',
        'settings.expand': 'توسيع',
        'settings.collapse': 'طيّ',
        'settings.group.tree': 'الشجرة والقائمة',
        'settings.group.interaction': 'تفاعل الجلسات',
        'settings.group.appearance': 'المظهر',
        'settings.group.sync': 'المزامنة بين الأجهزة',
        'settings.compactChains': 'دمج السلاسل ذات الفرع الواحد',
        'settings.compactChains.hint': 'تُدمج المستويات ذات الفرع الواحد في سطر واحد، وتتوسع الشجرة تلقائياً عند وجود أكثر من فرع؛ أثناء سحب مساحة عمل تُفكّ السلاسل مؤقتاً إلى مجلدات ليصبح الإفلات ممكناً في أي مستوى؛ تُحفظ حالة التوسيع والمظهر المخصص في هذا المتصفح.',
        'settings.statusPulse': 'مؤشر حالة نابض',
        'settings.statusPulse.hint': 'مؤشرات الحالة التي يخفيها الطيّ (مكتمل أخضر / قيد التشغيل أزرق / بانتظار تفاعل كهرماني) تتصاعد عبر المستويات: تصدر أسطر مساحات العمل والمجلدات وميضاً نابضاً للأيقونة بلون الحالة (وتنبض معها العناوين ذات التوهج المخصص)، وتعرض أسطر مجموعات الجلسات نقطة حالة نابضة؛ مفعّل افتراضياً ويمكن إيقافه هنا.',
        'settings.density': 'كثافة الصفوف',
        'settings.density.compact': 'مضغوط',
        'settings.density.comfortable': 'مريح (افتراضي)',
        'settings.density.roomy': 'واسع',
        'settings.density.hint': 'ارتفاعات الصفوف تتبع الشريط الجانبي الرسمي: «مريح» هو الافتراضي الرسمي؛ «مضغوط» يوفر المساحة العمودية، «واسع» يمنح أهداف لمس أكبر. يسري فوراً ويُحفظ في هذا المتصفح.',
        'settings.showCount': 'شارة عدد الجلسات',
        'settings.showCount.hint': 'أزال الشريط الجانبي الرسمي عدّاد الجلسات لكل مساحة عمل؛ فعّله لإعادته في نهاية الصف (يتنازل لأزرار الصف عند التحويم). معطّل افتراضياً.',
        'settings.workspaceGroup': "تجميع مساحات العمل",
        'settings.workspaceGroup.hint': "مجلدات القرص: التداخل حسب المجلدات الرسمية (أدلة القرص) فقط. القرص + الأسماء: إضافة مجموعات الأسماء بشرطة مائلة فوق شجرة القرص. الأسماء فقط: التجميع بحسب الشرطة المائلة في العناوين وتجاهل تداخل القرص تماماً. تُنقل حالة مفتاح الإصدار السابق تلقائياً.",
        'settings.sessionLimit': "العناصر المعروضة عند التوسيع",
        'settings.sessionLimit.all': "الكل",
        'settings.sessionLimit.hint': "يعرض المجلد أو مساحة العمل الموسعة العناصر الأولى فقط، والبقية خلف سطر «مزيد»؛ تبقى الجلسات المثبتة والجارية والمنتظرة لك مرئية دائماً. الكل = بلا حد.",
        'settings.graft.title': "عناوين تلقائية تحتفظ ببادئة المجموعة",
        'settings.graft.hint': "تجربة 'العناوين التي تتبع المحادثة' تعيد تسمية الجلسات بأسماء بدون مجموعة '/'، فيختفي التقسيم. عند التفعيل يحتفظ هذا العرض بالبادئة الأصلية ويستبدل المقطع الأخير فقط (A/xxx يصبح A/yyyy). إعادة التسمية اليدوية لا تتأثر. مفعّل افتراضيًا.",
        'settings.rowActions': "أزرار تمرير سطر الجلسة",
        'settings.rowActions.hint': "إظهار أزرار التثبيت / الأرشفة السريعة في نهاية سطر الجلسة عند تمرير المؤشر، مطابقة للأسطر الرسمية. عند الإيقاف: تبقى هذه الإجراءات في القائمة فقط. مفعّل افتراضياً.",
        'settings.autoStyle': 'ألوان وأيقونات تلقائية للعناصر الجديدة',
        'settings.autoStyle.hint': 'عند التفعيل يحصل كل جلسة جديدة على لون من لوحة مدمجة، ويحصل كل مساحة عمل جديدة أيضًا على أيقونة. تُسحب الألوان من 13 خانة ثابتة بترتيب عشوائي مع تجنّب التكرار القريب. لكل خانة لونان — أغمق للسمة الفاتحة وأفتح للسمة الداكنة — وكل لون يبلغ تباين ≥4.5 (معيار AA للنص العادي) على خلفية سمته؛ وعند تبديل السمة تُرسم الخانة نفسها تلقائيًا دون أي إعداد. يؤثر فقط على العناصر المنشأة بعد التفعيل، ولا يُستبدل أي سطر نسّقته يدويًا، والإيقاف لا يلغي ما تم تعيينه. معطّل افتراضيًا.',
        'settings.appearance': 'المظهر الافتراضي',
        'settings.appearance.hint': 'تستخدم الأسطر غير المخصصة هذا المظهر؛ حدّ النص مغلق افتراضياً في التثبيتات الجديدة — على السمة النظيفة يبدو كضجيج محفور، فعّله عندما تحتاج إلى صورة خلفية. اترك اللون فارغاً لاتباع السمة.',
        'settings.appearance.reset': 'استعادة المظهر الافتراضي',
        'custom.title': 'تخصيص المظهر',
        'custom.color': 'اللون',
        'custom.glow': 'التوهج',
        'custom.preview': 'معاينة مباشرة',
        'custom.preview.sample': 'مساحة عمل نموذجية',
        'custom.weight': 'سماكة الخط',
        'custom.weight.regular': 'عادي',
        'custom.weight.medium': 'متوسط',
        'custom.weight.semibold': 'شبه عريض',
        'custom.weight.bold': 'عريض',
        'custom.shadow': 'ظل النص',
        'custom.stroke': 'حدّ النص',
        'custom.stroke.hint': 'الحدّ رمادي افتراضياً؛ يمكن اختيار الأسود / الأبيض / أي لون، أو «تلقائي» لاشتقاق اللون المتباين من لون النص (النص الفاتح بحدّ أسود والغامق بحدّ أبيض)؛ يتبع الوضع التلقائي السمة وتبدّل الوضع الفاتح/الداكن في إضافة الخلفية.',
        'custom.strokeWidth': 'سماكة الحدّ',
        'custom.strokeColor': 'لون الحدّ',
        'custom.strokeColor.auto': 'تلقائي',
        'custom.pulse': 'لون نبض الحالة',
        'custom.pulse.auto': 'حسب الحالة',
        'custom.pulse.warning': 'بانتظار الموافقة',
        'custom.pulse.ongoing': 'قيد التشغيل',
        'custom.pulse.done': 'مكتمل',
        'custom.pulse.recurse': 'تطبيق على المجلدات الفرعية',
        'custom.pulse.hint': 'عندما تحتوي مساحة عمل مطوية على جلسات ذات حالة، يتنفّس رمزها حسب الحالة؛ يمكن تلوين كل حالة على حدة والحالات غير المحددة تتبع الألوان الرسمية؛ «تطبيق على المجلدات الفرعية» يمدد الإعدادات إلى المجلدات الفرعية ومساحات العمل تحتها.',
        'custom.sort': "الترتيب",
        'custom.sort.inherit': "اتباع الأصل",
        'custom.sort.manual': "يدوي",
        'custom.sort.updated': "آخر تحديث",
        'custom.sort.recurse': 'تطبيق على المجلدات الفرعية',
        'custom.sort.hint': "آخر تحديث يضع العناصر التي بها أحدث محادثة في الأعلى؛ التطبيق على المجلدات الفرعية يطبق القاعدة نفسها على المجلدات والمجموعات الفرعية.",
        'custom.weak': 'ضعيف',
        'custom.medium': 'متوسط',
        'custom.strong': 'قوي',
        'custom.icon': 'الأيقونة',
        'custom.icon.solid': 'مجلد ممتلئ',
        'custom.icon.outline': 'مجلد مفرّغ',
        'custom.icon.none': 'مخفية',
        'custom.none': 'بلا',
        'custom.reset': 'مسح التخصيص',
        'custom.done': 'تم',
        'settings.on': 'تشغيل',
        'settings.off': 'إيقاف',
      'sync.desc': "يعيش تخصيص المظهر والمفاتيح في متصفح هذا الجهاز، ويجري تبادلها مع الطرف الآخر (الويب / تطبيق سطح المكتب) عبر مخزن إعدادات المضيف. تُكتب التعديلات الجديدة في المضيف تلقائياً، ويكفي أن يضغط الطرف الآخر «جلب»؛ أما بيانات الإصدارات القديمة فتحتاج ضغطة «إرسال» واحدة.",
        'sync.mode.overwrite': 'الكتابة فوق هذا الجهاز',
        'sync.mode.merge': 'دمج الطرفين',
        'sync.pull.desktop': 'الجلب من تطبيق سطح المكتب',
        'sync.pull.web': 'الجلب من الويب',
        'sync.push': 'إرسال بيانات هذا الجهاز',
        'sync.done': 'تمت المزامنة',
        'sync.empty': 'لا توجد بيانات لدى الطرف الآخر بعد',
        'sync.off': 'المزامنة غير متاحة هنا (تحتاج خدمة إعدادات المضيف)',
        'sync.loading': 'الاتصال بإعدادات المضيف…',
        'flow.creating': 'جارٍ الإنشاء…',
        'add.guide.title': "إضافة مساحة عمل داخل التطبيق",
        'add.guide': "لا يوفر هذا المضيف منتقي مجلدات سطح المكتب. استخدم إدخال \"إضافة مساحة عمل\" الرسمي في صفحة الجلسة الجديدة.",
        'heroPicker.error.title': "تعذر إضافة مساحة العمل",
        'heroPicker.retry': "إعادة المحاولة",
        'error.title': 'حدث خطأ ما',
        'cancel': 'إلغاء',
        'create': 'إنشاء',
        'confirm': 'موافق',
        'close': 'إغلاق',
        'ws.rename.title': 'إعادة تسمية مساحة العمل',
        'ws.rename.hint': 'الشرطة المائلة / في الاسم تصنع مستوى المجموعة، مثل web/frontend',
        'ws.alias.title': 'تعيين الاسم المختصر لمساحة العمل',
        'ws.alias.hint': 'يظهر الاسم المختصر قبل الاسم بين 【】؛ اتركه فارغًا لإزالته',
        'ws.delete.title': 'حذف مساحة العمل',
        'ws.delete.body': 'يُزال تسجيل مساحة العمل فقط؛ يبقى الدليل وسجلات الجلسات. هل تريد حذف «{name}»؟',
        'folder.rename.title': 'إعادة تسمية المجموعة',
        'folder.rename.hint': 'تحديث الاسم يعيد تسمية كل مساحات العمل داخل المجموعة',
        'folder.error.empty': 'لا يمكن أن يكون مسار المجموعة فارغاً',
        'group.move.title': 'نقل إلى مجموعة',
        'group.pick': 'اختر مجموعة موجودة',
        'group.delete.title': "حذف المجموعة",
        'group.delete.body': "\"{name}\" مجموعة فارغة؛ لا يمكن التراجع عن الحذف.",
        'menu.deleteGroup': "حذف المجموعة",
      },
      /* locale: de */
      'de': {
        'title': 'Arbeitsbereiche',
        'search.placeholder': 'Arbeitsbereiche oder Sitzungen suchen',
        'add': 'Arbeitsbereich hinzufügen',
        'rail.search': 'Suchen',
        'rail.add': 'Arbeitsbereich hinzufügen',
        'action.reveal': 'Aktuelle Sitzung anzeigen',
        'action.collapseAll': 'Alle Gruppen und Sitzungslisten einklappen',
        'empty': 'Noch keine Arbeitsbereiche',
        'empty.search': 'Keine Treffer',
        'empty.noneArchived': 'Noch keine archivierten Sitzungen',
        'empty.viewOthers': 'Andere Sitzungen anzeigen',
        'shortcut.forkFailed': 'Sitzung konnte nicht geforkt werden. Erneut versuchen.',
        'shortcut.noCompletedTurn': 'Diese Sitzung hat keinen abgeschlossenen Durchlauf',
        'workspace.defaultName': 'Standard-Arbeitsbereich',
        'session.new': 'Neue Sitzung',
        'viewOptions.label': 'Ansichtsoptionen',
        'viewOptions.groupBy': 'Gruppieren',
        'viewOptions.byWorkspace': 'Arbeitsbereiche',
        'viewOptions.byWorkspaceTree': 'Arbeitsbereichsbaum',
        'viewOptions.flat': 'In einer Liste',
        'viewOptions.orderBy': 'Sortieren',
        'viewOptions.manualOrder': 'Manuell',
        'viewOptions.updatedOrder': 'Zuletzt aktualisiert',
        'viewOptions.sessionSlash': 'Sitzungen nach "/" gruppieren',
        'viewOptions.wsGroupBy': "Arbeitsbereiche gruppieren",
        'viewOptions.wsByDisk': "Ordner",
        'viewOptions.wsByDiskSlash': "Ordner + Namen",
        'viewOptions.wsBySlash': "Nur Namen",
        'group.ungrouped': 'Ohne Gruppe',
        'sessions.expand': '{n} Sitzungen einblenden',
        'rows.more': "Noch {n} anzeigen",
        'sessions.collapse': 'Einklappen',
        'time.now': 'gerade eben',
        'time.minutes': '{n} Min.',
        'time.hours': '{n} Std.',
        'time.days': '{n} T.',
        'time.months': '{n} Mon.',
        'time.years': '{n} J.',
        'status.running': 'Wird generiert',
        'status.completed': 'Abgeschlossen',
        'status.approval': 'Wartet auf Freigabe',
        'status.planReview': 'Wartet auf Planprüfung',
        'status.question': 'Wartet auf Antwort',
        'status.subagents': '{n} Unteragenten aktiv',
        'schedule.active': 'Aktive geplante Aufgabe',
        'menu.rename': 'Umbenennen',
        'menu.wsAlias': 'Alias festlegen…',
        'menu.delete': 'Löschen',
        'menu.revealInExplorer': 'Im Explorer anzeigen',
        'menu.fork': 'Abzweigen',
        'menu.archive': 'Archivieren',
        'menu.renameFolder': 'Ordner umbenennen',
        'menu.renameSgroup': 'Sitzungsgruppe umbenennen',
        'menu.moveToGroup': 'In Gruppe verschieben…',
        'menu.moveOutGroup': 'Aus der Gruppe entfernen',
        'menu.moveToPgroup': 'In Projektgruppe verschieben…',
        'menu.moveOutPgroup': 'Aus Projektgruppe entfernen',
        'menu.renamePgroup': 'Projektgruppe umbenennen',
        'menu.deletePgroup': 'Projektgruppe löschen',
        'menu.newChildPgroup': 'Untergruppe erstellen…',
        'menu.reparentPgroup': 'In übergeordnete Gruppe verschieben…',
        'pgroup.newChild.title': 'Untergruppe erstellen',
        'pgroup.newChild.hint': 'Ein „/“ verschachtelt weiter — die Gruppe wird unter dieser Projektgruppe erstellt',
        'pgroup.reparent.title': 'In übergeordnete Gruppe verschieben',
        'pgroup.reparent.hint': 'Übergeordnete Projektgruppe eingeben; / erzeugt Ebenen; leer lassen für die oberste Ebene',
        'pgroup.reparent.self': 'Eine Gruppe kann nicht in sich selbst oder ihre eigenen Untergruppen verschoben werden',
        'pgroup.move.title': 'In Projektgruppe verschieben',
        'pgroup.move.hint': 'Projektgruppenname eingeben; / erzeugt Ebenen; leer lassen, um aus Projektgruppen zu entfernen',
        'pgroup.rename.title': 'Projektgruppe umbenennen',
        'pgroup.delete.title': 'Projektgruppe löschen',
        'pgroup.delete.empty': 'Projektgruppe "{name}" löschen?',
        'pgroup.delete.full': 'Projektgruppe "{name}" löschen? Ihre {n} Arbeitsbereiche kehren zu "Nicht gruppiert" zurück.',
        'menu.sessionId': 'Session-ID kopieren',
        'menu.workspacePreset': 'Workspace-Standardpreset…',
        'wsPreset.title': 'Workspace-Standardpreset ändern',
        'wsPreset.current': 'Aktueller Standardpreset',
        'wsPreset.currentUnknown': 'Aktueller Preset unbekannt',
        'presetStandardName': 'Standardmodus',
        'presetPtcName': 'PTC-Modus',
        'presetMinimalName': 'Minimalmodus',
        'presetCordisName': 'Kreativmodus',
        'wsPreset.createHint': 'Kein wartender Sitzungsentwurf in diesem Workspace; nach dem Bestätigen wird ein neuer Entwurf mit dem gewählten Preset als Workspace-Standard vorbereitet',
        'wsPreset.empty': 'Keine Presets verfügbar',
        'wsPreset.loadFailed': 'Preset-Liste konnte nicht geladen werden',
        'wsPreset.done': 'Workspace-Standardpreset aktualisiert',
        'wsPreset.globalDefault': 'Globaler Standard',
        'toast.sessionIdCopied': 'Session-ID kopiert',
        'toast.sessionIdCopyFailed': 'Kopieren fehlgeschlagen. Bitte erneut versuchen.',
        'settings.title': 'Bessere Arbeitsbereiche',
        'settings.desc': 'Aussehen und Einklappverhalten des Arbeitsbereich-Baums',
        'settings.expand': 'Ausklappen',
        'settings.collapse': 'Einklappen',
        'settings.group.tree': 'Baum & Liste',
        'settings.group.interaction': 'Sitzungsinteraktion',
        'settings.group.appearance': 'Aussehen',
        'settings.group.sync': 'Geräteübergreifende Synchronisierung',
        'settings.compactChains': 'Einzelketten zusammenfassen',
        'settings.compactChains.hint': 'Ebenen mit genau einem Kind werden zu einer Zeile zusammengefasst; bei mehreren Kindern klappt der Baum auf; beim Ziehen eines Arbeitsbereichs klappen die Ketten vorübergehend zum Ordnerbaum auf, sodass jede Ebene als Ziel dient; Klappzustand und eigenes Aussehen bleiben in diesem Browser gespeichert.',
        'settings.statusPulse': 'Status-Pulslicht',
        'settings.statusPulse.hint': 'Vom Einklappen verdeckte Statuspunkte (fertig grün / läuft blau / wartet amber) steigen die Hierarchie hinauf: Arbeitsbereich- und Ordnerzeilen lassen ihr Symbol in der Statusfarbe pulsieren (eigens gefärbte Titel pulsieren mit), Sitzungsgruppen zeigen einen pulsierenden Statuspunkt; standardmäßig an, hier abschaltbar.',
        'settings.density': 'Zeilendichte',
        'settings.density.compact': 'Kompakt',
        'settings.density.comfortable': 'Komfortabel (Standard)',
        'settings.density.roomy': 'Großzügig',
        'settings.density.hint': 'Die Zeilenhöhen folgen der offiziellen Seitenleiste: Komfortabel ist der offizielle Standard; Kompakt spart vertikalen Platz, Großzügig bietet größere Trefferflächen. Wirkt sofort, wird in diesem Browser gespeichert.',
        'settings.showCount': 'Sitzungszähler',
        'settings.showCount.hint': 'Die offizielle Seitenleiste hat den Sitzungszähler entfernt; schalte ihn hier wieder ein (er weicht beim Hover den Zeilenaktionen). Standardmäßig aus.',
        'settings.workspaceGroup': "Arbeitsbereich-Gruppierung",
        'settings.workspaceGroup.hint': "Ordner: verschachtelt nur nach den offiziellen Ordnern (Festplattenpfade). Ordner + Namen: schichtet Namensgruppen über den Ordnerbaum. Nur Namen: gruppiert rein nach Schrägstrichen im Titel und ignoriert die Festplatten-Verschachtelung. Ein früherer Schalterzustand wandert automatisch mit.",
        'settings.sessionLimit': "Einträge beim Aufklappen",
        'settings.sessionLimit.all': "Alle",
        'settings.sessionLimit.hint': "Ein aufgeklappter Ordner oder Arbeitsbereich zeigt zuerst nur seine ersten Einträge, der Rest liegt hinter einer Mehr-Zeile; angeheftete, laufende und auf Sie wartende Sitzungen bleiben immer sichtbar. Alle = unbegrenzt.",
        'settings.graft.title': "Automatische Titel behalten den Gruppenpräfix",
        'settings.graft.hint': "Das Experiment 'Titel, die der Unterhaltung folgen' benennt Sitzungen ohne '/'-Gruppe um, wodurch die Gruppierung verloren geht. Aktiv behält diese Ansicht den ursprünglichen Präfix und tauscht nur das letzte Segment (A/xxx wird A/yyyy). Manuelle Umbenennungen sind nicht betroffen. Standardmäßig aktiv.",
        'settings.rowActions': "Sitzungszeilen-Schnellknöpfe",
        'settings.rowActions.hint': "Zeigt beim Daraufzeigen Schnellknöpfe zum Anheften / Archivieren am Zeilenende – wie die offiziellen Zeilen. Aus: diese Aktionen bleiben nur im Menü. Standardmäßig ein.",
        'settings.autoStyle': 'Automatische Farbe & Symbol für neue Einträge',
        'settings.autoStyle.hint': 'Wenn aktiviert, erhält jede neu erstellte Sitzung eine Farbe aus einer festen Palette und jeder neue Arbeitsbereich zusätzlich ein Symbol. Die 13 festen Plätze werden gemischt mit Vermeidung der letzten Treffer gezogen. Jeder Platz hat zwei Farben — dunkler für das helle Thema, heller für das dunkle — und jede erreicht auf dem Hintergrund ihres eigenen Themas Kontrast ≥4.5 (AA für Fließtext); beim Themewechsel wird derselbe Platz automatisch neu eingefärbt. Nur danach erstellte Einträge werden erfasst; manuell gestaltete Zeilen werden nie überschrieben, und Ausschalten macht Zuweisungen nicht rückgängig. Standardmäßig aus.',
        'settings.appearance': 'Standardaussehen',
        'settings.appearance.hint': 'Zeilen ohne eigene Anpassung nutzen dieses Aussehen; die Textkontur ist bei neuen Installationen standardmäßig aus – auf einem schlichten Thema wirkt sie wie geprägte Ränder, also einschalten, wenn ein Hintergrundbild sie braucht. Bleibt die Farbe leer, folgt sie dem Thema.',
        'settings.appearance.reset': 'Standard wiederherstellen',
        'custom.title': 'Aussehen anpassen',
        'custom.color': 'Farbe',
        'custom.glow': 'Leuchten',
        'custom.preview': 'Live-Vorschau',
        'custom.preview.sample': 'Beispiel-Arbeitsbereich',
        'custom.weight': 'Schriftstärke',
        'custom.weight.regular': 'Normal',
        'custom.weight.medium': 'Mittel',
        'custom.weight.semibold': 'Halbfett',
        'custom.weight.bold': 'Fett',
        'custom.shadow': 'Textschatten',
        'custom.stroke': 'Textkontur',
        'custom.stroke.hint': 'Die Kontur ist standardmäßig grau; wählbar sind Schwarz / Weiß / eine beliebige Farbe oder „Automatisch“, das aus der Textfarbe den Gegenpol ableitet (helle Schrift bekommt eine schwarze Kante, dunkle eine weiße); Automatik folgt dem Hell/Dunkel des Themas und eines Hintergrund-Plugins.',
        'custom.strokeWidth': 'Konturstärke',
        'custom.strokeColor': 'Konturfarbe',
        'custom.strokeColor.auto': 'Automatisch',
        'custom.pulse': 'Status-Pulsfarbe',
        'custom.pulse.auto': 'Nach Status',
        'custom.pulse.warning': 'Wartet auf Freigabe',
        'custom.pulse.ongoing': 'Läuft',
        'custom.pulse.done': 'Fertig',
        'custom.pulse.recurse': 'Auf Unterordner anwenden',
        'custom.pulse.hint': 'Atmet das Symbol eines eingeklappten Arbeitsbereichs je nach Status, lässt sich jeder Status einzeln färben — nicht gesetzte folgen den offiziellen Farben. „Auf Unterordner anwenden“ erstreckt die Einstellungen auf die Unterordner und Arbeitsbereiche darunter.',
        'custom.sort': "Sortierung",
        'custom.sort.inherit': "Übergeordnet übernehmen",
        'custom.sort.manual': "Manuell",
        'custom.sort.updated': "Letzte Aktivität",
        'custom.sort.recurse': 'Auf Unterordner anwenden',
        'custom.sort.hint': "Letzte Aktivität stellt Einträge mit der neuesten Unterhaltung nach oben; „Auf Unterordner anwenden“ gilt auch für Unterordner und Untergruppen.",
        'custom.weak': 'Schwach',
        'custom.medium': 'Mittel',
        'custom.strong': 'Stark',
        'custom.icon': 'Symbol',
        'custom.icon.solid': 'Gefüllter Ordner',
        'custom.icon.outline': 'Umriss-Ordner',
        'custom.icon.none': 'Ausgeblendet',
        'custom.none': 'Keins',
        'custom.reset': 'Anpassung entfernen',
        'custom.done': 'Fertig',
        'settings.on': 'An',
        'settings.off': 'Aus',
      'sync.desc': "Erscheinungsbild-Anpassungen und Schalter leben im Browser dieses Geräts; sie werden über den Host-Einstellungsspeicher mit der anderen Oberfläche (Web / Desktop-App) ausgetauscht. Neue Änderungen werden automatisch zum Host geschrieben — die andere Oberfläche ruft sie nur ab. Vor dieser Version entstandene Daten brauchen einmaliges Senden.",
        'sync.mode.overwrite': 'Dieses Gerät überschreiben',
        'sync.mode.merge': 'Beide Seiten zusammenführen',
        'sync.pull.desktop': 'Von der Desktop-App abrufen',
        'sync.pull.web': 'Aus dem Web abrufen',
        'sync.push': 'Daten dieses Geräts senden',
        'sync.done': 'Synchronisiert',
        'sync.empty': 'Auf der anderen Seite liegen noch keine Daten',
        'sync.off': 'Hier nicht verfügbar (erfordert den Host-Einstellungsdienst)',
        'sync.loading': 'Verbindung zum Host-Einstellungsspeicher…',
        'flow.creating': 'Wird erstellt…',
        'add.guide.title': "Arbeitsbereich in der App hinzufügen",
        'add.guide': "Dieser Host bietet keinen Desktop-Ordnerdialog. Nutze den offiziellen Eintrag „Arbeitsbereich hinzufügen“ auf der Seite „Neue Sitzung“.",
        'heroPicker.error.title': "Arbeitsbereich konnte nicht hinzugefügt werden",
        'heroPicker.retry': "Erneut versuchen",
        'error.title': 'Etwas ist schiefgelaufen',
        'cancel': 'Abbrechen',
        'create': 'Erstellen',
        'confirm': 'OK',
        'close': 'Schließen',
        'ws.rename.title': 'Arbeitsbereich umbenennen',
        'ws.rename.hint': 'Ein / im Namen bildet die Gruppenebene, z. B. web/frontend',
        'ws.alias.title': 'Workspace-Alias festlegen',
        'ws.alias.hint': 'Der Alias erscheint in 【】 vor dem Namen; leer lassen zum Entfernen',
        'ws.delete.title': 'Arbeitsbereich löschen',
        'ws.delete.body': 'Nur die Registrierung wird entfernt; Verzeichnis und Sitzungsprotokolle bleiben erhalten. „{name}“ löschen?',
        'folder.rename.title': 'Ordner umbenennen',
        'folder.rename.hint': 'Umbenennen aktualisiert alle Arbeitsbereichsnamen im Ordner',
        'folder.error.empty': 'Der Ordnerpfad darf nicht leer sein',
        'group.move.title': 'In Gruppe verschieben',
        'group.pick': 'Vorhandene Gruppe wählen',
        'group.delete.title': "Gruppe löschen",
        'group.delete.body': "„{name}\" ist eine leere Gruppe; das Löschen kann nicht rückgängig gemacht werden.",
        'menu.deleteGroup': "Gruppe löschen",
      },
      /* locale: fr */
      'fr': {
        'title': 'Espaces de travail',
        'search.placeholder': 'Rechercher un espace de travail ou une session',
        'add': 'Ajouter un espace de travail',
        'rail.search': 'Rechercher',
        'rail.add': 'Ajouter un espace de travail',
        'action.reveal': 'Révéler la session en cours',
        'action.collapseAll': 'Réduire tous les groupes et listes de sessions',
        'empty': 'Aucun espace de travail',
        'empty.search': 'Aucun résultat',
        'empty.noneArchived': 'Aucune session archivée',
        'empty.viewOthers': 'Voir les autres sessions',
        'shortcut.forkFailed': 'Impossible de dupliquer la session. Réessayez.',
        'shortcut.noCompletedTurn': "Cette session n'a aucun tour terminé",
        'workspace.defaultName': 'Espace de travail par défaut',
        'session.new': 'Nouvelle session',
        'viewOptions.label': 'Options d’affichage',
        'viewOptions.groupBy': 'Regrouper par',
        'viewOptions.byWorkspace': 'Espaces de travail',
        'viewOptions.byWorkspaceTree': 'Arborescence des espaces',
        'viewOptions.flat': 'En une liste',
        'viewOptions.orderBy': 'Trier par',
        'viewOptions.manualOrder': 'Manuel',
        'viewOptions.updatedOrder': 'Dernière mise à jour',
        'viewOptions.sessionSlash': 'Grouper les sessions par « / »',
        'viewOptions.wsGroupBy': "Regrouper les espaces",
        'viewOptions.wsByDisk': "Dossiers disque",
        'viewOptions.wsByDiskSlash': "Disque + noms",
        'viewOptions.wsBySlash': "Noms seuls",
        'group.ungrouped': 'Sans groupe',
        'sessions.expand': 'Afficher {n} sessions',
        'rows.more': "Afficher {n} de plus",
        'sessions.collapse': 'Réduire',
        'time.now': 'à l\'instant',
        'time.minutes': '{n} min',
        'time.hours': '{n} h',
        'time.days': '{n} j',
        'time.months': '{n} mois',
        'time.years': '{n} an(s)',
        'status.running': 'Génération en cours',
        'status.completed': 'Terminé',
        'status.approval': 'En attente d\'approbation',
        'status.planReview': 'En attente de validation du plan',
        'status.question': 'En attente de réponse',
        'status.subagents': '{n} sous-agents en cours',
        'schedule.active': 'Tâche planifiée active',
        'menu.rename': 'Renommer',
        'menu.wsAlias': 'Définir un alias…',
        'menu.delete': 'Supprimer',
        'menu.revealInExplorer': "Afficher dans l'explorateur",
        'menu.fork': 'Bifurquer',
        'menu.archive': 'Archiver',
        'menu.renameFolder': 'Renommer le dossier',
        'menu.renameSgroup': 'Renommer le groupe de sessions',
        'menu.moveToGroup': 'Déplacer vers le groupe…',
        'menu.moveOutGroup': 'Retirer du groupe',
        'menu.moveToPgroup': 'Déplacer vers le groupe de projets…',
        'menu.moveOutPgroup': 'Retirer du groupe de projets',
        'menu.renamePgroup': 'Renommer le groupe de projets',
        'menu.deletePgroup': 'Supprimer le groupe de projets',
        'menu.newChildPgroup': 'Nouveau sous-groupe…',
        'menu.reparentPgroup': 'Déplacer vers le groupe parent…',
        'pgroup.newChild.title': 'Nouveau sous-groupe',
        'pgroup.newChild.hint': 'Un « / » imbrique davantage — le groupe est créé sous ce groupe de projets',
        'pgroup.reparent.title': 'Déplacer vers le groupe parent',
        'pgroup.reparent.hint': 'Saisissez un groupe parent ; utilisez / pour imbriquer ; laissez vide pour le niveau racine',
        'pgroup.reparent.self': 'Un groupe ne peut pas être déplacé dans lui-même ou ses propres sous-groupes',
        'pgroup.move.title': 'Déplacer vers le groupe de projets',
        'pgroup.move.hint': 'Saisissez un nom de groupe de projets ; utilisez / pour imbriquer ; laissez vide pour sortir des groupes',
        'pgroup.rename.title': 'Renommer le groupe de projets',
        'pgroup.delete.title': 'Supprimer le groupe de projets',
        'pgroup.delete.empty': 'Supprimer le groupe de projets « {name} » ?',
        'pgroup.delete.full': 'Supprimer le groupe de projets « {name} » ? Ses {n} espaces de travail retourneront dans Non groupé.',
        'menu.sessionId': 'Copier l’ID de session',
        'menu.workspacePreset': 'Préréglage par défaut du workspace…',
        'wsPreset.title': 'Modifier le préréglage par défaut du workspace',
        'wsPreset.current': 'Préréglage par défaut actuel',
        'wsPreset.currentUnknown': 'Préréglage actuel inconnu',
        'presetStandardName': 'Mode standard',
        'presetPtcName': 'Mode PTC',
        'presetMinimalName': 'Mode minimal',
        'presetCordisName': 'Mode créateur',
        'wsPreset.createHint': 'Aucune nouvelle session en attente dans ce workspace ; la confirmation prépare une nouvelle session avec le préréglage choisi comme valeur par défaut',
        'wsPreset.empty': 'Aucun préréglage disponible',
        'wsPreset.loadFailed': 'Échec du chargement de la liste des préréglages',
        'wsPreset.done': 'Préréglage par défaut du workspace mis à jour',
        'wsPreset.globalDefault': 'global par défaut',
        'toast.sessionIdCopied': 'ID de session copié',
        'toast.sessionIdCopyFailed': 'Échec de la copie. Veuillez réessayer.',
        'settings.title': 'Espaces de travail améliorés',
        'settings.desc': 'Apparence et repli de l\'arborescence des espaces de travail',
        'settings.expand': 'Développer',
        'settings.collapse': 'Réduire',
        'settings.group.tree': 'Arborescence et liste',
        'settings.group.interaction': 'Interactions de session',
        'settings.group.appearance': 'Apparence',
        'settings.group.sync': 'Synchronisation entre appareils',
        'settings.compactChains': 'Fusionner les chaînes à un seul enfant',
        'settings.compactChains.hint': 'Les niveaux à un seul enfant se fusionnent en une ligne; dès qu\'il y a plusieurs enfants, l\'arborescence se déploie; pendant le glisser-déposer d\'un espace de travail, les chaînes se déploient temporairement en dossiers pour permettre le dépôt à n\'importe quel niveau; l\'état déplié et l\'apparence personnalisée sont conservés dans ce navigateur.',
        'settings.statusPulse': 'Voyant d\'état pulsant',
        'settings.statusPulse.hint': 'Les voyants masqués par le repli (terminé vert / en cours bleu / en attente ambre) remontent la hiérarchie: les lignes d\'espace de travail et de dossier font pulser leur icône dans la couleur d\'état (les titres à lueur personnalisée pulsent aussi), les lignes de groupe de sessions affichent un voyant pulsant; activé par défaut, désactivable ici.',
        'settings.density': 'Densité des lignes',
        'settings.density.compact': 'Compact',
        'settings.density.comfortable': 'Confortable (par défaut)',
        'settings.density.roomy': 'Spacieux',
        'settings.density.hint': 'Les hauteurs de lignes suivent la barre latérale officielle : Confortable est la valeur officielle ; Compact gagne de la place verticale, Spacieux offre de plus grandes cibles. Effectif immédiatement, enregistré dans ce navigateur.',
        'settings.showCount': 'Compteur de sessions',
        'settings.showCount.hint': 'La barre officielle a retiré le compteur de sessions ; réactivez-le ici (il s\'efface devant les actions au survol). Désactivé par défaut.',
        'settings.workspaceGroup': "Regroupement des espaces",
        'settings.workspaceGroup.hint': "Dossiers disque : imbrique uniquement selon les dossiers officiels (répertoires disque). Disque + noms : ajoute les groupes de noms par barre oblique au-dessus de l’arborescence disque. Noms seuls : regroupe uniquement par barre oblique dans les titres et ignore l’imbrication disque. L’état de l’ancien interrupteur migre automatiquement.",
        'settings.sessionLimit': "Éléments affichés à l’ouverture",
        'settings.sessionLimit.all': "Tout",
        'settings.sessionLimit.hint': "Un dossier ou un espace ouvert n’affiche d’abord que ses premiers éléments, le reste derrière une ligne afficher-plus ; les sessions épinglées, en cours et en attente restent toujours visibles. Tout = sans limite.",
        'settings.graft.title': "Les titres automatiques gardent le préfixe de groupe",
        'settings.graft.hint': "L'expérience 'titres qui suivent la conversation' renomme les sessions sans le groupe '/', ce qui dissout le groupement. Activé, cette vue conserve le préfixe d'origine et ne remplace que le dernier segment (A/xxx devient A/yyyy). Les renommages manuels ne sont pas affectés. Activé par défaut.",
        'settings.rowActions': "Boutons de survol des sessions",
        'settings.rowActions.hint': "Affiche des boutons rapides d’épinglage / d’archivage en fin de ligne au survol, comme les lignes officielles. Désactivé : ces actions restent dans le menu uniquement. Activé par défaut.",
        'settings.autoStyle': 'Couleur et icône automatiques pour les nouveaux éléments',
        'settings.autoStyle.hint': 'Activé, chaque nouvelle session reçoit une couleur de la palette intégrée et chaque nouvel espace de travail aussi une icône. Les 13 emplacements fixes sont tirés par mélange avec évitement des derniers tirages. Chaque emplacement a deux couleurs — plus sombre pour le thème clair, plus claire pour le thème sombre — et chacune atteint un contraste ≥4,5 (AA pour le texte courant) sur le fond de son propre thème ; changer de thème recolore le même emplacement automatiquement. Seuls les éléments créés après l’activation sont traités ; les lignes personnalisées à la main ne sont jamais écrasées et désactiver n’annule pas les attributions. Désactivé par défaut.',
        'settings.appearance': 'Apparence par défaut',
        'settings.appearance.hint': 'Les lignes sans personnalisation utilisent cette apparence; le contour du texte est désactivé par défaut sur les nouvelles installations — sur un thème épuré il fait plutôt bruit de relief, activez-le quand une image de fond le réclame. Laissez la couleur vide pour suivre le thème.',
        'settings.appearance.reset': 'Rétablir l\'apparence par défaut',
        'custom.title': 'Personnaliser l\'apparence',
        'custom.color': 'Couleur',
        'custom.glow': 'Lueur',
        'custom.preview': 'Aperçu en direct',
        'custom.preview.sample': 'Exemple d\'espace de travail',
        'custom.weight': 'Graisse de la police',
        'custom.weight.regular': 'Normal',
        'custom.weight.medium': 'Moyen',
        'custom.weight.semibold': 'Semi-gras',
        'custom.weight.bold': 'Gras',
        'custom.shadow': 'Ombre du texte',
        'custom.stroke': 'Contour du texte',
        'custom.stroke.hint': 'Le contour est gris par défaut; choisissez noir / blanc / une couleur quelconque, ou « Auto » pour dériver le pôle contrasté de la couleur du texte (texte clair: liseré noir, texte foncé: liseré blanc); Auto suit le thème et le passage clair/sombre d\'un plugin d\'arrière-plan.',
        'custom.strokeWidth': 'Épaisseur du contour',
        'custom.strokeColor': 'Couleur du contour',
        'custom.strokeColor.auto': 'Auto',
        'custom.pulse': "Couleur du voyant d'état",
        'custom.pulse.auto': "Selon l'état",
        'custom.pulse.warning': "En attente d'approbation",
        'custom.pulse.ongoing': 'En cours',
        'custom.pulse.done': 'Terminé',
        'custom.pulse.recurse': 'Appliquer aux sous-dossiers',
        'custom.pulse.hint': "Quand un espace de travail replié contient des sessions avec un état, son icône respire selon l'état; chaque état se colore séparément — les états non définis suivent les couleurs officielles. « Appliquer aux sous-dossiers » étend les réglages aux sous-dossiers et espaces de travail en dessous.",
        'custom.sort': "Tri",
        'custom.sort.inherit': "Hériter du parent",
        'custom.sort.manual': "Manuel",
        'custom.sort.updated': "Dernière activité",
        'custom.sort.recurse': 'Appliquer aux sous-dossiers',
        'custom.sort.hint': "Dernière activité place en haut les entrées dont la conversation est la plus récente ; appliquer aux sous-dossiers étend la même règle aux sous-dossiers et sous-groupes.",
        'custom.weak': 'Faible',
        'custom.medium': 'Moyen',
        'custom.strong': 'Fort',
        'custom.icon': 'Icône',
        'custom.icon.solid': 'Dossier plein',
        'custom.icon.outline': 'Dossier vide',
        'custom.icon.none': 'Masquée',
        'custom.none': 'Aucune',
        'custom.reset': 'Effacer la personnalisation',
        'custom.done': 'Terminé',
        'settings.on': 'Activé',
        'settings.off': 'Désactivé',
      'sync.desc': "Les personnalisations d'apparence et les interrupteurs vivent dans le navigateur de cet appareil ; ils s'échangent avec l'autre surface (web / application de bureau) via le magasin de paramètres de l'hôte. Les nouvelles modifications sont écrites automatiquement vers l'hôte — l'autre surface se contente de récupérer. Les données antérieures à cette version nécessitent un envoi explicite.",
        'sync.mode.overwrite': 'Écraser cet appareil',
        'sync.mode.merge': 'Fusionner les deux côtés',
        'sync.pull.desktop': 'Récupérer depuis l\'application de bureau',
        'sync.pull.web': 'Récupérer depuis le web',
        'sync.push': 'Envoyer les données de cet appareil',
        'sync.done': 'Synchronisé',
        'sync.empty': 'Aucune donnée à récupérer de l\'autre côté',
        'sync.off': 'Synchronisation indisponible ici (service de réglages de l\'hôte requis)',
        'sync.loading': 'Connexion aux réglages de l\'hôte…',
        'flow.creating': 'Création…',
        'add.guide.title': "Ajouter un espace de travail dans l’application",
        'add.guide': "Cet hôte n’a pas de sélecteur de dossier natif. Utilisez l’entrée officielle « Ajouter un espace de travail » sur la page Nouvelle session.",
        'heroPicker.error.title': "Impossible d'ajouter l'espace de travail",
        'heroPicker.retry': "Réessayer",
        'error.title': 'Une erreur est survenue',
        'cancel': 'Annuler',
        'create': 'Créer',
        'confirm': 'OK',
        'close': 'Fermer',
        'ws.rename.title': 'Renommer l\'espace de travail',
        'ws.rename.hint': 'Un / dans le nom crée le groupe, par ex. web/frontend',
        'ws.alias.title': 'Définir l\'alias de l\'espace de travail',
        'ws.alias.hint': 'L\'alias apparaît avant le nom, entre 【】 ; laisser vide pour le retirer',
        'ws.delete.title': 'Supprimer l\'espace de travail',
        'ws.delete.body': 'Seule l\'inscription est supprimée; le dossier et les journaux de session sont conservés. Supprimer « {name} » ?',
        'folder.rename.title': 'Renommer le dossier',
        'folder.rename.hint': 'Le renommage met à jour tous les espaces de travail du dossier',
        'folder.error.empty': 'Le chemin du dossier ne doit pas être vide',
        'group.move.title': 'Déplacer vers le groupe',
        'group.pick': 'Choisir un groupe existant',
        'group.delete.title': "Supprimer le groupe",
        'group.delete.body': "« {name} » est un groupe vide ; la suppression est irréversible.",
        'menu.deleteGroup': "Supprimer le groupe",
      },
      /* locale: hi */
      'hi': {
        'title': 'कार्यस्थान',
        'search.placeholder': 'कार्यस्थान या सत्र खोजें',
        'add': 'कार्यस्थान जोड़ें',
        'rail.search': 'खोजें',
        'rail.add': 'कार्यस्थान जोड़ें',
        'action.reveal': 'वर्तमान सत्र पर जाएँ',
        'action.collapseAll': 'सभी समूह और सत्र सूचियाँ संक्षिप्त करें',
        'empty': 'अभी कोई कार्यस्थान नहीं',
        'empty.search': 'कोई मेल खाता परिणाम नहीं',
        'empty.noneArchived': 'अभी कोई संग्रहीत सत्र नहीं',
        'empty.viewOthers': 'अन्य सत्र देखें',
        'shortcut.forkFailed': 'सत्र को फ़ोर्क नहीं किया जा सका। पुनः प्रयास करें।',
        'shortcut.noCompletedTurn': 'इस सत्र में कोई पूर्ण चक्र नहीं है',
        'workspace.defaultName': 'डिफ़ॉल्ट कार्यस्थान',
        'session.new': 'नया सत्र',
        'viewOptions.label': 'दृश्य विकल्प',
        'viewOptions.groupBy': 'समूहीकरण',
        'viewOptions.byWorkspace': 'कार्यक्षेत्र अनुसार',
        'viewOptions.byWorkspaceTree': 'कार्यक्षेत्र ट्री अनुसार',
        'viewOptions.flat': 'एक सूची में',
        'viewOptions.orderBy': 'क्रम',
        'viewOptions.manualOrder': 'मैन्युअल',
        'viewOptions.updatedOrder': 'हाल का अपडेट',
        'viewOptions.sessionSlash': 'सत्रों को "/" से समूहित करें',
        'viewOptions.wsGroupBy': "वर्कस्पेस समूहीकरण",
        'viewOptions.wsByDisk': "डिस्क फ़ोल्डर",
        'viewOptions.wsByDiskSlash': "डिस्क + नाम",
        'viewOptions.wsBySlash': "केवल नाम",
        'group.ungrouped': 'बिना समूह',
        'sessions.expand': '{n} सत्र दिखाएँ',
        'rows.more': "{n} और दिखाएँ",
        'sessions.collapse': 'समेटें',
        'time.now': 'अभी-अभी',
        'time.minutes': '{n} मिनट',
        'time.hours': '{n} घंटे',
        'time.days': '{n} दिन',
        'time.months': '{n} महीने',
        'time.years': '{n} वर्ष',
        'status.running': 'बन रहा है',
        'status.completed': 'पूर्ण',
        'status.approval': 'स्वीकृति की प्रतीक्षा',
        'status.planReview': 'योजना पुष्टि की प्रतीक्षा',
        'status.question': 'उत्तर की प्रतीक्षा',
        'status.subagents': '{n} उप-एजेंट चल रहे हैं',
        'schedule.active': 'सक्रिय निर्धारित कार्य मौजूद',
        'menu.rename': 'नाम बदलें',
        'menu.wsAlias': 'संक्षिप्त नाम सेट करें…',
        'menu.delete': 'हटाएँ',
        'menu.revealInExplorer': 'फ़ाइल एक्सप्लोरर में दिखाएँ',
        'menu.fork': 'शाखा बनाएँ',
        'menu.archive': 'संग्रह करें',
        'menu.renameFolder': 'फ़ोल्डर का नाम बदलें',
        'menu.renameSgroup': 'सत्र समूह का नाम बदलें',
        'menu.moveToGroup': 'समूह में ले जाएँ…',
        'menu.moveOutGroup': 'समूह से बाहर निकालें',
        'menu.moveToPgroup': 'प्रोजेक्ट समूह में ले जाएँ…',
        'menu.moveOutPgroup': 'प्रोजेक्ट समूह से बाहर निकालें',
        'menu.renamePgroup': 'प्रोजेक्ट समूह का नाम बदलें',
        'menu.deletePgroup': 'प्रोजेक्ट समूह हटाएँ',
        'menu.newChildPgroup': 'नया उपसमूह बनाएँ…',
        'menu.reparentPgroup': 'मूल समूह में ले जाएँ…',
        'pgroup.newChild.title': 'नया उपसमूह बनाएँ',
        'pgroup.newChild.hint': '"/" और गहरा स्तर बनाता है — समूह इस प्रोजेक्ट समूह के अंदर बनेगा',
        'pgroup.reparent.title': 'मूल समूह में ले जाएँ',
        'pgroup.reparent.hint': 'मूल समूह का नाम लिखें; नेस्टिंग के लिए / का उपयोग करें; शीर्ष स्तर के लिए खाली छोड़ें',
        'pgroup.reparent.self': 'समूह को स्वयं या अपने उपसमूहों में नहीं ले जा सकते',
        'pgroup.move.title': 'प्रोजेक्ट समूह में ले जाएँ',
        'pgroup.move.hint': 'प्रोजेक्ट समूह का नाम लिखें; स्तरों के लिए / का उपयोग करें; समूहों से बाहर निकालने के लिए खाली छोड़ें',
        'pgroup.rename.title': 'प्रोजेक्ट समूह का नाम बदलें',
        'pgroup.delete.title': 'प्रोजेक्ट समूह हटाएँ',
        'pgroup.delete.empty': 'प्रोजेक्ट समूह "{name}" हटाएँ?',
        'pgroup.delete.full': 'प्रोजेक्ट समूह "{name}" हटाएँ? इसके {n} वर्कस्पेस अनग्रुप्ड में लौट आएँगे।',
        'menu.sessionId': 'सेशन आईडी कॉपी करें',
        'menu.workspacePreset': 'वर्कस्पेस डिफ़ॉल्ट प्रीसेट…',
        'wsPreset.title': 'वर्कस्पेस डिफ़ॉल्ट प्रीसेट बदलें',
        'wsPreset.current': 'वर्तमान डिफ़ॉल्ट प्रीसेट',
        'wsPreset.currentUnknown': 'वर्तमान प्रीसेट अज्ञात',
        'presetStandardName': 'मानक मोड',
        'presetPtcName': 'PTC मोड',
        'presetMinimalName': 'मिनिमल मोड',
        'presetCordisName': 'क्रिएटर मोड',
        'wsPreset.createHint': 'इस वर्कस्पेस में कोई प्रतीक्षारत नया सेशन नहीं है; पुष्टि करने पर चयनित प्रीसेट के साथ एक नया सेशन वर्कस्पेस डिफ़ॉल्ट के रूप में तैयार किया जाएगा',
        'wsPreset.empty': 'कोई प्रीसेट उपलब्ध नहीं',
        'wsPreset.loadFailed': 'प्रीसेट सूची लोड करने में विफल',
        'wsPreset.done': 'वर्कस्पेस डिफ़ॉल्ट प्रीसेट अपडेट हुआ',
        'wsPreset.globalDefault': 'वैश्विक डिफ़ॉल्ट',
        'toast.sessionIdCopied': 'सेशन आईडी कॉपी हो गई',
        'toast.sessionIdCopyFailed': 'कॉपी विफल रहा, कृपया पुनः प्रयास करें',
        'settings.title': 'बेहतर कार्यस्थान',
        'settings.desc': 'कार्यस्थान वृक्ष का रूप और समेटने की प्राथमिकताएँ',
        'settings.expand': 'फैलाएँ',
        'settings.collapse': 'समेटें',
        'settings.group.tree': 'ट्री और सूची',
        'settings.group.interaction': 'सेशन इंटरैक्शन',
        'settings.group.appearance': 'उपस्थिति',
        'settings.group.sync': 'उपकरणों के बीच समन्वयन',
        'settings.compactChains': 'एकल-संतान श्रृंखलाएँ मिलाएँ',
        'settings.compactChains.hint': 'जिन स्तरों पर केवल एक संतान होती है वे एक पंक्ति में मिल जाते हैं; कई संतानें होने पर वृक्ष खुल जाता है; कार्यस्थान खींचते समय श्रृंखलाएँ अस्थायी रूप से फ़ोल्डरों में खुल जाती हैं ताकि किसी भी स्तर पर छोड़ा जा सके; खुलने की स्थिति और अनुकूलित रूप इसी ब्राउज़र में सहेजे जाते हैं।',
        'settings.statusPulse': 'स्थिति की साँस लेती बत्ती',
        'settings.statusPulse.hint': 'समेटने से छिपी स्थिति बत्तियाँ (पूर्ण हरी / चल रहा नीली / प्रतीक्षारत अंबर) पदानुक्रम में ऊपर उठती हैं: कार्यस्थान और फ़ोल्डर पंक्तियों का चिह्न स्थिति के रंग में साँस लेता है (अनुकूलित चमक वाले शीर्षक भी साथ साँस लेते हैं), सत्र समूह पंक्तियों पर साँस लेता स्थिति बिंदु दिखता है; डिफ़ॉल्ट रूप से चालू, यहाँ बंद किया जा सकता है।',
        'settings.density': 'पंक्ति घनत्व',
        'settings.density.compact': 'संकुचित',
        'settings.density.comfortable': 'आरामदायक (डिफ़ॉल्ट)',
        'settings.density.roomy': 'विस्तृत',
        'settings.density.hint': 'पंक्ति ऊँचाइयाँ आधिकारिक साइडबार के अनुसार: आरामदायक आधिकारिक डिफ़ॉल्ट है; संकुचित ऊर्ध्वाधर जगह बचाता है, विस्तृत बड़े क्लिक क्षेत्र देता है। तुरंत लागू, इस ब्राउज़र में सहेजा जाता है।',
        'settings.showCount': 'सेशन गिनती बैज',
        'settings.showCount.hint': 'आधिकारिक साइडबार ने सेशन गिनती हटा दी; इसे पंक्ति के अंत में वापस लाने के लिए चालू करें (होवर पर पंक्ति क्रियाओं को जगह देता है)। डिफ़ॉल्ट रूप से बंद।',
        'settings.workspaceGroup': "वर्कस्पेस समूहीकरण",
        'settings.workspaceGroup.hint': "डिस्क फ़ोल्डर: केवल आधिकारिक फ़ोल्डर (डिस्क निर्देशिका) से नेस्ट। डिस्क + नाम: डिस्क ट्री के ऊपर स्लैश नाम समूह जोड़ता है। केवल नाम: केवल शीर्षक के स्लैश से समूहित करता है, डिस्क नेस्टिंग की अनदेखी करता है। पुराने स्विच की स्थिति स्वतः माइग्रेट होती है।",
        'settings.sessionLimit': "विस्तार पर दिखने वाले आइटम",
        'settings.sessionLimit.all': "सभी",
        'settings.sessionLimit.hint': "विस्तारित फ़ोल्डर या वर्कस्पेस पहले केवल शुरुआती आइटम दिखाता है, बाकी एक और-दिखाएँ पंक्ति के पीछे; पिन किए गए, चल रहे और आपकी प्रतीक्षा में सेशन सदा दिखते हैं। सभी = असीमित।",
        'settings.graft.title': "स्वतः शीर्षक समूह उपसर्ग रखते हैं",
        'settings.graft.hint': "'बातचीत के अनुसार शीर्षक' प्रयोग सत्रों का नाम बिना '/' समूह के बदल देता है, जिससे समूहन टूट जाता है। चालू होने पर यह दृश्य मूल उपसर्ग रखता है और केवल अंतिम खंड बदलता है (A/xxx → A/yyyy)। मैन्युअल नाम बदलना प्रभावित नहीं होता। डिफ़ॉल्ट रूप से चालू।",
        'settings.rowActions': "सेशन पंक्ति होवर बटन",
        'settings.rowActions.hint': "होवर करने पर सेशन पंक्ति के अंत में पिन / आर्काइव क्विक बटन दिखाता है, आधिकारिक पंक्तियों जैसा। बंद: ये क्रियाएँ केवल मेनू में रहती हैं। डिफ़ॉल्ट रूप से चालू।",
        'settings.autoStyle': 'नए आइटम के लिए स्वचालित रंग और आइकन',
        'settings.autoStyle.hint': 'चालू होने पर हर नए सत्र को अंतर्निहित पैलेट से एक रंग मिलता है और हर नए कार्यस्थान को एक आइकन भी। 13 स्थिर स्लॉट शफ़ल और हाल के दोहराव से बचाकर निकाले जाते हैं। हर स्लॉट में दो रंग हैं — हल्की थीम के लिए गहरा और गहरी थीम के लिए हल्का — और हर रंग अपनी थीम की पृष्ठभूमि पर ≥4.5 कंट्रास्ट (सामान्य पाठ के लिए AA) रखता है; थीम बदलने पर वही स्लॉट अपने आप रंग बदल लेता है। केवल चालू करने के बाद बने आइटम प्रभावित होते हैं; हाथ से सजाई गई पंक्तियाँ कभी नहीं बदली जातीं और बंद करने पर पहले दिए रंग हटते नहीं। डिफ़ॉल्ट रूप से बंद।',
        'settings.appearance': 'डिफ़ॉल्ट रूप',
        'settings.appearance.hint': 'जिन पंक्तियों को अलग से अनुकूलित नहीं किया गया वे यह रूप इस्तेमाल करती हैं; पाठ की रूपरेखा नए इंस्टॉलेशन में डिफ़ॉल्ट रूप से बंद है — साफ़ थीम पर यह उभरा हुआ शोर जैसी लगती है, पृष्ठभूमि छवि की ज़रूरत होने पर इसे चालू करें। रंग खाली छोड़ने पर वह थीम का अनुसरण करता है।',
        'settings.appearance.reset': 'डिफ़ॉल्ट रूप पर लौटें',
        'custom.title': 'रूप अनुकूलित करें',
        'custom.color': 'रंग',
        'custom.glow': 'चमक',
        'custom.preview': 'लाइव पूर्वावलोकन',
        'custom.preview.sample': 'नमूना कार्यस्थान',
        'custom.weight': 'अक्षर की मोटाई',
        'custom.weight.regular': 'सामान्य',
        'custom.weight.medium': 'मध्यम',
        'custom.weight.semibold': 'अर्ध-मोटा',
        'custom.weight.bold': 'मोटा',
        'custom.shadow': 'पाठ की छाया',
        'custom.stroke': 'पाठ की रूपरेखा',
        'custom.stroke.hint': 'रूपरेखा डिफ़ॉल्ट रूप से धूसर है; इसे काला / सफ़ेद / कोई भी रंग बनाया जा सकता है, या «स्वतः» चुनकर पाठ के रंग से विपरीत रंग निकाला जा सकता है (हल्के पाठ पर काला किनारा, गहरे पाठ पर सफ़ेद); स्वतः मोड थीम और पृष्ठभूमि प्लगइन के उजले/गहरे बदलाव का अनुसरण करता है।',
        'custom.strokeWidth': 'रूपरेखा की मोटाई',
        'custom.strokeColor': 'रूपरेखा का रंग',
        'custom.strokeColor.auto': 'स्वतः',
        'custom.pulse': 'स्थिति चमक रंग',
        'custom.pulse.auto': 'स्थिति के अनुसार',
        'custom.pulse.warning': 'प्रतीक्षारत',
        'custom.pulse.ongoing': 'चल रहा है',
        'custom.pulse.done': 'पूर्ण',
        'custom.pulse.recurse': 'उपफ़ोल्डरों पर लागू करें',
        'custom.pulse.hint': 'जब समेटे कार्यक्षेत्र में स्थिति वाले सत्र हों, तो उसका चिह्न स्थिति के अनुसार साँस लेता है; हर स्थिति का रंग अलग सेट करें — अनसेट स्थितियाँ आधिकारिक रंगों का अनुसरण करती हैं। "उपफ़ोल्डरों पर लागू करें" सेटिंग को नीचे के उपफ़ोल्डरों और कार्यक्षेत्रों तक फैलाता है।',
        'custom.sort': "क्रम",
        'custom.sort.inherit': "मूल से लें",
        'custom.sort.manual': "मैनुअल",
        'custom.sort.updated': "नवीनतम गतिविधि",
        'custom.sort.recurse': 'उपफ़ोल्डरों पर लागू करें',
        'custom.sort.hint': "नवीनतम गतिविधि सबसे हाल की बातचीत वाले आइटम ऊपर रखती है; उपफ़ोल्डरों पर लागू करने से वही नियम उपफ़ोल्डरों और उपसमूहों पर भी लागू होता है।",
        'custom.weak': 'हल्का',
        'custom.medium': 'मध्यम',
        'custom.strong': 'तीव्र',
        'custom.icon': 'चिह्न',
        'custom.icon.solid': 'भरा फ़ोल्डर',
        'custom.icon.outline': 'रूपरेखा फ़ोल्डर',
        'custom.icon.none': 'छिपा हुआ',
        'custom.none': 'कुछ नहीं',
        'custom.reset': 'अनुकूलन हटाएँ',
        'custom.done': 'हो गया',
        'settings.on': 'चालू',
        'settings.off': 'बंद',
      'sync.desc': "रूप अनुकूलन और टॉगल इस डिवाइस के ब्राउज़र में रहते हैं; वे होस्ट सेटिंग्स स्टोर के माध्यम से दूसरी सतह (वेब / डेस्कटॉप ऐप) के साथ आदान-प्रदान होते हैं। नए बदलाव स्वचालित रूप से होस्ट पर लिखे जाते हैं — दूसरी सतह को बस खींचना है। इस संस्करण से पहले के डेटा को एक बार भेजना होगा।",
        'sync.mode.overwrite': 'इस उपकरण को अधिलेखित करें',
        'sync.mode.merge': 'दोनों सिरे मिलाएँ',
        'sync.pull.desktop': 'डेस्कटॉप ऐप से प्राप्त करें',
        'sync.pull.web': 'वेब से प्राप्त करें',
        'sync.push': 'इस उपकरण का डेटा भेजें',
        'sync.done': 'समन्वित',
        'sync.empty': 'दूसरे सिरे पर अभी कोई डेटा नहीं',
        'sync.off': 'यहाँ समन्वयन उपलब्ध नहीं (होस्ट सेटिंग सेवा चाहिए)',
        'sync.loading': 'होस्ट सेटिंग से जुड़ रहे हैं…',
        'flow.creating': 'बनाया जा रहा है…',
        'add.guide.title': "ऐप में कार्यस्थान जोड़ें",
        'add.guide': "इस होस्ट में डेस्कटॉप फ़ोल्डर चयनकर्ता नहीं है। नए सत्र पृष्ठ पर आधिकारिक \"कार्यस्थान जोड़ें\" प्रविष्टि का उपयोग करें।",
        'heroPicker.error.title': "कार्यस्थान जोड़ा नहीं जा सका",
        'heroPicker.retry': "पुनः प्रयास करें",
        'error.title': 'कुछ गड़बड़ हो गई',
        'cancel': 'रद्द करें',
        'create': 'बनाएँ',
        'confirm': 'ठीक है',
        'close': 'बंद करें',
        'ws.rename.title': 'कार्यस्थान का नाम बदलें',
        'ws.rename.hint': 'नाम में / समूह स्तर बनाता है, जैसे web/frontend',
        'ws.alias.title': 'कार्यक्षेत्र का संक्षिप्त नाम सेट करें',
        'ws.alias.hint': 'संक्षिप्त नाम नाम से पहले 【】 में दिखता है; हटाने के लिए खाली छोड़ें',
        'ws.delete.title': 'कार्यस्थान हटाएँ',
        'ws.delete.body': 'केवल पंजीकरण हटता है; निर्देशिका और सत्र लॉग बने रहते हैं। «{name}» हटाएँ?',
        'folder.rename.title': 'समूह का नाम बदलें',
        'folder.rename.hint': 'नाम बदलने पर समूह के सभी कार्यस्थानों के नाम भी बदल जाते हैं',
        'folder.error.empty': 'समूह पथ खाली नहीं हो सकता',
        'group.move.title': 'समूह में ले जाएँ',
        'group.pick': 'मौजूदा समूह चुनें',
        'group.delete.title': "समूह हटाएँ",
        'group.delete.body': "\"{name}\" एक खाली समूह है; हटाने पर इसे वापस नहीं लाया जा सकता।",
        'menu.deleteGroup': "समूह हटाएँ",
      },
      /* locale: id */
      'id': {
        'title': 'Ruang kerja',
        'search.placeholder': 'Cari ruang kerja atau sesi',
        'add': 'Tambah ruang kerja',
        'rail.search': 'Cari',
        'rail.add': 'Tambah ruang kerja',
        'action.reveal': 'Buka sesi saat ini',
        'action.collapseAll': 'Ciutkan semua grup dan daftar sesi',
        'empty': 'Belum ada ruang kerja',
        'empty.search': 'Tidak ada hasil yang cocok',
        'empty.noneArchived': 'Belum ada sesi yang diarsipkan',
        'empty.viewOthers': 'Lihat sesi lain',
        'shortcut.forkFailed': 'Tidak dapat menyalin sesi. Coba lagi.',
        'shortcut.noCompletedTurn': 'Sesi ini tidak memiliki putaran yang selesai',
        'workspace.defaultName': 'Ruang kerja default',
        'session.new': 'Sesi baru',
        'viewOptions.label': 'Opsi tampilan',
        'viewOptions.groupBy': 'Kelompokkan berdasarkan',
        'viewOptions.byWorkspace': 'Ruang kerja',
        'viewOptions.byWorkspaceTree': 'Pohon ruang kerja',
        'viewOptions.flat': 'Satu daftar',
        'viewOptions.orderBy': 'Urutkan',
        'viewOptions.manualOrder': 'Manual',
        'viewOptions.updatedOrder': 'Terakhir diperbarui',
        'viewOptions.sessionSlash': 'Kelompokkan sesi per "/"',
        'viewOptions.wsGroupBy': "Grupkan ruang kerja",
        'viewOptions.wsByDisk': "Folder disk",
        'viewOptions.wsByDiskSlash': "Disk + nama",
        'viewOptions.wsBySlash': "Hanya nama",
        'group.ungrouped': 'Tanpa grup',
        'sessions.expand': 'Tampilkan {n} sesi',
        'rows.more': "Tampilkan {n} lagi",
        'sessions.collapse': 'Ciutkan',
        'time.now': 'baru saja',
        'time.minutes': '{n} mnt',
        'time.hours': '{n} jam',
        'time.days': '{n} hr',
        'time.months': '{n} bln',
        'time.years': '{n} thn',
        'status.running': 'Sedang dibuat',
        'status.completed': 'Selesai',
        'status.approval': 'Menunggu persetujuan',
        'status.planReview': 'Menunggu konfirmasi rencana',
        'status.question': 'Menunggu jawaban',
        'status.subagents': '{n} subagen berjalan',
        'schedule.active': 'Ada tugas terjadwal yang aktif',
        'menu.rename': 'Ganti nama',
        'menu.wsAlias': 'Atur alias…',
        'menu.delete': 'Hapus',
        'menu.revealInExplorer': 'Tampilkan di Explorer',
        'menu.fork': 'Cabangkan',
        'menu.archive': 'Arsipkan',
        'menu.renameFolder': 'Ganti nama folder',
        'menu.renameSgroup': 'Ganti nama grup sesi',
        'menu.moveToGroup': 'Pindahkan ke grup…',
        'menu.moveOutGroup': 'Keluarkan dari grup',
        'menu.moveToPgroup': 'Pindahkan ke grup proyek…',
        'menu.moveOutPgroup': 'Keluarkan dari grup proyek',
        'menu.renamePgroup': 'Ganti nama grup proyek',
        'menu.deletePgroup': 'Hapus grup proyek',
        'menu.newChildPgroup': 'Buat grup anak…',
        'menu.reparentPgroup': 'Pindahkan ke grup induk…',
        'pgroup.newChild.title': 'Buat grup anak',
        'pgroup.newChild.hint': '"/" membuat tingkat lebih dalam — grup dibuat di bawah grup proyek ini',
        'pgroup.reparent.title': 'Pindahkan ke grup induk',
        'pgroup.reparent.hint': 'Ketik grup induk; gunakan / untuk bersarang; kosongkan untuk level teratas',
        'pgroup.reparent.self': 'Grup tidak dapat dipindahkan ke dirinya sendiri atau grup anaknya',
        'pgroup.move.title': 'Pindahkan ke grup proyek',
        'pgroup.move.hint': 'Ketik nama grup proyek; gunakan / untuk level bersarang; kosongkan untuk keluar dari grup proyek',
        'pgroup.rename.title': 'Ganti nama grup proyek',
        'pgroup.delete.title': 'Hapus grup proyek',
        'pgroup.delete.empty': 'Hapus grup proyek "{name}"?',
        'pgroup.delete.full': 'Hapus grup proyek "{name}"? {n} ruang kerja di dalamnya akan kembali ke Tanpa Grup.',
        'menu.sessionId': 'Salin ID Sesi',
        'menu.workspacePreset': 'Preset bawaan ruang kerja…',
        'wsPreset.title': 'Ubah preset bawaan ruang kerja',
        'wsPreset.current': 'Preset bawaan saat ini',
        'wsPreset.currentUnknown': 'Preset saat ini tidak diketahui',
        'presetStandardName': 'Mode standar',
        'presetPtcName': 'Mode PTC',
        'presetMinimalName': 'Mode minimal',
        'presetCordisName': 'Mode kreator',
        'wsPreset.createHint': 'Tidak ada sesi baru yang menunggu di ruang kerja ini; setelah dikonfirmasi, sesi baru dengan prasetel pilihan akan disiapkan sebagai bawaan ruang kerja',
        'wsPreset.empty': 'Tidak ada preset yang tersedia',
        'wsPreset.loadFailed': 'Gagal memuat daftar preset',
        'wsPreset.done': 'Preset bawaan ruang kerja diperbarui',
        'wsPreset.globalDefault': 'bawaan global',
        'toast.sessionIdCopied': 'ID Sesi disalin',
        'toast.sessionIdCopyFailed': 'Gagal menyalin, silakan coba lagi',
        'settings.title': 'Ruang kerja yang lebih baik',
        'settings.desc': 'Tampilan dan pelipatan pohon ruang kerja',
        'settings.expand': 'Bentangkan',
        'settings.collapse': 'Ciutkan',
        'settings.group.tree': 'Pohon & daftar',
        'settings.group.interaction': 'Interaksi sesi',
        'settings.group.appearance': 'Tampilan',
        'settings.group.sync': 'Sinkronisasi antar perangkat',
        'settings.compactChains': 'Gabungkan rantai beranak tunggal',
        'settings.compactChains.hint': 'Tingkat yang hanya punya satu anak digabung jadi satu baris; bila anaknya banyak, pohon terbentang; saat menyeret ruang kerja, rantai sementara terbentang kembali jadi folder sehingga bisa dijatuhkan di tingkat mana pun; status terbentang dan tampilan khusus disimpan di browser ini.',
        'settings.statusPulse': 'Lampu status bernapas',
        'settings.statusPulse.hint': 'Lampu status yang tersembunyi karena pelipatan (selesai hijau / berjalan biru / menunggu kuning) menggelembung ke tingkat atas: baris ruang kerja dan folder membuat ikonnya bernapas dalam warna status (judul dengan pendar khusus ikut bernapas), baris grup sesi menampilkan titik status yang bernapas; aktif secara bawaan, bisa dimatikan di sini.',
        'settings.density': 'Kepadatan baris',
        'settings.density.compact': 'Ringkas',
        'settings.density.comfortable': 'Nyaman (bawaan)',
        'settings.density.roomy': 'Lega',
        'settings.density.hint': 'Tinggi baris mengikuti bilah samping resmi: Nyaman adalah bawaan resmi; Ringkas menghemat ruang vertikal, Lega memberi area klik lebih besar. Berlaku langsung, disimpan di peramban ini.',
        'settings.showCount': 'Lencana jumlah sesi',
        'settings.showCount.hint': 'Bilah samping resmi menghapus hitungan sesi; aktifkan untuk menampilkannya lagi di ujung baris (memberi tempat untuk tombol baris saat hover). Mati secara bawaan.',
        'settings.workspaceGroup': "Pengelompokan ruang kerja",
        'settings.workspaceGroup.hint': "Folder disk: bersarang hanya mengikuti folder resmi (direktori disk). Disk + nama: menambahkan grup nama garis miring di atas pohon disk. Hanya nama: mengelompokkan murni dari garis miring pada judul dan mengabaikan struktur disk. Status sakelar versi lama bermigrasi otomatis.",
        'settings.sessionLimit': "Item saat dibuka",
        'settings.sessionLimit.all': "Semua",
        'settings.sessionLimit.hint': "Folder atau ruang kerja yang dibuka hanya menampilkan item pertama, sisanya di balik satu baris tampilkan-lebih; sesi pin, berjalan, dan menunggu Anda selalu terlihat. Semua = tanpa batas.",
        'settings.graft.title': "Judul otomatis mempertahankan awalan grup",
        'settings.graft.hint': "Eksperimen 'judul yang mengikuti percakapan' mengganti nama sesi tanpa grup '/', sehingga pengelompokan hilang. Saat aktif, tampilan ini mempertahankan awalan asli dan hanya mengganti segmen terakhir (A/xxx menjadi A/yyyy). Penggantian nama manual tidak terpengaruh. Aktif secara bawaan.",
        'settings.rowActions': "Tombol hover baris sesi",
        'settings.rowActions.hint': "Menampilkan tombol cepat pin / arsip di ujung baris sesi saat dihover, mengikuti baris resmi. Nonaktif: aksi ini hanya ada di menu. Aktif secara bawaan.",
        'settings.autoStyle': 'Warna & ikon otomatis untuk item baru',
        'settings.autoStyle.hint': 'Saat aktif, setiap sesi baru mendapat warna dari palet bawaan dan setiap ruang kerja baru juga mendapat ikon. Tiga belas slot tetap diambil dengan cara diacak sambil menghindari pengambilan terakhir. Setiap slot punya dua warna — lebih gelap untuk tema terang dan lebih terang untuk tema gelap — dan setiap warna mencapai kontras ≥4,5 (AA untuk teks biasa) pada latar temanya sendiri; mengganti tema otomatis mewarnai ulang slot yang sama. Hanya item yang dibuat setelah diaktifkan yang diproses; baris yang Anda atur sendiri tidak pernah ditimpa, dan menonaktifkannya tidak membatalkan yang sudah diberikan. Nonaktif secara bawaan.',
        'settings.appearance': 'Tampilan bawaan',
        'settings.appearance.hint': 'Baris yang belum disesuaikan memakai tampilan ini; garis luar teks mati secara bawaan pada pemasangan baru — pada tema bersih terasa seperti derau timbul, nyalakan saat gambar latar membutuhkannya. Biarkan warna kosong agar mengikuti tema.',
        'settings.appearance.reset': 'Kembalikan tampilan bawaan',
        'custom.title': 'Sesuaikan tampilan',
        'custom.color': 'Warna',
        'custom.glow': 'Pendar',
        'custom.preview': 'Pratinjau langsung',
        'custom.preview.sample': 'Contoh ruang kerja',
        'custom.weight': 'Ketebalan huruf',
        'custom.weight.regular': 'Normal',
        'custom.weight.medium': 'Sedang',
        'custom.weight.semibold': 'Semi tebal',
        'custom.weight.bold': 'Tebal',
        'custom.shadow': 'Bayangan teks',
        'custom.stroke': 'Garis luar teks',
        'custom.stroke.hint': 'Garis luar bawaannya abu-abu; bisa diganti hitam / putih / warna apa pun, atau «Otomatis» untuk menurunkan kutub kontras dari warna teks (teks terang dapat tepi hitam, teks gelap dapat tepi putih); Otomatis mengikuti tema dan pergantian terang/gelap plugin latar.',
        'custom.strokeWidth': 'Ketebalan garis luar',
        'custom.strokeColor': 'Warna garis luar',
        'custom.strokeColor.auto': 'Otomatis',
        'custom.pulse': 'Warna napas status',
        'custom.pulse.auto': 'Ikuti status',
        'custom.pulse.warning': 'Menunggu persetujuan',
        'custom.pulse.ongoing': 'Berjalan',
        'custom.pulse.done': 'Selesai',
        'custom.pulse.recurse': 'Terapkan ke subfolder',
        'custom.pulse.hint': 'Saat ruang kerja terlipat memuat sesi dengan status, ikonnya bernapas per status; warnai tiap status secara terpisah — status yang tidak diisi mengikuti warna resmi. "Terapkan ke subfolder" menerapkan pengaturan ke subfolder dan ruang kerja di bawahnya.',
        'custom.sort': "Urutan",
        'custom.sort.inherit': "Ikuti induk",
        'custom.sort.manual': "Manual",
        'custom.sort.updated': "Aktivitas terbaru",
        'custom.sort.recurse': 'Terapkan ke subfolder',
        'custom.sort.hint': "Aktivitas terbaru menaruh item dengan percakapan paling baru di atas; terapkan ke subfolder memberlakukan aturan yang sama pada subfolder dan subgrup.",
        'custom.weak': 'Lemah',
        'custom.medium': 'Sedang',
        'custom.strong': 'Kuat',
        'custom.icon': 'Ikon',
        'custom.icon.solid': 'Folder penuh',
        'custom.icon.outline': 'Folder bergaris',
        'custom.icon.none': 'Tersembunyi',
        'custom.none': 'Tidak ada',
        'custom.reset': 'Hapus penyesuaian',
        'custom.done': 'Selesai',
        'settings.on': 'Aktif',
        'settings.off': 'Nonaktif',
      'sync.desc': "Kustomisasi tampilan dan tombol pengalih tersimpan di peramban perangkat ini; keduanya bertukar dengan permukaan lain (web / aplikasi desktop) melalui penyimpanan pengaturan host. Perubahan baru ditulis ke host secara otomatis — permukaan lain tinggal menarik. Data dari sebelum versi ini perlu satu kali Kirim.",
        'sync.mode.overwrite': 'Timpa perangkat ini',
        'sync.mode.merge': 'Gabungkan kedua sisi',
        'sync.pull.desktop': 'Ambil dari aplikasi desktop',
        'sync.pull.web': 'Ambil dari web',
        'sync.push': 'Kirim data perangkat ini',
        'sync.done': 'Tersinkron',
        'sync.empty': 'Sisi lain belum punya data',
        'sync.off': 'Sinkronisasi tidak tersedia di sini (perlu layanan pengaturan host)',
        'sync.loading': 'Menyambung ke pengaturan host…',
        'flow.creating': 'Membuat…',
        'add.guide.title': "Tambah ruang kerja di aplikasi",
        'add.guide': "Host ini tidak punya pemilih folder desktop. Gunakan entri resmi \"Tambah ruang kerja\" di halaman Sesi Baru.",
        'heroPicker.error.title': "Tidak dapat menambahkan ruang kerja",
        'heroPicker.retry': "Coba lagi",
        'error.title': 'Terjadi kesalahan',
        'cancel': 'Batal',
        'create': 'Buat',
        'confirm': 'OK',
        'close': 'Tutup',
        'ws.rename.title': 'Ganti nama ruang kerja',
        'ws.rename.hint': '/ di nama membentuk tingkat grup, mis. web/frontend',
        'ws.alias.title': 'Atur alias ruang kerja',
        'ws.alias.hint': 'Alias tampil sebelum nama dalam 【】; kosongkan untuk menghapus',
        'ws.delete.title': 'Hapus ruang kerja',
        'ws.delete.body': 'Hanya pendaftarannya yang dihapus; direktori dan log sesi tetap ada. Hapus «{name}»?',
        'folder.rename.title': 'Ganti nama folder',
        'folder.rename.hint': 'Mengganti nama akan memperbarui semua ruang kerja di folder',
        'folder.error.empty': 'Jalur folder tidak boleh kosong',
        'group.move.title': 'Pindahkan ke grup',
        'group.pick': 'Pilih grup yang ada',
        'group.delete.title': "Hapus grup",
        'group.delete.body': "\"{name}\" adalah grup kosong; penghapusan tidak bisa dibatalkan.",
        'menu.deleteGroup': "Hapus grup",
      },
      /* locale: it */
      'it': {
        'title': 'Aree di lavoro',
        'search.placeholder': 'Cerca aree di lavoro o sessioni',
        'add': 'Aggiungi area di lavoro',
        'rail.search': 'Cerca',
        'rail.add': 'Aggiungi area di lavoro',
        'action.reveal': 'Mostra la sessione corrente',
        'action.collapseAll': 'Comprimi tutti i gruppi e gli elenchi delle sessioni',
        'empty': 'Nessuna area di lavoro',
        'empty.search': 'Nessun risultato',
        'empty.noneArchived': 'Nessuna sessione archiviata',
        'empty.viewOthers': 'Vedi altre sessioni',
        'shortcut.forkFailed': 'Impossibile creare una copia della sessione. Riprova.',
        'shortcut.noCompletedTurn': 'Questa sessione non ha turni completati',
        'workspace.defaultName': 'Area di lavoro predefinita',
        'session.new': 'Nuova sessione',
        'viewOptions.label': 'Opzioni vista',
        'viewOptions.groupBy': 'Raggruppa per',
        'viewOptions.byWorkspace': 'Aree di lavoro',
        'viewOptions.byWorkspaceTree': 'Albero aree di lavoro',
        'viewOptions.flat': 'In un elenco',
        'viewOptions.orderBy': 'Ordina per',
        'viewOptions.manualOrder': 'Manuale',
        'viewOptions.updatedOrder': 'Ultimo aggiornamento',
        'viewOptions.sessionSlash': 'Raggruppa sessioni per "/"',
        'viewOptions.wsGroupBy': "Raggruppa aree di lavoro",
        'viewOptions.wsByDisk': "Cartelle disco",
        'viewOptions.wsByDiskSlash': "Disco + nomi",
        'viewOptions.wsBySlash': "Solo nomi",
        'group.ungrouped': 'Senza gruppo',
        'sessions.expand': 'Mostra {n} sessioni',
        'rows.more': "Mostra altri {n}",
        'sessions.collapse': 'Comprimi',
        'time.now': 'adesso',
        'time.minutes': '{n} min',
        'time.hours': '{n} h',
        'time.days': '{n} g',
        'time.months': '{n} mesi',
        'time.years': '{n} anni',
        'status.running': 'Generazione in corso',
        'status.completed': 'Completato',
        'status.approval': 'In attesa di approvazione',
        'status.planReview': 'In attesa di conferma del piano',
        'status.question': 'In attesa di risposta',
        'status.subagents': '{n} sotto-agenti in esecuzione',
        'schedule.active': 'Attività pianificata attiva',
        'menu.rename': 'Rinomina',
        'menu.wsAlias': 'Imposta alias…',
        'menu.delete': 'Elimina',
        'menu.revealInExplorer': 'Mostra nella cartella',
        'menu.fork': 'Dirama',
        'menu.archive': 'Archivia',
        'menu.renameFolder': 'Rinomina cartella',
        'menu.renameSgroup': 'Rinomina gruppo di sessioni',
        'menu.moveToGroup': 'Sposta nel gruppo…',
        'menu.moveOutGroup': 'Rimuovi dal gruppo',
        'menu.moveToPgroup': 'Sposta nel gruppo di progetti…',
        'menu.moveOutPgroup': 'Rimuovi dal gruppo di progetti',
        'menu.renamePgroup': 'Rinomina gruppo di progetti',
        'menu.deletePgroup': 'Elimina gruppo di progetti',
        'menu.newChildPgroup': 'Nuovo sottogruppo…',
        'menu.reparentPgroup': 'Sposta nel gruppo padre…',
        'pgroup.newChild.title': 'Nuovo sottogruppo',
        'pgroup.newChild.hint': 'Una «/» annida ulteriormente — il gruppo viene creato sotto questo gruppo di progetti',
        'pgroup.reparent.title': 'Sposta nel gruppo padre',
        'pgroup.reparent.hint': 'Digita il gruppo padre; usa / per annidare; lascia vuoto per il livello superiore',
        'pgroup.reparent.self': 'Un gruppo non può essere spostato in sé stesso o nei propri sottogruppi',
        'pgroup.move.title': 'Sposta nel gruppo di progetti',
        'pgroup.move.hint': 'Digita il nome del gruppo di progetti; usa / per i livelli annidati; lascia vuoto per uscire dai gruppi',
        'pgroup.rename.title': 'Rinomina gruppo di progetti',
        'pgroup.delete.title': 'Elimina gruppo di progetti',
        'pgroup.delete.empty': 'Eliminare il gruppo di progetti "{name}"?',
        'pgroup.delete.full': 'Eliminare il gruppo di progetti "{name}"? I suoi {n} workspace torneranno in Nessun gruppo.',
        'menu.sessionId': 'Copia ID sessione',
        'menu.workspacePreset': 'Preset predefinito dello workspace…',
        'wsPreset.title': 'Modifica il preset predefinito dello workspace',
        'wsPreset.current': 'Preset predefinito attuale',
        'wsPreset.currentUnknown': 'Preset attuale sconosciuto',
        'presetStandardName': 'Modalità standard',
        'presetPtcName': 'Modalità PTC',
        'presetMinimalName': 'Modalità minimale',
        'presetCordisName': 'Modalità creatore',
        'wsPreset.createHint': 'Nessuna nuova sessione in attesa in questo workspace; confermando verrà preparata una nuova sessione con il preset scelto come predefinito del workspace',
        'wsPreset.empty': 'Nessun preset disponibile',
        'wsPreset.loadFailed': 'Impossibile caricare la lista dei preset',
        'wsPreset.done': 'Preset predefinito dello workspace aggiornato',
        'wsPreset.globalDefault': 'predefinito globale',
        'toast.sessionIdCopied': 'ID sessione copiato',
        'toast.sessionIdCopyFailed': 'Copia non riuscita. Riprova.',
        'settings.title': 'Aree di lavoro migliori',
        'settings.desc': 'Aspetto e compressione dell\'albero delle aree di lavoro',
        'settings.expand': 'Espandi',
        'settings.collapse': 'Comprimi',
        'settings.group.tree': 'Albero ed elenco',
        'settings.group.interaction': 'Interazione sessioni',
        'settings.group.appearance': 'Aspetto',
        'settings.group.sync': 'Sincronizzazione tra dispositivi',
        'settings.compactChains': 'Unisci le catene a figlio unico',
        'settings.compactChains.hint': 'I livelli con un solo figlio si fondono in una riga; con più figli l\'albero si espande; durante il trascinamento di un\'area di lavoro le catene si riespandono temporaneamente in cartelle, così puoi rilasciare su qualsiasi livello; stato di espansione e aspetto personalizzato restano in questo browser.',
        'settings.statusPulse': 'Spia di stato pulsante',
        'settings.statusPulse.hint': 'Le spie nascoste dalla compressione (completato verde / in esecuzione blu / in attesa ambra) risalgono la gerarchia: le righe di aree di lavoro e cartelle fanno pulsare l\'icona nel colore di stato (anche i titoli con bagliore personalizzato pulsano), le righe dei gruppi di sessioni mostrano una spia pulsante; attiva per impostazione predefinita, disattivabile qui.',
        'settings.density': 'Densità delle righe',
        'settings.density.compact': 'Compatto',
        'settings.density.comfortable': 'Comodo (predefinito)',
        'settings.density.roomy': 'Ampio',
        'settings.density.hint': 'Le altezze delle righe seguono la barra laterale ufficiale: Comodo è il predefinito ufficiale; Compatto risparmia spazio verticale, Ampio offre aree di clic maggiori. Immediato, salvato in questo browser.',
        'settings.showCount': 'Conteggio sessioni',
        'settings.showCount.hint': 'La barra ufficiale ha rimosso il conteggio sessioni; attivalo per ripristinarlo in coda alla riga (cede ai pulsanti della riga al passaggio del mouse). Disattivato per impostazione predefinita.',
        'settings.workspaceGroup': "Raggruppamento aree di lavoro",
        'settings.workspaceGroup.hint': "Cartelle disco: annida solo secondo le cartelle ufficiali (directory disco). Disco + nomi: aggiunge gruppi di nomi per barra obliqua sopra l’albero disco. Solo nomi: raggruppa solo per barra obliqua nei titoli ignorando l’annidamento disco. Lo stato del vecchio interruttore migra automaticamente.",
        'settings.sessionLimit': "Elementi mostrati all’apertura",
        'settings.sessionLimit.all': "Tutte",
        'settings.sessionLimit.hint': "Una cartella o un’area aperta mostra prima i suoi primi elementi, il resto dietro una riga mostra-altro; le sessioni fissate, in corso e in attesa restano sempre visibili. Tutte = senza limiti.",
        'settings.graft.title': "I titoli automatici conservano il prefisso del gruppo",
        'settings.graft.hint': "L'esperimento 'titoli che seguono la conversazione' rinomina le sessioni senza il gruppo '/', sciogliendo il raggruppamento. Attivo, questa vista conserva il prefisso originale e sostituisce solo l'ultimo segmento (A/xxx diventa A/yyyy). Le rinomine manuali non sono influenzate. Attivo per impostazione predefinita.",
        'settings.rowActions': "Pulsanti al passaggio della sessione",
        'settings.rowActions.hint': "Mostra pulsanti rapidi di pin / archiviazione in fondo alla riga al passaggio, come le righe ufficiali. Disattivo: queste azioni restano solo nel menu. Attivo per impostazione predefinita.",
        'settings.autoStyle': 'Colore e icona automatici per i nuovi elementi',
        'settings.autoStyle.hint': 'Se attivo, ogni nuova sessione riceve un colore dalla palette integrata e ogni nuovo spazio di lavoro anche un’icona. I 13 slot fissi vengono estratti con mescolamento ed evitando gli ultimi estratti. Ogni slot ha due colori — più scuro per il tema chiaro, più chiaro per il tema scuro — e ognuno raggiunge un contrasto ≥4,5 (AA per il testo normale) sullo sfondo del proprio tema; cambiando tema lo stesso slot viene ricolorato automaticamente. Sono interessati solo gli elementi creati dopo l’attivazione; le righe personalizzate a mano non vengono mai sovrascritte e disattivare non annulla quanto assegnato. Disattivo per impostazione predefinita.',
        'settings.appearance': 'Aspetto predefinito',
        'settings.appearance.hint': 'Le righe mai personalizzate usano questo aspetto; il contorno del testo è disattivato per impostazione predefinita sulle nuove installazioni — su un tema pulito sembra rumore in rilievo, attivalo quando un\'immagine di sfondo lo richiede. Lascia il colore vuoto per seguire il tema.',
        'settings.appearance.reset': 'Ripristina l\'aspetto predefinito',
        'custom.title': 'Personalizza aspetto',
        'custom.color': 'Colore',
        'custom.glow': 'Bagliore',
        'custom.preview': 'Anteprima dal vivo',
        'custom.preview.sample': 'Area di lavoro di esempio',
        'custom.weight': 'Spessore del carattere',
        'custom.weight.regular': 'Normale',
        'custom.weight.medium': 'Medio',
        'custom.weight.semibold': 'Semigrassetto',
        'custom.weight.bold': 'Grassetto',
        'custom.shadow': 'Ombra del testo',
        'custom.stroke': 'Contorno del testo',
        'custom.stroke.hint': 'Il contorno è grigio per impostazione predefinita; puoi scegliere nero / bianco / un colore qualsiasi, oppure «Auto» per ricavare il polo contrastante dal colore del testo (testo chiaro: bordo nero, testo scuro: bordo bianco); Auto segue il tema e il passaggio chiaro/scuro di un plugin di sfondo.',
        'custom.strokeWidth': 'Spessore del contorno',
        'custom.strokeColor': 'Colore del contorno',
        'custom.strokeColor.auto': 'Auto',
        'custom.pulse': 'Colore del respiro di stato',
        'custom.pulse.auto': 'Segui lo stato',
        'custom.pulse.warning': 'In attesa di approvazione',
        'custom.pulse.ongoing': 'In esecuzione',
        'custom.pulse.done': 'Completato',
        'custom.pulse.recurse': 'Applica alle sottocartelle',
        'custom.pulse.hint': "Quando un'area di lavoro compressa contiene sessioni con uno stato, la sua icona respira per stato; ogni stato si colora separatamente — gli stati non impostati seguono i colori ufficiali. «Applica alle sottocartelle» estende le impostazioni alle sottocartelle e alle aree di lavoro sottostanti.",
        'custom.sort': "Ordinamento",
        'custom.sort.inherit': "Eredita dal genitore",
        'custom.sort.manual': "Manuale",
        'custom.sort.updated': "Attività recente",
        'custom.sort.recurse': 'Applica alle sottocartelle',
        'custom.sort.hint': "Attività recente mette in cima le voci con la conversazione più recente; applica alle sottocartelle estende la stessa regola a sottocartelle e sottogruppi.",
        'custom.weak': 'Debole',
        'custom.medium': 'Medio',
        'custom.strong': 'Forte',
        'custom.icon': 'Icona',
        'custom.icon.solid': 'Cartella piena',
        'custom.icon.outline': 'Cartella vuota',
        'custom.icon.none': 'Nascosta',
        'custom.none': 'Nessuno',
        'custom.reset': 'Rimuovi personalizzazione',
        'custom.done': 'Fine',
        'settings.on': 'Attivo',
        'settings.off': 'Disattivo',
      'sync.desc': "Le personalizzazioni dell'aspetto e gli interruttori vivono nel browser di questo dispositivo; si scambiano con l'altra superficie (web / app desktop) tramite l'archivio impostazioni dell'host. Le nuove modifiche vengono scritte automaticamente sull'host — l'altra superficie deve solo recuperarle. I dati precedenti a questa versione richiedono un invio esplicito.",
        'sync.mode.overwrite': 'Sovrascrivi questo dispositivo',
        'sync.mode.merge': 'Unisci i due lati',
        'sync.pull.desktop': 'Scarica dall\'app desktop',
        'sync.pull.web': 'Scarica dal web',
        'sync.push': 'Invia i dati di questo dispositivo',
        'sync.done': 'Sincronizzato',
        'sync.empty': 'Nessun dato da scaricare dall\'altro lato',
        'sync.off': 'Sincronizzazione non disponibile qui (serve il servizio impostazioni dell\'host)',
        'sync.loading': 'Connessione alle impostazioni dell\'host…',
        'flow.creating': 'Creazione…',
        'add.guide.title': "Aggiungi area di lavoro nell’app",
        'add.guide': "Questo host non ha un selettore di cartelle desktop. Usa la voce ufficiale «Aggiungi area di lavoro» nella pagina Nuova sessione.",
        'heroPicker.error.title': "Impossibile aggiungere l'area di lavoro",
        'heroPicker.retry': "Riprova",
        'error.title': 'Si è verificato un errore',
        'cancel': 'Annulla',
        'create': 'Crea',
        'confirm': 'OK',
        'close': 'Chiudi',
        'ws.rename.title': 'Rinomina area di lavoro',
        'ws.rename.hint': 'La / nel nome crea il gruppo, ad es. web/frontend',
        'ws.alias.title': 'Imposta l\'alias dell\'area di lavoro',
        'ws.alias.hint': 'L\'alias appare prima del nome, tra 【】; lascia vuoto per rimuoverlo',
        'ws.delete.title': 'Elimina area di lavoro',
        'ws.delete.body': 'Viene rimossa solo la registrazione; cartella e registri delle sessioni restano. Eliminare «{name}»?',
        'folder.rename.title': 'Rinomina cartella',
        'folder.rename.hint': 'La rinomina aggiorna tutte le aree di lavoro nella cartella',
        'folder.error.empty': 'Il percorso della cartella non può essere vuoto',
        'group.move.title': 'Sposta nel gruppo',
        'group.pick': 'Scegli un gruppo esistente',
        'group.delete.title': "Elimina gruppo",
        'group.delete.body': "«{name}» è un gruppo vuoto; l’eliminazione non è reversibile.",
        'menu.deleteGroup': "Elimina gruppo",
      },
      /* locale: ja */
      'ja': {
        'title': 'ワークスペース',
        'search.placeholder': 'ワークスペースまたはセッションを検索',
        'add': 'ワークスペースを追加',
        'rail.search': '検索',
        'rail.add': 'ワークスペースを追加',
        'action.reveal': '現在のセッションを表示',
        'action.collapseAll': 'すべてのグループとセッションリストを折りたたむ',
        'empty': 'ワークスペースがありません',
        'empty.search': '一致する結果がありません',
        'empty.noneArchived': 'アーカイブされたセッションはありません',
        'empty.viewOthers': '他のセッションを表示',
        'shortcut.forkFailed': 'セッションを分岐できませんでした。もう一度お試しください。',
        'shortcut.noCompletedTurn': 'このセッションには完了したターンがありません',
        'workspace.defaultName': '既定のワークスペース',
        'session.new': '新しいセッション',
        'viewOptions.label': '表示オプション',
        'viewOptions.groupBy': 'グループ化',
        'viewOptions.byWorkspace': 'ワークスペースごと',
        'viewOptions.byWorkspaceTree': 'ワークスペースツリーごと',
        'viewOptions.flat': '1 つのリスト',
        'viewOptions.orderBy': '並べ替え',
        'viewOptions.manualOrder': '手動',
        'viewOptions.updatedOrder': '最近の更新',
        'viewOptions.sessionSlash': 'セッションを「/」でグループ化',
        'viewOptions.wsGroupBy': "ワークスペースのグループ化",
        'viewOptions.wsByDisk': "フォルダー",
        'viewOptions.wsByDiskSlash': "フォルダー + 名前",
        'viewOptions.wsBySlash': "名前のみ",
        'group.ungrouped': '未分類',
        'sessions.expand': '{n} 件のセッションを展開',
        'rows.more': "さらに {n} 件表示",
        'sessions.collapse': '折りたたむ',
        'time.now': 'たった今',
        'time.minutes': '{n} 分',
        'time.hours': '{n} 時間',
        'time.days': '{n} 日',
        'time.months': '{n} か月',
        'time.years': '{n} 年',
        'status.running': '生成中',
        'status.completed': '完了',
        'status.approval': '承認待ち',
        'status.planReview': 'プラン確認待ち',
        'status.question': '回答待ち',
        'status.subagents': 'サブエージェント {n} 件が実行中',
        'schedule.active': '有効なスケジュールタスクあり',
        'menu.rename': '名前を変更',
        'menu.wsAlias': '略称を設定…',
        'menu.delete': '削除',
        'menu.revealInExplorer': 'エクスプローラーで表示',
        'menu.fork': 'フォーク',
        'menu.archive': 'アーカイブ',
        'menu.renameFolder': 'フォルダー名を変更',
        'menu.renameSgroup': 'セッショングループ名を変更',
        'menu.moveToGroup': 'グループに移動…',
        'menu.moveOutGroup': 'グループから出す',
        'menu.moveToPgroup': 'プロジェクトグループに移動…',
        'menu.moveOutPgroup': 'プロジェクトグループから出す',
        'menu.renamePgroup': 'プロジェクトグループ名を変更',
        'menu.deletePgroup': 'プロジェクトグループを削除',
        'menu.newChildPgroup': '子グループを作成…',
        'menu.reparentPgroup': '親グループに移動…',
        'pgroup.newChild.title': '子グループを作成',
        'pgroup.newChild.hint': '/ でさらに深い階層になります — このプロジェクトグループの下に作成されます',
        'pgroup.reparent.title': '親グループに移動',
        'pgroup.reparent.hint': '親グループ名を入力;/で階層を作れます;空欄でトップレベルに移動',
        'pgroup.reparent.self': 'グループ自身またはその子グループには移動できません',
        'pgroup.move.title': 'プロジェクトグループに移動',
        'pgroup.move.hint': 'プロジェクトグループ名を入力;/で階層を作れます;空欄でプロジェクトグループから出ます',
        'pgroup.rename.title': 'プロジェクトグループ名を変更',
        'pgroup.delete.title': 'プロジェクトグループを削除',
        'pgroup.delete.empty': 'プロジェクトグループ「{name}」を削除しますか?',
        'pgroup.delete.full': 'プロジェクトグループ「{name}」を削除しますか? 含まれる {n} 個のワークスペースは「グループなし」に戻ります。',
        'menu.sessionId': 'セッション ID をコピー',
        'menu.workspacePreset': 'ワークスペース既定プリセット…',
        'wsPreset.title': 'ワークスペース既定プリセットを変更',
        'wsPreset.current': '現在の既定プリセット',
        'wsPreset.currentUnknown': '現在のプリセットは不明',
        'presetStandardName': '標準モード',
        'presetPtcName': 'PTC モード',
        'presetMinimalName': 'ミニマルモード',
        'presetCordisName': 'クリエイターモード',
        'wsPreset.createHint': 'このワークスペースには待機中の新規セッションがありません。確定すると、選択したプリセットで新しいセッションをワークスペースの既定として用意します',
        'wsPreset.empty': '利用可能なプリセットがありません',
        'wsPreset.loadFailed': 'プリセット一覧の読み込みに失敗しました',
        'wsPreset.done': 'ワークスペース既定プリセットを更新しました',
        'wsPreset.globalDefault': 'グローバル既定',
        'toast.sessionIdCopied': 'セッション ID をコピーしました',
        'toast.sessionIdCopyFailed': 'コピーに失敗しました。もう一度お試しください',
        'settings.title': 'より良いワークスペース',
        'settings.desc': 'ワークスペースツリーの外観と折りたたみ設定',
        'settings.expand': '展開',
        'settings.collapse': '折りたたむ',
        'settings.group.tree': 'ツリーとリスト',
        'settings.group.interaction': 'セッション操作',
        'settings.group.appearance': '外観',
        'settings.group.sync': 'デバイス間の同期',
        'settings.compactChains': '一本鎖の階層を 1 行にまとめる',
        'settings.compactChains.hint': '子が 1 つだけの階層は 1 行にまとまり,複数の子がある階層はツリーとして展開されます;ワークスペースのドラッグ中は一時的にフォルダーツリーへ戻り,どの階層にもドロップできます;展開状態とカスタム外観はこのブラウザーに保存されます。',
        'settings.statusPulse': 'ステータス表示灯',
        'settings.statusPulse.hint': '折りたたみで隠れたステータス表示(完了は緑 / 実行中は青 / 操作待ちは琥珀)が上位の階層へ伝わります:ワークスペースとフォルダーの行はアイコンがステータス色で明滅し(グローを設定したタイトルも連動),セッショングループの行には明滅するステータスドットが出ます;既定はオンで,ここでオフにできます。',
        'settings.density': '行の密度',
        'settings.density.compact': 'コンパクト',
        'settings.density.comfortable': '標準(既定)',
        'settings.density.roomy': 'ゆったり',
        'settings.density.hint': '行の高さは公式サイドバーに従います:標準(既定)が公式の既定値。コンパクトは縦幅を節約、ゆったりはクリック領域を広く。変更は即時反映され、このブラウザーに保存されます。',
        'settings.showCount': 'セッション数バッジ',
        'settings.showCount.hint': '公式サイドバーはワークスペース行のセッション数を廃止しました。オンにすると行末に再表示します(ホバー時は操作ボタンに譲ります)。既定はオフ。',
        'settings.workspaceGroup': "ワークスペースのグループ化",
        'settings.workspaceGroup.hint': "フォルダー:公式フォルダー(ディスク ディレクトリ)のみで階層化。フォルダー + 名前:ディスク ツリーに加えてタイトルのスラッシュでもグループ化。名前のみ:タイトルのスラッシュだけでグループ化し、ディスクの階層は無視。旧バージョンのスイッチ状態は自動的に引き継がれます。",
        'settings.sessionLimit': "展開時に表示する項目数",
        'settings.sessionLimit.all': "すべて",
        'settings.sessionLimit.hint': "フォルダやワークスペースを展開したときは先頭の項目だけを表示し、残りは「さらに表示」行の後ろにまとめます。ピン留め・実行中・対応待ちのセッションは常に表示されます。すべて = 無制限。",
        'settings.graft.title': "自動タイトルはグループ接頭辞を保持",
        'settings.graft.hint': "「会話に合わせて更新されるタイトル」実験機能は「/」グループなしの名前にセッションを改名するため、グルーピングが失われます。オンにすると、このビューは元の「/」接頭辞を保持し最終セグメントだけを差し替えます(A/xxx → A/yyyy)。手動リネームには影響しません。デフォルトでオン。",
        'settings.rowActions': "セッション行のホバーボタン",
        'settings.rowActions.hint': "セッション行にカーソルを合わせると行末にピン / アーカイブのクイックボタンを表示し、公式の行と揃えます。オフ:これらの操作はメニュー内のみ。既定はオン。",
        'settings.autoStyle': '新規項目の色とアイコンを自動割り当て',
        'settings.autoStyle.hint': 'オンにすると、新しく作られたセッションには内蔵パレットから色が、新しいワークスペースにはさらにアイコンが割り当てられます。13 の固定スロットをシャッフルと直近の重複回避で抽選します。各スロットは 2 色(ライトテーマ用の濃い色とダークテーマ用の明るい色)を持ち、どちらも自分のテーマの背景でコントラスト 4.5 以上(本文の AA)を満たします。テーマを切り替えると、同じスロットが自動的に塗り替えられます。オンにした後に作成された項目だけが対象で、手動で設定した行は上書きされず、オフにしても割り当て済みの色は元に戻りません。既定はオフです。',
        'settings.appearance': '既定の外観',
        'settings.appearance.hint': '個別にカスタマイズしていない行に適用される外観です;文字の縁取りは新規インストールでは既定でオフです——クリーンなテーマでは浮き彫りのノイズに見えるため、背景画像が必要なときにオンにしてください。色を空にするとテーマに従います。',
        'settings.appearance.reset': '既定の外観に戻す',
        'custom.title': '外観をカスタマイズ',
        'custom.color': '色',
        'custom.glow': 'グロー',
        'custom.preview': 'ライブプレビュー',
        'custom.preview.sample': 'ワークスペースの例',
        'custom.weight': '文字の太さ',
        'custom.weight.regular': '標準',
        'custom.weight.medium': '中',
        'custom.weight.semibold': '準太字',
        'custom.weight.bold': '太字',
        'custom.shadow': '文字の影',
        'custom.stroke': '文字の縁取り',
        'custom.stroke.hint': '縁取りの色は既定でグレーです;黒 / 白 / 任意の色に変更でき,「自動」を選ぶと文字色からコントラストの強い色(明るい文字には黒,暗い文字には白)を求めます;自動はテーマの明暗と背景プラグインの明暗に追従します。',
        'custom.strokeWidth': '縁取りの太さ',
        'custom.strokeColor': '縁取りの色',
        'custom.strokeColor.auto': '自動',
        'custom.pulse': 'ステータス呼吸色',
        'custom.pulse.auto': 'ステータスに従う',
        'custom.pulse.warning': '承認待ち',
        'custom.pulse.ongoing': '実行中',
        'custom.pulse.done': '完了',
        'custom.pulse.recurse': 'サブフォルダーへ適用',
        'custom.pulse.hint': '折りたたまれたワークスペースに状態を持つセッションがあるとき,アイコンは状態ごとに明滅します;状態ごとに個別に色を設定でき,未設定の状態は公式の色に従います。「サブフォルダーへ適用」で下のサブフォルダーとワークスペースにも同じ設定が広がります。',
        'custom.sort': "並び順",
        'custom.sort.inherit': "上位に従う",
        'custom.sort.manual': "手動",
        'custom.sort.updated': "最近の更新",
        'custom.sort.recurse': 'サブフォルダーへ適用',
        'custom.sort.hint': "最近の更新 = 最新の会話がある項目を上に表示します。サブフォルダーへ適用すると、サブフォルダーやサブグループにも同じ規則が適用されます。",
        'custom.weak': '弱',
        'custom.medium': '中',
        'custom.strong': '強',
        'custom.icon': 'アイコン',
        'custom.icon.solid': '塗りつぶしフォルダー',
        'custom.icon.outline': '枠線フォルダー',
        'custom.icon.none': '表示しない',
        'custom.none': 'なし',
        'custom.reset': 'カスタマイズを解除',
        'custom.done': '完了',
        'settings.on': 'オン',
        'settings.off': 'オフ',
      'sync.desc': "外観のカスタマイズとトグルはこのデバイスのブラウザに保存され、ホスト設定ストアを通じてもう一方の面(ウェブ/デスクトップアプリ)とやり取りします。新しい変更は自動的にホストへ書き込まれ、もう一方は取得するだけです。このバージョンより前のデータは一度だけ明示的に送信する必要があります。",
        'sync.mode.overwrite': 'このデバイスを上書き',
        'sync.mode.merge': '両方を統合',
        'sync.pull.desktop': 'デスクトップアプリから取得',
        'sync.pull.web': 'Web から取得',
        'sync.push': 'このデバイスのデータを送信',
        'sync.done': '同期しました',
        'sync.empty': 'もう一方に取得できるデータがありません',
        'sync.off': 'この環境では同期できません(ホスト設定サービスが必要)',
        'sync.loading': 'ホスト設定に接続中…',
        'flow.creating': '作成中…',
        'add.guide.title': "アプリ内でワークスペースを追加",
        'add.guide': "このホストにはデスクトップのフォルダー選択画面がありません。「新規セッション」ページの公式の「ワークスペースを追加」から開いてください。",
        'heroPicker.error.title': "ワークスペースを追加できません",
        'heroPicker.retry': "再試行",
        'error.title': 'エラーが発生しました',
        'cancel': 'キャンセル',
        'create': '作成',
        'confirm': 'OK',
        'close': '閉じる',
        'ws.rename.title': 'ワークスペース名を変更',
        'ws.rename.hint': '名前に含まれる / が階層グループになります(例: web/frontend)',
        'ws.alias.title': 'ワークスペースの略称を設定',
        'ws.alias.hint': '略称は【】で囲んで名前の前に表示されます。空欄で解除',
        'ws.delete.title': 'ワークスペースを削除',
        'ws.delete.body': 'ワークスペースの登録だけを削除します,ディレクトリとセッション記録は残ります。「{name}」を削除しますか?',
        'folder.rename.title': 'フォルダー名を変更',
        'folder.rename.hint': '名前を変更すると,フォルダー内のすべてのワークスペース名も更新されます',
        'folder.error.empty': 'フォルダーのパスを入力してください',
        'group.move.title': 'グループに移動',
        'group.pick': '既存のグループを選択',
        'group.delete.title': "グループを削除",
        'group.delete.body': "「{name}」は空のグループです。削除すると元に戻せません。",
        'menu.deleteGroup': "グループを削除",
      },
      /* locale: ko */
      'ko': {
        'title': '워크스페이스',
        'search.placeholder': '워크스페이스 또는 세션 검색',
        'add': '워크스페이스 추가',
        'rail.search': '검색',
        'rail.add': '워크스페이스 추가',
        'action.reveal': '현재 세션으로 이동',
        'action.collapseAll': '모든 그룹과 세션 목록 접기',
        'empty': '워크스페이스가 없습니다',
        'empty.search': '일치하는 결과가 없습니다',
        'empty.noneArchived': '보관된 세션이 없습니다',
        'empty.viewOthers': '다른 세션 보기',
        'shortcut.forkFailed': '세션을 분기할 수 없습니다. 다시 시도하세요.',
        'shortcut.noCompletedTurn': '이 세션에는 완료된 턴이 없습니다',
        'workspace.defaultName': '기본 워크스페이스',
        'session.new': '새 세션',
        'viewOptions.label': '보기 옵션',
        'viewOptions.groupBy': '그룹화',
        'viewOptions.byWorkspace': '작업 공간별',
        'viewOptions.byWorkspaceTree': '작업 공간 트리별',
        'viewOptions.flat': '하나의 목록',
        'viewOptions.orderBy': '정렬',
        'viewOptions.manualOrder': '수동',
        'viewOptions.updatedOrder': '최근 업데이트',
        'viewOptions.sessionSlash': '세션을 "/"로 그룹화',
        'viewOptions.wsGroupBy': "작업 공간 그룹화",
        'viewOptions.wsByDisk': "디스크 폴더",
        'viewOptions.wsByDiskSlash': "디스크 + 이름",
        'viewOptions.wsBySlash': "이름만",
        'group.ungrouped': '미분류',
        'sessions.expand': '세션 {n}개 펼치기',
        'rows.more': "{n}개 더 보기",
        'sessions.collapse': '접기',
        'time.now': '방금',
        'time.minutes': '{n}분',
        'time.hours': '{n}시간',
        'time.days': '{n}일',
        'time.months': '{n}개월',
        'time.years': '{n}년',
        'status.running': '생성 중',
        'status.completed': '완료됨',
        'status.approval': '승인 대기 중',
        'status.planReview': '계획 확인 대기 중',
        'status.question': '답변 대기 중',
        'status.subagents': '하위 에이전트 {n}개 실행 중',
        'schedule.active': '활성 예약 작업 있음',
        'menu.rename': '이름 바꾸기',
        'menu.wsAlias': '별칭 설정…',
        'menu.delete': '삭제',
        'menu.revealInExplorer': '탐색기에서 열기',
        'menu.fork': '포크',
        'menu.archive': '보관',
        'menu.renameFolder': '폴더 이름 바꾸기',
        'menu.renameSgroup': '세션 그룹 이름 바꾸기',
        'menu.moveToGroup': '그룹으로 이동…',
        'menu.moveOutGroup': '그룹에서 제거',
        'menu.moveToPgroup': '프로젝트 그룹으로 이동…',
        'menu.moveOutPgroup': '프로젝트 그룹에서 제거',
        'menu.renamePgroup': '프로젝트 그룹 이름 바꾸기',
        'menu.deletePgroup': '프로젝트 그룹 삭제',
        'menu.newChildPgroup': '하위 그룹 만들기…',
        'menu.reparentPgroup': '상위 그룹으로 이동…',
        'pgroup.newChild.title': '하위 그룹 만들기',
        'pgroup.newChild.hint': '"/"로 더 깊은 단계 — 이 프로젝트 그룹 아래에 만들어집니다',
        'pgroup.reparent.title': '상위 그룹으로 이동',
        'pgroup.reparent.hint': '상위 그룹 이름 입력; /로 하위 레벨 생성; 비워 두면 최상위로 이동',
        'pgroup.reparent.self': '그룹 자신이나 그 하위 그룹으로는 이동할 수 없습니다',
        'pgroup.move.title': '프로젝트 그룹으로 이동',
        'pgroup.move.hint': '프로젝트 그룹 이름 입력; /로 하위 레벨 생성; 비워 두면 프로젝트 그룹에서 제외',
        'pgroup.rename.title': '프로젝트 그룹 이름 바꾸기',
        'pgroup.delete.title': '프로젝트 그룹 삭제',
        'pgroup.delete.empty': '프로젝트 그룹 "{name}"을 삭제할까요?',
        'pgroup.delete.full': '프로젝트 그룹 "{name}"을 삭제할까요? 포함된 {n}개 워크스페이스는 그룹 없음으로 돌아갑니다.',
        'menu.sessionId': '세션 ID 복사',
        'menu.workspacePreset': '작업 공간 기본 프리셋…',
        'wsPreset.title': '작업 공간 기본 프리셋 변경',
        'wsPreset.current': '현재 기본 프리셋',
        'wsPreset.currentUnknown': '현재 프리셋을 알 수 없음',
        'presetStandardName': '표준 모드',
        'presetPtcName': 'PTC 모드',
        'presetMinimalName': '미니멀 모드',
        'presetCordisName': '크리에이터 모드',
        'wsPreset.createHint': '이 작업 공간에는 대기 중인 새 세션이 없습니다. 확인하면 선택한 프리셋으로 새 세션을 준비해 작업 공간 기본값으로 사용합니다',
        'wsPreset.empty': '사용 가능한 프리셋이 없습니다',
        'wsPreset.loadFailed': '프리셋 목록을 불러오지 못했습니다',
        'wsPreset.done': '작업 공간 기본 프리셋이 업데이트되었습니다',
        'wsPreset.globalDefault': '전역 기본값',
        'toast.sessionIdCopied': '세션 ID가 복사되었습니다',
        'toast.sessionIdCopyFailed': '복사에 실패했습니다. 다시 시도해 주세요',
        'settings.title': '더 나은 워크스페이스',
        'settings.desc': '워크스페이스 트리의 모양과 접기 설정',
        'settings.expand': '펼치기',
        'settings.collapse': '접기',
        'settings.group.tree': '트리와 목록',
        'settings.group.interaction': '세션 상호작용',
        'settings.group.appearance': '모양',
        'settings.group.sync': '기기 간 동기화',
        'settings.compactChains': '단일 체인을 한 줄로 접기',
        'settings.compactChains.hint': '자식이 하나뿐인 단계는 한 줄로 합쳐지고, 자식이 여러 개면 트리로 펼쳐집니다; 워크스페이스를 끌어 놓는 동안에는 체인이 잠시 폴더 트리로 펼쳐져 어느 단계에나 놓을 수 있습니다; 펼침 상태와 사용자 지정 모양은 이 브라우저에 저장됩니다.',
        'settings.statusPulse': '상태 표시등',
        'settings.statusPulse.hint': '접혀서 가려진 상태 표시(완료는 초록 / 실행은 파랑 / 대기는 호박색)가 상위 단계로 번집니다: 워크스페이스와 폴더 행은 아이콘이 상태 색으로 깜빡이고(글로우를 지정한 제목도 함께 깜빡임), 세션 그룹 행에는 깜빡이는 상태 점이 표시됩니다; 기본값은 켜짐이며 여기서 끌 수 있습니다.',
        'settings.density': '행 밀도',
        'settings.density.compact': '컴팩트',
        'settings.density.comfortable': '편안함(기본값)',
        'settings.density.roomy': '여유',
        'settings.density.hint': '행 높이는 공식 사이드바를 따릅니다: 편안함이 공식 기본값이며, 컴팩트는 세로 공간을 아끼고 여유는 더 큰 클릭 영역을 줍니다. 즉시 적용되며 이 브라우저에 저장됩니다.',
        'settings.showCount': '세션 수 배지',
        'settings.showCount.hint': '공식 사이드바는 워크스페이스 행의 세션 수를 제거했습니다. 켜면 행 끝에 다시 표시합니다(호버 시 작업 버튼에 양보). 기본값은 꺼짐입니다.',
        'settings.workspaceGroup': "작업 공간 그룹화",
        'settings.workspaceGroup.hint': "디스크 폴더: 공식 폴더(디스크 디렉터리)로만 중첩합니다. 디스크 + 이름: 디스크 트리 위에 슬래시 이름 그룹을 얹습니다. 이름만: 제목의 슬래시로만 그룹화하고 디스크 중첩은 무시합니다. 이전 버전 스위치 상태는 자동으로 이전됩니다.",
        'settings.sessionLimit': "펼칠 때 표시할 항목",
        'settings.sessionLimit.all': "전체",
        'settings.sessionLimit.hint': "펼친 폴더나 작업 공간은 앞의 항목만 보여 주고 나머지는 더보기 행 뒤에 둡니다. 고정, 실행 중, 대기 중인 세션은 항상 표시됩니다. 전체 = 제한 없음.",
        'settings.graft.title': "자동 제목은 그룹 접두어를 유지",
        'settings.graft.hint': "'대화에 따라 업데이트되는 제목' 실험 기능이 '/' 그룹 없는 이름으로 세션 이름을 바꿔 그룹핑이 사라집니다. 켜면 이 뷰는 원래 '/' 접두어를 유지하고 마지막 세그먼트만 교체합니다(A/xxx → A/yyyy). 수동 이름 바꾸기는 영향을 받지 않습니다. 기본적으로 켬.",
        'settings.rowActions': "세션 행 호버 버튼",
        'settings.rowActions.hint': "세션 행에 마우스를 올리면 행 끝에 고정 / 보관 빠른 버튼을 표시하여 공식 행과 일치시킵니다. 끔: 이 작업들은 메뉴에만 남습니다. 기본값은 켬.",
        'settings.autoStyle': '새 항목 자동 색상 및 아이콘',
        'settings.autoStyle.hint': '켜면 새로 만든 세션에 내장 팔레트의 색이, 새 워크스페이스에는 아이콘까지 자동으로 지정됩니다. 13개의 고정 슬롯을 섞기와 최근 중복 회피로 뽑습니다. 슬롯마다 두 가지 색(밝은 테마용 진한 색, 어두운 테마용 밝은 색)이 있고, 각각 자기 테마 배경에서 대비 4.5 이상(본문 AA)을 만족합니다. 테마를 바꾸면 같은 슬롯이 자동으로 다시 칠해집니다. 켠 뒤에 만든 항목에만 적용되며, 직접 꾸민 행은 절대 덮어쓰지 않고, 끄더라도 이미 지정된 색은 되돌리지 않습니다. 기본값은 꺼짐입니다.',
        'settings.appearance': '기본 모양',
        'settings.appearance.hint': '따로 지정하지 않은 행에 적용되는 모양입니다; 글자 외곽선은 새 설치에서 기본으로 꺼져 있습니다——깔끔한 테마에서는 엠보싱 잡음처럼 보이므로 배경 이미지가 필요할 때 켜세요. 색을 비우면 테마를 따릅니다.',
        'settings.appearance.reset': '기본 모양으로 되돌리기',
        'custom.title': '모양 사용자 지정',
        'custom.color': '색',
        'custom.glow': '글로우',
        'custom.preview': '실시간 미리보기',
        'custom.preview.sample': '워크스페이스 예시',
        'custom.weight': '글자 굵기',
        'custom.weight.regular': '보통',
        'custom.weight.medium': '중간',
        'custom.weight.semibold': '준굵게',
        'custom.weight.bold': '굵게',
        'custom.shadow': '글자 그림자',
        'custom.stroke': '글자 외곽선',
        'custom.stroke.hint': '외곽선 색은 기본적으로 회색입니다; 검정 / 흰색 / 원하는 색으로 바꿀 수 있고, 「자동」을 고르면 글자 색에서 대비가 큰 색(밝은 글자에는 검정, 어두운 글자에는 흰색)을 계산합니다; 자동은 테마의 밝고 어두움과 배경 플러그인의 명암 전환을 따릅니다.',
        'custom.strokeWidth': '외곽선 두께',
        'custom.strokeColor': '외곽선 색',
        'custom.strokeColor.auto': '자동',
        'custom.pulse': '상태 호흡 색',
        'custom.pulse.auto': '상태 따르기',
        'custom.pulse.warning': '승인 대기 중',
        'custom.pulse.ongoing': '실행 중',
        'custom.pulse.done': '완료',
        'custom.pulse.recurse': '하위 폴더에 적용',
        'custom.pulse.hint': '접힌 워크스페이스에 상태가 있는 세션이 있으면 아이콘이 상태별로 호흡합니다; 상태별로 색을 따로 지정할 수 있고, 지정하지 않은 상태는 공식 색을 따릅니다. 「하위 폴더에 적용」을 선택하면 아래 하위 폴더와 워크스페이스에도 같은 설정이 적용됩니다.',
        'custom.sort': "정렬",
        'custom.sort.inherit': "상위 따르기",
        'custom.sort.manual': "수동",
        'custom.sort.updated': "최근 업데이트",
        'custom.sort.recurse': '하위 폴더에 적용',
        'custom.sort.hint': "최근 업데이트 = 가장 최근 대화가 있는 항목을 위에 표시합니다. 하위 폴더에 적용하면 하위 폴더와 하위 그룹에도 같은 규칙이 적용됩니다.",
        'custom.weak': '약',
        'custom.medium': '중간',
        'custom.strong': '강',
        'custom.icon': '아이콘',
        'custom.icon.solid': '채운 폴더',
        'custom.icon.outline': '빈 폴더',
        'custom.icon.none': '표시 안 함',
        'custom.none': '없음',
        'custom.reset': '사용자 지정 해제',
        'custom.done': '완료',
        'settings.on': '켜기',
        'settings.off': '끄기',
      'sync.desc': "외관 사용자 지정과 토글은 이 기기의 브라우저에 저장되며, 호스트 설정 저장소를 통해 다른 표면(웹 / 데스크톱 앱)과 주고받습니다. 새 변경 사항은 자동으로 호스트에 기록되고 다른 표면은 가져오기만 하면 됩니다. 이 버전 이전의 데이터는 한 번 명시적으로 보내야 합니다.",
        'sync.mode.overwrite': '이 기기 덮어쓰기',
        'sync.mode.merge': '양쪽 병합',
        'sync.pull.desktop': '데스크톱 앱에서 가져오기',
        'sync.pull.web': 'Web 에서 가져오기',
        'sync.push': '이 기기 데이터 보내기',
        'sync.done': '동기화됨',
        'sync.empty': '반대쪽에 가져올 데이터가 없습니다',
        'sync.off': '이 환경에서는 동기화할 수 없습니다(호스트 설정 서비스 필요)',
        'sync.loading': '호스트 설정에 연결하는 중…',
        'flow.creating': '만드는 중…',
        'add.guide.title': "앱에서 워크스페이스 추가",
        'add.guide': "이 호스트에는 데스크톱 폴더 선택기가 없습니다. 새 세션 페이지의 공식 \"워크스페이스 추가\" 항목을 사용하세요.",
        'heroPicker.error.title': "워크스페이스를 추가할 수 없습니다",
        'heroPicker.retry': "다시 시도",
        'error.title': '문제가 발생했습니다',
        'cancel': '취소',
        'create': '만들기',
        'confirm': '확인',
        'close': '닫기',
        'ws.rename.title': '워크스페이스 이름 바꾸기',
        'ws.rename.hint': '이름에 있는 / 가 단계 그룹이 됩니다(예: web/frontend)',
        'ws.alias.title': '워크스페이스 별칭 설정',
        'ws.alias.hint': '별칭은 【】로 감싸 이름 앞에 표시됩니다. 비우면 삭제됩니다',
        'ws.delete.title': '워크스페이스 삭제',
        'ws.delete.body': '워크스페이스 등록만 제거하며 디렉터리와 세션 기록은 그대로 남습니다. 「{name}」을(를) 삭제할까요?',
        'folder.rename.title': '폴더 이름 바꾸기',
        'folder.rename.hint': '이름을 바꾸면 폴더 안 모든 워크스페이스 이름도 함께 바뀝니다',
        'folder.error.empty': '폴더 경로를 입력해야 합니다',
        'group.move.title': '그룹으로 이동',
        'group.pick': '기존 그룹 선택',
        'group.delete.title': "그룹 삭제",
        'group.delete.body': "\"{name}\"은(는) 빈 그룹입니다. 삭제하면 되돌릴 수 없습니다.",
        'menu.deleteGroup': "그룹 삭제",
      },
      /* locale: nl */
      'nl': {
        'title': 'Werkruimten',
        'search.placeholder': 'Werkruimten of sessies zoeken',
        'add': 'Werkruimte toevoegen',
        'rail.search': 'Zoeken',
        'rail.add': 'Werkruimte toevoegen',
        'action.reveal': 'Toon huidige sessie',
        'action.collapseAll': 'Alle groepen en sessielijsten inklappen',
        'empty': 'Nog geen werkruimten',
        'empty.search': 'Geen resultaten',
        'empty.noneArchived': 'Nog geen gearchiveerde sessies',
        'empty.viewOthers': 'Andere sessies bekijken',
        'shortcut.forkFailed': 'Kan de sessie niet forken. Probeer opnieuw.',
        'shortcut.noCompletedTurn': 'Deze sessie heeft geen voltooide ronde',
        'workspace.defaultName': 'Standaardwerkruimte',
        'session.new': 'Nieuwe sessie',
        'viewOptions.label': 'Weergaveopties',
        'viewOptions.groupBy': 'Groeperen op',
        'viewOptions.byWorkspace': 'Werkruimtes',
        'viewOptions.byWorkspaceTree': 'Werkruimteboom',
        'viewOptions.flat': 'In één lijst',
        'viewOptions.orderBy': 'Sorteren op',
        'viewOptions.manualOrder': 'Handmatig',
        'viewOptions.updatedOrder': 'Laatst bijgewerkt',
        'viewOptions.sessionSlash': 'Sessies groeperen op "/"',
        'viewOptions.wsGroupBy': "Werkruimtes groeperen",
        'viewOptions.wsByDisk': "Schijfmappen",
        'viewOptions.wsByDiskSlash': "Schijf + namen",
        'viewOptions.wsBySlash': "Alleen namen",
        'group.ungrouped': 'Zonder groep',
        'sessions.expand': '{n} sessies uitklappen',
        'rows.more': "Nog {n} tonen",
        'sessions.collapse': 'Inklappen',
        'time.now': 'zojuist',
        'time.minutes': '{n} min.',
        'time.hours': '{n} u',
        'time.days': '{n} d',
        'time.months': '{n} mnd',
        'time.years': '{n} j',
        'status.running': 'Wordt gegenereerd',
        'status.completed': 'Voltooid',
        'status.approval': 'Wacht op goedkeuring',
        'status.planReview': 'Wacht op planbevestiging',
        'status.question': 'Wacht op antwoord',
        'status.subagents': '{n} subagenten actief',
        'schedule.active': 'Actieve geplande taak',
        'menu.rename': 'Naam wijzigen',
        'menu.wsAlias': 'Alias instellen…',
        'menu.delete': 'Verwijderen',
        'menu.revealInExplorer': 'Weergeven in Verkenner',
        'menu.fork': 'Afsplitsen',
        'menu.archive': 'Archiveren',
        'menu.renameFolder': 'Mapnaam wijzigen',
        'menu.renameSgroup': 'Sessiegroep naam wijzigen',
        'menu.moveToGroup': 'Naar groep verplaatsen…',
        'menu.moveOutGroup': 'Uit groep halen',
        'menu.moveToPgroup': 'Verplaats naar projectgroep…',
        'menu.moveOutPgroup': 'Uit projectgroep halen',
        'menu.renamePgroup': 'Projectgroep hernoemen',
        'menu.deletePgroup': 'Projectgroep verwijderen',
        'menu.newChildPgroup': 'Nieuwe subgroep…',
        'menu.reparentPgroup': 'Verplaats naar bovenliggende groep…',
        'pgroup.newChild.title': 'Nieuwe subgroep',
        'pgroup.newChild.hint': 'Een "/" nest dieper — de groep wordt onder deze projectgroep gemaakt',
        'pgroup.reparent.title': 'Verplaats naar bovenliggende groep',
        'pgroup.reparent.hint': 'Typ een bovenliggende groep; gebruik / voor nesten; laat leeg voor het hoogste niveau',
        'pgroup.reparent.self': 'Een groep kan niet naar zichzelf of zijn eigen subgroepen worden verplaatst',
        'pgroup.move.title': 'Verplaats naar projectgroep',
        'pgroup.move.hint': 'Typ een projectgroepnaam; gebruik / voor geneste niveaus; laat leeg om uit projectgroepen te halen',
        'pgroup.rename.title': 'Projectgroep hernoemen',
        'pgroup.delete.title': 'Projectgroep verwijderen',
        'pgroup.delete.empty': 'Projectgroep "{name}" verwijderen?',
        'pgroup.delete.full': 'Projectgroep "{name}" verwijderen? De {n} werkruimtes keren terug naar Niet gegroepeerd.',
        'menu.sessionId': 'Sessie-ID kopiëren',
        'menu.workspacePreset': 'Standaardpreset van workspace…',
        'wsPreset.title': 'Standaardpreset van workspace wijzigen',
        'wsPreset.current': 'Huidige standaardpreset',
        'wsPreset.currentUnknown': 'Huidige preset onbekend',
        'presetStandardName': 'Standaardmodus',
        'presetPtcName': 'PTC-modus',
        'presetMinimalName': 'Minimale modus',
        'presetCordisName': 'Creatormodus',
        'wsPreset.createHint': 'Geen wachtende nieuwe sessie in deze workspace; bij bevestigen wordt een nieuwe sessie met de gekozen preset als workspace-standaard voorbereid',
        'wsPreset.empty': 'Geen presets beschikbaar',
        'wsPreset.loadFailed': 'Laden van de presetlijst is mislukt',
        'wsPreset.done': 'Standaardpreset van workspace bijgewerkt',
        'wsPreset.globalDefault': 'globale standaard',
        'toast.sessionIdCopied': 'Sessie-ID gekopieerd',
        'toast.sessionIdCopyFailed': 'Kopiëren mislukt. Probeer het opnieuw.',
        'settings.title': 'Betere werkruimten',
        'settings.desc': 'Uiterlijk en inklapgedrag van de werkruimteboom',
        'settings.expand': 'Uitklappen',
        'settings.collapse': 'Inklappen',
        'settings.group.tree': 'Boom en lijst',
        'settings.group.interaction': 'Sessie-interactie',
        'settings.group.appearance': 'Uiterlijk',
        'settings.group.sync': 'Synchronisatie tussen apparaten',
        'settings.compactChains': 'Enkelvoudige ketens samenvoegen',
        'settings.compactChains.hint': 'Niveaus met één kind worden tot één regel samengevoegd; bij meerdere kinderen klapt de boom open; tijdens het slepen van een werkruimte klappen de ketens tijdelijk terug naar mappen, zodat je op elk niveau kunt neerzetten; de uitgeklapte staat en het eigen uiterlijk blijven in deze browser bewaard.',
        'settings.statusPulse': 'Pulserend statuslampje',
        'settings.statusPulse.hint': 'Statuslampjes die door het inklappen verborgen zijn (voltooid groen / actief blauw / wachtend amber) borrelen door de hiërarchie omhoog: werkruimte- en mapregels laten hun pictogram in de statuskleur pulseren (titels met eigen gloed pulseren mee), sessiegroepregels tonen een pulserend statusstipje; standaard aan, hier uit te zetten.',
        'settings.density': 'Rijdichtheid',
        'settings.density.compact': 'Compact',
        'settings.density.comfortable': 'Comfortabel (standaard)',
        'settings.density.roomy': 'Ruim',
        'settings.density.hint': 'Rijhoogtes volgen de officiële zijbalk: Comfortabel is de officiële standaard; Compact bespaart verticale ruimte, Ruim geeft grotere klikgebieden. Direct actief, opgeslagen in deze browser.',
        'settings.showCount': 'Sessieteller',
        'settings.showCount.hint': 'De officiële zijbalk heeft de sessieteller verwijderd; zet hem hier weer aan (hij wijkt bij hover voor de rijacties). Standaard uit.',
        'settings.workspaceGroup': "Werkruimtegroepering",
        'settings.workspaceGroup.hint': "Schijfmappen: nest alleen volgens de officiële mappen (schijfdirectories). Schijf + namen: stapelt naamgroepen bovenop de schijfboom. Alleen namen: groept puur op schuine strepen in titels en negeert schijfnesting. De oude schakelaarstand migreert automatisch.",
        'settings.sessionLimit': "Items bij uitklappen",
        'settings.sessionLimit.all': "Alles",
        'settings.sessionLimit.hint': "Een uitgeklapte map of werkruimte toont eerst de eerste items, de rest achter een toon-meer rij; vastgemaakte, lopende en op u wachtende sessies blijven altijd zichtbaar. Alles = onbeperkt.",
        'settings.graft.title': "Automatische titels behouden het groepsprefix",
        'settings.graft.hint': "Het experiment 'titels die het gesprek volgen' hernoemt sessies naar namen zonder de '/'-groep, waardoor de groepering verloren gaat. Aan: deze weergave behoudt het oorspronkelijke prefix en vervangt alleen het laatste segment (A/xxx wordt A/yyyy). Handmatige hernoemingen zijn niet getroffen. Standaard aan.",
        'settings.rowActions': "Sessierij-snelknoppen",
        'settings.rowActions.hint': "Toont snelknoppen voor vastmaken / archiveren aan het einde van een aangewezen sessierij, gelijk aan de officiële rijen. Uit: deze acties blijven alleen in het menu. Standaard aan.",
        'settings.autoStyle': 'Automatische kleur en pictogram voor nieuwe items',
        'settings.autoStyle.hint': 'Als dit aanstaat krijgt elke nieuwe sessie een kleur uit het ingebouwde palet en elke nieuwe werkruimte ook een pictogram. De dertien vaste sleuven worden geschud en de laatst gebruikte worden vermeden. Elke sleuf heeft twee kleuren — donkerder voor het lichte thema, lichter voor het donkere — en elk haalt op de achtergrond van zijn eigen thema contrast ≥4,5 (AA voor normale tekst); bij een themawissel wordt dezelfde sleuf automatisch opnieuw gekleurd. Alleen items die daarna worden gemaakt worden aangepast; rijen die u zelf hebt opgemaakt worden nooit overschreven en uitzetten draait eerdere toewijzingen niet terug. Standaard uit.',
        'settings.appearance': 'Standaarduiterlijk',
        'settings.appearance.hint': 'Regels zonder eigen aanpassing gebruiken dit uiterlijk; de tekstomtrek staat bij nieuwe installaties standaard uit — op een strak thema oogt het als reliërruis, zet het aan zodra een achtergrondafbeelding het nodig heeft. Laat de kleur leeg om het thema te volgen.',
        'settings.appearance.reset': 'Standaarduiterlijk herstellen',
        'custom.title': 'Uiterlijk aanpassen',
        'custom.color': 'Kleur',
        'custom.glow': 'Gloed',
        'custom.preview': 'Live voorbeeld',
        'custom.preview.sample': 'Voorbeeldwerkruimte',
        'custom.weight': 'Letterdikte',
        'custom.weight.regular': 'Normaal',
        'custom.weight.medium': 'Medium',
        'custom.weight.semibold': 'Halfvet',
        'custom.weight.bold': 'Vet',
        'custom.shadow': 'Tekstschaduw',
        'custom.stroke': 'Tekstomtrek',
        'custom.stroke.hint': 'De omtrek is standaard grijs; kies zwart / wit / een willekeurige kleur, of «Automatisch» om het contrasterende uiterste uit de tekstkleur af te leiden (lichte tekst krijgt een zwarte rand, donkere een witte); Automatisch volgt het licht/donker van het thema en van een achtergrondplugin.',
        'custom.strokeWidth': 'Omtrekdikte',
        'custom.strokeColor': 'Omtrekkleur',
        'custom.strokeColor.auto': 'Automatisch',
        'custom.pulse': 'Statusademkleur',
        'custom.pulse.auto': 'Volg status',
        'custom.pulse.warning': 'Wacht op goedkeuring',
        'custom.pulse.ongoing': 'Actief',
        'custom.pulse.done': 'Klaar',
        'custom.pulse.recurse': 'Toepassen op submappen',
        'custom.pulse.hint': 'Ademt het pictogram van een ingeklapte werkruimte per status, dan kan elke status apart gekleurd worden — niet ingestelde statussen volgen de officiële kleuren. „Toepassen op submappen“ zet de instellingen ook op de submappen en werkruimten eronder.',
        'custom.sort': "Sortering",
        'custom.sort.inherit': "Ouder volgen",
        'custom.sort.manual': "Handmatig",
        'custom.sort.updated': "Laatste activiteit",
        'custom.sort.recurse': 'Toepassen op submappen',
        'custom.sort.hint': "Laatste activiteit zet items met het nieuwste gesprek bovenaan; toepassen op submappen geldt ook voor submappen en subgroepen.",
        'custom.weak': 'Zwak',
        'custom.medium': 'Medium',
        'custom.strong': 'Sterk',
        'custom.icon': 'Pictogram',
        'custom.icon.solid': 'Gevulde map',
        'custom.icon.outline': 'Omtrekmap',
        'custom.icon.none': 'Verborgen',
        'custom.none': 'Geen',
        'custom.reset': 'Aanpassing wissen',
        'custom.done': 'Klaar',
        'settings.on': 'Aan',
        'settings.off': 'Uit',
      'sync.desc': "Aanpassingen van het uiterlijk en schakelaars leven in de browser van dit apparaat; ze worden via de host-instellingenopslag uitgewisseld met het andere oppervlak (web / desktop-app). Nieuwe wijzigingen worden automatisch naar de host geschreven — het andere oppervlak hoeft alleen op te halen. Gegevens van vóór deze versie vereisen eenmalig versturen.",
        'sync.mode.overwrite': 'Dit apparaat overschrijven',
        'sync.mode.merge': 'Beide kanten samenvoegen',
        'sync.pull.desktop': 'Ophalen uit desktopapp',
        'sync.pull.web': 'Ophalen uit web',
        'sync.push': 'Gegevens van dit apparaat verzenden',
        'sync.done': 'Gesynchroniseerd',
        'sync.empty': 'Aan de andere kant staan nog geen gegevens',
        'sync.off': 'Synchronisatie is hier niet beschikbaar (hostinstellingenservice nodig)',
        'sync.loading': 'Verbinden met hostinstellingen…',
        'flow.creating': 'Bezig met aanmaken…',
        'add.guide.title': "Werkruimte in de app toevoegen",
        'add.guide': "Deze host heeft geen systeemmapkiezer. Gebruik de officiële optie \"Werkruimte toevoegen\" op de pagina Nieuwe sessie.",
        'heroPicker.error.title': "Kan werkruimte niet toevoegen",
        'heroPicker.retry': "Opnieuw proberen",
        'error.title': 'Er is iets misgegaan',
        'cancel': 'Annuleren',
        'create': 'Aanmaken',
        'confirm': 'OK',
        'close': 'Sluiten',
        'ws.rename.title': 'Werkruimte naam wijzigen',
        'ws.rename.hint': 'Een / in de naam maakt de groepslaag, bijv. web/frontend',
        'ws.alias.title': 'Werkruimtealias instellen',
        'ws.alias.hint': 'De alias verschijnt in 【】 vóór de naam; laat leeg om te verwijderen',
        'ws.delete.title': 'Werkruimte verwijderen',
        'ws.delete.body': 'Alleen de registratie wordt verwijderd; de map en sessielogs blijven bestaan. «{name}» verwijderen?',
        'folder.rename.title': 'Mapnaam wijzigen',
        'folder.rename.hint': 'Naam wijzigen werkt alle werkruimtenamen in de map bij',
        'folder.error.empty': 'Het mappad mag niet leeg zijn',
        'group.move.title': 'Naar groep verplaatsen',
        'group.pick': 'Bestaande groep kiezen',
        'group.delete.title': "Groep verwijderen",
        'group.delete.body': "\"{name}\" is een lege groep; verwijderen kan niet ongedaan worden gemaakt.",
        'menu.deleteGroup': "Groep verwijderen",
      },
      /* locale: pl */
      'pl': {
        'title': 'Obszary robocze',
        'search.placeholder': 'Szukaj obszarów roboczych lub sesji',
        'add': 'Dodaj obszar roboczy',
        'rail.search': 'Szukaj',
        'rail.add': 'Dodaj obszar roboczy',
        'action.reveal': 'Pokaż bieżącą sesję',
        'action.collapseAll': 'Zwiń wszystkie grupy i listy sesji',
        'empty': 'Brak obszarów roboczych',
        'empty.search': 'Brak wyników',
        'empty.noneArchived': 'Brak zarchiwizowanych sesji',
        'empty.viewOthers': 'Zobacz inne sesje',
        'shortcut.forkFailed': 'Nie udało się rozgałęzić sesji. Spróbuj ponownie.',
        'shortcut.noCompletedTurn': 'Ta sesja nie ma ukończonej tury',
        'workspace.defaultName': 'Domyślna przestrzeń robocza',
        'session.new': 'Nowa sesja',
        'viewOptions.label': 'Opcje widoku',
        'viewOptions.groupBy': 'Grupuj według',
        'viewOptions.byWorkspace': 'Obszary robocze',
        'viewOptions.byWorkspaceTree': 'Drzewo obszarów',
        'viewOptions.flat': 'Jedna lista',
        'viewOptions.orderBy': 'Sortuj według',
        'viewOptions.manualOrder': 'Ręcznie',
        'viewOptions.updatedOrder': 'Ostatnia aktualizacja',
        'viewOptions.sessionSlash': 'Grupuj sesje po "/"',
        'viewOptions.wsGroupBy': "Grupowanie obszarów",
        'viewOptions.wsByDisk': "Foldery dysku",
        'viewOptions.wsByDiskSlash': "Dysk + nazwy",
        'viewOptions.wsBySlash': "Tylko nazwy",
        'group.ungrouped': 'Bez grupy',
        'sessions.expand': 'Pokaż {n} sesji',
        'rows.more': "Pokaż jeszcze {n}",
        'sessions.collapse': 'Zwiń',
        'time.now': 'przed chwilą',
        'time.minutes': '{n} min',
        'time.hours': '{n} godz.',
        'time.days': '{n} dni',
        'time.months': '{n} mies.',
        'time.years': '{n} lat',
        'status.running': 'Generowanie',
        'status.completed': 'Ukończono',
        'status.approval': 'Czeka na zatwierdzenie',
        'status.planReview': 'Czeka na potwierdzenie planu',
        'status.question': 'Czeka na odpowiedź',
        'status.subagents': '{n} podagentów w toku',
        'schedule.active': 'Aktywne zadanie zaplanowane',
        'menu.rename': 'Zmień nazwę',
        'menu.wsAlias': 'Ustaw skrót…',
        'menu.delete': 'Usuń',
        'menu.revealInExplorer': 'Pokaż w Eksploratorze',
        'menu.fork': 'Rozgałęź',
        'menu.archive': 'Zarchiwizuj',
        'menu.renameFolder': 'Zmień nazwę folderu',
        'menu.renameSgroup': 'Zmień nazwę grupy sesji',
        'menu.moveToGroup': 'Przenieś do grupy…',
        'menu.moveOutGroup': 'Przenieś poza grupę',
        'menu.moveToPgroup': 'Przenieś do grupy projektów…',
        'menu.moveOutPgroup': 'Przenieś poza grupę projektów',
        'menu.renamePgroup': 'Zmień nazwę grupy projektów',
        'menu.deletePgroup': 'Usuń grupę projektów',
        'menu.newChildPgroup': 'Nowa podgrupa…',
        'menu.reparentPgroup': 'Przenieś do grupy nadrzędnej…',
        'pgroup.newChild.title': 'Nowa podgrupa',
        'pgroup.newChild.hint': '„/” zagnieżdża głębiej — grupa powstaje pod tą grupą projektów',
        'pgroup.reparent.title': 'Przenieś do grupy nadrzędnej',
        'pgroup.reparent.hint': 'Wpisz grupę nadrzędną; użyj / do zagnieżdżania; zostaw puste dla najwyższego poziomu',
        'pgroup.reparent.self': 'Grupy nie można przenieść do niej samej ani do jej podgrup',
        'pgroup.move.title': 'Przenieś do grupy projektów',
        'pgroup.move.hint': 'Wpisz nazwę grupy projektów; użyj / do zagnieżdżania; zostaw puste, aby wyjąć z grup',
        'pgroup.rename.title': 'Zmień nazwę grupy projektów',
        'pgroup.delete.title': 'Usuń grupę projektów',
        'pgroup.delete.empty': 'Usunąć grupę projektów „{name}"?',
        'pgroup.delete.full': 'Usunąć grupę projektów „{name}"? Jej {n} obszary robocze wrócą do pozycji bez grupy.',
        'menu.sessionId': 'Kopiuj ID sesji',
        'menu.workspacePreset': 'Domyślny preset obszaru roboczego…',
        'wsPreset.title': 'Zmień domyślny preset obszaru roboczego',
        'wsPreset.current': 'Aktualny domyślny preset',
        'wsPreset.currentUnknown': 'Aktualny preset nieznany',
        'presetStandardName': 'Tryb standardowy',
        'presetPtcName': 'Tryb PTC',
        'presetMinimalName': 'Tryb minimalny',
        'presetCordisName': 'Tryb twórcy',
        'wsPreset.createHint': 'Brak oczekującej nowej sesji w tym obszarze roboczym; po potwierdzeniu zostanie przygotowana nowa sesja z wybranym ustawieniem jako domyślnym obszaru roboczego',
        'wsPreset.empty': 'Brak dostępnych presetów',
        'wsPreset.loadFailed': 'Nie udało się wczytać listy presetów',
        'wsPreset.done': 'Zaktualizowano domyślny preset obszaru roboczego',
        'wsPreset.globalDefault': 'globalne ustawienie domyślne',
        'toast.sessionIdCopied': 'Skopiowano ID sesji',
        'toast.sessionIdCopyFailed': 'Kopiowanie nie powiodło się. Spróbuj ponownie.',
        'settings.title': 'Lepsze obszary robocze',
        'settings.desc': 'Wygląd i zwijanie drzewa obszarów roboczych',
        'settings.expand': 'Rozwiń',
        'settings.collapse': 'Zwiń',
        'settings.group.tree': 'Drzewo i lista',
        'settings.group.interaction': 'Interakcje sesji',
        'settings.group.appearance': 'Wygląd',
        'settings.group.sync': 'Synchronizacja między urządzeniami',
        'settings.compactChains': 'Scal łańcuchy z jednym dzieckiem',
        'settings.compactChains.hint': 'Poziomy z jednym dzieckiem scalają się w jeden wiersz; przy większej liczbie dzieci drzewo się rozwija; podczas przeciągania obszaru roboczego łańcuchy tymczasowo rozwijają się do folderów, więc upuszczenie działa na każdym poziomie; stan rozwinięcia i własny wygląd są zapisywane w tej przeglądarce.',
        'settings.statusPulse': 'Pulsująca lampka stanu',
        'settings.statusPulse.hint': 'Lampki ukryte przez zwinięcie (ukończono zielona / trwa niebieska / czeka bursztynowa) bąbelkują w górę hierarchii: wiersze obszarów roboczych i folderów pulsują ikoną w kolorze stanu (tytuły z własną poświatą pulsują razem), wiersze grup sesji pokazują pulsującą kropkę stanu; domyślnie włączone, tutaj można wyłączyć.',
        'settings.density': 'Gęstość wierszy',
        'settings.density.compact': 'Zwięzły',
        'settings.density.comfortable': 'Wygodny (domyślny)',
        'settings.density.roomy': 'Przestronny',
        'settings.density.hint': 'Wysokości wierszy są zgodne z oficjalnym panelem: Wygodny to oficjalny domyślny; Zwięzły oszczędza miejsce w pionie, Przestronny daje większe pola klikania. Działa natychmiast, zapis w tej przeglądarce.',
        'settings.showCount': 'Licznik sesji',
        'settings.showCount.hint': 'Oficjalny panel usunął licznik sesji; włącz, aby przywrócić go na końcu wiersza (ustępuje przyciskom wiersza po najechaniu). Domyślnie wyłączone.',
        'settings.workspaceGroup': "Grupowanie obszarów roboczych",
        'settings.workspaceGroup.hint': "Foldery dysku: zagnieżdżanie wyłącznie według oficjalnych folderów (katalogów dysku). Dysk + nazwy: dokłada grupy nazw nad drzewem dysku. Tylko nazwy: grupuje wyłącznie po ukośnikach w tytułach, ignorując zagnieżdżanie dyskowe. Stan starego przełącznika migruje automatycznie.",
        'settings.sessionLimit': "Elementy po rozwinięciu",
        'settings.sessionLimit.all': "Wszystkie",
        'settings.sessionLimit.hint': "Rozwinięty folder lub obszar pokazuje najpierw pierwsze elementy, reszta czeka za wierszem pokaż-więcej; przypięte, uruchomione i oczekujące sesje są zawsze widoczne. Wszystkie = bez limitu.",
        'settings.graft.title': "Automatyczne tytuły zachowują prefiks grupy",
        'settings.graft.hint': "Eksperyment 'tytuły podążające za rozmową' zmienia nazwy sesji na bez grupy '/', co rozbija grupowanie. Włączone: ten widok zachowuje oryginalny prefiks i zamienia tylko ostatni segment (A/xxx staje się A/yyyy). Ręczne zmiany nazwy nie są objęte. Domyślnie włączone.",
        'settings.rowActions': "Przyciski najechania wiersza sesji",
        'settings.rowActions.hint': "Pokazuje szybkie przyciski przypnij / archiwizuj na końcu najechanego wiersza sesji, jak w oficjalnych wierszach. Wyłączone: te akcje zostają tylko w menu. Domyślnie włączone.",
        'settings.autoStyle': 'Automatyczny kolor i ikona dla nowych elementów',
        'settings.autoStyle.hint': 'Po włączeniu każda nowa sesja otrzymuje kolor z wbudowanej palety, a każda nowa przestrzeń robocza także ikonę. Trzynaście stałych slotów losuje się tasowaniem z unikaniem ostatnich trafień. Każdy slot ma dwa kolory — ciemniejszy dla jasnego motywu, jaśniejszy dla ciemnego — i każdy osiąga na tle swojego motywu kontrast ≥4,5 (AA dla zwykłego tekstu); zmiana motywu automatycznie przemalowuje ten sam slot. Dotyczy tylko elementów utworzonych po włączeniu; ręcznie ostylowane wiersze nigdy nie są nadpisywane, a wyłączenie nie cofa przypisań. Domyślnie wyłączone.',
        'settings.appearance': 'Domyślny wygląd',
        'settings.appearance.hint': 'Wiersze bez własnych ustawień używają tego wyglądu; obrys tekstu jest domyślnie wyłączony w nowych instalacjach — na czystym motywie wygląda jak wytłoczony szum, włącz go, gdy potrzebuje go obraz tła. Puste pole koloru oznacza podążanie za motywem.',
        'settings.appearance.reset': 'Przywróć domyślny wygląd',
        'custom.title': 'Dostosuj wygląd',
        'custom.color': 'Kolor',
        'custom.glow': 'Poświata',
        'custom.preview': 'Podgląd na żywo',
        'custom.preview.sample': 'Przykładowy obszar roboczy',
        'custom.weight': 'Grubość czcionki',
        'custom.weight.regular': 'Zwykła',
        'custom.weight.medium': 'Średnia',
        'custom.weight.semibold': 'Półgruba',
        'custom.weight.bold': 'Pogrubiona',
        'custom.shadow': 'Cień tekstu',
        'custom.stroke': 'Obrys tekstu',
        'custom.stroke.hint': 'Obrys jest domyślnie szary; można wybrać czerń / biel / dowolny kolor albo „Automatycznie”, co wylicza kontrastowy biegun z koloru tekstu (jasny tekst dostaje czarną krawędź, ciemny białą); automat podąża za motywem i jasnością interfejsu wtyczki tła.',
        'custom.strokeWidth': 'Grubość obrysu',
        'custom.strokeColor': 'Kolor obrysu',
        'custom.strokeColor.auto': 'Automatycznie',
        'custom.pulse': 'Kolor pulsu stanu',
        'custom.pulse.auto': 'Według stanu',
        'custom.pulse.warning': 'Czeka na zatwierdzenie',
        'custom.pulse.ongoing': 'Trwa',
        'custom.pulse.done': 'Ukończono',
        'custom.pulse.recurse': 'Zastosuj do podfolderów',
        'custom.pulse.hint': 'Gdy zwinięty obszar roboczy zawiera sesje ze stanem, jego ikona oddycha według stanu; każdy stan można kolorować osobno — nieustawione stosują kolory oficjalne. „Zastosuj do podfolderów“ rozszerza ustawienia na podfoldery i obszary robocze poniżej.',
        'custom.sort': "Sortowanie",
        'custom.sort.inherit': "Dziedzicz po nadrzędnym",
        'custom.sort.manual': "Ręcznie",
        'custom.sort.updated': "Ostatnia aktywność",
        'custom.sort.recurse': 'Zastosuj do podfolderów',
        'custom.sort.hint': "Ostatnia aktywność stawia na górze elementy z najnowszą rozmową; zastosowanie do podfolderów rozciąga tę zasadę na podfoldery i podgrupy.",
        'custom.weak': 'Słaby',
        'custom.medium': 'Średni',
        'custom.strong': 'Silny',
        'custom.icon': 'Ikona',
        'custom.icon.solid': 'Wypełniony folder',
        'custom.icon.outline': 'Konturowy folder',
        'custom.icon.none': 'Ukryta',
        'custom.none': 'Brak',
        'custom.reset': 'Wyczyść dostosowanie',
        'custom.done': 'Gotowe',
        'settings.on': 'Wł.',
        'settings.off': 'Wył.',
      'sync.desc': "Dostosowania wyglądu i przełączniki żyją w przeglądarce tego urządzenia; wymieniają się z drugą powierzchnią (web / aplikacja desktop) przez magazyn ustawień hosta. Nowe zmiany są zapisywane do hosta automatycznie — druga powierzchnia tylko pobiera. Dane sprzed tej wersji wymagają jednorazowego wysłania.",
        'sync.mode.overwrite': 'Nadpisz to urządzenie',
        'sync.mode.merge': 'Scal obie strony',
        'sync.pull.desktop': 'Pobierz z aplikacji desktopowej',
        'sync.pull.web': 'Pobierz z web',
        'sync.push': 'Wyślij dane tego urządzenia',
        'sync.done': 'Zsynchronizowano',
        'sync.empty': 'Druga strona nie ma jeszcze danych',
        'sync.off': 'Synchronizacja niedostępna (wymaga usługi ustawień hosta)',
        'sync.loading': 'Łączenie z ustawieniami hosta…',
        'flow.creating': 'Tworzenie…',
        'add.guide.title': "Dodaj obszar roboczy w aplikacji",
        'add.guide': "Ten host nie ma systemowego wyboru folderów. Użyj oficjalnej pozycji „Dodaj obszar roboczy” na stronie Nowa sesja.",
        'heroPicker.error.title': "Nie można dodać obszaru roboczego",
        'heroPicker.retry': "Ponów",
        'error.title': 'Coś poszło nie tak',
        'cancel': 'Anuluj',
        'create': 'Utwórz',
        'confirm': 'OK',
        'close': 'Zamknij',
        'ws.rename.title': 'Zmień nazwę obszaru roboczego',
        'ws.rename.hint': '/ w nazwie tworzy grupę, np. web/frontend',
        'ws.alias.title': 'Ustaw skrót obszaru roboczego',
        'ws.alias.hint': 'Skrót pojawia się przed nazwą w 【】; puste pole usuwa skrót',
        'ws.delete.title': 'Usuń obszar roboczy',
        'ws.delete.body': 'Usuwane jest tylko zgłoszenie; katalog i dzienniki sesji zostają. Usunąć „{name}”?',
        'folder.rename.title': 'Zmień nazwę folderu',
        'folder.rename.hint': 'Zmiana nazwy zaktualizuje wszystkie obszary robocze w folderze',
        'folder.error.empty': 'Ścieżka folderu nie może być pusta',
        'group.move.title': 'Przenieś do grupy',
        'group.pick': 'Wybierz istniejącą grupę',
        'group.delete.title': "Usuń grupę",
        'group.delete.body': "„{name}” to pusta grupa; usunięcia nie można cofnąć.",
        'menu.deleteGroup': "Usuń grupę",
      },
      /* locale: pt */
      'pt': {
        'title': 'Espaços de trabalho',
        'search.placeholder': 'Pesquisar espaços de trabalho ou sessões',
        'add': 'Adicionar espaço de trabalho',
        'rail.search': 'Pesquisar',
        'rail.add': 'Adicionar espaço de trabalho',
        'action.reveal': 'Revelar sessão atual',
        'action.collapseAll': 'Recolher todos os grupos e listas de sessões',
        'empty': 'Nenhum espaço de trabalho',
        'empty.search': 'Nenhum resultado',
        'empty.noneArchived': 'Nenhuma sessão arquivada',
        'empty.viewOthers': 'Ver outras sessões',
        'shortcut.forkFailed': 'Não foi possível ramificar a sessão. Tente novamente.',
        'shortcut.noCompletedTurn': 'Esta sessão não tem nenhum turno concluído',
        'workspace.defaultName': 'Espaço de trabalho predefinido',
        'session.new': 'Nova sessão',
        'viewOptions.label': 'Opções de vista',
        'viewOptions.groupBy': 'Agrupar por',
        'viewOptions.byWorkspace': 'Áreas de trabalho',
        'viewOptions.byWorkspaceTree': 'Árvore de áreas',
        'viewOptions.flat': 'Numa lista',
        'viewOptions.orderBy': 'Ordenar por',
        'viewOptions.manualOrder': 'Manual',
        'viewOptions.updatedOrder': 'Atualização recente',
        'viewOptions.sessionSlash': 'Agrupar sessões por "/"',
        'viewOptions.wsGroupBy': "Agrupar espaços",
        'viewOptions.wsByDisk': "Pastas do disco",
        'viewOptions.wsByDiskSlash': "Disco + nomes",
        'viewOptions.wsBySlash': "Apenas nomes",
        'group.ungrouped': 'Sem grupo',
        'sessions.expand': 'Mostrar {n} sessões',
        'rows.more': "Mostrar mais {n}",
        'sessions.collapse': 'Recolher',
        'time.now': 'agora mesmo',
        'time.minutes': '{n} min',
        'time.hours': '{n} h',
        'time.days': '{n} d',
        'time.months': '{n} meses',
        'time.years': '{n} anos',
        'status.running': 'Gerando',
        'status.completed': 'Concluído',
        'status.approval': 'Aguardando aprovação',
        'status.planReview': 'Aguardando confirmação do plano',
        'status.question': 'Aguardando resposta',
        'status.subagents': '{n} subagentes em execução',
        'schedule.active': 'Tarefa agendada ativa',
        'menu.rename': 'Renomear',
        'menu.wsAlias': 'Definir apelido…',
        'menu.delete': 'Excluir',
        'menu.revealInExplorer': 'Mostrar na pasta',
        'menu.fork': 'Bifurcar',
        'menu.archive': 'Arquivar',
        'menu.renameFolder': 'Renomear pasta',
        'menu.renameSgroup': 'Renomear grupo de sessões',
        'menu.moveToGroup': 'Mover para o grupo…',
        'menu.moveOutGroup': 'Remover do grupo',
        'menu.moveToPgroup': 'Mover para o grupo de projetos…',
        'menu.moveOutPgroup': 'Remover do grupo de projetos',
        'menu.renamePgroup': 'Renomear grupo de projetos',
        'menu.deletePgroup': 'Excluir grupo de projetos',
        'menu.newChildPgroup': 'Novo subgrupo…',
        'menu.reparentPgroup': 'Mover para o grupo pai…',
        'pgroup.newChild.title': 'Novo subgrupo',
        'pgroup.newChild.hint': 'Uma "/" aninha mais — o grupo é criado sob este grupo de projetos',
        'pgroup.reparent.title': 'Mover para o grupo pai',
        'pgroup.reparent.hint': 'Digite o grupo pai; use / para aninhar; deixe vazio para o nível superior',
        'pgroup.reparent.self': 'Um grupo não pode ser movido para si mesmo ou para seus próprios subgrupos',
        'pgroup.move.title': 'Mover para o grupo de projetos',
        'pgroup.move.hint': 'Digite o nome do grupo de projetos; use / para níveis aninhados; deixe vazio para sair dos grupos',
        'pgroup.rename.title': 'Renomear grupo de projetos',
        'pgroup.delete.title': 'Excluir grupo de projetos',
        'pgroup.delete.empty': 'Excluir o grupo de projetos "{name}"?',
        'pgroup.delete.full': 'Excluir o grupo de projetos "{name}"? Seus {n} workspaces voltarão para Sem grupo.',
        'menu.sessionId': 'Copiar ID da sessão',
        'menu.workspacePreset': 'Preset padrão do workspace…',
        'wsPreset.title': 'Alterar o preset padrão do workspace',
        'wsPreset.current': 'Preset padrão atual',
        'wsPreset.currentUnknown': 'Preset atual desconhecido',
        'presetStandardName': 'Modo padrão',
        'presetPtcName': 'Modo PTC',
        'presetMinimalName': 'Modo mínimo',
        'presetCordisName': 'Modo criador',
        'wsPreset.createHint': 'Nenhuma nova sessão em espera neste workspace; ao confirmar, uma nova sessão com o predefinido escolhido será preparada como padrão do workspace',
        'wsPreset.empty': 'Nenhum preset disponível',
        'wsPreset.loadFailed': 'Falha ao carregar a lista de presets',
        'wsPreset.done': 'Preset padrão do workspace atualizado',
        'wsPreset.globalDefault': 'padrão global',
        'toast.sessionIdCopied': 'ID da sessão copiado',
        'toast.sessionIdCopyFailed': 'Falha ao copiar. Tente novamente.',
        'settings.title': 'Espaços de trabalho melhores',
        'settings.desc': 'Aparência e recolhimento da árvore de espaços de trabalho',
        'settings.expand': 'Expandir',
        'settings.collapse': 'Recolher',
        'settings.group.tree': 'Árvore e lista',
        'settings.group.interaction': 'Interação de sessões',
        'settings.group.appearance': 'Aparência',
        'settings.group.sync': 'Sincronização entre dispositivos',
        'settings.compactChains': 'Mesclar cadeias de filho único',
        'settings.compactChains.hint': 'Níveis com um único filho viram uma linha; com vários filhos a árvore se expande; ao arrastar um espaço de trabalho, as cadeias voltam temporariamente a pastas, permitindo soltar em qualquer nível; o estado de expansão e o estilo personalizado ficam neste navegador.',
        'settings.statusPulse': 'Luz de status pulsante',
        'settings.statusPulse.hint': 'As luzes escondidas pelo recolhimento (concluído verde / em execução azul / aguardando âmbar) sobem pela hierarquia: linhas de espaço de trabalho e pasta pulsam o ícone na cor do status (títulos com brilho personalizado pulsam junto), linhas de grupo de sessões mostram um ponto pulsante; ativado por padrão, pode ser desligado aqui.',
        'settings.density': 'Densidade das linhas',
        'settings.density.compact': 'Compacto',
        'settings.density.comfortable': 'Confortável (padrão)',
        'settings.density.roomy': 'Espaçoso',
        'settings.density.hint': 'As alturas das linhas seguem a barra lateral oficial: Confortável é o padrão oficial; Compacto economiza espaço vertical, Espaçoso dá áreas de clique maiores. Aplica na hora, salvo neste navegador.',
        'settings.showCount': 'Contador de sessões',
        'settings.showCount.hint': 'A barra oficial removeu a contagem de sessões; ative para restaurá-la no fim da linha (cede aos botões da linha ao passar o mouse). Desativado por padrão.',
        'settings.workspaceGroup': "Agrupamento de espaços",
        'settings.workspaceGroup.hint': "Pastas do disco: aninhar apenas pelas pastas oficiais (diretórios de disco). Disco + nomes: acrescenta grupos de nomes sobre a árvore de disco. Apenas nomes: agrupa só pela barra nos títulos, ignorando o aninhamento de disco. O estado do interruptor antigo migra automaticamente.",
        'settings.sessionLimit': "Itens ao expandir",
        'settings.sessionLimit.all': "Todas",
        'settings.sessionLimit.hint': "Uma pasta ou espaço expandido mostra primeiro os primeiros itens, o restante atrás de uma linha mostrar-mais; sessões fixadas, em execução e aguardando você permanecem visíveis. Todas = sem limite.",
        'settings.graft.title': "Títulos automáticos mantêm o prefixo do grupo",
        'settings.graft.hint': "O experimento 'títulos que acompanham a conversa' renomeia sessões sem o grupo '/', dissolvendo o agrupamento. Ativo: esta visão mantém o prefixo original e troca apenas o último segmento (A/xxx vira A/yyyy). Renomeações manuais não são afetadas. Ativo por padrão.",
        'settings.rowActions': "Botões de passagem da sessão",
        'settings.rowActions.hint': "Mostra botões rápidos de fixar / arquivar no fim da linha ao passar o cursor, como nas linhas oficiais. Desligado: essas ações ficam apenas no menu. Ligado por predefinição.",
        'settings.autoStyle': 'Cor e ícone automáticos para novos itens',
        'settings.autoStyle.hint': 'Quando ligado, cada nova sessão recebe uma cor da paleta embutida e cada novo espaço de trabalho também um ícone. Os 13 slots fixos são sorteados com embaralhamento e evitando as últimas escolhas. Cada slot tem duas cores — mais escura para o tema claro, mais clara para o tema escuro — e cada uma atinge no fundo do seu próprio tema contraste ≥4,5 (AA para texto normal); trocar de tema recolore o mesmo slot automaticamente. Só os itens criados depois de ligar são afetados; linhas que você estilizou à mão nunca são sobrescritas e desligar não desfaz o que já foi atribuído. Desligado por padrão.',
        'settings.appearance': 'Aparência padrão',
        'settings.appearance.hint': 'Linhas sem personalização usam esta aparência; o contorno do texto vem desativado por padrão nas novas instalações — num tema limpo parece ruído em relevo, ative-o quando uma imagem de fundo precisar dele. Deixe a cor vazia para seguir o tema.',
        'settings.appearance.reset': 'Restaurar aparência padrão',
        'custom.title': 'Personalizar aparência',
        'custom.color': 'Cor',
        'custom.glow': 'Brilho',
        'custom.preview': 'Prévia ao vivo',
        'custom.preview.sample': 'Espaço de trabalho de exemplo',
        'custom.weight': 'Espessura da fonte',
        'custom.weight.regular': 'Normal',
        'custom.weight.medium': 'Média',
        'custom.weight.semibold': 'Seminegrito',
        'custom.weight.bold': 'Negrito',
        'custom.shadow': 'Sombra do texto',
        'custom.stroke': 'Contorno do texto',
        'custom.stroke.hint': 'O contorno é cinza por padrão; dá para escolher preto / branco / qualquer cor, ou «Auto» para derivar o polo contrastante da cor do texto (texto claro ganha borda preta, escuro ganha branca); o Auto segue o tema e a alternância claro/escuro de um plugin de fundo.',
        'custom.strokeWidth': 'Espessura do contorno',
        'custom.strokeColor': 'Cor do contorno',
        'custom.strokeColor.auto': 'Auto',
        'custom.pulse': 'Cor da respiração de status',
        'custom.pulse.auto': 'Seguir status',
        'custom.pulse.warning': 'Aguardando aprovação',
        'custom.pulse.ongoing': 'Em execução',
        'custom.pulse.done': 'Concluído',
        'custom.pulse.recurse': 'Aplicar às subpastas',
        'custom.pulse.hint': 'Quando um espaço de trabalho recolhido tem sessões com status, o ícone dele respira por status; cada status pode ter cor própria — os não definidos seguem as cores oficiais. "Aplicar às subpastas" estende as configurações às subpastas e espaços de trabalho abaixo.',
        'custom.sort': "Ordenação",
        'custom.sort.inherit': "Herdar do pai",
        'custom.sort.manual': "Manual",
        'custom.sort.updated': "Atividade recente",
        'custom.sort.recurse': 'Aplicar às subpastas',
        'custom.sort.hint': "Atividade recente coloca no topo os itens com a conversa mais recente; aplicar às subpastas estende a mesma regra a subpastas e subgrupos.",
        'custom.weak': 'Fraco',
        'custom.medium': 'Médio',
        'custom.strong': 'Forte',
        'custom.icon': 'Ícone',
        'custom.icon.solid': 'Pasta preenchida',
        'custom.icon.outline': 'Pasta vazada',
        'custom.icon.none': 'Oculta',
        'custom.none': 'Nenhum',
        'custom.reset': 'Limpar personalização',
        'custom.done': 'Concluir',
        'settings.on': 'Ativado',
        'settings.off': 'Desativado',
      'sync.desc': "Personalizações de aparência e interruptores vivem no navegador deste dispositivo; eles trocam com a outra superfície (web / aplicativo de desktop) através do armazenamento de configurações do host. Novas edições são gravadas no host automaticamente — a outra superfície apenas puxa. Dados anteriores a esta versão precisam de um envio explícito.",
        'sync.mode.overwrite': 'Sobrescrever este dispositivo',
        'sync.mode.merge': 'Mesclar os dois lados',
        'sync.pull.desktop': 'Buscar do aplicativo de desktop',
        'sync.pull.web': 'Buscar da web',
        'sync.push': 'Enviar dados deste dispositivo',
        'sync.done': 'Sincronizado',
        'sync.empty': 'O outro lado ainda não tem dados',
        'sync.off': 'Sincronização indisponível aqui (requer o serviço de configurações do host)',
        'sync.loading': 'Conectando às configurações do host…',
        'flow.creating': 'Criando…',
        'add.guide.title': "Adicionar área de trabalho no app",
        'add.guide': "Este host não tem seletor de pastas do sistema. Use a entrada oficial \"Adicionar área de trabalho\" na página Nova sessão.",
        'heroPicker.error.title': "Não foi possível adicionar o espaço de trabalho",
        'heroPicker.retry': "Tentar novamente",
        'error.title': 'Algo deu errado',
        'cancel': 'Cancelar',
        'create': 'Criar',
        'confirm': 'OK',
        'close': 'Fechar',
        'ws.rename.title': 'Renomear espaço de trabalho',
        'ws.rename.hint': 'A / no nome cria o grupo, por exemplo web/frontend',
        'ws.alias.title': 'Definir apelido do espaço de trabalho',
        'ws.alias.hint': 'O apelido aparece antes do nome, entre 【】; deixe vazio para remover',
        'ws.delete.title': 'Excluir espaço de trabalho',
        'ws.delete.body': 'Apenas o registro é removido; o diretório e os logs de sessão são mantidos. Excluir «{name}»?',
        'folder.rename.title': 'Renomear pasta',
        'folder.rename.hint': 'Renomear atualiza todos os espaços de trabalho da pasta',
        'folder.error.empty': 'O caminho da pasta não pode ficar vazio',
        'group.move.title': 'Mover para o grupo',
        'group.pick': 'Escolher um grupo existente',
        'group.delete.title': "Excluir grupo",
        'group.delete.body': "\"{name}\" é um grupo vazio; a exclusão não pode ser desfeita.",
        'menu.deleteGroup': "Excluir grupo",
      },
      /* locale: ru */
      'ru': {
        'title': 'Рабочие области',
        'search.placeholder': 'Поиск рабочих областей и сессий',
        'add': 'Добавить рабочую область',
        'rail.search': 'Поиск',
        'rail.add': 'Добавить рабочую область',
        'action.reveal': 'Показать текущую сессию',
        'action.collapseAll': 'Свернуть все группы и списки сессий',
        'empty': 'Рабочих областей пока нет',
        'empty.search': 'Ничего не найдено',
        'empty.noneArchived': 'Нет архивных сеансов',
        'empty.viewOthers': 'Показать другие сеансы',
        'shortcut.forkFailed': 'Не удалось ответвить сеанс. Повторите попытку.',
        'shortcut.noCompletedTurn': 'В этом сеансе нет завершённых циклов',
        'workspace.defaultName': 'Рабочая область по умолчанию',
        'session.new': 'Новая сессия',
        'viewOptions.label': 'Параметры вида',
        'viewOptions.groupBy': 'Группировка',
        'viewOptions.byWorkspace': 'По рабочим областям',
        'viewOptions.byWorkspaceTree': 'По дереву областей',
        'viewOptions.flat': 'Одним списком',
        'viewOptions.orderBy': 'Сортировка',
        'viewOptions.manualOrder': 'Вручную',
        'viewOptions.updatedOrder': 'По обновлению',
        'viewOptions.sessionSlash': 'Группировать сессии по «/»',
        'viewOptions.wsGroupBy': "Группировка рабочих областей",
        'viewOptions.wsByDisk': "Папки диска",
        'viewOptions.wsByDiskSlash': "Диск + имена",
        'viewOptions.wsBySlash': "Только имена",
        'group.ungrouped': 'Без группы',
        'sessions.expand': 'Показать ещё {n} сессий',
        'rows.more': "Показать ещё {n}",
        'sessions.collapse': 'Свернуть',
        'time.now': 'только что',
        'time.minutes': '{n} мин',
        'time.hours': '{n} ч',
        'time.days': '{n} д',
        'time.months': '{n} мес.',
        'time.years': '{n} г.',
        'status.running': 'Генерация',
        'status.completed': 'Завершено',
        'status.approval': 'Ожидает подтверждения',
        'status.planReview': 'Ожидает проверки плана',
        'status.question': 'Ожидает ответа',
        'status.subagents': 'Выполняется субагентов: {n}',
        'schedule.active': 'Есть активная задача по расписанию',
        'menu.rename': 'Переименовать',
        'menu.wsAlias': 'Задать псевдоним…',
        'menu.delete': 'Удалить',
        'menu.revealInExplorer': 'Показать в проводнике',
        'menu.fork': 'Ответвить',
        'menu.archive': 'В архив',
        'menu.renameFolder': 'Переименовать папку',
        'menu.renameSgroup': 'Переименовать группу сессий',
        'menu.moveToGroup': 'Переместить в группу…',
        'menu.moveOutGroup': 'Убрать из группы',
        'menu.moveToPgroup': 'Переместить в группу проектов…',
        'menu.moveOutPgroup': 'Убрать из группы проектов',
        'menu.renamePgroup': 'Переименовать группу проектов',
        'menu.deletePgroup': 'Удалить группу проектов',
        'menu.newChildPgroup': 'Создать подгруппу…',
        'menu.reparentPgroup': 'Переместить в родительскую группу…',
        'pgroup.newChild.title': 'Создать подгруппу',
        'pgroup.newChild.hint': '«/» вкладывает глубже — группа создаётся под этой группой проектов',
        'pgroup.reparent.title': 'Переместить в родительскую группу',
        'pgroup.reparent.hint': 'Введите родительскую группу; используйте / для вложенности; оставьте пустым для верхнего уровня',
        'pgroup.reparent.self': 'Группу нельзя переместить в неё саму или в её подгруппы',
        'pgroup.move.title': 'Переместить в группу проектов',
        'pgroup.move.hint': 'Введите имя группы проектов; используйте / для вложенности; оставьте пустым, чтобы убрать из групп',
        'pgroup.rename.title': 'Переименовать группу проектов',
        'pgroup.delete.title': 'Удалить группу проектов',
        'pgroup.delete.empty': 'Удалить группу проектов «{name}»?',
        'pgroup.delete.full': 'Удалить группу проектов «{name}»? Её {n} рабочих пространств вернутся в «Без группы».',
        'menu.sessionId': 'Копировать ID сессии',
        'menu.workspacePreset': 'Пресет воркспейса по умолчанию…',
        'wsPreset.title': 'Изменить пресет воркспейса по умолчанию',
        'wsPreset.current': 'Текущий пресет по умолчанию',
        'wsPreset.currentUnknown': 'Текущий пресет неизвестен',
        'presetStandardName': 'Стандартный режим',
        'presetPtcName': 'Режим PTC',
        'presetMinimalName': 'Минимальный режим',
        'presetCordisName': 'Режим создателя',
        'wsPreset.createHint': 'В этом воркспейсе нет ожидающей новой сессии; после подтверждения будет подготовлена новая сессия с выбранным пресетом в качестве дефолта воркспейса',
        'wsPreset.empty': 'Нет доступных пресетов',
        'wsPreset.loadFailed': 'Не удалось загрузить список пресетов',
        'wsPreset.done': 'Пресет воркспейса по умолчанию обновлён',
        'wsPreset.globalDefault': 'глобальный по умолчанию',
        'toast.sessionIdCopied': 'ID сессии скопирован',
        'toast.sessionIdCopyFailed': 'Не удалось скопировать. Попробуйте снова.',
        'settings.title': 'Улучшенные рабочие области',
        'settings.desc': 'Внешний вид и сворачивание дерева рабочих областей',
        'settings.expand': 'Развернуть',
        'settings.collapse': 'Свернуть',
        'settings.group.tree': 'Дерево и список',
        'settings.group.interaction': 'Взаимодействие с сессиями',
        'settings.group.appearance': 'Внешний вид',
        'settings.group.sync': 'Синхронизация между устройствами',
        'settings.compactChains': 'Объединять цепочки с одним потомком',
        'settings.compactChains.hint': 'Уровни с единственным потомком сливаются в одну строку; при нескольких потомках дерево разворачивается; во время перетаскивания рабочей области цепочки временно разворачиваются в папки, чтобы можно было положить элемент на любой уровень; состояние сворачивания и оформление хранятся в этом браузере.',
        'settings.statusPulse': 'Пульсирующий индикатор состояния',
        'settings.statusPulse.hint': 'Индикаторы, скрытые сворачиванием (завершено — зелёный / выполняется — синий / ожидает — янтарный), всплывают вверх по иерархии: строки рабочих областей и папок пульсируют значком в цвете состояния (заголовки со своим свечением пульсируют вместе с ними), строки групп сессий показывают пульсирующую точку; включено по умолчанию, здесь можно отключить.',
        'settings.density': 'Плотность строк',
        'settings.density.compact': 'Компактно',
        'settings.density.comfortable': 'Обычно (по умолчанию)',
        'settings.density.roomy': 'Просторно',
        'settings.density.hint': 'Высоты строк соответствуют официальной боковой панели: «Обычно» — официальный стандарт; «Компактно» экономит место по вертикали, «Просторно» увеличивает зоны нажатия. Применяется сразу, хранится в этом браузере.',
        'settings.showCount': 'Счётчик сессий',
        'settings.showCount.hint': 'Официальная панель убрала счётчик сессий; включите, чтобы вернуть его в конец строки (уступает кнопкам строки при наведении). По умолчанию выключено.',
        'settings.workspaceGroup': "Группировка рабочих областей",
        'settings.workspaceGroup.hint': "Папки диска: вложенность только по официальным папкам (каталогам диска). Диск + имена: добавляет группы имён поверх дерева диска. Только имена: группирует лишь по косой черте в названиях, игнорируя вложенность диска. Состояние старого переключателя переносится автоматически.",
        'settings.sessionLimit': "Элементов при разворачивании",
        'settings.sessionLimit.all': "Все",
        'settings.sessionLimit.hint': "Развёрнутая папка или область сначала показывает первые элементы, остальные — за строкой «показать ещё»; закреплённые, идущие и ожидающие вас сессии видны всегда. Все = без ограничения.",
        'settings.graft.title': "Автозаголовки сохраняют префикс группы",
        'settings.graft.hint': "Эксперимент «заголовки, следующие за беседой» переименовывает сессии в имена без группы «/», из-за чего группировка теряется. Включено: этот вид сохраняет исходный префикс «/» и заменяет только последний сегмент (A/xxx становится A/yyyy). Ручные переименования не затрагиваются. Включено по умолчанию.",
        'settings.rowActions': "Кнопки наведения строки сессии",
        'settings.rowActions.hint': "Показывает быстрые кнопки закрепить / архивировать в конце строки при наведении, как в официальных строках. Выкл: эти действия остаются только в меню. Включено по умолчанию.",
        'settings.autoStyle': 'Автоцвет и значок для новых элементов',
        'settings.autoStyle.hint': 'Когда включено, каждый новый сеанс получает цвет из встроенной палитры, а новая рабочая область — ещё и значок. Тринадцать фиксированных слотов вытягиваются перемешиванием с избеганием недавних. У каждого слота два цвета — темнее для светлой темы, светлее для тёмной, — и каждый даёт на фоне своей темы контраст ≥4,5 (AA для обычного текста); при смене темы тот же слот перекрашивается автоматически. Затрагиваются только элементы, созданные после включения; строки, оформленные вручную, никогда не перезаписываются, а выключение не отменяет уже назначенное. По умолчанию выключено.',
        'settings.appearance': 'Оформление по умолчанию',
        'settings.appearance.hint': 'Строки без своей настройки используют это оформление; обводка текста по умолчанию выключена в новых установках — на чистой теме она выглядит как тиснёный шум, включайте её, когда нужно фоновое изображение. Пустой цвет означает следование теме.',
        'settings.appearance.reset': 'Вернуть оформление по умолчанию',
        'custom.title': 'Настроить оформление',
        'custom.color': 'Цвет',
        'custom.glow': 'Свечение',
        'custom.preview': 'Живой предпросмотр',
        'custom.preview.sample': 'Пример рабочей области',
        'custom.weight': 'Насыщенность шрифта',
        'custom.weight.regular': 'Обычная',
        'custom.weight.medium': 'Средняя',
        'custom.weight.semibold': 'Полужирная',
        'custom.weight.bold': 'Жирная',
        'custom.shadow': 'Тень текста',
        'custom.stroke': 'Обводка текста',
        'custom.stroke.hint': 'Обводка по умолчанию серая; можно выбрать чёрный / белый / любой цвет, а «Авто» выводит контрастный полюс из цвета текста (светлому тексту — чёрная кромка, тёмному — белая); авто следует за темой и переключением светлого/тёмного у плагина фона.',
        'custom.strokeWidth': 'Толщина обводки',
        'custom.strokeColor': 'Цвет обводки',
        'custom.strokeColor.auto': 'Авто',
        'custom.pulse': 'Цвет пульсации состояния',
        'custom.pulse.auto': 'По состоянию',
        'custom.pulse.warning': 'Ожидает подтверждения',
        'custom.pulse.ongoing': 'Выполняется',
        'custom.pulse.done': 'Завершено',
        'custom.pulse.recurse': 'Применить к подпапкам',
        'custom.pulse.hint': 'Когда у свёрнутой рабочей области есть сессии с состоянием, значок пульсирует по состоянию; каждое состояние окрашивается отдельно — не заданные следуют официальным цветам. «Применить к подпапкам» распространяет настройки на подпапки и рабочие области ниже.',
        'custom.sort': "Сортировка",
        'custom.sort.inherit': "Как у родителя",
        'custom.sort.manual': "Вручную",
        'custom.sort.updated': "Последняя активность",
        'custom.sort.recurse': 'Применить к подпапкам',
        'custom.sort.hint': "Последняя активность поднимает наверх элементы с самым свежим диалогом; применение к подпапкам распространяет то же правило на подпапки и подгруппы.",
        'custom.weak': 'Слабо',
        'custom.medium': 'Средне',
        'custom.strong': 'Сильно',
        'custom.icon': 'Значок',
        'custom.icon.solid': 'Залитая папка',
        'custom.icon.outline': 'Контурная папка',
        'custom.icon.none': 'Скрыт',
        'custom.none': 'Нет',
        'custom.reset': 'Сбросить настройку',
        'custom.done': 'Готово',
        'settings.on': 'Вкл.',
        'settings.off': 'Выкл.',
      'sync.desc': "Настройки внешнего вида и переключатели живут в браузере этого устройства; они обмениваются с другой поверхностью (веб / настольное приложение) через хранилище настроек хоста. Новые правки автоматически записываются на хост — другой поверхности остаётся только получить. Данные, созданные до этой версии, требуют одной явной отправки.",
        'sync.mode.overwrite': 'Перезаписать это устройство',
        'sync.mode.merge': 'Объединить обе стороны',
        'sync.pull.desktop': 'Получить из настольного приложения',
        'sync.pull.web': 'Получить из веба',
        'sync.push': 'Отправить данные этого устройства',
        'sync.done': 'Синхронизировано',
        'sync.empty': 'На другой стороне пока нет данных',
        'sync.off': 'Синхронизация недоступна (нужна служба настроек хоста)',
        'sync.loading': 'Подключение к настройкам хоста…',
        'flow.creating': 'Создание…',
        'add.guide.title': "Добавить рабочую область в приложении",
        'add.guide': "На этом хосте нет системного выбора папок. Используйте официальный пункт «Добавить рабочую область» на странице «Новый сеанс».",
        'heroPicker.error.title': "Не удалось добавить рабочую область",
        'heroPicker.retry': "Повторить",
        'error.title': 'Что-то пошло не так',
        'cancel': 'Отмена',
        'create': 'Создать',
        'confirm': 'ОК',
        'close': 'Закрыть',
        'ws.rename.title': 'Переименовать рабочую область',
        'ws.rename.hint': 'Символ / в имени задаёт группу, например web/frontend',
        'ws.alias.title': 'Псевдоним рабочей области',
        'ws.alias.hint': 'Псевдоним отображается перед именем в 【】; пустое значение удаляет его',
        'ws.delete.title': 'Удалить рабочую область',
        'ws.delete.body': 'Удаляется только регистрация; каталог и журналы сессий остаются. Удалить «{name}»?',
        'folder.rename.title': 'Переименовать папку',
        'folder.rename.hint': 'Переименование обновит все рабочие области в папке',
        'folder.error.empty': 'Путь папки не может быть пустым',
        'group.move.title': 'Переместить в группу',
        'group.pick': 'Выбрать существующую группу',
        'group.delete.title': "Удалить группу",
        'group.delete.body': "«{name}» — пустая группа; удаление необратимо.",
        'menu.deleteGroup': "Удалить группу",
      },
      /* locale: sv */
      'sv': {
        'title': 'Arbetsytor',
        'search.placeholder': 'Sök arbetsytor eller sessioner',
        'add': 'Lägg till arbetsyta',
        'rail.search': 'Sök',
        'rail.add': 'Lägg till arbetsyta',
        'action.reveal': 'Visa aktuell session',
        'action.collapseAll': 'Fäll ihop alla grupper och sessionslistor',
        'empty': 'Inga arbetsytor ännu',
        'empty.search': 'Inga träffar',
        'empty.noneArchived': 'Inga arkiverade sessioner',
        'empty.viewOthers': 'Visa andra sessioner',
        'shortcut.forkFailed': 'Kunde inte förgrena sessionen. Försök igen.',
        'shortcut.noCompletedTurn': 'Den här sessionen har ingen avslutad omgång',
        'workspace.defaultName': 'Standardarbetsyta',
        'session.new': 'Ny session',
        'viewOptions.label': 'Visningsalternativ',
        'viewOptions.groupBy': 'Gruppera efter',
        'viewOptions.byWorkspace': 'Arbetsytor',
        'viewOptions.byWorkspaceTree': 'Arbetsyta-träd',
        'viewOptions.flat': 'I en lista',
        'viewOptions.orderBy': 'Sortera efter',
        'viewOptions.manualOrder': 'Manuellt',
        'viewOptions.updatedOrder': 'Senast uppdaterad',
        'viewOptions.sessionSlash': 'Gruppera sessioner efter "/"',
        'viewOptions.wsGroupBy': "Gruppera arbetsytor",
        'viewOptions.wsByDisk': "Skivmappar",
        'viewOptions.wsByDiskSlash': "Skiva + namn",
        'viewOptions.wsBySlash': "Endast namn",
        'group.ungrouped': 'Utan grupp',
        'sessions.expand': 'Visa {n} sessioner',
        'rows.more': "Visa {n} till",
        'sessions.collapse': 'Fäll ihop',
        'time.now': 'nyss',
        'time.minutes': '{n} min',
        'time.hours': '{n} tim',
        'time.days': '{n} d',
        'time.months': '{n} mån',
        'time.years': '{n} år',
        'status.running': 'Genererar',
        'status.completed': 'Klar',
        'status.approval': 'Väntar på godkännande',
        'status.planReview': 'Väntar på planbekräftelse',
        'status.question': 'Väntar på svar',
        'status.subagents': '{n} underagenter körs',
        'schedule.active': 'Aktiv schemalagd uppgift',
        'menu.rename': 'Byt namn',
        'menu.wsAlias': 'Ange alias…',
        'menu.delete': 'Ta bort',
        'menu.revealInExplorer': 'Visa i Utforskaren',
        'menu.fork': 'Förgrena',
        'menu.archive': 'Arkivera',
        'menu.renameFolder': 'Byt namn på mapp',
        'menu.renameSgroup': 'Byt namn på sessionsgrupp',
        'menu.moveToGroup': 'Flytta till grupp…',
        'menu.moveOutGroup': 'Flytta ut ur gruppen',
        'menu.moveToPgroup': 'Flytta till projektgrupp…',
        'menu.moveOutPgroup': 'Flytta ut ur projektgrupp',
        'menu.renamePgroup': 'Byt namn på projektgrupp',
        'menu.deletePgroup': 'Ta bort projektgrupp',
        'menu.newChildPgroup': 'Ny undergrupp…',
        'menu.reparentPgroup': 'Flytta till överordnad grupp…',
        'pgroup.newChild.title': 'Ny undergrupp',
        'pgroup.newChild.hint': 'Ett "/" nästlar djupare — gruppen skapas under den här projektgruppen',
        'pgroup.reparent.title': 'Flytta till överordnad grupp',
        'pgroup.reparent.hint': 'Skriv en överordnad grupp; använd / för nivåer; lämna tomt för högsta nivån',
        'pgroup.reparent.self': 'En grupp kan inte flyttas till sig själv eller sina egna undergrupper',
        'pgroup.move.title': 'Flytta till projektgrupp',
        'pgroup.move.hint': 'Skriv ett projektgruppsnamn; använd / för nivåer; lämna tomt för att flytta ut ur projektgrupper',
        'pgroup.rename.title': 'Byt namn på projektgrupp',
        'pgroup.delete.title': 'Ta bort projektgrupp',
        'pgroup.delete.empty': 'Ta bort projektgruppen "{name}"?',
        'pgroup.delete.full': 'Ta bort projektgruppen "{name}"? Dess {n} arbetsytor återgår till Utan grupp.',
        'menu.sessionId': 'Kopiera sessions-ID',
        'menu.workspacePreset': 'Standardförinställning för arbetsyta…',
        'wsPreset.title': 'Ändra standardförinställning för arbetsyta',
        'wsPreset.current': 'Aktuell standardförinställning',
        'wsPreset.currentUnknown': 'Aktuell förinställning okänd',
        'presetStandardName': 'Standardläge',
        'presetPtcName': 'PTC-läge',
        'presetMinimalName': 'Minimalt läge',
        'presetCordisName': 'Skaparläge',
        'wsPreset.createHint': 'Ingen väntande ny session i denna arbetsyta; vid bekräftelse förbereds en ny session med den valda förinställningen som arbetsytans standard',
        'wsPreset.empty': 'Inga förinställningar tillgängliga',
        'wsPreset.loadFailed': 'Kunde inte läsa in förinställningslistan',
        'wsPreset.done': 'Standardförinställning för arbetsyta uppdaterad',
        'wsPreset.globalDefault': 'global standard',
        'toast.sessionIdCopied': 'Sessions-ID kopierat',
        'toast.sessionIdCopyFailed': 'Kopieringen misslyckades. Försök igen.',
        'settings.title': 'Bättre arbetsytor',
        'settings.desc': 'Utseende och ihopfällning för arbetsyteträdet',
        'settings.expand': 'Fäll ut',
        'settings.collapse': 'Fäll ihop',
        'settings.group.tree': 'Träd och lista',
        'settings.group.interaction': 'Sessionsinteraktion',
        'settings.group.appearance': 'Utseende',
        'settings.group.sync': 'Synk mellan enheter',
        'settings.compactChains': 'Slå ihop enkelkedjor',
        'settings.compactChains.hint': 'Nivåer med ett enda barn slås ihop till en rad; med flera barn fälls trädet ut; medan du drar en arbetsyta fälls kedjorna tillfälligt ut till mappar så att du kan släppa på vilken nivå som helst; utfällt läge och eget utseende sparas i den här webbläsaren.',
        'settings.statusPulse': 'Pulserande statuslampa',
        'settings.statusPulse.hint': 'Statuslampor som döljs av ihopfällningen (klart grön / körs blå / väntar bärnsten) bubblar uppåt i hierarkin: rader för arbetsytor och mappar pulserar ikonen i statusfärgen (titlar med egen glöd pulserar med), sessionsgrupper visar en pulserande prick; på som standard, stängs av här.',
        'settings.density': 'Radtäthet',
        'settings.density.compact': 'Kompakt',
        'settings.density.comfortable': 'Bekväm (standard)',
        'settings.density.roomy': 'Rymlig',
        'settings.density.hint': 'Radhöjder följer det officiella sidofältet: Bekväm är officiell standard; Kompakt sparar vertikalt utrymme, Rymlig ger större klickytor. Verkar direkt, sparas i webbläsaren.',
        'settings.showCount': 'Sessionsräknare',
        'settings.showCount.hint': 'Det officiella sidofältet tog bort sessionsräknaren; slå på den för att återställa den i radens slut (den väjer för radknapparna vid hover). Av som standard.',
        'settings.workspaceGroup': "Arbetsytegruppering",
        'settings.workspaceGroup.hint': "Skivmappar: kapslar bara enligt de officiella mapparna (skivkataloger). Skiva + namn: lägger namngrupper ovanpå skivträdet. Endast namn: grupperar rent efter snedstreck i titlar och ignorerar skivkapsling. Den gamla reglagestatusen migreras automatiskt.",
        'settings.sessionLimit': "Objekt vid utfällning",
        'settings.sessionLimit.all': "Alla",
        'settings.sessionLimit.hint': "En utfälld mapp eller arbetsyta visar först sina första objekt, resten bakom en visa-mer-rad; fästa, pågående och väntande sessioner syns alltid. Alla = obegränsat.",
        'settings.graft.title': "Automatiska titlar behåller gruppprefixet",
        'settings.graft.hint': "Experimentet 'titlar som följer samtalet' döper om sessioner till namn utan '/'-gruppen, vilket löser upp grupperingen. På: den här vyn behåller det ursprungliga prefixet och byter bara ut sista segmentet (A/xxx blir A/yyyy). Manuella namnbyten påverkas inte. På som standard.",
        'settings.rowActions': "Hovringsknappar för sessionsraden",
        'settings.rowActions.hint': "Visar snabbknappar för fäst / arkivera i radens slut vid hovring, som de officiella raderna. Av: åtgärderna finns bara i menyn. På som standard.",
        'settings.autoStyle': 'Automatisk färg och ikon för nya objekt',
        'settings.autoStyle.hint': 'När den är på får varje ny session en färg från den inbyggda paletten och varje ny arbetsyta även en ikon. De tretton fasta platserna dras med blandning och undvikande av de senaste. Varje plats har två färger — mörkare för ljust tema, ljusare för mörkt — och båda når mot sin egen temas bakgrund kontrast ≥4,5 (AA för normal text); vid temabyte färgas samma plats om automatiskt. Endast objekt som skapas efter att du slagit på påverkas; rader du stilt själv skrivs aldrig över och att stänga av ångrar inte det som tilldelats. Av som standard.',
        'settings.appearance': 'Standardutseende',
        'settings.appearance.hint': 'Rader utan egen anpassning använder detta utseende; textkonturen är av som standard vid nya installationer — på ett rent tema ser den ut som präglad brus, slå på den när en bakgrundsbild behöver den. Lämna färgen tom för att följa temat.',
        'settings.appearance.reset': 'Återställ standardutseende',
        'custom.title': 'Anpassa utseende',
        'custom.color': 'Färg',
        'custom.glow': 'Glöd',
        'custom.preview': 'Liveförhandsvisning',
        'custom.preview.sample': 'Exempelarbetsyta',
        'custom.weight': 'Teckenvikt',
        'custom.weight.regular': 'Normal',
        'custom.weight.medium': 'Medium',
        'custom.weight.semibold': 'Halvfet',
        'custom.weight.bold': 'Fet',
        'custom.shadow': 'Textskugga',
        'custom.stroke': 'Textkontur',
        'custom.stroke.hint': 'Konturen är grå som standard; välj svart / vitt / valfri färg, eller «Auto» för att härleda motpolen från textfärgen (ljus text får svart kant, mörk får vit); Auto följer temat och en bakgrundsplugins ljus/mörker-läge.',
        'custom.strokeWidth': 'Konturtjocklek',
        'custom.strokeColor': 'Konturfärg',
        'custom.strokeColor.auto': 'Auto',
        'custom.pulse': 'Statusandningsfärg',
        'custom.pulse.auto': 'Följ status',
        'custom.pulse.warning': 'Väntar på godkännande',
        'custom.pulse.ongoing': 'Körs',
        'custom.pulse.done': 'Klar',
        'custom.pulse.recurse': 'Tillämpa på undermappar',
        'custom.pulse.hint': 'Andas ikonen för en ihopfälld arbetsyta per status, kan varje status färgas separat — oinställda statusar följer de officiella färgerna. „Tillämpa på undermappar“ utökar inställningarna till undermapparna och arbetsytor nedanför.',
        'custom.sort': "Sortering",
        'custom.sort.inherit': "Ärv från förälder",
        'custom.sort.manual': "Manuell",
        'custom.sort.updated': "Senaste aktivitet",
        'custom.sort.recurse': 'Tillämpa på undermappar',
        'custom.sort.hint': "Senaste aktivitet placerar objekten med den nyaste konversationen överst; tillämpa på undermappar gäller även undermappar och undergrupper.",
        'custom.weak': 'Svag',
        'custom.medium': 'Medium',
        'custom.strong': 'Stark',
        'custom.icon': 'Ikon',
        'custom.icon.solid': 'Fylld mapp',
        'custom.icon.outline': 'Konturmapp',
        'custom.icon.none': 'Dold',
        'custom.none': 'Ingen',
        'custom.reset': 'Rensa anpassning',
        'custom.done': 'Klart',
        'settings.on': 'På',
        'settings.off': 'Av',
      'sync.desc': "Utseendeanpassningar och växlar lever i den här enhetens webbläsare; de utbyts med den andra ytan (webb / skrivbordsapp) via värdens inställningslagring. Nya ändringar skrivs automatiskt till värden — den andra ytan behöver bara hämta. Data från före den här versionen kräver ett explicit skicka.",
        'sync.mode.overwrite': 'Skriv över denna enhet',
        'sync.mode.merge': 'Slå ihop båda sidor',
        'sync.pull.desktop': 'Hämta från skrivbordsappen',
        'sync.pull.web': 'Hämta från webben',
        'sync.push': 'Skicka denna enhets data',
        'sync.done': 'Synkroniserat',
        'sync.empty': 'Andra sidan har inga data ännu',
        'sync.off': 'Synk är inte tillgänglig här (kräver värduppläggets inställningstjänst)',
        'sync.loading': 'Ansluter till värduppläggets inställningar…',
        'flow.creating': 'Skapar…',
        'add.guide.title': "Lägg till arbetsyta i appen",
        'add.guide': "Den här värden har ingen systemmappväljare. Använd den officiella posten \"Lägg till arbetsyta\" på sidan Ny session.",
        'heroPicker.error.title': "Kunde inte lägga till arbetsytan",
        'heroPicker.retry': "Försök igen",
        'error.title': 'Något gick fel',
        'cancel': 'Avbryt',
        'create': 'Skapa',
        'confirm': 'OK',
        'close': 'Stäng',
        'ws.rename.title': 'Byt namn på arbetsyta',
        'ws.rename.hint': 'Ett / i namnet bildar gruppnivån, t.ex. web/frontend',
        'ws.alias.title': 'Ange arbetsytealias',
        'ws.alias.hint': 'Aliaset visas före namnet inom 【】; lämna tomt för att ta bort',
        'ws.delete.title': 'Ta bort arbetsyta',
        'ws.delete.body': 'Endast registreringen tas bort; katalogen och sessionsloggarna finns kvar. Ta bort «{name}»?',
        'folder.rename.title': 'Byt namn på mapp',
        'folder.rename.hint': 'Namnbytet uppdaterar alla arbetsytor i mappen',
        'folder.error.empty': 'Mappsökvägen får inte vara tom',
        'group.move.title': 'Flytta till grupp',
        'group.pick': 'Välj en befintlig grupp',
        'group.delete.title': "Ta bort grupp",
        'group.delete.body': "\"{name}\" är en tom grupp; borttagningen kan inte ångras.",
        'menu.deleteGroup': "Ta bort grupp",
      },
      /* locale: th */
      'th': {
        'title': 'พื้นที่ทำงาน',
        'search.placeholder': 'ค้นหาพื้นที่ทำงานหรือเซสชัน',
        'add': 'เพิ่มพื้นที่ทำงาน',
        'rail.search': 'ค้นหา',
        'rail.add': 'เพิ่มพื้นที่ทำงาน',
        'action.reveal': 'แสดงเซสชันปัจจุบัน',
        'action.collapseAll': 'ยุบกลุ่มและรายการเซสชันทั้งหมด',
        'empty': 'ยังไม่มีพื้นที่ทำงาน',
        'empty.search': 'ไม่พบผลลัพธ์ที่ตรงกัน',
        'empty.noneArchived': 'ยังไม่มีเซสชันที่เก็บถาวร',
        'empty.viewOthers': 'ดูเซสชันอื่น',
        'shortcut.forkFailed': 'ไม่สามารถแยกเซสชันได้ ลองอีกครั้ง',
        'shortcut.noCompletedTurn': 'เซสชันนี้ไม่มีรอบที่เสร็จสิ้น',
        'workspace.defaultName': 'พื้นที่ทำงานเริ่มต้น',
        'session.new': 'เซสชันใหม่',
        'viewOptions.label': 'ตัวเลือกมุมมอง',
        'viewOptions.groupBy': 'จัดกลุ่มตาม',
        'viewOptions.byWorkspace': 'ตามพื้นที่ทำงาน',
        'viewOptions.byWorkspaceTree': 'ตามแผนผังพื้นที่ทำงาน',
        'viewOptions.flat': 'รายการเดียว',
        'viewOptions.orderBy': 'เรียงตาม',
        'viewOptions.manualOrder': 'ด้วยตนเอง',
        'viewOptions.updatedOrder': 'อัปเดตล่าสุด',
        'viewOptions.sessionSlash': 'จัดกลุ่มเซสชันตาม "/"',
        'viewOptions.wsGroupBy': "จัดกลุ่มพื้นที่ทำงาน",
        'viewOptions.wsByDisk': "โฟลเดอร์ดิสก์",
        'viewOptions.wsByDiskSlash': "ดิสก์ + ชื่อ",
        'viewOptions.wsBySlash': "เฉพาะชื่อ",
        'group.ungrouped': 'ไม่มีกลุ่ม',
        'sessions.expand': 'แสดงอีก {n} เซสชัน',
        'rows.more': "แสดงอีก {n} รายการ",
        'sessions.collapse': 'ย่อ',
        'time.now': 'เมื่อสักครู่',
        'time.minutes': '{n} นาที',
        'time.hours': '{n} ชั่วโมง',
        'time.days': '{n} วัน',
        'time.months': '{n} เดือน',
        'time.years': '{n} ปี',
        'status.running': 'กำลังสร้าง',
        'status.completed': 'เสร็จแล้ว',
        'status.approval': 'รอการอนุมัติ',
        'status.planReview': 'รอตรวจแผน',
        'status.question': 'รอคำตอบ',
        'status.subagents': 'ตัวแทนย่อย {n} รายกำลังทำงาน',
        'schedule.active': 'มีงานตั้งเวลาใช้งานอยู่',
        'menu.rename': 'เปลี่ยนชื่อ',
        'menu.wsAlias': 'ตั้งชื่อย่อ…',
        'menu.delete': 'ลบ',
        'menu.revealInExplorer': 'เปิดในตัวจัดการไฟล์',
        'menu.fork': 'แยกสาย',
        'menu.archive': 'เก็บถาวร',
        'menu.renameFolder': 'เปลี่ยนชื่อโฟลเดอร์',
        'menu.renameSgroup': 'เปลี่ยนชื่อกลุ่มเซสชัน',
        'menu.moveToGroup': 'ย้ายไปยังกลุ่ม…',
        'menu.moveOutGroup': 'ย้ายออกจากกลุ่ม',
        'menu.moveToPgroup': 'ย้ายไปยังกลุ่มโปรเจกต์…',
        'menu.moveOutPgroup': 'ย้ายออกจากกลุ่มโปรเจกต์',
        'menu.renamePgroup': 'เปลี่ยนชื่อกลุ่มโปรเจกต์',
        'menu.deletePgroup': 'ลบกลุ่มโปรเจกต์',
        'menu.newChildPgroup': 'สร้างกลุ่มย่อย…',
        'menu.reparentPgroup': 'ย้ายไปยังกลุ่มหลัก…',
        'pgroup.newChild.title': 'สร้างกลุ่มย่อย',
        'pgroup.newChild.hint': '/ ใช้ซ้อนระดับลึกขึ้น — กลุ่มจะถูกสร้างภายใต้กลุ่มโปรเจกต์นี้',
        'pgroup.reparent.title': 'ย้ายไปยังกลุ่มหลัก',
        'pgroup.reparent.hint': 'พิมพ์กลุ่มหลัก ใช้ / สำหรับระดับซ้อน เว้นว่างสำหรับระดับบนสุด',
        'pgroup.reparent.self': 'ไม่สามารถย้ายกลุ่มไปยังตัวเองหรือกลุ่มย่อยของตัวเองได้',
        'pgroup.move.title': 'ย้ายไปยังกลุ่มโปรเจกต์',
        'pgroup.move.hint': 'พิมพ์ชื่อกลุ่มโปรเจกต์ ใช้ / สำหรับระดับซ้อน เว้นว่างเพื่อย้ายออกจากกลุ่มโปรเจกต์',
        'pgroup.rename.title': 'เปลี่ยนชื่อกลุ่มโปรเจกต์',
        'pgroup.delete.title': 'ลบกลุ่มโปรเจกต์',
        'pgroup.delete.empty': 'ลบกลุ่มโปรเจกต์ "{name}" หรือไม่?',
        'pgroup.delete.full': 'ลบกลุ่มโปรเจกต์ "{name}" หรือไม่? เวิร์กสเปซ {n} รายการจะกลับไปยังไม่จัดกลุ่ม',
        'menu.sessionId': 'คัดลอก ID เซสชัน',
        'menu.workspacePreset': 'พรีเซ็ตเริ่มต้นของพื้นที่ทำงาน…',
        'wsPreset.title': 'เปลี่ยนพรีเซ็ตเริ่มต้นของพื้นที่ทำงาน',
        'wsPreset.current': 'พรีเซ็ตเริ่มต้นปัจจุบัน',
        'wsPreset.currentUnknown': 'ไม่ทราบพรีเซ็ตปัจจุบัน',
        'presetStandardName': 'โหมดมาตรฐาน',
        'presetPtcName': 'โหมด PTC',
        'presetMinimalName': 'โหมดมินิมอล',
        'presetCordisName': 'โหมดครีเอเตอร์',
        'wsPreset.createHint': 'ยังไม่มีเซสชันใหม่ที่รออยู่ในพื้นที่ทำงานนี้; เมื่อยืนยันจะเตรียมเซสชันใหม่ที่ใช้พรีเซ็ตที่เลือกเป็นค่าเริ่มต้นของพื้นที่ทำงาน',
        'wsPreset.empty': 'ไม่มีพรีเซ็ตที่ใช้ได้',
        'wsPreset.loadFailed': 'โหลดรายการพรีเซ็ตไม่สำเร็จ',
        'wsPreset.done': 'อัปเดตพรีเซ็ตเริ่มต้นของพื้นที่ทำงานแล้ว',
        'wsPreset.globalDefault': 'ค่าเริ่มต้นส่วนกลาง',
        'toast.sessionIdCopied': 'คัดลอก ID เซสชันแล้ว',
        'toast.sessionIdCopyFailed': 'คัดลอกไม่สำเร็จ โปรดลองอีกครั้ง',
        'settings.title': 'พื้นที่ทำงานที่ดีขึ้น',
        'settings.desc': 'รูปลักษณ์และการย่อของต้นไม้พื้นที่ทำงาน',
        'settings.expand': 'ขยาย',
        'settings.collapse': 'ย่อ',
        'settings.group.tree': 'ต้นไม้และรายการ',
        'settings.group.interaction': 'การโต้ตอบของเซสชัน',
        'settings.group.appearance': 'ลักษณะที่ปรากฏ',
        'settings.group.sync': 'ซิงก์ข้ามอุปกรณ์',
        'settings.compactChains': 'รวมสายที่มีลูกเดียว',
        'settings.compactChains.hint': 'ระดับที่มีลูกเพียงหนึ่งจะถูกรวมเป็นบรรทัดเดียว เมื่อมีลูกหลายตัวต้นไม้จะขยายออก ขณะลากพื้นที่ทำงาน สายจะขยายกลับเป็นโฟลเดอร์ชั่วคราวเพื่อให้วางได้ทุกระดับ สถานะการขยายและรูปลักษณ์ที่กำหนดเองจะถูกเก็บไว้ในเบราว์เซอร์นี้',
        'settings.statusPulse': 'ไฟสถานะหายใจ',
        'settings.statusPulse.hint': 'ไฟสถานะที่ถูกย่อซ่อนไว้ (เสร็จแล้วสีเขียว / กำลังทำงานสีน้ำเงิน / รอตอบสนองสีเหลืองอำพัน) จะลอยขึ้นตามลำดับชั้น: แถวพื้นที่ทำงานและโฟลเดอร์จะให้ไอคอนหายใจเป็นสีตามสถานะ (ชื่อที่มีการเรืองแสงกำหนดเองก็หายใจตาม) แถวกลุ่มเซสชันจะแสดงจุดสถานะที่หายใจ เปิดไว้เป็นค่าเริ่มต้น ปิดได้ที่นี่',
        'settings.density': 'ความหนาแน่นของแถว',
        'settings.density.compact': 'กระชับ',
        'settings.density.comfortable': 'ปกติ (ค่าเริ่มต้น)',
        'settings.density.roomy': 'กว้าง',
        'settings.density.hint': 'ความสูงของแถวเป็นไปตามแถบข้างทางการ: ปกติคือค่าเริ่มต้นทางการ; กระชับประหยัดพื้นที่แนวตั้ง กว้างให้พื้นที่คลิกใหญ่ขึ้น ใช้ได้ทันทีและบันทึกในเบราว์เซอร์นี้',
        'settings.showCount': 'ป้ายจำนวนเซสชัน',
        'settings.showCount.hint': 'แถบข้างทางการได้ลบตัวนับเซสชันออก; เปิดเพื่อแสดงอีกครั้งที่ท้ายแถว (เว้นให้ปุ่มการทำงานของแถวเมื่อชี้เมาส์) ปิดอยู่เป็นค่าเริ่มต้น',
        'settings.workspaceGroup': "การจัดกลุ่มพื้นที่ทำงาน",
        'settings.workspaceGroup.hint': "โฟลเดอร์ดิสก์: ซ้อนตามโฟลเดอร์ทางการ (ไดเรกทอรีดิสก์) เท่านั้น ดิสก์ + ชื่อ: เพิ่มกลุ่มชื่อแบบเส้นทับทับต้นไม้ดิสก์ เฉพาะชื่อ: จัดกลุ่มจากเครื่องหมายทับในชื่อเท่านั้นโดยไม่สนการซ้อนดิสก์ สถานะสวิตช์เวอร์ชันเก่าจะย้ายมาโดยอัตโนมัติ",
        'settings.sessionLimit': "จำนวนรายการเมื่อกาง",
        'settings.sessionLimit.all': "ทั้งหมด",
        'settings.sessionLimit.hint': "โฟลเดอร์หรือพื้นที่ทำงานที่กางจะแสดงเฉพาะรายการแรก ส่วนที่เหลืออยู่หลังแถวแสดงเพิ่ม เซสชันที่ปักหมุด กำลังทำงาน และรอคุณจะแสดงตลอด ทั้งหมด = ไม่จำกัด",
        'settings.graft.title': "ชื่ออัตโนมัติคงคำนำหน้ากลุ่ม",
        'settings.graft.hint': "ฟีเจอร์ทดลอง 'ชื่อที่ตามการสนทนา' เปลี่ยนชื่อเซสชันเป็นชื่อที่ไม่มีกลุ่ม '/' ทำให้การจัดกลุ่มหายไป เมื่อเปิด มุมมองนี้จะคงคำนำหน้าเดิมและเปลี่ยนเฉพาะส่วนท้าย (A/xxx กลายเป็น A/yyyy) การเปลี่ยนชื่อด้วยมือไม่ได้รับผลกระทบ เปิดตามค่าเริ่มต้น",
        'settings.rowActions': "ปุ่มเมื่อชี้แถวเซสชัน",
        'settings.rowActions.hint': "แสดงปุ่มด่วนปักหมุด / เก็บถาวรท้ายแถวเมื่อชี้ ให้ตรงกับแถวทางการ ปิด: การกระทำเหล่านี้มีเฉพาะในเมนู เปิดตามค่าเริ่มต้น",
        'settings.autoStyle': 'สีและไอคอนอัตโนมัติสำหรับรายการใหม่',
        'settings.autoStyle.hint': 'เมื่อเปิด ทุกเซสชันที่สร้างใหม่จะได้สีจากชุดสีในตัว และพื้นที่ทำงานใหม่จะได้ไอคอนด้วย สล็อตคงที่ 13 ช่องจะถูกสุ่มแบบสลับพร้อมหลีกเลี่ยงสีที่เพิ่งใช้ แต่ละช่องมีสองสี — สีเข้มสำหรับธีมสว่างและสีอ่อนสำหรับธีมมืด — และทุกสีมีคอนทราสต์ ≥4.5 (AA สำหรับข้อความทั่วไป) บนพื้นของธีมนั้น เมื่อสลับธีมช่องเดิมจะถูกระบายสีใหม่ให้อัตโนมัติ มีผลเฉพาะรายการที่สร้างหลังเปิดใช้ แถวที่คุณตั้งค่าเองจะไม่ถูกเขียนทับ และการปิดจะไม่เรียกคืนสิ่งที่แจกไปแล้ว ค่าเริ่มต้นคือปิด',
        'settings.appearance': 'รูปลักษณ์เริ่มต้น',
        'settings.appearance.hint': 'แถวที่ยังไม่ได้กำหนดเองจะใช้รูปลักษณ์นี้ เส้นขอบตัวอักษรปิดไว้เป็นค่าเริ่มต้นสำหรับการติดตั้งใหม่ — บนธีมสะอาดมันดูเหมือนจุดนูน จึงเปิดเมื่อภาพพื้นหลังต้องการ เว้นสีว่างไว้เพื่อตามธีม',
        'settings.appearance.reset': 'คืนค่ารูปลักษณ์เริ่มต้น',
        'custom.title': 'ปรับแต่งรูปลักษณ์',
        'custom.color': 'สี',
        'custom.glow': 'การเรืองแสง',
        'custom.preview': 'ตัวอย่างสด',
        'custom.preview.sample': 'ตัวอย่างพื้นที่ทำงาน',
        'custom.weight': 'ความหนาตัวอักษร',
        'custom.weight.regular': 'ปกติ',
        'custom.weight.medium': 'ปานกลาง',
        'custom.weight.semibold': 'กึ่งหนา',
        'custom.weight.bold': 'หนา',
        'custom.shadow': 'เงาตัวอักษร',
        'custom.stroke': 'เส้นขอบตัวอักษร',
        'custom.stroke.hint': 'สีเส้นขอบเริ่มต้นเป็นสีเทา เปลี่ยนเป็นดำ / ขาว / สีใดก็ได้ หรือเลือก «อัตโนมัติ» เพื่อคำนวณสีตัดจากสีตัวอักษร (ตัวอักษรสว่างได้ขอบดำ ตัวอักษรเข้มได้ขอบขาว) โหมดอัตโนมัติจะตามธีมและความสว่าง/มืดของปลั๊กอินพื้นหลัง',
        'custom.strokeWidth': 'ความหนาเส้นขอบ',
        'custom.strokeColor': 'สีเส้นขอบ',
        'custom.strokeColor.auto': 'อัตโนมัติ',
        'custom.pulse': 'สีหายใจตามสถานะ',
        'custom.pulse.auto': 'ตามสถานะ',
        'custom.pulse.warning': 'รอการอนุมัติ',
        'custom.pulse.ongoing': 'กำลังทำงาน',
        'custom.pulse.done': 'เสร็จแล้ว',
        'custom.pulse.recurse': 'ใช้กับโฟลเดอร์ย่อย',
        'custom.pulse.hint': 'เมื่อพื้นที่ทำงานที่ย่ออยู่มีเซสชันที่มีสถานะ ไอคอนจะหายใจแยกตามสถานะ; ตั้งสีแต่ละสถานะได้แยกกัน — สถานะที่ไม่ได้ตั้งจะตามสีทางการ; "ใช้กับโฟลเดอร์ย่อย" ขยายการตั้งค่าไปยังโฟลเดอร์ย่อยและพื้นที่ทำงานด้านล่าง',
        'custom.sort': "การเรียงลำดับ",
        'custom.sort.inherit': "ตามระดับบน",
        'custom.sort.manual': "กำหนดเอง",
        'custom.sort.updated': "อัปเดตล่าสุด",
        'custom.sort.recurse': 'ใช้กับโฟลเดอร์ย่อย',
        'custom.sort.hint': "อัปเดตล่าสุดจะวางรายการที่มีบทสนทนาล่าสุดไว้บนสุด การใช้กับโฟลเดอร์ย่อยจะใช้กฎเดียวกันกับโฟลเดอร์ย่อยและกลุ่มย่อยด้วย",
        'custom.weak': 'อ่อน',
        'custom.medium': 'ปานกลาง',
        'custom.strong': 'แรง',
        'custom.icon': 'ไอคอน',
        'custom.icon.solid': 'โฟลเดอร์ทึบ',
        'custom.icon.outline': 'โฟลเดอร์โปร่ง',
        'custom.icon.none': 'ไม่แสดง',
        'custom.none': 'ไม่มี',
        'custom.reset': 'ล้างการปรับแต่ง',
        'custom.done': 'เสร็จ',
        'settings.on': 'เปิด',
        'settings.off': 'ปิด',
      'sync.desc': "การปรับแต่งหน้าตาและสวิตช์อยู่ในเบราว์เซอร์ของอุปกรณ์นี้ และแลกเปลี่ยนกับอีกฝั่ง (เว็บ / แอปเดสก์ท็อป) ผ่านที่เก็บการตั้งค่าของโฮสต์ การแก้ไขใหม่เขียนไปยังโฮสต์โดยอัตโนมัติ อีกฝั่งแค่ดึงข้อมูล ข้อมูลก่อนเวอร์ชันนี้ต้องส่งครั้งเดียว",
        'sync.mode.overwrite': 'เขียนทับอุปกรณ์นี้',
        'sync.mode.merge': 'รวมทั้งสองฝั่ง',
        'sync.pull.desktop': 'ดึงจากแอปเดสก์ท็อป',
        'sync.pull.web': 'ดึงจากเว็บ',
        'sync.push': 'ส่งข้อมูลอุปกรณ์นี้',
        'sync.done': 'ซิงก์แล้ว',
        'sync.empty': 'อีกฝั่งยังไม่มีข้อมูลให้ดึง',
        'sync.off': 'สภาพแวดล้อมนี้ไม่รองรับการซิงก์ (ต้องมีบริการการตั้งค่าของโฮสต์)',
        'sync.loading': 'กำลังเชื่อมต่อการตั้งค่าโฮสต์…',
        'flow.creating': 'กำลังสร้าง…',
        'add.guide.title': "เพิ่มเวิร์กสเปซในแอป",
        'add.guide': "โฮสต์นี้ไม่มีตัวเลือกโฟลเดอร์ของระบบ ใช้รายการ \"เพิ่มเวิร์กสเปซ\" อย่างเป็นทางการในหน้าเซสชันใหม่",
        'heroPicker.error.title': "ไม่สามารถเพิ่มพื้นที่ทำงานได้",
        'heroPicker.retry': "ลองอีกครั้ง",
        'error.title': 'เกิดข้อผิดพลาด',
        'cancel': 'ยกเลิก',
        'create': 'สร้าง',
        'confirm': 'ตกลง',
        'close': 'ปิด',
        'ws.rename.title': 'เปลี่ยนชื่อพื้นที่ทำงาน',
        'ws.rename.hint': '/ ในชื่อคือระดับกลุ่ม เช่น web/frontend',
        'ws.alias.title': 'ตั้งชื่อย่อของพื้นที่ทำงาน',
        'ws.alias.hint': 'ชื่อย่อจะแสดงก่อนชื่อใน 【】 เว้นว่างเพื่อลบ',
        'ws.delete.title': 'ลบพื้นที่ทำงาน',
        'ws.delete.body': 'ลบเฉพาะทะเบียนพื้นที่ทำงาน ไดเรกทอรีและบันทึกเซสชันยังอยู่ ลบ «{name}» หรือไม่',
        'folder.rename.title': 'เปลี่ยนชื่อกลุ่ม',
        'folder.rename.hint': 'การเปลี่ยนชื่อจะอัปเดตพื้นที่ทำงานทั้งหมดในกลุ่ม',
        'folder.error.empty': 'เส้นทางกลุ่มต้องไม่ว่าง',
        'group.move.title': 'ย้ายไปยังกลุ่ม',
        'group.pick': 'เลือกกลุ่มที่มีอยู่',
        'group.delete.title': "ลบกลุ่ม",
        'group.delete.body': "\"{name}\" เป็นกลุ่มว่าง ลบแล้วกู้คืนไม่ได้",
        'menu.deleteGroup': "ลบกลุ่ม",
      },
      /* locale: tr */
      'tr': {
        'title': 'Çalışma alanları',
        'search.placeholder': 'Çalışma alanı veya oturum ara',
        'add': 'Çalışma alanı ekle',
        'rail.search': 'Ara',
        'rail.add': 'Çalışma alanı ekle',
        'action.reveal': 'Geçerli oturuma git',
        'action.collapseAll': 'Tüm grupları ve oturum listelerini daralt',
        'empty': 'Henüz çalışma alanı yok',
        'empty.search': 'Eşleşen sonuç yok',
        'empty.noneArchived': 'Arşivlenmiş oturum yok',
        'empty.viewOthers': 'Diğer oturumları görüntüle',
        'shortcut.forkFailed': 'Oturum çatallanamadı. Yeniden deneyin.',
        'shortcut.noCompletedTurn': 'Bu oturumda tamamlanmış tur yok',
        'workspace.defaultName': 'Varsayılan çalışma alanı',
        'session.new': 'Yeni oturum',
        'viewOptions.label': 'Görünüm seçenekleri',
        'viewOptions.groupBy': 'Gruplandır',
        'viewOptions.byWorkspace': 'Çalışma alanları',
        'viewOptions.byWorkspaceTree': 'Çalışma alanı ağacı',
        'viewOptions.flat': 'Tek liste',
        'viewOptions.orderBy': 'Sırala',
        'viewOptions.manualOrder': 'El ile',
        'viewOptions.updatedOrder': 'Son güncelleme',
        'viewOptions.sessionSlash': 'Oturumları "/" ile gruplandır',
        'viewOptions.wsGroupBy': "Çalışma alanlarını grupla",
        'viewOptions.wsByDisk': "Disk klasörleri",
        'viewOptions.wsByDiskSlash': "Disk + adlar",
        'viewOptions.wsBySlash': "Yalnız adlar",
        'group.ungrouped': 'Grubusuz',
        'sessions.expand': '{n} oturumu göster',
        'rows.more': "{n} tane daha göster",
        'sessions.collapse': 'Daralt',
        'time.now': 'az önce',
        'time.minutes': '{n} dk',
        'time.hours': '{n} sa',
        'time.days': '{n} g',
        'time.months': '{n} ay',
        'time.years': '{n} yıl',
        'status.running': 'Üretiliyor',
        'status.completed': 'Tamamlandı',
        'status.approval': 'Onay bekliyor',
        'status.planReview': 'Plan onayı bekliyor',
        'status.question': 'Yanıt bekliyor',
        'status.subagents': '{n} alt ajan çalışıyor',
        'schedule.active': 'Etkin zamanlanmış görev var',
        'menu.rename': 'Yeniden adlandır',
        'menu.wsAlias': 'Takma ad ayarla…',
        'menu.delete': 'Sil',
        'menu.revealInExplorer': 'Dosya Gezgininde aç',
        'menu.fork': 'Çatalla',
        'menu.archive': 'Arşivle',
        'menu.renameFolder': 'Klasörü yeniden adlandır',
        'menu.renameSgroup': 'Oturum grubunu yeniden adlandır',
        'menu.moveToGroup': 'Gruba taşı…',
        'menu.moveOutGroup': 'Gruptan çıkar',
        'menu.moveToPgroup': 'Proje grubuna taşı…',
        'menu.moveOutPgroup': 'Proje grubundan çıkar',
        'menu.renamePgroup': 'Proje grubunu yeniden adlandır',
        'menu.deletePgroup': 'Proje grubunu sil',
        'menu.newChildPgroup': 'Yeni alt grup…',
        'menu.reparentPgroup': 'Üst gruba taşı…',
        'pgroup.newChild.title': 'Yeni alt grup',
        'pgroup.newChild.hint': '"/" daha derin iç içe koyar — grup bu proje grubunun altında oluşturulur',
        'pgroup.reparent.title': 'Üst gruba taşı',
        'pgroup.reparent.hint': 'Üst grup adı yazın; iç içe düzeyler için / kullanın; en üst düzey için boş bırakın',
        'pgroup.reparent.self': 'Bir grup kendisine veya kendi alt gruplarına taşınamaz',
        'pgroup.move.title': 'Proje grubuna taşı',
        'pgroup.move.hint': 'Proje grubu adı yazın; iç içe düzeyler için / kullanın; gruplardan çıkarmak için boş bırakın',
        'pgroup.rename.title': 'Proje grubunu yeniden adlandır',
        'pgroup.delete.title': 'Proje grubunu sil',
        'pgroup.delete.empty': '"{name}" proje grubu silinsin mi?',
        'pgroup.delete.full': '"{name}" proje grubu silinsin mi? İçindeki {n} çalışma alanı Gruplanmamış\'a döner.',
        'menu.sessionId': 'Oturum kimliğini kopyala',
        'menu.workspacePreset': 'Çalışma alanı varsayılan ön ayarı…',
        'wsPreset.title': 'Çalışma alanı varsayılan ön ayarını değiştir',
        'wsPreset.current': 'Geçerli varsayılan ön ayar',
        'wsPreset.currentUnknown': 'Geçerli ön ayar bilinmiyor',
        'presetStandardName': 'Standart mod',
        'presetPtcName': 'PTC modu',
        'presetMinimalName': 'Minimal mod',
        'presetCordisName': 'Oluşturucu modu',
        'wsPreset.createHint': 'Bu çalışma alanında bekleyen yeni oturum yok; onaylayınca seçilen ön ayarla yeni bir oturum çalışma alanı varsayılanı olarak hazırlanır',
        'wsPreset.empty': 'Kullanılabilir ön ayar yok',
        'wsPreset.loadFailed': 'Ön ayar listesi yüklenemedi',
        'wsPreset.done': 'Çalışma alanı varsayılan ön ayarı güncellendi',
        'wsPreset.globalDefault': 'genel varsayılan',
        'toast.sessionIdCopied': 'Oturum kimliği kopyalandı',
        'toast.sessionIdCopyFailed': 'Kopyalama başarısız oldu. Lütfen tekrar deneyin.',
        'settings.title': 'Daha iyi çalışma alanları',
        'settings.desc': 'Çalışma alanı ağacının görünümü ve daraltma tercihleri',
        'settings.expand': 'Genişlet',
        'settings.collapse': 'Daralt',
        'settings.group.tree': 'Ağaç ve liste',
        'settings.group.interaction': 'Oturum etkileşimi',
        'settings.group.appearance': 'Görünüm',
        'settings.group.sync': 'Cihazlar arası eşitleme',
        'settings.compactChains': 'Tek çocuklu zincirleri birleştir',
        'settings.compactChains.hint': 'Tek çocuklu düzeyler tek satırda birleşir; birden çok çocuk olduğunda ağaç açılır; bir çalışma alanını sürüklerken zincirler geçici olarak klasörlere açılır, böylece her düzeye bırakabilirsiniz; açılma durumu ve özel görünüm bu tarayıcıda saklanır.',
        'settings.statusPulse': 'Nefes alan durum ışığı',
        'settings.statusPulse.hint': 'Daraltmayla gizlenen durum ışıkları (tamamlandı yeşil / çalışıyor mavi / bekliyor amber) hiyerarşide yukarı taşar: çalışma alanı ve klasör satırlarının simgesi durum renginde nefes alır (özel ışıması olan başlıklar da birlikte nefes alır), oturum grubu satırları nefes alan bir durum noktası gösterir; varsayılan olarak açık, buradan kapatılabilir.',
        'settings.density': 'Satır yoğunluğu',
        'settings.density.compact': 'Sıkı',
        'settings.density.comfortable': 'Rahat (varsayılan)',
        'settings.density.roomy': 'Geniş',
        'settings.density.hint': 'Satır yükseklikleri resmi kenar çubuğunu izler: Rahat resmi varsayılan; Sıkı dikey alan tasarrufu sağlar, Geniş daha büyük tıklama alanı verir. Anında uygulanır, bu tarayıcıda saklanır.',
        'settings.showCount': 'Oturum sayacı',
        'settings.showCount.hint': 'Resmi kenar çubuğu oturum sayacını kaldırdı; satır sonunda geri getirmek için açın (üzerine gelince satır düğmelerine yer verir). Varsayılan olarak kapalı.',
        'settings.workspaceGroup': "Çalışma alanı gruplaması",
        'settings.workspaceGroup.hint': "Disk klasörleri: yalnızca resmî klasörlere (disk dizinleri) göre iç içe. Disk + adlar: disk ağacının üzerine ad grupları ekler. Yalnız adlar: yalnızca başlıklardaki bölü işaretiyle gruplar, disk iç içeliğini yok sayar. Eski anahtar durumu otomatik taşınır.",
        'settings.sessionLimit': "Açıldığında gösterilecek öğe",
        'settings.sessionLimit.all': "Tümü",
        'settings.sessionLimit.hint': "Açılan klasör veya çalışma alanı önce ilk öğeleri gösterir, kalanı bir daha-göster satırının ardındadır; sabitlenmiş, çalışan ve sizi bekleyen oturumlar her zaman görünür. Tümü = sınırsız.",
        'settings.graft.title': "Otomatik başlıklar grup önekini korur",
        'settings.graft.hint': "Deneme özelliği 'konuşmayı izleyen başlıklar' oturumları '/' grubu olmadan yeniden adlandırır, bu da gruplamayı çözer. Açıkken bu görünüm özgün öneki korur ve yalnızca son bölümü değiştirir (A/xxx, A/yyyy olur). Manuel yeniden adlandırmalar etkilenmez. Varsayılan olarak açık.",
        'settings.rowActions': "Oturum satırı düğmeleri",
        'settings.rowActions.hint': "Üzerine gelince satır sonunda sabitle / arşivle hızlı düğmelerini gösterir, resmî satırlarla aynı. Kapalı: bu eylemler yalnızca menüde kalır. Varsayılan açık.",
        'settings.autoStyle': 'Yeni öğeler için otomatik renk ve simge',
        'settings.autoStyle.hint': 'Açıkken yeni oluşturulan her oturuma yerleşik paletten bir renk, her yeni çalışma alanına ayrıca bir simge atanır. On üç sabit yuva karıştırma ve son kullanılanları atlama yöntemiyle çekilir. Her yuvanın iki rengi vardır — açık tema için daha koyu, koyu tema için daha açık — ve her biri kendi temasının zemininde ≥4,5 kontrast (normal metin için AA) sağlar; tema değiştiğinde aynı yuva otomatik olarak yeniden renklendirilir. Yalnızca açtıktan sonra oluşturulan öğeler etkilenir; elle biçimlendirdiğiniz satırlar hiçbir zaman üzerine yazılmaz ve kapatmak verilmiş stilleri geri almaz. Varsayılan olarak kapalı.',
        'settings.appearance': 'Varsayılan görünüm',
        'settings.appearance.hint': 'Özel olarak uyarlanmamış satırlar bu görünümü kullanır; metin konturu yeni kurulumlarda varsayılan olarak kapalıdır — sade bir temada kabartma gürültüsü gibi durur, arka plan görseli gerektirdiğinde açın. Rengi boş bırakırsanız temayı izler.',
        'settings.appearance.reset': 'Varsayılan görünüme dön',
        'custom.title': 'Görünümü özelleştir',
        'custom.color': 'Renk',
        'custom.glow': 'Işıma',
        'custom.preview': 'Canlı önizleme',
        'custom.preview.sample': 'Örnek çalışma alanı',
        'custom.weight': 'Yazı kalınlığı',
        'custom.weight.regular': 'Normal',
        'custom.weight.medium': 'Orta',
        'custom.weight.semibold': 'Yarı kalın',
        'custom.weight.bold': 'Kalın',
        'custom.shadow': 'Yazı gölgesi',
        'custom.stroke': 'Yazı konturu',
        'custom.stroke.hint': 'Kontur varsayılan olarak grisidir; siyah / beyaz / herhangi bir renk seçebilir ya da «Otomatik» ile yazı renginden karşıt kutbu türetebilirsiniz (açık yazıya siyah kenar, koyu yazıya beyaz kenar); Otomatik, temanın ve arka plan eklentisinin açık/koyu geçişini izler.',
        'custom.strokeWidth': 'Kontur kalınlığı',
        'custom.strokeColor': 'Kontur rengi',
        'custom.strokeColor.auto': 'Otomatik',
        'custom.pulse': 'Durum nefes rengi',
        'custom.pulse.auto': 'Durumu izle',
        'custom.pulse.warning': 'Onay bekliyor',
        'custom.pulse.ongoing': 'Çalışıyor',
        'custom.pulse.done': 'Tamamlandı',
        'custom.pulse.recurse': 'Alt klasörlere uygula',
        'custom.pulse.hint': 'Katlanmış bir çalışma alanı durumu olan oturumlar içerdiğinde simgesi duruma göre nefes alır; her durum ayrı renklendirilebilir — ayarlanmayanlar resmi renkleri izler. "Alt klasörlere uygula" ayarları altındaki alt klasörlere ve çalışma alanlarına genişletir.',
        'custom.sort': "Sıralama",
        'custom.sort.inherit': "Üstten devral",
        'custom.sort.manual': "Elle",
        'custom.sort.updated': "Son güncelleme",
        'custom.sort.recurse': 'Alt klasörlere uygula',
        'custom.sort.hint': "Son güncelleme, en yeni sohbete sahip öğeleri en üste koyar; alt klasörlere uygula aynı kuralı alt klasörler ve alt gruplar için de geçerli kılar.",
        'custom.weak': 'Zayıf',
        'custom.medium': 'Orta',
        'custom.strong': 'Güçlü',
        'custom.icon': 'Simge',
        'custom.icon.solid': 'Dolu klasör',
        'custom.icon.outline': 'Çerçeveli klasör',
        'custom.icon.none': 'Gizli',
        'custom.none': 'Yok',
        'custom.reset': 'Özelleştirmeyi temizle',
        'custom.done': 'Bitti',
        'settings.on': 'Açık',
        'settings.off': 'Kapalı',
      'sync.desc': "Görünüm özelleştirmeleri ve anahtarlar bu cihazın tarayıcısında yaşar; ana makine ayar deposu aracılığıyla diğer yüzleyle (web / masaüstü uygulaması) alışveriş ederler. Yeni değişiklikler ana makineye otomatik yazılır — diğer yüz yalnızca çeker. Bu sürümden önceki veriler tek seferlik açık bir Gönder gerektirir.",
        'sync.mode.overwrite': 'Bu cihazın üzerine yaz',
        'sync.mode.merge': 'İki tarafı birleştir',
        'sync.pull.desktop': 'Masaüstü uygulamasından getir',
        'sync.pull.web': 'Web tarafından getir',
        'sync.push': 'Bu cihazın verilerini gönder',
        'sync.done': 'Eşitlendi',
        'sync.empty': 'Diğer tarafta alınacak veri yok',
        'sync.off': 'Bu ortamda eşitleme yok (ana makine ayar servisi gerekir)',
        'sync.loading': 'Ana makine ayarlarına bağlanılıyor…',
        'flow.creating': 'Oluşturuluyor…',
        'add.guide.title': "Uygulama içinde çalışma alanı ekle",
        'add.guide': "Bu ana makinede masaüstü klasör seçici yok. Yeni Oturum sayfasındaki resmî \"Çalışma alanı ekle\" girişini kullanın.",
        'heroPicker.error.title': "Çalışma alanı eklenemedi",
        'heroPicker.retry': "Yeniden dene",
        'error.title': 'Bir şeyler ters gitti',
        'cancel': 'İptal',
        'create': 'Oluştur',
        'confirm': 'Tamam',
        'close': 'Kapat',
        'ws.rename.title': 'Çalışma alanını yeniden adlandır',
        'ws.rename.hint': 'Addaki / grup düzeyini oluşturur, örn. web/frontend',
        'ws.alias.title': 'Çalışma alanı takma adını ayarla',
        'ws.alias.hint': 'Takma ad, adın önünde 【】 içinde görünür; kaldırmak için boş bırakın',
        'ws.delete.title': 'Çalışma alanını sil',
        'ws.delete.body': 'Yalnızca kayıt kaldırılır; dizin ve oturum kayıtları kalır. «{name}» silinsin mi?',
        'folder.rename.title': 'Klasörü yeniden adlandır',
        'folder.rename.hint': 'Yeniden adlandırma klasördeki tüm çalışma alanlarını günceller',
        'folder.error.empty': 'Klasör yolu boş olamaz',
        'group.move.title': 'Gruba taşı',
        'group.pick': 'Mevcut bir grup seç',
        'group.delete.title': "Grubu sil",
        'group.delete.body': "\"{name}\" boş bir grup; silme geri alınamaz.",
        'menu.deleteGroup': "Grubu sil",
      },
      /* locale: vi */
      'vi': {
        'title': 'Không gian làm việc',
        'search.placeholder': 'Tìm không gian làm việc hoặc phiên',
        'add': 'Thêm không gian làm việc',
        'rail.search': 'Tìm kiếm',
        'rail.add': 'Thêm không gian làm việc',
        'action.reveal': 'Hiện phiên hiện tại',
        'action.collapseAll': 'Thu gọn tất cả nhóm và danh sách phiên',
        'empty': 'Chưa có không gian làm việc',
        'empty.search': 'Không có kết quả phù hợp',
        'empty.noneArchived': 'Chưa có phiên nào được lưu trữ',
        'empty.viewOthers': 'Xem các phiên khác',
        'shortcut.forkFailed': 'Không thể tách phiên. Hãy thử lại.',
        'shortcut.noCompletedTurn': 'Phiên này chưa có lượt nào hoàn thành',
        'workspace.defaultName': 'Không gian làm việc mặc định',
        'session.new': 'Phiên mới',
        'viewOptions.label': 'Tùy chọn hiển thị',
        'viewOptions.groupBy': 'Nhóm theo',
        'viewOptions.byWorkspace': 'Theo khu vực làm việc',
        'viewOptions.byWorkspaceTree': 'Theo cây khu vực',
        'viewOptions.flat': 'Một danh sách',
        'viewOptions.orderBy': 'Sắp xếp theo',
        'viewOptions.manualOrder': 'Thủ công',
        'viewOptions.updatedOrder': 'Cập nhật gần đây',
        'viewOptions.sessionSlash': 'Nhóm phiên theo "/"',
        'viewOptions.wsGroupBy': "Nhóm không gian làm việc",
        'viewOptions.wsByDisk': "Thư mục đĩa",
        'viewOptions.wsByDiskSlash': "Đĩa + tên",
        'viewOptions.wsBySlash': "Chỉ tên",
        'group.ungrouped': 'Chưa phân nhóm',
        'sessions.expand': 'Hiện thêm {n} phiên',
        'rows.more': "Hiện thêm {n}",
        'sessions.collapse': 'Thu gọn',
        'time.now': 'vừa xong',
        'time.minutes': '{n} phút',
        'time.hours': '{n} giờ',
        'time.days': '{n} ngày',
        'time.months': '{n} tháng',
        'time.years': '{n} năm',
        'status.running': 'Đang tạo',
        'status.completed': 'Đã xong',
        'status.approval': 'Đang chờ phê duyệt',
        'status.planReview': 'Đang chờ duyệt kế hoạch',
        'status.question': 'Đang chờ trả lời',
        'status.subagents': '{n} tác nhân con đang chạy',
        'schedule.active': 'Có tác vụ hẹn giờ đang hoạt động',
        'menu.rename': 'Đổi tên',
        'menu.wsAlias': 'Đặt tên viết tắt…',
        'menu.delete': 'Xóa',
        'menu.revealInExplorer': 'Hiển thị trong File Explorer',
        'menu.fork': 'Tách nhánh',
        'menu.archive': 'Lưu trữ',
        'menu.renameFolder': 'Đổi tên thư mục',
        'menu.renameSgroup': 'Đổi tên nhóm phiên',
        'menu.moveToGroup': 'Chuyển vào nhóm…',
        'menu.moveOutGroup': 'Đưa ra khỏi nhóm',
        'menu.moveToPgroup': 'Chuyển vào nhóm dự án…',
        'menu.moveOutPgroup': 'Đưa ra khỏi nhóm dự án',
        'menu.renamePgroup': 'Đổi tên nhóm dự án',
        'menu.deletePgroup': 'Xóa nhóm dự án',
        'menu.newChildPgroup': 'Tạo nhóm con…',
        'menu.reparentPgroup': 'Chuyển vào nhóm cha…',
        'pgroup.newChild.title': 'Tạo nhóm con',
        'pgroup.newChild.hint': '"/" tạo cấp lồng sâu hơn — nhóm được tạo bên trong nhóm dự án này',
        'pgroup.reparent.title': 'Chuyển vào nhóm cha',
        'pgroup.reparent.hint': 'Nhập nhóm cha; dùng / để tạo cấp lồng; để trống để lên cấp cao nhất',
        'pgroup.reparent.self': 'Không thể chuyển nhóm vào chính nó hoặc các nhóm con của nó',
        'pgroup.move.title': 'Chuyển vào nhóm dự án',
        'pgroup.move.hint': 'Nhập tên nhóm dự án; dùng / để tạo cấp lồng; để trống để ra khỏi nhóm dự án',
        'pgroup.rename.title': 'Đổi tên nhóm dự án',
        'pgroup.delete.title': 'Xóa nhóm dự án',
        'pgroup.delete.empty': 'Xóa nhóm dự án "{name}"?',
        'pgroup.delete.full': 'Xóa nhóm dự án "{name}"? {n} workspace bên trong sẽ quay lại Chưa phân nhóm.',
        'menu.sessionId': 'Sao chép ID phiên',
        'menu.workspacePreset': 'Preset mặc định của không gian làm việc…',
        'wsPreset.title': 'Thay đổi preset mặc định của không gian làm việc',
        'wsPreset.current': 'Preset mặc định hiện tại',
        'wsPreset.currentUnknown': 'Không rõ preset hiện tại',
        'presetStandardName': 'Chế độ chuẩn',
        'presetPtcName': 'Chế độ PTC',
        'presetMinimalName': 'Chế độ tối giản',
        'presetCordisName': 'Chế độ người sáng tạo',
        'wsPreset.createHint': 'Không gian làm việc này chưa có phiên mới đang chờ; xác nhận sẽ chuẩn bị một phiên mới dùng cấu hình đã chọn làm mặc định của không gian làm việc',
        'wsPreset.empty': 'Không có preset khả dụng',
        'wsPreset.loadFailed': 'Không tải được danh sách preset',
        'wsPreset.done': 'Đã cập nhật preset mặc định của không gian làm việc',
        'wsPreset.globalDefault': 'mặc định toàn cục',
        'toast.sessionIdCopied': 'Đã sao chép ID phiên',
        'toast.sessionIdCopyFailed': 'Sao chép thất bại. Hãy thử lại.',
        'settings.title': 'Không gian làm việc tốt hơn',
        'settings.desc': 'Giao diện và cách thu gọn của cây không gian làm việc',
        'settings.expand': 'Mở rộng',
        'settings.collapse': 'Thu gọn',
        'settings.group.tree': 'Cây và danh sách',
        'settings.group.interaction': 'Tương tác phiên',
        'settings.group.appearance': 'Diện mạo',
        'settings.group.sync': 'Đồng bộ giữa các thiết bị',
        'settings.compactChains': 'Gộp chuỗi một nhánh',
        'settings.compactChains.hint': 'Các tầng chỉ có một nhánh con được gộp thành một dòng; khi có nhiều nhánh con, cây tự mở ra; khi kéo không gian làm việc, chuỗi tạm mở lại thành thư mục để có thể thả vào bất kỳ tầng nào; trạng thái mở và giao diện tùy chỉnh được lưu trong trình duyệt này.',
        'settings.statusPulse': 'Đèn trạng thái nhấp nháy',
        'settings.statusPulse.hint': 'Những đèn trạng thái bị thu gọn che đi (xong màu xanh lá / đang chạy màu xanh dương / đang chờ màu hổ phách) sẽ nổi dần lên các tầng trên: hàng không gian làm việc và thư mục cho biểu tượng nhấp nháy theo màu trạng thái (tiêu đề có đặt phát sáng cũng nhấp nháy theo), hàng nhóm phiên hiện một chấm trạng thái nhấp nháy; mặc định bật, có thể tắt tại đây.',
        'settings.density': 'Mật độ hàng',
        'settings.density.compact': 'Gọn',
        'settings.density.comfortable': 'Thoải mái (mặc định)',
        'settings.density.roomy': 'Rộng',
        'settings.density.hint': 'Chiều cao hàng theo thanh bên chính thức: Thoải mái là mặc định chính thức; Gọn tiết kiệm không gian dọc, Rộng cho vùng nhấp lớn hơn. Áp dụng ngay, lưu trong trình duyệt này.',
        'settings.showCount': 'Nhãn số phiên',
        'settings.showCount.hint': 'Thanh bên chính thức đã bỏ bộ đếm phiên; bật để hiện lại ở cuối hàng (nhường chỗ cho các nút hàng khi rê chuột). Mặc định tắt.',
        'settings.workspaceGroup': "Nhóm không gian làm việc",
        'settings.workspaceGroup.hint': "Thư mục đĩa: lồng theo thư mục chính thức (thư mục đĩa) mà thôi. Đĩa + tên: thêm nhóm tên lên trên cây đĩa. Chỉ tên: nhóm chỉ theo dấu gạch chéo trong tiêu đề, bỏ qua lồng đĩa. Trạng thái công tắc bản cũ tự động chuyển đổi.",
        'settings.sessionLimit': "Số mục khi mở rộng",
        'settings.sessionLimit.all': "Tất cả",
        'settings.sessionLimit.hint': "Thư mục hoặc không gian được mở rộng chỉ hiện các mục đầu, phần còn lại nằm sau một hàng xem thêm; phiên ghim, đang chạy và đang chờ bạn luôn hiển thị. Tất cả = không giới hạn.",
        'settings.graft.title': "Tiêu đề tự động giữ tiền tố nhóm",
        'settings.graft.hint': "Thử nghiệm 'tiêu đề cập nhật theo hội thoại' đổi tên phiên thành tên không có nhóm '/', làm mất phân nhóm. Bật: khung nhìn này giữ tiền tố gốc và chỉ thay đoạn cuối (A/xxx thành A/yyyy). Đổi tên thủ công không bị ảnh hưởng. Bật theo mặc định.",
        'settings.rowActions': "Nút hover dòng phiên",
        'settings.rowActions.hint': "Hiện nút nhanh ghim / lưu trữ ở cuối dòng khi di chuột, giống các dòng chính thức. Tắt: các thao tác này chỉ còn trong menu. Bật theo mặc định.",
        'settings.autoStyle': 'Tự động tô màu và biểu tượng cho mục mới',
        'settings.autoStyle.hint': 'Khi bật, mỗi phiên mới nhận một màu từ bảng màu tích hợp và mỗi không gian làm việc mới còn nhận thêm biểu tượng. Mười ba ô cố định được rút theo cách xáo trộn và tránh các màu vừa dùng. Mỗi ô có hai màu — đậm hơn cho giao diện sáng và nhạt hơn cho giao diện tối — và mỗi màu đạt độ tương phản ≥4,5 (AA cho chữ thường) trên nền của giao diện tương ứng; khi đổi giao diện, chính ô đó được tô lại tự động. Chỉ những mục tạo sau khi bật mới bị ảnh hưởng; hàng bạn tự tô màu không bao giờ bị ghi đè, và tắt đi không thu hồi những gì đã gán. Mặc định tắt.',
        'settings.appearance': 'Giao diện mặc định',
        'settings.appearance.hint': 'Những hàng chưa tùy chỉnh riêng dùng giao diện này; viền chữ mặc định tắt trên bản cài mới — trên chủ đề sạch nó giống chấm nổi, hãy bật khi ảnh nền cần. Để trống màu để theo chủ đề.',
        'settings.appearance.reset': 'Khôi phục giao diện mặc định',
        'custom.title': 'Tùy chỉnh giao diện',
        'custom.color': 'Màu',
        'custom.glow': 'Phát sáng',
        'custom.preview': 'Xem trước trực tiếp',
        'custom.preview.sample': 'Không gian làm việc mẫu',
        'custom.weight': 'Độ đậm chữ',
        'custom.weight.regular': 'Thường',
        'custom.weight.medium': 'Vừa',
        'custom.weight.semibold': 'Hơi đậm',
        'custom.weight.bold': 'Đậm',
        'custom.shadow': 'Bóng chữ',
        'custom.stroke': 'Viền chữ',
        'custom.stroke.hint': 'Viền mặc định màu xám; có thể đổi sang đen / trắng / màu bất kỳ, hoặc chọn «Tự động» để lấy màu tương phản từ màu chữ (chữ sáng viền đen, chữ tối viền trắng); chế độ tự động theo chủ đề và độ sáng/tối của plugin nền.',
        'custom.strokeWidth': 'Độ dày viền',
        'custom.strokeColor': 'Màu viền',
        'custom.strokeColor.auto': 'Tự động',
        'custom.pulse': 'Màu thở trạng thái',
        'custom.pulse.auto': 'Theo trạng thái',
        'custom.pulse.warning': 'Đang chờ phê duyệt',
        'custom.pulse.ongoing': 'Đang chạy',
        'custom.pulse.done': 'Đã hoàn thành',
        'custom.pulse.recurse': 'Áp dụng cho thư mục con',
        'custom.pulse.hint': 'Khi một không gian làm việc thu gọn có phiên mang trạng thái, biểu tượng của nó thở theo từng trạng thái; mỗi trạng thái tô màu riêng — trạng thái chưa đặt theo màu chính thức. "Áp dụng cho thư mục con" mở rộng thiết lập xuống các thư mục con và không gian làm việc bên dưới.',
        'custom.sort': "Sắp xếp",
        'custom.sort.inherit': "Theo cấp trên",
        'custom.sort.manual': "Thủ công",
        'custom.sort.updated': "Cập nhật gần nhất",
        'custom.sort.recurse': 'Áp dụng cho thư mục con',
        'custom.sort.hint': "Cập nhật gần nhất đưa các mục có cuộc trò chuyện mới nhất lên đầu; áp dụng cho thư mục con sẽ áp dụng cùng quy tắc cho thư mục con và nhóm con.",
        'custom.weak': 'Nhẹ',
        'custom.medium': 'Vừa',
        'custom.strong': 'Mạnh',
        'custom.icon': 'Biểu tượng',
        'custom.icon.solid': 'Thư mục đặc',
        'custom.icon.outline': 'Thư mục rỗng',
        'custom.icon.none': 'Không hiện',
        'custom.none': 'Không',
        'custom.reset': 'Xóa tùy chỉnh',
        'custom.done': 'Xong',
        'settings.on': 'Bật',
        'settings.off': 'Tắt',
      'sync.desc': "Tùy chỉnh giao diện và các công tắc sống trong trình duyệt của thiết bị này; chúng trao đổi với bề mặt kia (web / ứng dụng máy tính) qua kho cài đặt của máy chủ. Các chỉnh sửa mới được ghi lên máy chủ tự động — bề mặt kia chỉ cần kéo. Dữ liệu từ trước phiên bản này cần một lần Gửi rõ ràng.",
        'sync.mode.overwrite': 'Ghi đè thiết bị này',
        'sync.mode.merge': 'Gộp hai bên',
        'sync.pull.desktop': 'Lấy từ ứng dụng máy tính',
        'sync.pull.web': 'Lấy từ web',
        'sync.push': 'Gửi dữ liệu thiết bị này',
        'sync.done': 'Đã đồng bộ',
        'sync.empty': 'Bên kia chưa có dữ liệu để lấy',
        'sync.off': 'Môi trường này không hỗ trợ đồng bộ (cần dịch vụ cài đặt của máy chủ)',
        'sync.loading': 'Đang kết nối cài đặt máy chủ…',
        'flow.creating': 'Đang tạo…',
        'add.guide.title': "Thêm không gian làm việc trong ứng dụng",
        'add.guide': "Máy chủ này không có trình chọn thư mục trên màn hình. Dùng mục chính thức \"Thêm không gian làm việc\" ở trang Phiên mới.",
        'heroPicker.error.title': "Không thể thêm không gian làm việc",
        'heroPicker.retry': "Thử lại",
        'error.title': 'Đã xảy ra lỗi',
        'cancel': 'Hủy',
        'create': 'Tạo',
        'confirm': 'OK',
        'close': 'Đóng',
        'ws.rename.title': 'Đổi tên không gian làm việc',
        'ws.rename.hint': 'Dấu / trong tên tạo thành nhóm tầng, ví dụ web/frontend',
        'ws.alias.title': 'Đặt tên viết tắt cho không gian làm việc',
        'ws.alias.hint': 'Tên viết tắt hiển thị trước tên trong 【】; để trống để xóa',
        'ws.delete.title': 'Xóa không gian làm việc',
        'ws.delete.body': 'Chỉ xóa đăng ký; thư mục và nhật ký phiên vẫn được giữ. Xóa «{name}»?',
        'folder.rename.title': 'Đổi tên nhóm',
        'folder.rename.hint': 'Đổi tên sẽ cập nhật mọi không gian làm việc trong nhóm',
        'folder.error.empty': 'Đường dẫn nhóm không được để trống',
        'group.move.title': 'Chuyển vào nhóm',
        'group.pick': 'Chọn một nhóm có sẵn',
        'group.delete.title': "Xóa nhóm",
        'group.delete.body': "\"{name}\" là nhóm trống; không thể hoàn tác sau khi xóa.",
        'menu.deleteGroup': "Xóa nhóm",
      },
      /* locale: zh-HK */
      'zh-HK': {
        'title': '工作區',
        'search.placeholder': '搵工作區或者對話',
        'add': '新增工作區',
        'rail.search': '搵',
        'rail.add': '新增工作區',
        'action.reveal': '定位目前工作階段',
        'action.collapseAll': '收起所有分組與工作階段清單',
        'empty': '未有工作區',
        'empty.search': '搵唔到符合嘅結果',
        'empty.noneArchived': '未有已封存嘅會話',
        'empty.viewOthers': '睇其他會話',
        'shortcut.forkFailed': '無法分叉會話，請重試',
        'shortcut.noCompletedTurn': '呢個會話未有已完成嘅回合',
        'workspace.defaultName': '預設工作區',
        'session.new': '新對話',
        'viewOptions.label': '檢視選項',
        'viewOptions.groupBy': '分組方式',
        'viewOptions.byWorkspace': '按工作區',
        'viewOptions.byWorkspaceTree': '按工作區樹',
        'viewOptions.flat': '單一列表',
        'viewOptions.orderBy': '排序方式',
        'viewOptions.manualOrder': '手動排序',
        'viewOptions.updatedOrder': '最近更新',
        'viewOptions.sessionSlash': '對話按「/」分組',
        'viewOptions.wsGroupBy': "工作區分組",
        'viewOptions.wsByDisk': "磁碟目錄",
        'viewOptions.wsByDiskSlash': "磁碟 + 名稱",
        'viewOptions.wsBySlash': "僅名稱",
        'group.ungrouped': '未分組',
        'sessions.expand': '展開 {n} 個對話',
        'rows.more': "更多 {n} 項",
        'sessions.collapse': '收起',
        'time.now': '啱啱',
        'time.minutes': '{n} 分鐘',
        'time.hours': '{n} 小時',
        'time.days': '{n} 日',
        'time.months': '{n} 個月',
        'time.years': '{n} 年',
        'status.running': '生成緊',
        'status.completed': '已完成',
        'status.approval': '等緊批准',
        'status.planReview': '等緊計劃確認',
        'status.question': '等緊回答',
        'status.subagents': '{n} 個子任務運行緊',
        'schedule.active': '有進行緊嘅定時任務',
        'menu.rename': '重新命名',
        'menu.wsAlias': '設置簡稱…',
        'menu.delete': '刪除',
        'menu.revealInExplorer': '在資源管理員中開啟',
        'menu.fork': '分叉',
        'menu.archive': '封存',
        'menu.renameFolder': '重新命名分組',
        'menu.renameSgroup': '重新命名對話分組',
        'menu.moveToGroup': '移動到分組…',
        'menu.moveOutGroup': '移出分組',
        'menu.moveToPgroup': '移動到項目組…',
        'menu.moveOutPgroup': '移出項目組',
        'menu.renamePgroup': '重新命名項目組',
        'menu.deletePgroup': '刪除項目組',
        'menu.newChildPgroup': '新建子分組…',
        'menu.reparentPgroup': '移動到上層分組…',
        'pgroup.newChild.title': '新建子分組',
        'pgroup.newChild.hint': '名稱中的 / 即嵌套層級，將建在本項目組之下',
        'pgroup.reparent.title': '移動到上層分組',
        'pgroup.reparent.hint': '輸入上層項目組名稱，用 / 分隔可建多層；留空則移到頂層',
        'pgroup.reparent.self': '不能移動到項目組自己或它的子組裡',
        'pgroup.move.title': '移動到項目組',
        'pgroup.move.hint': '輸入項目組名稱，用 / 分隔可建多層；留空則移出項目組',
        'pgroup.rename.title': '重新命名項目組',
        'pgroup.delete.title': '刪除項目組',
        'pgroup.delete.empty': '確定刪除項目組「{name}」嗎？',
        'pgroup.delete.full': '確定刪除項目組「{name}」嗎？其中的 {n} 個工作區將回到未分組。',
        'menu.sessionId': '複製 Session ID',
        'menu.workspacePreset': '修改工作區預設…',
        'wsPreset.title': '修改工作區預設',
        'wsPreset.current': '目前預設',
        'wsPreset.currentUnknown': '目前預設未知',
        'presetStandardName': '標準模式',
        'presetPtcName': 'PTC 模式',
        'presetMinimalName': '極簡模式',
        'presetCordisName': '創造模式',
        'wsPreset.createHint': '該工作區暫無待命的新對話，確認後將預備一個使用所選預設的新對話作為工作區預設',
        'wsPreset.empty': '沒有可用的預設',
        'wsPreset.loadFailed': '預設清單讀取失敗',
        'wsPreset.done': '已更新工作區預設',
        'wsPreset.globalDefault': '全域預設',
        'toast.sessionIdCopied': 'Session ID 已複製',
        'toast.sessionIdCopyFailed': '複製失敗，請重試',
        'settings.title': '更好嘅工作區',
        'settings.desc': '工作區樹嘅外觀同收起偏好',
        'settings.expand': '展開',
        'settings.collapse': '收起',
        'settings.group.tree': '樹與列表',
        'settings.group.interaction': '會話互動',
        'settings.group.appearance': '外觀',
        'settings.group.sync': '跨端同步',
        'settings.compactChains': '單鏈分組摺疊顯示',
        'settings.compactChains.hint': '單層鏈會合併成一行,出現多個子級就會自動展開成樹狀;拖拽工作區期間單鏈會臨時展開返做文件夾樹,可以放入任何一級;展開狀態同自訂外觀會喺呢個瀏覽器保存。',
        'settings.statusPulse': '狀態呼吸燈',
        'settings.statusPulse.hint': '被摺疊遮住嘅狀態燈(完成綠 / 運行藍 / 待互動琥珀)會沿住層級向外冒泡:工作區同分組行會以圖示呼吸發光(顏色跟狀態,自訂過發光嘅標題一齊呼吸),對話分組行就會顯示呼吸狀態燈;預設開啟,可以喺度閂咗佢。',
        'settings.density': '行密度',
        'settings.density.compact': '緊湊',
        'settings.density.comfortable': '舒適(預設)',
        'settings.density.roomy': '寬鬆',
        'settings.density.hint': '行高跟隨官方側欄:舒適 = 官方預設行高;緊湊更省縱向空間,寬鬆有更大的點擊範圍。變更立即生效,儲存在當前瀏覽器。',
        'settings.showCount': '對話數角標',
        'settings.showCount.hint': '官方側欄已移除工作區行尾的對話計數;開啟後在本插件行尾恢復顯示(懸停時讓位給操作按鈕)。預設關閉。',
        'settings.workspaceGroup': "工作區分組",
        'settings.workspaceGroup.hint': "磁碟目錄 = 只按官方資料夾(磁碟目錄)巢狀;磁碟 + 名稱 = 在磁碟層之上再按標題裏的 / 分組;僅名稱 = 只按標題裏的 / 分組,完全不理會磁碟目錄的巢狀關係。舊版本的開關狀態會自動遷移。",
        'settings.sessionLimit': "展開時顯示項目數",
        'settings.sessionLimit.all': "全部",
        'settings.sessionLimit.hint': "展開資料夾或工作區時只顯示前幾項,其餘收進「更多 {n} 項」一行,點擊展開該處全部;釘選、進行中和等待你的會話始終顯示。全部 = 不限量。",
        'settings.graft.title': "自動標題保留分組前綴",
        'settings.graft.hint': "「隨對話更新的標題」實驗功能會把會話改名成不帶「/」分組的新名字,分組會因此丟失。開啟後本插件視圖保留原「/」前綴、只替換最後一段(如 A/xxx 自動變成 A/yyyy)。手動重新命名不受影響。預設開啟。",
        'settings.rowActions': "會話行懸停按鈕",
        'settings.rowActions.hint': "懸停會話行時在行尾顯示置頂 / 封存快捷按鈕,與官方行保持一致;關閉後這些動作只保留在選單裡。預設開啟。",
        'settings.autoStyle': '新增項目自動配色',
        'settings.autoStyle.hint': '開啟後,新開嘅會話會自動分到一個內置色,新工作區仲會分到一個圖示;顏色由 13 個固定槽位以「洗牌 + 近期去重」抽出,連續新增唔會撞色。每個槽位有兩隻色 —— 淺色主題用深色系、深色主題用亮色系 —— 兩隻喺各自主題嘅背景上對比度都 ≥4.5,達到 WCAG 正文級 AA;換主題會自動為同一個槽位換色,唔使重新設定。只影響開啟之後新開嘅項;你手動設定過外觀嘅行永不被覆蓋,熄咗開關亦唔會回收已分配嘅樣式。預設關閉。',
        'settings.appearance': '預設外觀',
        'settings.appearance.hint': '未單獨自訂過嘅行會用呢套外觀;字體描邊新安裝預設關閉——乾淨主題下描邊似浮凸噪點,配背景圖時先開。字體顏色留空就會跟主題。',
        'settings.appearance.reset': '還原預設外觀',
        'custom.title': '自訂外觀',
        'custom.color': '顏色',
        'custom.glow': '發光',
        'custom.preview': '即時預覽',
        'custom.preview.sample': '工作區示例',
        'custom.weight': '字體粗細',
        'custom.weight.regular': '常規',
        'custom.weight.medium': '中',
        'custom.weight.semibold': '半粗',
        'custom.weight.bold': '粗',
        'custom.shadow': '字體陰影',
        'custom.stroke': '字體描邊',
        'custom.stroke.hint': '描邊顏色預設係灰色,可以改做黑 / 白 / 任意顏色,或者揀「自動」按字體顏色取反差色(淺色字配黑邊、深色字配白邊);自動模式會跟主題明暗同背景插件嘅介面明暗。',
        'custom.strokeWidth': '描邊粗細',
        'custom.strokeColor': '描邊顏色',
        'custom.strokeColor.auto': '自動',
        'custom.pulse': '狀態呼吸色',
        'custom.pulse.auto': '跟隨狀態',
        'custom.pulse.warning': '待批准',
        'custom.pulse.ongoing': '運行中',
        'custom.pulse.done': '已完成',
        'custom.pulse.recurse': '應用到子目錄',
        'custom.pulse.hint': '被收起嘅工作區入面有帶狀態嘅對話嗰陣,容器行嘅圖示會按狀態呼吸;每個狀態可以單獨設定顏色,無設定嘅狀態跟隨官方色;剔咗「應用到子目錄」之後,分組下面嘅子分組同工作區都會沿用同一設定。',
        'custom.sort': "排序",
        'custom.sort.inherit': "跟隨上級",
        'custom.sort.manual': "手動排序",
        'custom.sort.updated': "最近更新",
        'custom.sort.recurse': '應用到子目錄',
        'custom.sort.hint': "按最後更新時間 = 該目錄下最近有對話的排在最上面;遞歸 = 子目錄 / 子分組也按同一規則排序。",
        'custom.weak': '弱',
        'custom.medium': '中',
        'custom.strong': '強',
        'custom.icon': '圖示',
        'custom.icon.solid': '實心文件夾',
        'custom.icon.outline': '空心文件夾',
        'custom.icon.none': '唔顯示',
        'custom.none': '唔顯示',
        'custom.reset': '清除自訂',
        'custom.done': '完成',
        'settings.on': '開',
        'settings.off': '關',
      'sync.desc': "外觀自訂與開關儲存在本裝置的瀏覽器裡;透過主機設定存放區與另一端互傳。平時的新修改會自動寫入主機,另一端點「取得」即可拿到;舊版本的歷史資料首次需要點一次「傳送」。",
        'sync.mode.overwrite': '覆蓋呢部裝置',
        'sync.mode.merge': '合併兩端',
        'sync.pull.desktop': '由桌面客户端獲取',
        'sync.pull.web': '由 Web 獲取',
        'sync.push': '發送呢部裝置嘅資料',
        'sync.done': '已同步',
        'sync.empty': '另一端暫時未有資料可以獲取',
        'sync.off': '呢個環境唔支援同步(需要宿主設定服務)',
        'sync.loading': '連接緊宿主設定…',
        'flow.creating': '建立緊…',
        'add.guide.title': "應用程式內新增工作區",
        'add.guide': "呢部主機冇桌面資料夾選擇器。請去「新工作階段」頁,用官方嘅「新增工作區」開應用程式內瀏覽器。",
        'heroPicker.error.title': "無法新增工作區",
        'heroPicker.retry': "重試",
        'error.title': '出咗錯',
        'cancel': '取消',
        'create': '建立',
        'confirm': '確定',
        'close': '關閉',
        'ws.rename.title': '重新命名工作區',
        'ws.rename.hint': '名稱入面嘅 / 就係層級分組,例如 web/前端',
        'ws.alias.title': '設置項目簡稱',
        'ws.alias.hint': '簡稱顯示喺名稱前面,自動加埋【】,留空就清除',
        'ws.delete.title': '刪除工作區',
        'ws.delete.body': '只會移除工作區登記,目錄同對話記錄都會保留。確定刪除「{name}」?',
        'folder.rename.title': '重新命名分組',
        'folder.rename.hint': '重新命名會同步更新組內所有工作區名稱',
        'folder.error.empty': '分組路徑唔可以係空',
        'group.move.title': '移動到分組',
        'group.pick': '選擇已有分組',
        'group.delete.title': "刪除分組",
        'group.delete.body': "「{name}」係空分組,刪咗冇得返轉頭。",
        'menu.deleteGroup': "刪除分組",
      },
      /* locale: zh-MO */
      'zh-MO': {
        'title': '工作區',
        'search.placeholder': '搵工作區或者對話',
        'add': '新增工作區',
        'rail.search': '搵',
        'rail.add': '新增工作區',
        'action.reveal': '定位目前工作階段',
        'action.collapseAll': '收起所有分組與工作階段清單',
        'empty': '未有工作區',
        'empty.search': '搵唔到符合嘅結果',
        'empty.noneArchived': '未有已封存嘅會話',
        'empty.viewOthers': '睇其他會話',
        'shortcut.forkFailed': '無法分叉會話，請重試',
        'shortcut.noCompletedTurn': '呢個會話未有已完成嘅回合',
        'workspace.defaultName': '預設工作區',
        'session.new': '新對話',
        'viewOptions.label': '檢視選項',
        'viewOptions.groupBy': '分組方式',
        'viewOptions.byWorkspace': '按工作區',
        'viewOptions.byWorkspaceTree': '按工作區樹',
        'viewOptions.flat': '單一列表',
        'viewOptions.orderBy': '排序方式',
        'viewOptions.manualOrder': '手動排序',
        'viewOptions.updatedOrder': '最近更新',
        'viewOptions.sessionSlash': '對話按「/」分組',
        'viewOptions.wsGroupBy': "工作區分組",
        'viewOptions.wsByDisk': "磁碟目錄",
        'viewOptions.wsByDiskSlash': "磁碟 + 名稱",
        'viewOptions.wsBySlash': "僅名稱",
        'group.ungrouped': '未分組',
        'sessions.expand': '展開 {n} 個對話',
        'rows.more': "更多 {n} 項",
        'sessions.collapse': '收起',
        'time.now': '啱啱',
        'time.minutes': '{n} 分鐘',
        'time.hours': '{n} 小時',
        'time.days': '{n} 日',
        'time.months': '{n} 個月',
        'time.years': '{n} 年',
        'status.running': '生成緊',
        'status.completed': '已完成',
        'status.approval': '等緊批准',
        'status.planReview': '等緊計劃確認',
        'status.question': '等緊回答',
        'status.subagents': '{n} 個子任務運行緊',
        'schedule.active': '有進行緊嘅定時任務',
        'menu.rename': '重新命名',
        'menu.wsAlias': '設置簡稱…',
        'menu.delete': '刪除',
        'menu.revealInExplorer': '在資源管理員中開啟',
        'menu.fork': '分叉',
        'menu.archive': '封存',
        'menu.renameFolder': '重新命名分組',
        'menu.renameSgroup': '重新命名對話分組',
        'menu.moveToGroup': '移動到分組…',
        'menu.moveOutGroup': '移出分組',
        'menu.moveToPgroup': '移動到項目組…',
        'menu.moveOutPgroup': '移出項目組',
        'menu.renamePgroup': '重新命名項目組',
        'menu.deletePgroup': '刪除項目組',
        'menu.newChildPgroup': '新建子分組…',
        'menu.reparentPgroup': '移動到上層分組…',
        'pgroup.newChild.title': '新建子分組',
        'pgroup.newChild.hint': '名稱中的 / 即嵌套層級，將建在本項目組之下',
        'pgroup.reparent.title': '移動到上層分組',
        'pgroup.reparent.hint': '輸入上層項目組名稱，用 / 分隔可建多層；留空則移到頂層',
        'pgroup.reparent.self': '不能移動到項目組自己或它的子組裡',
        'pgroup.move.title': '移動到項目組',
        'pgroup.move.hint': '輸入項目組名稱，用 / 分隔可建多層；留空則移出項目組',
        'pgroup.rename.title': '重新命名項目組',
        'pgroup.delete.title': '刪除項目組',
        'pgroup.delete.empty': '確定刪除項目組「{name}」嗎？',
        'pgroup.delete.full': '確定刪除項目組「{name}」嗎？其中的 {n} 個工作區將回到未分組。',
        'menu.sessionId': '複製 Session ID',
        'menu.workspacePreset': '修改工作區預設…',
        'wsPreset.title': '修改工作區預設',
        'wsPreset.current': '目前預設',
        'wsPreset.currentUnknown': '目前預設未知',
        'presetStandardName': '標準模式',
        'presetPtcName': 'PTC 模式',
        'presetMinimalName': '極簡模式',
        'presetCordisName': '創造模式',
        'wsPreset.createHint': '該工作區暫無待命的新對話，確認後將預備一個使用所選預設的新對話作為工作區預設',
        'wsPreset.empty': '沒有可用的預設',
        'wsPreset.loadFailed': '預設清單讀取失敗',
        'wsPreset.done': '已更新工作區預設',
        'wsPreset.globalDefault': '全域預設',
        'toast.sessionIdCopied': 'Session ID 已複製',
        'toast.sessionIdCopyFailed': '複製失敗，請重試',
        'settings.title': '更好嘅工作區',
        'settings.desc': '工作區樹嘅外觀同收起偏好',
        'settings.expand': '展開',
        'settings.collapse': '收起',
        'settings.group.tree': '樹與列表',
        'settings.group.interaction': '會話互動',
        'settings.group.appearance': '外觀',
        'settings.group.sync': '跨端同步',
        'settings.compactChains': '單鏈分組摺疊顯示',
        'settings.compactChains.hint': '單層鏈會合併成一行,出現多個子級就會自動展開成樹狀;拖拽工作區期間單鏈會臨時展開返做文件夾樹,可以放入任何一級;展開狀態同自訂外觀會喺呢個瀏覽器保存。',
        'settings.statusPulse': '狀態呼吸燈',
        'settings.statusPulse.hint': '被摺疊遮住嘅狀態燈(完成綠 / 運行藍 / 待互動琥珀)會沿住層級向外冒泡:工作區同分組行會以圖示呼吸發光(顏色跟狀態,自訂過發光嘅標題一齊呼吸),對話分組行就會顯示呼吸狀態燈;預設開啟,可以喺度閂咗佢。',
        'settings.density': '行密度',
        'settings.density.compact': '緊湊',
        'settings.density.comfortable': '舒適(預設)',
        'settings.density.roomy': '寬鬆',
        'settings.density.hint': '行高跟隨官方側欄:舒適 = 官方預設行高;緊湊慳位,寬鬆有更大嘅點擊範圍。改動即時生效,儲存喺當前瀏覽器。',
        'settings.showCount': '對話數角標',
        'settings.showCount.hint': '官方側欄已移除工作區行尾嘅對話計數;開啟後喺本插件行尾恢復顯示(懸停時讓位畀操作按鈕)。預設關閉。',
        'settings.workspaceGroup': "工作區分組",
        'settings.workspaceGroup.hint': "磁碟目錄 = 只按官方資料夾(磁碟目錄)巢狀;磁碟 + 名稱 = 在磁碟層之上再按標題裏的 / 分組;僅名稱 = 只按標題裏的 / 分組,完全不理會磁碟目錄的巢狀關係。舊版本的開關狀態會自動遷移。",
        'settings.sessionLimit': "展開時顯示項目數",
        'settings.sessionLimit.all': "全部",
        'settings.sessionLimit.hint': "展開資料夾或工作區時只顯示前幾項,其餘收進「更多 {n} 項」一行,點擊展開該處全部;釘選、進行中和等待你的會話始終顯示。全部 = 不限量。",
        'settings.graft.title': "自動標題保留分組前綴",
        'settings.graft.hint': "「隨對話更新的標題」實驗功能會把會話改名成不帶「/」分組的新名字,分組會因此丟失。開啟後本外掛檢視保留原「/」前綴、只替換最後一段(如 A/xxx 自動變成 A/yyyy)。手動重新命名不受影響。預設開啟。",
        'settings.rowActions': "會話行懸停按鈕",
        'settings.rowActions.hint': "懸停會話行時在行尾顯示置頂 / 歸檔快捷按鈕,與官方行保持一致;關閉後這些動作只保留在選單裡。預設開啟。",
        'settings.autoStyle': '新增項目自動配色',
        'settings.autoStyle.hint': '開啟後,新開嘅會話會自動分到一個內置色,新工作區仲會分到一個圖示;顏色由 13 個固定槽位以「洗牌 + 近期去重」抽出,連續新增唔會撞色。每個槽位有兩隻色 —— 淺色主題用深色系、深色主題用亮色系 —— 兩隻喺各自主題嘅背景上對比度都 ≥4.5,達到 WCAG 正文級 AA;換主題會自動為同一個槽位換色,唔使重新設定。只影響開啟之後新開嘅項;你手動設定過外觀嘅行永不被覆蓋,熄咗開關亦唔會回收已分配嘅樣式。預設關閉。',
        'settings.appearance': '預設外觀',
        'settings.appearance.hint': '未單獨自訂過嘅行會用呢套外觀;字體描邊新安裝預設關閉——乾淨主題下描邊似浮凸噪點,配背景圖時先開。字體顏色留空就會跟主題。',
        'settings.appearance.reset': '還原預設外觀',
        'custom.title': '自訂外觀',
        'custom.color': '顏色',
        'custom.glow': '發光',
        'custom.preview': '即時預覽',
        'custom.preview.sample': '工作區示例',
        'custom.weight': '字體粗細',
        'custom.weight.regular': '常規',
        'custom.weight.medium': '中',
        'custom.weight.semibold': '半粗',
        'custom.weight.bold': '粗',
        'custom.shadow': '字體陰影',
        'custom.stroke': '字體描邊',
        'custom.stroke.hint': '描邊顏色預設係灰色,可以改做黑 / 白 / 任意顏色,或者揀「自動」按字體顏色取反差色(淺色字配黑邊、深色字配白邊);自動模式會跟主題明暗同背景插件嘅介面明暗。',
        'custom.strokeWidth': '描邊粗細',
        'custom.strokeColor': '描邊顏色',
        'custom.strokeColor.auto': '自動',
        'custom.pulse': '狀態呼吸色',
        'custom.pulse.auto': '跟隨狀態',
        'custom.pulse.warning': '待批准',
        'custom.pulse.ongoing': '運行中',
        'custom.pulse.done': '已完成',
        'custom.pulse.recurse': '應用到子目錄',
        'custom.pulse.hint': '被收起嘅工作區入面有帶狀態嘅對話嗰陣,容器行嘅圖示會按狀態呼吸;每個狀態可以單獨設定顏色,無設定嘅狀態跟隨官方色;剔咗「應用到子目錄」之後,分組下面嘅子分組同工作區都會沿用同一設定。',
        'custom.sort': "排序",
        'custom.sort.inherit': "跟隨上級",
        'custom.sort.manual': "手動排序",
        'custom.sort.updated': "最近更新",
        'custom.sort.recurse': '應用到子目錄',
        'custom.sort.hint': "按最後更新時間 = 該目錄下最近有對話的排在最上面;遞歸 = 子目錄 / 子分組也按同一規則排序。",
        'custom.weak': '弱',
        'custom.medium': '中',
        'custom.strong': '強',
        'custom.icon': '圖示',
        'custom.icon.solid': '實心文件夾',
        'custom.icon.outline': '空心文件夾',
        'custom.icon.none': '唔顯示',
        'custom.none': '唔顯示',
        'custom.reset': '清除自訂',
        'custom.done': '完成',
        'settings.on': '開',
        'settings.off': '關',
      'sync.desc': "外觀自訂與開關儲存在本裝置的瀏覽器裡;透過主機設定存放區與另一端互傳。平時的新修改會自動寫入主機,另一端點「取得」即可拿到;舊版本的歷史資料首次需要點一次「傳送」。",
        'sync.mode.overwrite': '覆蓋呢部裝置',
        'sync.mode.merge': '合併兩端',
        'sync.pull.desktop': '由桌面客户端獲取',
        'sync.pull.web': '由 Web 獲取',
        'sync.push': '發送呢部裝置嘅資料',
        'sync.done': '已同步',
        'sync.empty': '另一端暫時未有資料可以獲取',
        'sync.off': '呢個環境唔支援同步(需要宿主設定服務)',
        'sync.loading': '連接緊宿主設定…',
        'flow.creating': '建立緊…',
        'add.guide.title': "應用程式內新增工作區",
        'add.guide': "呢部主機冇桌面資料夾選擇器。請去「新工作階段」頁,用官方嘅「新增工作區」開應用程式內瀏覽器。",
        'heroPicker.error.title': "無法新增工作區",
        'heroPicker.retry': "重試",
        'error.title': '出咗錯',
        'cancel': '取消',
        'create': '建立',
        'confirm': '確定',
        'close': '關閉',
        'ws.rename.title': '重新命名工作區',
        'ws.rename.hint': '名稱入面嘅 / 就係層級分組,例如 web/前端',
        'ws.alias.title': '設置項目簡稱',
        'ws.alias.hint': '簡稱顯示喺名稱前面,自動加埋【】,留空就清除',
        'ws.delete.title': '刪除工作區',
        'ws.delete.body': '只會移除工作區登記,目錄同對話記錄都會保留。確定刪除「{name}」?',
        'folder.rename.title': '重新命名分組',
        'folder.rename.hint': '重新命名會同步更新組內所有工作區名稱',
        'folder.error.empty': '分組路徑唔可以係空',
        'group.move.title': '移動到分組',
        'group.pick': '選擇已有分組',
        'group.delete.title': "刪除分組",
        'group.delete.body': "「{name}」係空分組,刪咗冇得返轉頭。",
        'menu.deleteGroup': "刪除分組",
      },
      /* locale: zh-TW */
      'zh-TW': {
        'title': '工作區',
        'search.placeholder': '搜尋工作區或工作階段',
        'add': '新增工作區',
        'rail.search': '搜尋',
        'rail.add': '新增工作區',
        'action.reveal': '定位目前工作階段',
        'action.collapseAll': '收起所有分組與工作階段清單',
        'empty': '尚無工作區',
        'empty.search': '沒有相符的結果',
        'empty.noneArchived': '尚無已封存的會話',
        'empty.viewOthers': '查看其他工作階段',
        'shortcut.forkFailed': '無法分岔工作階段，請重試',
        'shortcut.noCompletedTurn': '此工作階段沒有已完成的回合',
        'workspace.defaultName': '預設工作區',
        'session.new': '新工作階段',
        'viewOptions.label': '檢視選項',
        'viewOptions.groupBy': '分組方式',
        'viewOptions.byWorkspace': '按工作區',
        'viewOptions.byWorkspaceTree': '按工作區樹',
        'viewOptions.flat': '單一列表',
        'viewOptions.orderBy': '排序方式',
        'viewOptions.manualOrder': '手動排序',
        'viewOptions.updatedOrder': '最近更新',
        'viewOptions.sessionSlash': '工作階段按「/」分組',
        'viewOptions.wsGroupBy': "工作區分組",
        'viewOptions.wsByDisk': "磁碟資料夾",
        'viewOptions.wsByDiskSlash': "磁碟 + 名稱",
        'viewOptions.wsBySlash': "僅名稱",
        'group.ungrouped': '未分組',
        'sessions.expand': '展開 {n} 個工作階段',
        'rows.more': "更多 {n} 項",
        'sessions.collapse': '收合',
        'time.now': '剛剛',
        'time.minutes': '{n} 分鐘',
        'time.hours': '{n} 小時',
        'time.days': '{n} 天',
        'time.months': '{n} 個月',
        'time.years': '{n} 年',
        'status.running': '生成中',
        'status.completed': '已完成',
        'status.approval': '等待核准',
        'status.planReview': '等待計畫確認',
        'status.question': '等待回答',
        'status.subagents': '{n} 個子任務執行中',
        'schedule.active': '有進行中的排程工作',
        'menu.rename': '重新命名',
        'menu.wsAlias': '設定簡稱…',
        'menu.delete': '刪除',
        'menu.revealInExplorer': '在檔案總管中開啟',
        'menu.fork': '分支',
        'menu.archive': '封存',
        'menu.renameFolder': '重新命名群組',
        'menu.renameSgroup': '重新命名工作階段群組',
        'menu.moveToGroup': '移動到分組…',
        'menu.moveOutGroup': '移出分組',
        'menu.moveToPgroup': '移動到項目組…',
        'menu.moveOutPgroup': '移出項目組',
        'menu.renamePgroup': '重新命名項目組',
        'menu.deletePgroup': '刪除項目組',
        'menu.newChildPgroup': '新建子分組…',
        'menu.reparentPgroup': '移動到上層分組…',
        'pgroup.newChild.title': '新建子分組',
        'pgroup.newChild.hint': '名稱中的 / 即嵌套層級，將建在本項目組之下',
        'pgroup.reparent.title': '移動到上層分組',
        'pgroup.reparent.hint': '輸入上層項目組名稱，用 / 分隔可建多層；留空則移到頂層',
        'pgroup.reparent.self': '不能移動到項目組自己或它的子組裡',
        'pgroup.move.title': '移動到項目組',
        'pgroup.move.hint': '輸入項目組名稱，用 / 分隔可建多層；留空則移出項目組',
        'pgroup.rename.title': '重新命名項目組',
        'pgroup.delete.title': '刪除項目組',
        'pgroup.delete.empty': '確定刪除項目組「{name}」嗎？',
        'pgroup.delete.full': '確定刪除項目組「{name}」嗎？其中的 {n} 個工作區將回到未分組。',
        'menu.sessionId': '複製 Session ID',
        'menu.workspacePreset': '修改工作區預設…',
        'wsPreset.title': '修改工作區預設',
        'wsPreset.current': '目前預設',
        'wsPreset.currentUnknown': '目前預設未知',
        'presetStandardName': '標準模式',
        'presetPtcName': 'PTC 模式',
        'presetMinimalName': '極簡模式',
        'presetCordisName': '創造模式',
        'wsPreset.createHint': '此工作區暫無待命的新工作階段，確認後將準備一個使用所選預設的新工作階段作為工作區預設',
        'wsPreset.empty': '沒有可用的預設',
        'wsPreset.loadFailed': '預設清單讀取失敗',
        'wsPreset.done': '已更新工作區預設',
        'wsPreset.globalDefault': '全域預設',
        'toast.sessionIdCopied': 'Session ID 已複製',
        'toast.sessionIdCopyFailed': '複製失敗，請重試',
        'settings.title': '更好的工作區',
        'settings.desc': '工作區樹的外觀與收合偏好',
        'settings.expand': '展開',
        'settings.collapse': '收合',
        'settings.group.tree': '樹與清單',
        'settings.group.interaction': '會話互動',
        'settings.group.appearance': '外觀',
        'settings.group.sync': '跨裝置同步',
        'settings.compactChains': '單鏈群組合併顯示',
        'settings.compactChains.hint': '單層鏈會合併成一行,出現多個子層級時自動展開為樹狀;拖曳工作區期間單鏈會暫時展開回資料夾樹,可放入任一層級;展開狀態與自訂外觀會保存在本瀏覽器。',
        'settings.statusPulse': '狀態呼吸燈',
        'settings.statusPulse.hint': '被收合藏起的狀態燈(完成綠 / 執行藍 / 待互動琥珀)會沿著層級向外冒出:工作區與群組列以圖示呼吸發光(顏色隨狀態,自訂過發光的標題一起呼吸),工作階段群組列則顯示呼吸狀態燈;預設開啟,可在此關閉。',
        'settings.density': '列密度',
        'settings.density.compact': '緊湊',
        'settings.density.comfortable': '舒適 (預設)',
        'settings.density.roomy': '寬鬆',
        'settings.density.hint': '列高跟隨官方側邊欄:舒適 = 官方預設列高;緊湊更省垂直空間,寬鬆有較大的點擊範圍。變更立即生效,儲存在目前瀏覽器。',
        'settings.showCount': '工作階段數標記',
        'settings.showCount.hint': '官方側邊欄已移除工作區列尾的工作階段計數;開啟後在本外掛列尾恢復顯示 (暫留時讓位給動作按鈕)。預設關閉。',
        'settings.workspaceGroup': "工作區分組",
        'settings.workspaceGroup.hint': "磁碟資料夾 = 只按官方資料夾(磁碟目錄)巢狀;磁碟 + 名稱 = 在磁碟層之上再按標題裏的 / 分組;僅名稱 = 只按標題裏的 / 分組,完全不理會磁碟目錄的巢狀關係。舊版本的開關狀態會自動遷移。",
        'settings.sessionLimit': "展開時顯示項目數",
        'settings.sessionLimit.all': "全部",
        'settings.sessionLimit.hint': "展開資料夾或工作區時只顯示前幾項,其餘收進「更多 {n} 項」一行,點擊展開該處全部;釘選、進行中和等待你的對話始終顯示。全部 = 不限量。",
        'settings.graft.title': "自動標題保留分組前綴",
        'settings.graft.hint': "「隨對話更新的標題」實驗功能會把會話改名成不帶「/」分組的新名字,分組會因此丟失。開啟後本插件檢視保留原「/」前綴、只替換最後一段(如 A/xxx 自動變成 A/yyyy)。手動重新命名不受影響。預設開啟。",
        'settings.rowActions': "會話列懸停按鈕",
        'settings.rowActions.hint': "懸停會話列時在列尾顯示釘選 / 封存快捷按鈕,與官方列保持一致;關閉後這些動作只保留在選單裡。預設開啟。",
        'settings.autoStyle': '新增項目自動配色與圖示',
        'settings.autoStyle.hint': '開啟後,新建立的工作階段會自動分到一個內建色,新工作區還會分到一個圖示;顏色從 13 個固定槽位以「洗牌 + 近期去重」抽出,連續新增不會撞色。每個槽位各有兩色 —— 淺色主題用深色系、深色主題用亮色系 —— 兩色在各自主題背景下對比度都 ≥4.5,達到 WCAG 正文級 AA;切換主題時同一個槽位會自動換色,不需重新設定。只影響開啟之後新建的項目;你手動設定過外觀的列永遠不會被覆蓋,關閉開關也不會回收已分配的樣式。預設關閉。',
        'settings.appearance': '預設外觀',
        'settings.appearance.hint': '未個別自訂過的列會使用這套外觀;字型外框新安裝預設關閉——乾淨佈景主題下外框像浮凸雜訊,需要背景圖片時再開啟。字型顏色留空即跟隨佈景主題。',
        'settings.appearance.reset': '還原預設外觀',
        'custom.title': '自訂外觀',
        'custom.color': '顏色',
        'custom.glow': '發光',
        'custom.preview': '即時預覽',
        'custom.preview.sample': '工作區範例',
        'custom.weight': '字型粗細',
        'custom.weight.regular': '標準',
        'custom.weight.medium': '中',
        'custom.weight.semibold': '半粗',
        'custom.weight.bold': '粗',
        'custom.shadow': '字型陰影',
        'custom.stroke': '字型外框',
        'custom.stroke.hint': '外框顏色預設為灰色,可改成黑 / 白 / 任意顏色,或選「自動」依字型顏色取對比色(淺色字配黑邊、深色字配白邊);自動模式會跟隨佈景主題明暗與背景插件的介面明暗。',
        'custom.strokeWidth': '外框粗細',
        'custom.strokeColor': '外框顏色',
        'custom.strokeColor.auto': '自動',
        'custom.pulse': '狀態呼吸色',
        'custom.pulse.auto': '跟隨狀態',
        'custom.pulse.warning': '待核准',
        'custom.pulse.ongoing': '執行中',
        'custom.pulse.done': '已完成',
        'custom.pulse.recurse': '套用到子目錄',
        'custom.pulse.hint': '被收合的工作區裡有帶狀態的工作階段時,容器列的圖示會按狀態呼吸;每個狀態可個別設定顏色,未設定的狀態跟隨官方色;勾選「套用到子目錄」後,群組下面的子群組與工作區都會沿用同一設定。',
        'custom.sort': "排序",
        'custom.sort.inherit': "跟隨上層",
        'custom.sort.manual': "手動排序",
        'custom.sort.updated': "最近更新",
        'custom.sort.recurse': '套用到子目錄',
        'custom.sort.hint': "按最後更新時間 = 該目錄下最近有對話的排在最上面;遞迴 = 子目錄 / 子分組也按同一規則排序。",
        'custom.weak': '弱',
        'custom.medium': '中',
        'custom.strong': '強',
        'custom.icon': '圖示',
        'custom.icon.solid': '實心資料夾',
        'custom.icon.outline': '空心資料夾',
        'custom.icon.none': '不顯示',
        'custom.none': '不顯示',
        'custom.reset': '清除自訂',
        'custom.done': '完成',
        'settings.on': '開',
        'settings.off': '關',
      'sync.desc': "外觀自訂與開關儲存在本裝置的瀏覽器裡;透過主機設定存放區與另一端互傳。平時的新修改會自動寫入主機,另一端點「取得」即可拿到;舊版本的歷史資料首次需要點一次「傳送」。",
        'sync.mode.overwrite': '覆寫本裝置',
        'sync.mode.merge': '合併兩端',
        'sync.pull.desktop': '從桌面用戶端取得',
        'sync.pull.web': '從 Web 取得',
        'sync.push': '傳送本裝置資料',
        'sync.done': '已同步',
        'sync.empty': '另一端尚無資料可取得',
        'sync.off': '目前環境不支援同步(需要宿主設定服務)',
        'sync.loading': '正在連線宿主設定…',
        'flow.creating': '正在建立…',
        'add.guide.title': "應用程式內新增工作區",
        'add.guide': "此主機沒有桌面資料夾選擇器。請至「新工作階段」頁,用官方的「新增工作區」開啟應用程式內瀏覽器。",
        'heroPicker.error.title': "無法新增工作區",
        'heroPicker.retry': "重試",
        'error.title': '發生錯誤',
        'cancel': '取消',
        'create': '建立',
        'confirm': '確定',
        'close': '關閉',
        'ws.rename.title': '重新命名工作區',
        'ws.rename.hint': '名稱中的 / 即層級群組,例如 web/前端',
        'ws.alias.title': '設定項目簡稱',
        'ws.alias.hint': '簡稱顯示在名稱前面並自動加上【】,留空即清除',
        'ws.delete.title': '刪除工作區',
        'ws.delete.body': '僅移除工作區登錄,目錄與工作階段記錄都會保留。確定刪除「{name}」?',
        'folder.rename.title': '重新命名群組',
        'folder.rename.hint': '重新命名會同步更新群組內所有工作區名稱',
        'folder.error.empty': '群組路徑不能為空',
        'group.move.title': '移動到分組',
        'group.pick': '選擇現有群組',
        'group.delete.title': "刪除分組",
        'group.delete.body': "「{name}」是空分組,刪除後無法復原。",
        'menu.deleteGroup': "刪除分組",
      },
    }

    /* ============================= helpers ============================ */

    const cls = (...xs) => xs.filter(Boolean).join(' ')
    const messageOf = (reason) => (reason instanceof Error ? reason.message : String(reason))

    const basename = (p) => {
      if (!p) return ''
      const s = String(p).replace(/[\\/]+$/, '')
      const i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'))
      return i === -1 ? s : s.slice(i + 1)
    }
    /**
     * Plain-text splitting with the URL tail kept opaque: a bare "/" split
     * shreds URLs ("https:" → empty → host → path...), so from the first
     * "://" onward the tail is ONE leaf; text before the marker splits
     * normally at the last "/" before it. This is the FALLBACK guard —
     * freshly generated titles get their whole "/"-bearing title wrapped in
     * quotes by the quote-on-land effect (see BetterBrowser), which is the
     * primary mechanism.
     */
    const splitPlainSegs = (text) => {
      const s = String(text || '')
      // v0.37.3: PATH-SHAPED text is opaque. Auto-generated session titles
      // echo the file path the turn touched, and splitting one shreds it into
      // a folder per directory level ("…/bidjingjia/pages/cqjyjingjia" became
      // three nested session groups — user report: "对话会突然多几层目录结构").
      // Same class as the URL tail right below: a machine-shaped string is not
      // a user-authored "group/name" title. Detection deliberately stays
      // narrow — a Windows drive prefix anywhere (covers "@C:/…" references),
      // a UNC prefix, or mixed separators — so plain "前端/后端" still splits.
      if (/[A-Za-z]:[\\/]/.test(s) || s.startsWith('\\\\') || (s.includes('\\') && s.includes('/'))) {
        const whole = s.trim()
        return whole === '' ? [] : [whole]
      }
      const schemeAt = s.indexOf('://')
      if (schemeAt === -1) return s.split('/').map(x => x.trim()).filter(Boolean)
      const cut = s.lastIndexOf('/', schemeAt)
      const segs = (cut === -1 ? '' : s.slice(0, cut)).split('/').map(x => x.trim()).filter(Boolean)
      const tail = s.slice(cut + 1).trim()
      if (tail !== '') segs.push(tail)
      return segs
    }

    /**
     * Title → hierarchy segments, QUOTE-AWARE: a PAIRED “…” (or "…") span is
     * verbatim — slashes inside quotes never split, the quotes stay part of
     * the leaf. Text outside paired spans splits through splitPlainSegs
     * (URL-tail opaque). A LONE quote character — an opener with no matching
     * closer, or a closer without an opener — is an ORDINARY character and
     * splits normally around it (0.9.1 swallowed the tail after an
     * unterminated opener; the user wants lone quotes as plain text).
     * Grouping is a pure projection, so previously shredded titles re-flow
     * on reload.
     */
    const splitTitleSegs = (title) => {
      const s = String(title || '')
      if (!/["“]/.test(s)) return splitPlainSegs(s)
      const out = []
      let plain = ''
      let i = 0
      while (i < s.length) {
        const ch = s[i]
        if (ch === '"' || ch === '“') {
          const close = ch === '“' ? '”' : '"'
          const j = s.indexOf(close, i + 1)
          if (j === -1) { // lone opener: ordinary character, keep scanning
            plain += ch
            i += 1
            continue
          }
          for (const seg of splitPlainSegs(plain)) out.push(seg)
          plain = ''
          const end = j + 1
          const quoted = s.slice(i, end).trim()
          if (quoted !== '') out.push(quoted)
          i = end
          continue
        }
        plain += ch
        i += 1
      }
      for (const seg of splitPlainSegs(plain)) out.push(seg)
      return out
    }
    const normPath = (p) => splitTitleSegs(p).join('/')

    /**
     * Glyphs a host may have RETIRED, mapped to the surviving equivalents in
     * preference order. dsh 0.1.6-alpha.1 replaced IconSendOutline16 with
     * IconPaperPlaneOutline14 and deleted the old export, so a saved custom
     * icon naming it must land on something real rather than an empty cell.
     */
    const ICON_ALIASES = { IconSendOutline16: ['IconSendOutline14'] }

    /**
     * Resolve one configured icon value to a glyph the LOADED primitives
     * actually export (pure). Retired names follow their alias chain, unknown
     * names degrade to '' — so both the picker grid and a choice persisted
     * before an upgrade survive a host that renamed its icon set.
     */
    const resolveIconName = (name) => {
      if (typeof name !== 'string' || name === '') return ''
      if (ui[name]) return name
      const aliases = ICON_ALIASES[name]
      if (aliases) for (const alias of aliases) if (ui[alias]) return alias
      // Icon-set generation fallback (dsh 0.1.7): the primitives renamed the
      // whole product set from pixel-size suffixes (…16/…14/…20) to stroke
      // weights (…Regular/…Medium). Strip the trailing size and try the new
      // spellings so pre-0.1.7 names keep rendering on current hosts — the
      // header/menus call icon() with historical names directly.
      const base = typeof name === 'string' ? name.replace(/\d+$/, '') : ''
      if (base !== '' && base !== name) {
        if (ui[base + 'Regular']) return base + 'Regular'
        if (ui[base + 'Medium']) return base + 'Medium'
      }
      return ''
    }

    /** Render a primitives icon by name; unknown names degrade to null, never crash. */
    const icon = (name, size) => {
      const C = ui[resolveIconName(name)]
      return C ? E(C, { size: size || 16 }) : null
    }

    const FALLBACK_UNITS = { minutes: 'm', hours: 'h', days: 'd', months: 'mo', years: 'y' }
    const timeLabel = (updatedAt, now, t) => {
      if (typeof ui.relativeTime !== 'function') return ''
      const r = ui.relativeTime(updatedAt, now)
      if (!r) return ''
      if (r.unit === 'now') return t('time.now')
      const key = 'time.' + r.unit
      const out = t(key, { n: r.n })
      if (typeof out === 'string' && out !== '' && out !== key) return out
      return String(r.n) + (FALLBACK_UNITS[r.unit] || '')
    }

    // Port of ui-workspace rows/AnimatedRows.tsx — the package entry exports
    // only apply/inject, so the component cannot be required (same discipline
    // as the row-style port). FLIP glide + entry/exit fades for keyed rows:
    // armed by the first pointer/key input, skipped when membership, order,
    // readiness or the reset key did not change. Deltas from upstream: the
    // plugin tree rolls its own indent var (--bw-indent, not
    // --dsh-workspace-indent), the exit overlay is viewport-FIXED because no
    // positioned ancestor is guaranteed here (clone math subtracts the
    // overlay rect either way), and the list div takes an attrs passthrough
    // (data-bw-density / data-bw-count) plus innerRef (autoStyle samples it).
    const ROW_FADE_MS = 100
    const ROW_GLIDE_MS = 200
    const sameRowKeys = (previous, next) => previous.length === next.length
      && previous.every((key, index) => key === next[index])
    const intersectsViewport = (rect, viewport) => rect.bottom > viewport.top && rect.top < viewport.bottom
      && rect.right > viewport.left && rect.left < viewport.right
    class AnimatedRows extends React.Component {
      constructor(props) {
        super(props)
        this.armed = false
        this.list = { current: null }
        this.overlay = React.createRef()
        this.movements = new Map()
        this.exits = new Map()
      }
      getSnapshotBeforeUpdate(previous) {
        const list = this.list.current
        if (!this.armed || sameRowKeys(previous.rowKeys, this.props.rowKeys) || previous.resetKey !== this.props.resetKey
          || !previous.ready || !this.props.ready || list === null
          || typeof list.animate !== 'function'
          || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
        const viewport = list.getBoundingClientRect()
        const positions = this.readPositions()
        const nextKeys = new Set(this.props.rowKeys)
        const removed = new Map()
        for (const [key, row] of positions) {
          if (nextKeys.has(key) || !intersectsViewport(row.rect, viewport)) continue
          const clone = row.element.cloneNode(true)
          clone.removeAttribute('data-row-key')
          clone.inert = true
          clone.style.setProperty('--bw-indent', getComputedStyle(row.element).getPropertyValue('--bw-indent'))
          removed.set(key, Object.assign({}, row, { element: clone }))
        }
        return { positions, removed }
      }
      componentDidUpdate(previous, _state, snapshot) {
        if (snapshot === null) {
          if (!sameRowKeys(previous.rowKeys, this.props.rowKeys) || previous.resetKey !== this.props.resetKey
            || previous.ready !== this.props.ready) this.clear()
          return
        }
        this.cancelMovements()
        const list = this.list.current
        const overlay = this.overlay.current
        const viewport = list.getBoundingClientRect()
        const origin = overlay.getBoundingClientRect()
        const positions = this.readPositions()
        for (const [key, row] of positions) {
          this.removeExit(key)
          const previousRow = snapshot.positions.get(key)
          if (!intersectsViewport(row.rect, viewport)
            && (previousRow === undefined || !intersectsViewport(previousRow.rect, viewport))) continue
          if (previousRow === undefined) {
            this.move(row.element, [{ opacity: 0 }, { opacity: 1 }], ROW_FADE_MS)
            continue
          }
          const dx = previousRow.rect.left - row.rect.left
          const dy = previousRow.rect.top - row.rect.top
          if (dx === 0 && dy === 0 && previousRow.opacity === 1) continue
          this.move(row.element, [
            { transform: 'translate(' + String(dx) + 'px, ' + String(dy) + 'px)', opacity: previousRow.opacity },
            { transform: 'translate(0, 0)', opacity: 1 },
          ], ROW_GLIDE_MS)
        }
        for (const [key, row] of snapshot.removed) {
          const { element } = row
          this.removeExit(key)
          Object.assign(element.style, {
            position: 'absolute', margin: '0', transform: 'none', boxSizing: 'border-box',
            left: String(row.rect.left - origin.left) + 'px',
            top: String(row.rect.top - origin.top) + 'px',
            width: String(row.rect.width) + 'px', height: String(row.rect.height) + 'px',
          })
          overlay.append(element)
          const animation = element.animate([{ opacity: row.opacity }, { opacity: 0 }], {
            duration: ROW_FADE_MS, easing: 'ease-out', fill: 'forwards',
          })
          this.exits.set(key, { element, animation })
          animation.onfinish = () => { this.removeExit(key) }
        }
      }
      componentWillUnmount() { this.clear() }
      readPositions() {
        const list = this.list.current
        const rows = list.querySelectorAll('[data-row-key]')
        return new Map(Array.from(rows, (element) => [element.dataset.rowKey, {
          element,
          rect: element.getBoundingClientRect(),
          opacity: this.movements.has(element) ? Number(getComputedStyle(element).opacity) : 1,
        }]))
      }
      move(element, keyframes, duration) {
        const animation = element.animate(keyframes, { duration, easing: 'ease-out' })
        this.movements.set(element, animation)
        animation.onfinish = () => { this.movements.delete(element); animation.cancel() }
      }
      cancelMovements() {
        for (const animation of this.movements.values()) {
          animation.onfinish = null
          animation.cancel()
        }
        this.movements.clear()
      }
      removeExit(key) {
        const exit = this.exits.get(key)
        if (exit === undefined) return
        exit.animation.onfinish = null
        exit.animation.cancel()
        exit.element.remove()
        this.exits.delete(key)
      }
      clear() {
        this.cancelMovements()
        for (const key of Array.from(this.exits.keys())) this.removeExit(key)
      }
      render() {
        const attrs = this.props.attrs || {}
        return [
          E('div', Object.assign({
            key: 'list',
            ref: (el) => { this.list.current = el; if (this.props.innerRef) this.props.innerRef.current = el },
            className: this.props.className,
            role: 'tree',
            'aria-label': this.props.label,
            onPointerDownCapture: () => { this.armed = true },
            onKeyDownCapture: () => { this.armed = true },
          }, attrs), this.props.children),
          E('div', { key: 'exits', ref: this.overlay, className: 'bw-rows-exits', 'aria-hidden': 'true' }),
        ]
      }
    }

    const pendingKindOf = (pending, id) => {
      if (!pending) return undefined
      const p = typeof pending.get === 'function' ? pending.get(id) : pending[id]
      if (!p) return undefined
      return p.kind || p.status || p.type || 'pending'
    }

    // Official visiblePendingKind (dsh 0.1.7 tree.ts): only the three
    // navigation kinds light the warning lamp; anything else a domain
    // publishes stays off the sidebar.
    const visiblePendingKind = (kind) => (kind === 'approval' || kind === 'plan-review' || kind === 'question' ? kind : undefined)

    // In-place flavor for arrays built by the caller (same bucket order).
    const pinnedPartitionInPlace = (rows) => {
      const arranged = pinnedPartition(rows)
      if (arranged !== rows) rows.splice(0, rows.length, ...arranged)
      return rows
    }

    // Official pinned-block partition (sectionMembers): placeholders first,
    // then the non-archived pinned rows, then everything else — preserving
    // each caller-side order inside every bucket.
    const pinnedPartition = (rows) => {
      if (!rows || rows.length === 0) return rows
      const blanks = []
      const pins = []
      const rest = []
      for (const row of rows) {
        if (row.pinned) pins.push(row)
        else if (row.blank) blanks.push(row)
        else rest.push(row)
      }
      if (pins.length === 0) return rows
      return [...blanks, ...pins, ...rest]
    }

    const sessionTitleOf = (summary, t, rememberedTitle) => {
      if (!summary) return ''
      if (summary.blank) return t('session.new')
      if (summary.title) return String(summary.title)
      // Cold-restart window: when the wire omits title, displayTitle is the
      // host's basename fallback (dsh list only serves the projection cache,
      // and fork-born/never-checkpointed sessions always miss it — the durable
      // title stays in the session log, unread for a list row). A title
      // remembered from an earlier snapshot restores the "/" grouping until
      // the session opens and the wire catches up.
      if (typeof rememberedTitle === 'string' && rememberedTitle !== '') return rememberedTitle
      return String(summary.displayTitle || summary.title || '')
    }

    /**
     * Official visibility rule (dsh 0.1.7 tree.ts sessionVisible): subagent
     * children live in their parent's catalog, a blank row is the provisional
     * New Session of the current selection, and archived rows follow the
     * archived filter — 'default' hides them, 'show' mixes them into their
     * kept slots, 'only' restricts the view to them. Pre-filter hosts only
     * ever pass 'default' (the historical hide-archived behavior).
     */
    const sessionVisible = (summary, current, archivedSet, archivedFilter) => {
      if (!summary || summary.origin === 'subagent') return false
      if (summary.blank && summary.id !== current) return false
      const archived = archivedSet && archivedSet.has(summary.id)
      if (archivedFilter === 'show') return true
      if (archivedFilter === 'only') return !!archived
      return !archived
    }

    /**
     * The "open" session, across BOTH host generations.
     *
     * dsh 0.1.6-alpha.2 dropped SessionListState.current: the open session is
     * now the one retained under the mainView source — navigation belongs to
     * the view owner (official ui-workspace tree.ts mainSessionId).
     *
     * dsh 0.1.5-rc.x never carried `retainedBy` at all (it was introduced by
     * the same 2026-09-17 generation refactor that added it), so the retention
     * loop matches nothing there and reading retention alone yields a permanent
     * undefined: no current highlight, and every blank row (a brand-new session
     * before its first message) filtered out by sessionVisible. Both contracts
     * must stay wired — same shape as the renameSession probe below.
     */
    const mainSessionIdOf = (list) => {
      if (!list || !list.byId) return undefined
      for (const session of Object.values(list.byId)) {
        if (session && session.retainedBy && (session.retainedBy.mainView || 0) > 0) return session.id
      }
      return typeof list.current === 'string' && list.current !== '' ? list.current : undefined
    }

    /**
     * Active-schedule marker, mirroring the official tree's
     * hasActiveSchedule(): the list projection carries one entry per active
     * Schedule record, and a non-empty projection is the badge's only gate.
     * Defensive shapes (missing/mis-typed projection) degrade to false.
     */
    const hasActiveScheduleOf = (summary) => !!(summary
      && summary.projectionValues
      && Array.isArray(summary.projectionValues.schedule)
      && summary.projectionValues.schedule.length > 0)

    /**
     * First-use Workspace naming, official semantics (dsh 0.1.7-rc.2:
     * api workspace-controller default-workspace.ts). The registry derives the
     * automatic first-use title from the on-disk directory name
     * ('default-workspace', language-neutral so one installation keeps one path
     * across language switches), and every shipped browser surface labels
     * exactly that title with the LOCALIZED default name — the stored title
     * itself never changes. rc.2 dropped the old `defaultWorkspace.title`
     * dictionary path and resolves the label at the display site instead;
     * mirrored here so the tree, the hero picker and the rename prefill agree
     * with the shipped browser. The copy comes from this plugin's dictionaries,
     * which cover the 19 languages the official common dictionary leaves on its
     * English fallback. A host without the key (pre-rc.2) simply keeps the
     * stored title — the substitution is a display layer, never a write.
     */
    const DEFAULT_WORKSPACE_TITLE = 'default-workspace'
    const withDisplayTitles = (items, localizedDefault) => {
      const list = items || []
      if (!localizedDefault) return list
      let replaced = false
      const out = list.map((workspace) => {
        if (!workspace || workspace.title !== DEFAULT_WORKSPACE_TITLE) return workspace
        replaced = true
        return Object.assign({}, workspace, { title: String(localizedDefault) })
      })
      return replaced ? out : list
    }

    /**
     * The SHIPPED sidebar's own business face, read off the slot ledger (dsh
     * 0.1.7-rc.2). The shipped shortcut layer routes session search and
     * add-workspace into a private request store whose ONLY consumer is the
     * shipped browser's own effect; a seat shadowed at priority -1 never mounts
     * that consumer, so this plugin consumes the same channel instead of
     * leaving Cmd/Ctrl+K and Cmd/Ctrl+O consumed-but-dead. Same ledger-read
     * technique as the hero picker's directory-flow occupant. Every read is
     * best-effort and version-gated by the face's own shape: an older host has
     * no requestSearch at all (no channel, no consumption), and a host that
     * hides the ledger costs the channel only.
     */
    const shippedBrowserFaceOf = (slots, ownComponent) => {
      try {
        const entries = slots.entries('sidebar.workspaces')
        for (const entry of entries || []) {
          if (!entry || entry.component === ownComponent) continue
          if (typeof entry.inject !== 'function') continue
          const face = entry.inject()
          if (face && typeof face === 'object' && typeof face.requestSearch === 'function') return face
        }
      } catch (error) {
        return null
      }
      return null
    }

    /**
     * The shipped schedule mark's seat occupant (dsh 0.1.7-rc.2:
     * `sidebar.session.row.leading`, registered by
     * @deepseek-ai/dsh-client-ui-schedule). rc.2 removed the list projection
     * this plugin used to mirror the mark from and moved the mark into a seat
     * DECLARED BY THE SHIPPED BROWSER — a shadowing entry cannot render another
     * entry's child seat, so the occupant is read off the ledger and rendered
     * inside our own row, exactly like the hero picker's directory-flow
     * occupant. No occupant (the Schedule overlay is off, or an older host has
     * no such seat) means no mark, which is the shipped default anyway.
     */
    const scheduleSeatOf = (slots) => {
      try {
        const entries = slots.entries('sidebar.session.row.leading')
        const entry = entries && entries.length > 0 ? entries[0] : null
        if (!entry || !entry.component || typeof entry.inject !== 'function') return null
        return {
          component: entry.component,
          face: entry.inject(),
          locale: typeof entry.locale === 'string' ? entry.locale : null,
        }
      } catch (error) {
        return null
      }
    }

    /**
     * Bind one ledger occupant's `hooks` compartment into the `use<Name>`
     * selector-hook props the slot renderer would synthesize (ui-slots
     * PropsHooks): the occupant was written against that contract, so it is
     * reproduced here — subscribe/getSnapshot captured once per source, the
     * selected value cached across renders with the optional equality — the
     * semantics of the shipped bindSnapshotSelector, whose
     * use-sync-external-store shim is not on the client baseline whitelist.
     */
    const EMPTY_SELECTION = { empty: true }
    const NOOP_SUBSCRIBE = () => () => {}
    const NOOP_SNAPSHOT = () => null
    /**
     * Subscribe one bare observable source (HostObservable: getSnapshot +
     * subscribe) without a selector. The capture is memoized so a component
     * never resubscribes across renders, and a missing source degrades to a
     * constant null instead of a conditional hook.
     */
    const useObservableSnapshot = (observable) => {
      const subscribe = React.useMemo(
        () => (observable && typeof observable.subscribe === 'function' ? (notify) => observable.subscribe(notify) : NOOP_SUBSCRIBE),
        [observable],
      )
      const getSnapshot = React.useMemo(
        () => (observable && typeof observable.getSnapshot === 'function' ? () => observable.getSnapshot() : NOOP_SNAPSHOT),
        [observable],
      )
      return React.useSyncExternalStore(subscribe, getSnapshot)
    }

    const bindSelectorHook = (observable) => {
      const subscribe = (notify) => observable.subscribe(notify)
      const getSnapshot = () => observable.getSnapshot()
      return function useSelector(selector, isEqual) {
        const selectorRef = React.useRef(selector)
        selectorRef.current = selector
        const isEqualRef = React.useRef(isEqual)
        isEqualRef.current = isEqual
        const cached = React.useRef(EMPTY_SELECTION)
        const getSelection = React.useCallback(() => {
          const next = selectorRef.current(getSnapshot())
          const previous = cached.current
          if (previous !== EMPTY_SELECTION && typeof isEqualRef.current === 'function' && isEqualRef.current(previous, next)) {
            return previous
          }
          cached.current = next
          return next
        }, [])
        return React.useSyncExternalStore(subscribe, getSelection)
      }
    }

    /** Split an inject face into plain props + `use<Name>` selector hooks. */
    const bindOccupantFace = (face) => {
      const props = {}
      if (!face || typeof face !== 'object') return props
      for (const key of Object.keys(face)) {
        if (key === 'hooks' || key === 'keyedHooks') continue
        props[key] = face[key]
      }
      const hooks = face.hooks
      if (hooks && typeof hooks === 'object') {
        for (const key of Object.keys(hooks)) {
          const observable = hooks[key]
          if (!observable || typeof observable.subscribe !== 'function' || typeof observable.getSnapshot !== 'function') continue
          props['use' + key.charAt(0).toUpperCase() + key.slice(1)] = bindSelectorHook(observable)
        }
      }
      return props
    }

    /**
     * Render one occupant the SHIPPED browser seats (module level on purpose:
     * React discipline — the occupant mounts once per row and keeps its own
     * state across our re-renders).
     */
    function ShippedSeatOccupant({ seat, ownerProps, t, useMenuOpenState }) {
      const bound = React.useMemo(() => bindOccupantFace(seat.face), [seat])
      return E(seat.component, Object.assign({}, ownerProps, bound, t ? { t } : null,
        // The menu.item slot's hookContext factory (ui-slots) hands its
        // occupants the menu open-state pair through a useMenuOpenState
        // hook; the slot renderer would inject it, our in-row menu
        // reproduces the same shape here.
        typeof useMenuOpenState === 'function' ? { useMenuOpenState } : null))
    }

    /**
     * Running subagent descendants per session (light lineage walk over
     * parent links) — a parent row keeps its "ongoing" ring while a spawned
     * subagent is still working. The client SessionSummary exposes the
     * parent as parentId (the session controller maps parentSessionId to
     * parentId on the wire); the old parentSessionId spelling is kept as a
     * fallback for profiles serving the pre-rename shape.
     * v0.37.2: ONLY origin === 'subagent' rows may join the lineage —
     * forked sessions also carry parentId (the fork source), and without
     * the origin gate a running fork lit its entire ancestor chain with the
     * "ongoing" spinner (user report: fork one session, message one fork,
     * the source AND the sibling fork both showed the loading ring).
     */
    const subagentRunningCounts = (byId) => {
      const children = new Map()
      for (const id of Object.keys(byId || {})) {
        const summary = byId[id]
        if (!summary || summary.origin !== 'subagent') continue
        const parentId = summary.parentId || summary.parentSessionId
        if (!parentId) continue
        let list = children.get(parentId)
        if (!list) { list = []; children.set(parentId, list) }
        list.push(summary)
      }
      const countFor = (rootId) => {
        let count = 0
        const queue = (children.get(rootId) || []).slice()
        const seen = new Set([rootId])
        while (queue.length > 0) {
          const summary = queue.shift()
          if (!summary || seen.has(summary.id)) continue
          seen.add(summary.id)
          if (summary.running) count += 1
          const kids = children.get(summary.id)
          if (kids) for (const kid of kids) queue.push(kid)
        }
        return count
      }
      const counts = new Map()
      for (const id of Object.keys(byId || {})) counts.set(id, countFor(id))
      return counts
    }

    /**
     * Session nesting inside one workspace: same "/" convention as workspace
     * titles. Groups are virtual (projection of names). Rows keep the Host
     * workspace.sessionIds (manual) order — drag-to-reorder must be visible.
     */
    function buildSessionTree(rows, groupBySlash, explicitSess, groupScope) {
      const root = { path: '', name: '', groups: [], sessions: [] }
      const byPath = new Map([['', root]])
      // Slash grouping OFF (v0.13 view option): every row lands at the
      // root level and keeps its FULL title as the leaf — no levels.
      if (groupBySlash === false) {
        for (const row of rows || []) root.sessions.push({ ...row, leaf: row.title })
        return root
      }
      // SEGMENT-driven: paths arrive as already-split segment arrays (URL-aware
      // splitTitleSegs can yield segments containing "//", e.g. the
      // "scheme://host" authority segment) and are joined into the path KEY
      // verbatim — never re-split on "/", which would shred an authority
      // segment into "https:" + "" + host.
      const ensure = (segs) => {
        let node = root
        let key = ''
        for (const seg of segs) {
          key = key === '' ? seg : key + '/' + seg
          let next = byPath.get(key)
          if (!next) {
            next = { path: key, name: seg, groups: [], sessions: [] }
            byPath.set(key, next)
            node.groups.push(next)
          }
          node = next
        }
        return node
      }
      for (const segs of explicitSegsOf(explicitSess, groupScope)) ensure(segs)
      for (const row of rows || []) {
        const segs = splitTitleSegs(row.title)
        const folderPath = segs.slice(0, -1).join('/')
        const leaf = segs.length > 0 ? segs[segs.length - 1] : row.title
        ensure(segs.slice(0, -1)).sessions.push({ ...row, leaf })
      }
      const sortRec = (node) => {
        node.groups.sort((a, b) => a.name.localeCompare(b.name, 'zh'))
        for (const group of node.groups) sortRec(group)
      }
      sortRec(root)
      return root
    }

    /**
     * Move one id inside a flat list: before `anchor`, or to the end when the
     * anchor is missing (pure). Mirrors the host action's insertSessionBefore
     * semantics, so the browser-local fallback orders rows exactly the way the
     * host would have.
     */
    function reorderIds(ids, id, anchor) {
      const next = (ids || []).filter((x) => x !== id)
      const at = anchor === undefined ? -1 : next.indexOf(anchor)
      if (at === -1) next.push(id)
      else next.splice(at, 0, id)
      return next
    }

    const countSessionTree = (node) => node.sessions.length + node.groups.reduce((sum, group) => sum + countSessionTree(group), 0)

    const collectSessionRows = (node) => {
      const out = node.sessions.slice()
      for (const group of node.groups) out.push(...collectSessionRows(group))
      return out
    }

    const findSessionGroup = (node, path) => {
      if (node.path === path) return node
      for (const group of node.groups) {
        const hit = findSessionGroup(group, path)
        if (hit) return hit
      }
      return null
    }

    /**
     * Build the hierarchy tree. Two orthogonal layers, the way the official
     * 0.1.6-alpha.2 browser composes them:
     * - the DISK layer nests a workspace under its nearest registered
     *   ancestor directory (owningParentFolder semantics — workspace rows
     *   nest, no virtual nodes for paths nobody registered; a filesystem
     *   fact this UI never changes);
     * - the NAME layer groups one level's workspaces by the "/" segments
     *   of their titles (virtual folders, this plugin's founding feature;
     *   pure projection, re-flows on rename).
     * Returns the root level { path, name, folders, workspaces }; every
     * workspace entry carries .sub — the child LEVEL nested under that
     * workspace's directory (null when it has no nested workspaces).
     * Folder identity keys (idPath) are prefixed with the owning workspace
     * id inside sub-levels so expansion/styling state never collides when
     * two disk levels happen to hold same-named name groups.
     */
    const DISK_SEP = String.fromCharCode(92) // windows backslash
    /** Normalize a disk path for prefix comparison: separators to "/", trailing separators stripped. */
    const normDiskPath = (p) => {
      const s = String(p || '')
      const windows = (s.length > 2 && s.charCodeAt(1) === 58 && (s.charAt(2) === '/' || s.charAt(2) === DISK_SEP))
        || (s.charAt(0) === DISK_SEP && s.charAt(1) === DISK_SEP)
      const t = windows ? s.split(DISK_SEP).join('/') : s
      let end = t.length
      while (end > 0 && t.charAt(end - 1) === '/') end -= 1
      return t.slice(0, end)
    }
    /** Nearest registered ancestor workspace id per workspace (undefined at top level). */
    const diskParentMapOf = (items) => {
      const list = items || []
      const idByPath = new Map()
      for (const w of list) idByPath.set(normDiskPath(w.path), w.workspaceId)
      const map = new Map()
      for (const w of list) {
        const child = normDiskPath(w.path)
        let ownerPath
        let length = -1
        for (const root of idByPath.keys()) {
          if (root.length > length && child !== root && child.startsWith(root + '/')) {
            ownerPath = root
            length = root.length
          }
        }
        map.set(w.workspaceId, ownerPath !== undefined ? idByPath.get(ownerPath) : undefined)
      }
      return map
    }
    /**
     * The row entry the official 'workspace' grouping mode renders.
     *
     * A raw WorkspaceView carries no `leaf`, and WorkspaceRow renders exactly
     * that field as its label (the tree path fills it while building) — so
     * handing the raw item to renderWorkspaceEntry, as v0.13 did, drew every
     * row with its icon and sessions but NO NAME AT ALL. Reported 2026-09-19.
     *
     * The label is the FULL title: this mode renders no name groups, so a "/"
     * has nothing to group into and must stay in the text.
     */
    const flatWorkspaceEntry = (workspace) => ({
      ...workspace,
      leaf: String(workspace.title || '') || basename(workspace.path) || String(workspace.workspaceId || ''),
      folderPath: '',
    })

    /**
     * Declared-but-empty groups, resolved per level. `explicit` is the store's
     * `folders.ws` bag (level idPrefix → path list); the empty path splits into
     * segments the same way a title prefix does, so a declared "a/b" produces
     * the same two-level chain a member would.
     */
    const EMPTY_FOLDERS = Object.freeze({})
    /** True when this scope declares at least one group (empty groups included). */
    const hasDeclared = (explicit, scope) => {
      const raw = explicit && typeof explicit === 'object' ? explicit[String(scope)] : undefined
      return Array.isArray(raw) && raw.length > 0
    }

    /**
     * Display name of a tree folder node. compressTree materializes a
     * single-child chain as a `kind:'ws'` row, and THAT shape carries `segs`
     * but no `name` — reading .name alone rendered a blank row (a lone
     * "E" above its only member F came out empty).
     */
    const folderLabelOf = (node) => String(node.name || (Array.isArray(node.segs) ? node.segs.join('/') : '') || node.path || '')

    const explicitSegsOf = (explicit, scope) => {
      const raw = explicit && typeof explicit === 'object' ? explicit[String(scope)] : undefined
      const out = []
      for (const path of Array.isArray(raw) ? raw : []) {
        const segs = String(path).split('/').filter((s) => s !== '')
        if (segs.length > 0) out.push(segs)
      }
      return out
    }

    function buildTree(items, groupMode, explicitWs) {
      const list = items || []
      // Issue #7: 'disk' nests by disk only, 'disk-slash' adds the name
      // layer on top (the historical workspaceSlash-on shape), 'slash' runs
      // the name layer WITHOUT any disk nesting — an empty parent map puts
      // every workspace at the root level where "/" segments group them.
      const slashOn = groupMode !== 'disk'
      const diskOn = groupMode !== 'slash'
      const diskParentOf = diskOn ? diskParentMapOf(list) : new Map()
      const childrenOf = new Map()
      for (const w of list) {
        const parent = diskParentOf.get(w.workspaceId)
        if (parent === undefined) continue
        if (!childrenOf.has(parent)) childrenOf.set(parent, [])
        childrenOf.get(parent).push(w)
      }
      // NAME layer inside one level: SEGMENT-driven keys (never re-split a
      // joined path — URL authority segments would shred).
      const buildLevel = (wsList, idPrefix) => {
        const root = { path: '', name: '', folders: [], workspaces: [] }
        const byPath = new Map([['', root]])
        const ensure = (segs) => {
          let node = root
          let key = ''
          for (const seg of segs) {
            key = key === '' ? seg : key + '/' + seg
            let next = byPath.get(key)
            if (!next) {
              next = {
                path: key,
                name: seg,
                folders: [],
                workspaces: [],
                idPath: (idPrefix !== '' ? idPrefix + '//' : '') + key,
                // Declared-group scope of THIS level (v0.17.0): the exact key a
                // new child group must be filed under in folders.ws.
                scope: idPrefix,
              }
              byPath.set(key, next)
              node.folders.push(next)
            }
            node = next
          }
          return node
        }
        // Declared empty groups land BEFORE the members: a declared path that
        // also carries members is the same node either way (ensure is
        // idempotent), and declaring first means an empty one still renders.
        if (slashOn) {
          for (const segs of explicitSegsOf(explicitWs, idPrefix)) ensure(segs)
        }
        for (const workspace of wsList) {
          const segs = splitTitleSegs(workspace.title)
          const folderPath = segs.slice(0, -1).join('/')
          const leaf = segs.length > 0 ? segs[segs.length - 1] : (basename(workspace.path) || String(workspace.title || '') || String(workspace.workspaceId || ''))
          const subList = childrenOf.get(workspace.workspaceId)
          // The disk level this workspace OWNS — its declared groups file here.
          const subPrefix = (idPrefix !== '' ? idPrefix + '//' : '') + workspace.workspaceId
          const entry = {
            workspaceId: workspace.workspaceId,
            title: String(workspace.title || ''),
            path: String(workspace.path || ''),
            sessionIds: Array.isArray(workspace.sessionIds) ? workspace.sessionIds : [],
            leaf,
            folderPath,
            subPrefix,
            sub: subList ? buildLevel(subList, subPrefix) : null,
          }
          // Name layer OFF ('disk' mode): skip it — workspaces mount
          // straight at their disk level; the DISK layer is a filesystem
          // fact and stays.
          if (!slashOn) {
            entry.leaf = String(workspace.title || '') || leaf
            entry.folderPath = ''
            root.workspaces.push(entry)
            continue
          }
          ensure(segs.slice(0, -1)).workspaces.push(entry)
        }
        const sortRec = (node) => {
          node.folders.sort((a, b) => a.name.localeCompare(b.name, 'zh'))
          for (const child of node.folders) sortRec(child)
        }
        sortRec(root)
        return root
      }
      const topLevel = list.filter((w) => diskParentOf.get(w.workspaceId) === undefined)
      return buildLevel(topLevel, '')
    }

    /**
     * Project groups (v0.36.0): the store-driven layer ABOVE the whole tree.
     * Runs AFTER buildTree/compression (both memo sites call it last), so a
     * group node never passes through compressTree — it keeps its `pg` flag
     * and idPath, which renderPlainFolder branches on.
     *
     * The bag maps "a/b" paths to member workspaceId lists. Only ROOT-level
     * workspaces (level.workspaces) are redistributed: a disk-nested child
     * lives in its parent's .sub level and the disk layer is a filesystem
     * fact — assigning a child would change nothing on screen. Members render
     * FLAT inside their group (by leaf): the name-prefix layer of a moved
     * entry stays in its title (rename/move dialogs still see it) but is not
     * re-grouped inside the bin — a project group is a bin, not a level with
     * its own name layer. Unassigned workspaces stay in level.workspaces and
     * the caller wraps them in the Ungrouped block. Group nodes prepend the
     * root's name folders: 项目组 → 名称分组 → (未分组) 工作区.
     *
     * `order` is the flat manual-order list (v0.36.1): each bin level sorts
     * by the relative position of its same-parent paths in the list, with
     * unlisted paths falling back to alphabetical — a drag-reordered group
     * keeps its place, a group created behind the list's back files at the
     * end without any migration.
     */
    function applyProjectGroups(level, groups, order) {
      const map = groups && typeof groups === 'object' ? groups : EMPTY_FOLDERS
      const keys = Object.keys(map)
      if (keys.length === 0) return level
      const pgRoot = { folders: [], workspaces: [] }
      const byPath = new Map()
      const ensure = (segs) => {
        let node = pgRoot
        let key = ''
        for (const seg of segs) {
          key = key === '' ? seg : key + '/' + seg
          let next = byPath.get(key)
          if (!next) {
            next = {
              path: key,
              name: seg,
              kind: 'folder',
              folders: [],
              workspaces: [],
              // 'pg//' keeps expansion/styling identity disjoint from a
              // same-named NAME group at the root (its idPath is the bare
              // path) — the two layers may reuse a word without sharing state.
              idPath: 'pg//' + key,
              pg: true,
            }
            byPath.set(key, next)
            node.folders.push(next)
          }
          node = next
        }
        return node
      }
      const ownerOf = new Map()
      for (const path of keys) {
        const segs = String(path).split('/').filter((s) => s !== '')
        if (segs.length === 0) continue
        const node = ensure(segs)
        for (const id of Array.isArray(map[path]) ? map[path] : []) {
          ownerOf.set(String(id), node)
        }
      }
      if (ownerOf.size === 0 && pgRoot.folders.length === 0) return level
      const remaining = []
      for (const w of level.workspaces || []) {
        const node = ownerOf.get(String(w.workspaceId))
        if (node) node.workspaces.push(w)
        else remaining.push(w)
      }
      const orderList = Array.isArray(order) ? order : []
      const rankOf = (path) => {
        const i = orderList.indexOf(path)
        return i === -1 ? Number.MAX_SAFE_INTEGER : i
      }
      const sortRec = (node) => {
        node.folders.sort((a, b) => (rankOf(a.path) - rankOf(b.path)) || a.name.localeCompare(b.name, 'zh'))
        for (const child of node.folders) sortRec(child)
      }
      sortRec(pgRoot)
      return { ...level, folders: [...pgRoot.folders, ...(level.folders || [])], workspaces: remaining }
    }

    const pgGroupOfIn = (groups, workspaceId) => {
      const map = groups && typeof groups === 'object' ? groups : EMPTY_FOLDERS
      const key = String(workspaceId)
      for (const path of Object.keys(map)) {
        const list = map[path]
        if (Array.isArray(list) && list.indexOf(key) !== -1) return path
      }
      return ''
    }

    const countWorkspaces = (node) => (node.kind === 'ws'
      ? 1
      : node.workspaces.reduce((sum, w) => sum + 1 + (w.sub ? countWorkspaces(w.sub) : 0), 0)
        + node.folders.reduce((sum, f) => sum + countWorkspaces(f), 0))

    /**
     * VS Code-style single-child chain compression (preference-controlled):
     * a folder level holding exactly ONE child and nothing else merges into a
     * single display row; a chain ending in one workspace becomes that
     * workspace row with the merged label. Only presentation changes; the
     * underlying workspace/title data is untouched.
     *
     * The merged label is the chain RELATIVE to the first un-compressed
     * ancestor (VS Code explorer behaviour): a chain a/b/c holding only
     * workspace W shows "a/b/c/W" at the root, but the same chain nested
     * inside a populated folder "a" shows "b/c/W". Labels are therefore
     * assembled from RELATIVE segments (segs + pure leaf name) and only
     * materialised into a display node at the chain's top — the pre-0.8 code
     * prefixed each recursion level with the FULL node.path, so nested chains
     * rendered duplicated prefixes like "1/2/1/2/3/A".
     */
    const materializeChain = (chain) => chain.kind === 'ws'
      ? {
        kind: 'ws',
        path: chain.path,
        workspace: { ...chain.workspace, leaf: chain.segs.join('/') + '/' + chain.pure, title: chain.workspace.title, folderPath: '' },
        folders: [],
        workspaces: [],
      }
      : { kind: 'folder', path: chain.path, name: chain.segs.join('/'), folders: chain.folders, workspaces: chain.workspaces }

    function compressTree(node) {
      const folders = (node.folders || []).map(compressTree)
      const workspaces = node.workspaces || []
      if (workspaces.length === 0 && folders.length === 1) {
        // Continue the chain upward: one more relative segment in front of
        // whatever the child chain accumulated. path stays the DEEPEST full
        // path (expansion identity); the label is joined only at the top.
        const child = folders[0]
        return {
          kind: child.kind,
          path: child.path,
          segs: [node.name].concat(child.segs || []),
          pure: child.pure,
          workspace: child.workspace,
          folders: child.folders,
          workspaces: child.workspaces,
        }
      }
      if (folders.length === 0 && workspaces.length === 1) {
        return { kind: 'ws', path: node.path, segs: [node.name], pure: workspaces[0].leaf, workspace: workspaces[0], folders: [], workspaces: [] }
      }
      // Chain top (multiple children, or a mix): children are materialised
      // relative to this node; this node itself keeps its single name.
      return { kind: 'folder', path: node.path, segs: [node.name], folders: folders.map(materializeChain), workspaces }
    }

    /* ============================== styles ============================ */

    const CSS_TEXT = [
      '.bw-root{height:100%;display:flex;flex-direction:column;min-height:0;position:relative;color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-header{display:flex;align-items:center;gap:2px;padding:10px 10px 4px;flex:none}',
      '.bw-header-title{flex:1;font-size:14px;font-weight:400;line-height:20px;color:var(--dsw-alias-label-tertiary,#9a9a9a);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.bw-icon-btn{flex:none;width:24px;height:24px;border:none;background:transparent;border-radius:var(--dsw-radius-sm,6px);display:grid;place-items:center;color:var(--dsw-alias-label-secondary,#b8b8b8);cursor:pointer;padding:0}',
      // Collapse-all glyph (v0.38.2): the host set has no double-chevron
      // artwork, so two official chevron outlines ride a tight column — the
      // upper one points DOWN, the lower one points UP (tips facing each
      // other, the collapse shape the user sampled).
      '.bw-collapse-glyph{display:inline-flex;flex-direction:column;align-items:center;line-height:0}',
      '.bw-collapse-glyph svg+svg{margin-top:-6px}',
      '.bw-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.15));color:var(--dsw-alias-label-primary,#e6e6e6)}',
      // Official row iconButton (Rows.module.css): a bare 16px tertiary
      // square — the shipped strip buttons ride this, not the 24px
      // toolbox button above.
      '.bw-row-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border:none;border-radius:var(--dsw-radius-xs,4px);padding:0;background:transparent;color:var(--dsw-alias-label-tertiary,#9a9a9a);cursor:pointer}',
      '.bw-row-btn:hover{color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-row-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#5b8def));outline-offset:-2px}',
      // Focus ring parity with the shipped icon buttons (dsh 0.1.7-rc.2
      // focus.css + WorkspaceBrowser.module.css): the host publishes the ring
      // width/colour as tokens and keeps offsets inside controls that clip an
      // outer ring — ours sit in dense 28px rows, so they do the same. The
      // tokens are absent before rc.2, where the literal fallbacks keep the
      // pre-existing look.
      '.bw-icon-btn:focus-visible,.bw-rail-btn:focus-visible,.bw-ctx-item:focus-visible,.bw-seg-btn:focus-visible,.bw-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#5b8def));outline-offset:-2px}',
      '.bw-search-row{flex:none;padding:0 10px 6px}',
      '.bw-input{width:100%;box-sizing:border-box;height:26px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.1));border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));border-radius:var(--dsw-radius-sm,6px);color:inherit;padding:0 8px;font-size:13px;outline:none;font-family:inherit}',
      '.bw-input:focus{border-color:var(--dsw-alias-brand-primary,#5b8def)}',
      '.bw-input::placeholder{color:var(--dsw-alias-label-quaternary,#8a8a8a)}',
      // Dropdown triggers (MenuPicker): the same surface as .bw-input so a
      // picker and a text field read as one family.
      '.bw-select{display:flex;align-items:center;gap:6px;width:100%;box-sizing:border-box;height:26px;padding:0 8px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.1));border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));border-radius:6px;color:inherit;font-size:13px;font-family:inherit;cursor:pointer;text-align:left}',
      '.bw-select:hover{border-color:var(--dsw-alias-brand-primary,#5b8def)}',
      '.bw-select-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.bw-select-chevron{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-quaternary,#8a8a8a);font-size:10px;line-height:1}',
      '.bw-select-icon{width:26px;flex:none;justify-content:center;padding:0}',
      '.bw-combo{display:flex;align-items:center;gap:6px}',
      // The Menu root is a <span>; these make it fill the field, or sit inline
      // as the chevron-only button beside an input.
      '.bw-menu-block{display:block;width:100%}',
      '.bw-menu-inline{display:inline-block;width:auto;flex:none}',
      '.bw-tree{--bw-row-h:34px;--bw-session-h:32px;flex:1;overflow-y:auto;overflow-x:hidden;padding:2px 6px 12px;min-height:0}',
      '.bw-rows-exits{position:fixed;inset:0;contain:strict;overflow:clip;pointer-events:none}',
      '.bw-tree[data-bw-density="compact"]{--bw-row-h:28px;--bw-session-h:26px}',
      '.bw-tree[data-bw-density="roomy"]{--bw-row-h:40px;--bw-session-h:38px}',
      '.bw-row{display:flex;align-items:center;gap:6px;height:var(--bw-row-h,34px);padding:0 8px;padding-inline-start:calc(8px + var(--bw-indent,0px));border-radius:var(--dsw-radius-md,8px);cursor:pointer;user-select:none;font-size:14px;line-height:20px;color:var(--dsw-alias-label-primary,#e6e6e6);position:relative}',
      '.bw-drop-before::before{content:"";position:absolute;z-index:1;left:0;right:4px;top:-7px;height:12px;pointer-events:none;background:linear-gradient(55deg,transparent 0,var(--dsw-alias-state-business-primary,#5b8def) 50%,transparent 100%) 0 0/5px 7px no-repeat,linear-gradient(125deg,transparent 0,var(--dsw-alias-state-business-primary,#5b8def) 50%,transparent 100%) 0 5px/5px 7px no-repeat,linear-gradient(var(--dsw-alias-state-business-primary,#5b8def),var(--dsw-alias-state-business-primary,#5b8def)) 4px 5px/calc(100% - 4px) 2px no-repeat}',
      '.bw-drop-after::after{content:"";position:absolute;z-index:1;left:0;right:4px;bottom:-7px;height:12px;pointer-events:none;background:linear-gradient(55deg,transparent 0,var(--dsw-alias-state-business-primary,#5b8def) 50%,transparent 100%) 0 0/5px 7px no-repeat,linear-gradient(125deg,transparent 0,var(--dsw-alias-state-business-primary,#5b8def) 50%,transparent 100%) 0 5px/5px 7px no-repeat,linear-gradient(var(--dsw-alias-state-business-primary,#5b8def),var(--dsw-alias-state-business-primary,#5b8def)) 4px 5px/calc(100% - 4px) 2px no-repeat}',
      '.bw-drop-into{outline:1.5px dashed var(--dsw-alias-brand-primary,#5b8def);outline-offset:-1.5px}',

      // Session drag whose source sits in a group: a quiet dashed line at the
      // bottom of the tree says "anywhere outside a group = out of it". Kept
      // faint on purpose — the row outlines are the loud feedback.
      '.bw-root-drop-out::after{content:"";position:absolute;left:10px;right:10px;bottom:6px;border-bottom:1px dashed var(--dsw-alias-border-secondary,rgba(230,230,230,.35));pointer-events:none}',
      // Row hover paints a hairline gray BORDER, not a fill (v0.38.5 — user:
      // 「鼠标滑过的时候还没点击的情况下改成一个灰色的边框就行了,不用背景整体变化」).
      // An inset box-shadow keeps the row's fixed height (a real border would
      // add 2px and make the list jitter on every hover) and leaves the
      // `background` slot free for the selected row and the grouping drop wash.
      // `outline` is unusable here — the drag affordances already own it.
      '@media (hover:hover){.bw-row:hover{box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l4,rgba(127,127,127,.4))}}',
      // Only the SELECTED row fills — official selected semantics
      // (0.2.2-rc.5 ui-workspace Rows.module.css `.sessionRow.selected`), same
      // token: rgba(38,49,72,.06) light / rgba(255,255,255,.08) dark. A row whose
      // dropdown is open keeps that fill too. Ancestor rows that merely *contain*
      // the current session no longer fill (v0.38.5 — 「上面一层目录就不用变灰了,
      // 就当前选中的变灰就行」); their glyph stays brand blue.
      '.bw-row.menu-open,.bw-row-current{background-color:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.15))}',
      // Grouping drop lands on the header button / a group row: solid brand
      // rim + a tinted wash so "this drop joins a group" reads stronger than
      // the reorder dashes above. Declared AFTER the fills and with the extra
      // `.bw-row` class so it out-specifies `.bw-row-current` — dropping onto
      // the selected row must still show the wash.
      '.bw-row.bw-drop-into-strong{outline:2px solid var(--dsw-alias-brand-primary,#5b8def);outline-offset:-2px;background:color-mix(in srgb, var(--dsw-alias-brand-primary,#5b8def) 16%, transparent)}',
      '',
      '.bw-row-icon{flex:none;width:16px;height:20px;display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-tertiary,#9a9a9a)}',
      '.bw-chevron{flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-caption,#adb2b8)}',
      '.bw-chevron-open .bw-arrow{transform:rotate(90deg)}',
      '.bw-container-row .bw-chevron{display:none}',
      '.bw-container-row:hover .bw-chevron,.bw-container-row.menu-open .bw-chevron{display:inline-flex}',
      '.bw-container-row:hover .bw-folder-cell,.bw-container-row.menu-open .bw-folder-cell{display:none}',
      '.bw-arrow{flex:none;display:inline-flex;transition:transform 150ms var(--ds-ease-in-out,ease-in-out)}',
      '@media (prefers-reduced-motion:reduce){.bw-arrow{transition:none}}',
      '.bw-folder-active{color:var(--dsw-alias-state-business-primary,#5b8def)}',
      // Hero picker rows (v0.22.0): hierarchy rides the row itself — an
      // indentation gutter, a folder chevron or workspace glyph, and the
      // trailing check. The row mirrors the primitives menu cell (same hover
      // and focus fill) because the fixed 14px icon cell of that row crops any
      // indentation nested inside it.
      '.bw-pick-row{display:flex;align-items:center;gap:6px;width:100%;min-height:30px;padding:4px 8px;border:none;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer;text-align:left}',
      '.bw-pick-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.15))}',
      '.bw-pick-row:focus-visible{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.15));outline:none}',
      '.bw-pick-indent{flex:none}',
      '.bw-pick-glyph{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;color:var(--dsw-alias-label-tertiary,#9a9a9a)}',
      '.bw-pick-glyph svg{width:16px;height:16px}',
      '.bw-pick-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.bw-pick-folder{font-weight:600}',
      '.bw-pick-check{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-brand-primary,#5b8def)}',
      // overflow:hidden (needed for the ellipsis) clips the outline: 3px of
      // padding covers the widest rim (2px at the top of the slider). margin
      // cancels it, so text still starts and truncates where it did.
      '.bw-row-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px;margin:-3px}',
      // Workspace alias prefix (v0.38.0): the user's chosen accent, kept as a
      // literal — it is a deliberate highlight, not a theme-token surface.
      '.bw-ws-alias{color:#4176e6}',
      '.bw-session-row .bw-row-label{padding:0;margin:0 6px 0 4px}',
      /* Marquee: Chromium keeps painting the ellipsis at the right edge of a
         scrolling ellipsis element (engine behavior; official rows share it).
         Switch to clip while scrolling — the fade masks carry both edges and
         the full heading reads cleanly; the resting state keeps ellipsis. */
      '.bw-session-row .bw-row-label[data-scrolled]{text-overflow:clip;mask-image:linear-gradient(to right,transparent,#000 12px);-webkit-mask-image:linear-gradient(to right,transparent,#000 12px)}',
      '.bw-session-row .bw-row-label[data-clipped]{mask-image:linear-gradient(to left,transparent,#000 12px);-webkit-mask-image:linear-gradient(to left,transparent,#000 12px)}',
      '.bw-session-row .bw-row-label[data-scrolled][data-clipped]{mask-image:linear-gradient(to right,transparent,#000 12px,#000 calc(100% - 12px),transparent);-webkit-mask-image:linear-gradient(to right,transparent,#000 12px,#000 calc(100% - 12px),transparent)}',
      '.bw-row-count{flex:none;display:none;font-size:12px;color:var(--dsw-alias-label-quaternary,#8a8a8a)}',
      '.bw-tree[data-bw-count] .bw-row-count{display:inline}',
      '.bw-row-time{flex:none;font-size:10px;line-height:16px;color:var(--dsw-alias-label-tertiary,#9a9a9a)}',
      // The outline is inherited from the row: the 10-12px meta column (session
      // count / relative time) opts out — stroked meta text outshines the title
      // it is supposed to support.
      '.bw-row-count,.bw-row-time{-webkit-text-stroke-width:0}',
      '.bw-schedule-badge{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary,#9a9a9a);margin:0 6px}',
      '.bw-row-actions{flex:none;display:none;align-items:center;gap:15px}',
      '.bw-row:hover .bw-row-actions,.bw-row.menu-open .bw-row-actions{display:flex}',
      '.bw-row:hover .bw-row-time,.bw-row:hover .bw-row-count,.bw-row:hover .bw-schedule-badge,.bw-row:hover .bw-pin-indicator,.bw-row.menu-open .bw-row-time,.bw-row.menu-open .bw-row-count,.bw-row.menu-open .bw-schedule-badge,.bw-row.menu-open .bw-pin-indicator{display:none}',
      '.bw-row-archived .bw-row-label{color:var(--dsw-alias-label-caption,#8a8a8a)}',
      '.bw-pin-indicator{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:20px;color:var(--dsw-alias-label-caption,#adb2b8);margin:0 0 0 6px}',
      '.bw-overflow-row{display:block;width:100%;text-align:left;border:0;background:transparent;color:var(--dsw-alias-label-tertiary,#9a9a9a);font-size:12px;cursor:pointer;padding:4px 6px;font-family:inherit}',
      '.bw-overflow-row:hover{color:var(--dsw-alias-label-secondary,#b8b8b8)}',
      '.bw-dot{flex:none;width:6px;height:6px;border-radius:50%;background:transparent}',
      '.bw-session-row{font-size:14px;line-height:20px;color:var(--dsw-alias-label-primary,#e6e6e6);height:var(--bw-session-h,32px)}',
      '.bw-sgroup-row{font-size:14px;line-height:20px;color:var(--dsw-alias-label-tertiary,#9a9a9a);height:var(--bw-session-h,32px)}',
      '.bw-sgroup-row:hover{color:var(--dsw-alias-label-secondary,#b8b8b8)}',
      '.bw-session-row:hover{color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-empty{padding:28px 12px;text-align:center;font-size:13px;color:var(--dsw-alias-label-tertiary,#9a9a9a)}',
      // Archived-only empty state (dsh 0.1.7-rc.2 official EmptySessions): the
      // filter is a mode the user can get stuck in, so the body names it and
      // offers the way back.
      '.bw-empty-action{margin:8px auto 0;display:block;padding:0;border:none;background:none;cursor:pointer;font:inherit;font-size:13px;color:var(--dsw-alias-link,#5b8def)}',
      '.bw-empty-action:hover{text-decoration:underline}',
      // Row toast for the shipped fork shortcut's async failure (the shipped
      // notice rides the shadowed overlay). Token chain kept transparent-safe
      // like every other self-drawn surface.
      // Session/workspace hover-card body (official Rows.module.css palette:
// fixed colors, independent of theme aliases).
      '.bw-hover-card{display:flex;flex-direction:column;gap:8px}',
      '.bw-hover-title{font-size:14px;line-height:20px;color:#FFFFFF;overflow-wrap:break-word}',
      '.bw-hover-path{font-size:12px;line-height:16px;color:#CFD3D6;word-break:break-all}',
      '.bw-hover-time{font-size:12px;line-height:16px;color:#CFD3D6}',
      '.bw-hover-status{display:flex;align-items:center;gap:8px;font-size:12px;line-height:20px;color:#ADB2B8}',
      '.bw-hover-archived svg{flex-shrink:0;margin:0 -4px}',
      '.bw-toast{position:absolute;left:10px;right:10px;bottom:12px;z-index:30;display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.3));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-toast-bg,var(--dsw-specific-menu,rgba(28,28,32,.92)));color:var(--dsw-alias-toast-label,var(--dsw-alias-label-primary,#e6e6e6));font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.35)}',
      '.bw-toast-text{flex:1;min-width:0}',
      '.bw-toast-close{flex:none;width:20px;height:20px;border:none;background:transparent;color:inherit;border-radius:var(--dsw-radius-xs,4px);display:grid;place-items:center;cursor:pointer;padding:0;opacity:.75}',
      '.bw-toast-close:hover{opacity:1;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.15))}',
      '.bw-swatch{width:20px;height:20px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));cursor:pointer;flex:none;background:transparent;padding:0}',
      '.bw-swatch-wide{width:auto;min-width:38px;padding:0 8px;font-size:11px;color:var(--dsw-alias-label-secondary,#b8b8b8)}',
      '.bw-swatch-active{outline:2px solid var(--dsw-alias-brand-primary,#5b8def);outline-offset:1px}',
      '.bw-color-input{width:36px;height:26px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));border-radius:6px;background:transparent;cursor:pointer;padding:0}',
      '.bw-seg{display:flex;gap:6px;flex-wrap:wrap}',
      '.bw-seg-btn{height:24px;padding:0 10px;border-radius:var(--dsw-radius-sm,6px);border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));background:transparent;color:var(--dsw-alias-label-secondary,#b8b8b8);font-size:12px;cursor:pointer;font-family:inherit}',
      '.bw-seg-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}',
      // v0.39.1: the selected segment's text must CONTRAST with its fill. DSH
      // 0.3.0-rc.2 re-pointed --dsw-alias-brand-primary and --dsw-alias-brand-text
      // at the SAME neutral token (bluish-1000 light / bluish-50 dark) — the old
      // pair rendered black-on-black (white-on-white in dark). The official
      // Button primary pairing is button-primary-fill + label-primary-foreground;
      // use exactly that (fallbacks keep pre-0.3 hosts blue/white).
      '.bw-seg-btn-active{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#5b8def));border-color:transparent;color:var(--dsw-alias-label-primary-foreground,#fff)}',
      '.bw-seg-btn-active:hover{background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary,#5b8def));border-color:transparent}',
      '.bw-icon-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(30px,1fr));gap:4px}',
      '.bw-icon-cell{height:30px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));border-radius:6px;background:transparent;display:grid;place-items:center;color:var(--dsw-alias-label-secondary,#b8b8b8);cursor:pointer;padding:0}',
      '.bw-icon-cell:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-icon-cell-active{border-color:var(--dsw-alias-brand-primary,#5b8def);color:var(--dsw-alias-label-primary,#e6e6e6);outline:2px solid var(--dsw-alias-brand-primary,#5b8def);outline-offset:-2px}',
      '.bw-icon-none{width:12px;height:2px;background:currentColor;border-radius:1px;opacity:.7}',
      '.bw-rgb-row{display:flex;gap:10px;align-items:center}',
      '.bw-rgb-label{display:flex;align-items:center;gap:4px;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9a9a)}',
      '.bw-rgb-input{width:52px;height:26px;box-sizing:border-box;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.1));border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));border-radius:6px;color:inherit;font-size:12px;padding:0 6px;font-family:inherit}',
      '.bw-ctx-overlay{position:fixed;inset:0;z-index:40}',
      '.bw-ctx-menu{position:fixed;min-width:170px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-overlay,rgba(28,28,32,.72)));-webkit-backdrop-filter:var(--dsh-any-blur-card-panels,blur(12px) saturate(1.15));backdrop-filter:var(--dsh-any-blur-card-panels,blur(12px) saturate(1.15));border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.3));border-radius:var(--dsw-radius-sm,8px);padding:4px;box-shadow:0 8px 24px rgba(0,0,0,.35);display:flex;flex-direction:column}',
      '.bw-ctx-item{display:flex;align-items:center;gap:8px;height:28px;padding:0 10px;border:none;background:transparent;color:var(--dsw-alias-label-primary,#e6e6e6);font-size:13px;border-radius:var(--dsw-radius-sm,6px);cursor:pointer;text-align:left;font-family:inherit}',
      '.bw-ctx-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}',
      '.bw-ctx-danger{color:var(--dsw-alias-state-error-primary,#f85149)}',
      '.bw-ctx-sep{height:1px;background:var(--dsw-alias-border-l1,rgba(127,127,127,.2));margin:4px 6px}',
      '.bw-settings{display:flex;flex-direction:column;gap:6px;max-width:640px}',
      '.bw-plugin-card{list-style:none;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.18));border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-3,rgba(127,127,127,.05));transition:border-color .16s,background .16s}',
      '.bw-plugin-card:hover{border-color:var(--dsw-alias-label-dimmed,#7a7a7a)}',
      '.bw-plugin-card-open{background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.1));border-color:var(--dsw-alias-label-dimmed,#7a7a7a)}',
      '.bw-plugin-head{width:100%;appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:12px}',
      '.bw-plugin-head:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#5b8def);outline-offset:-2px}',
      '.bw-plugin-headtext{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}',
      '.bw-plugin-name{font-size:15px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-plugin-desc{font-size:13px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#9a9a9a)}',
      '.bw-plugin-chevron{flex:none;color:var(--dsw-alias-label-tertiary,#9a9a9a);transition:transform .16s}',
      '.bw-plugin-chevron-open{transform:rotate(180deg)}',
      '.bw-plugin-body{border-top:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.18));margin:0 16px;padding:12px 0 16px}',
      '.bw-setting-row{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary,#b8b8b8)}',
      '.bw-setting-label{flex:1;min-width:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary,#b8b8b8)}',
      '.bw-fold{border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.18));border-radius:10px;padding:4px 12px 12px;background:var(--dsw-alias-bg-layer-1,transparent)}',
      '.bw-fold .bw-stack{padding-top:10px}',
      '.bw-foldHead{display:flex;align-items:center;gap:8px;width:100%;appearance:none;background:none;border:0;padding:6px 0;font:inherit;font-size:13px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-secondary,#b8b8b8);cursor:pointer;text-align:left}',
      '.bw-foldHead:hover{color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-foldHead:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#5b8def);outline-offset:-2px}',
      '.bw-foldChevron{flex:none;display:inline-block;color:var(--dsw-alias-label-tertiary,#9a9a9a);transition:transform .16s}',
      '.bw-foldChevron.bw-foldChevronOpen{transform:rotate(90deg)}',
      '.bw-foldTitle{min-width:0;overflow-wrap:anywhere}',
      '.bw-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:10px;background:var(--dsw-alias-border-l3,rgba(127,127,127,.3));cursor:pointer;transition:background 120ms ease}',
      '.bw-switch:hover{background:var(--dsw-alias-label-dimmed,#7a7a7a)}',
      '.bw-switch-on{background:var(--dsw-alias-brand-primary,#5b8def)}',
      '.bw-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#5b8def);outline-offset:2px}',
      '.bw-switch-thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,#fff);transition:transform 120ms ease}',
      '.bw-switch-on .bw-switch-thumb{transform:translateX(16px)}',
      '.bw-plugin-body .bw-hint{font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9a9a)}',
      '.bw-rail{display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 0}',
      '.bw-rail-btn{width:36px;height:36px;border:none;background:transparent;border-radius:var(--dsw-radius-sm,8px);display:grid;place-items:center;color:var(--dsw-alias-label-secondary,#b8b8b8);cursor:pointer;padding:0}',
      // Same platform fill as the tree rows (v0.38.4): the old white/black mix
      // was invisible on a light rail.
      '.bw-rail-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.15));color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-modal-body{display:flex;flex-direction:column;gap:10px;min-width:300px;max-width:380px;box-sizing:border-box}',
      // issue #10: Modal 高度契约 — 卡片按 Modal 的 padding box 限高,超高内容滚 contentClassName 区
      // (官方 RiskConfirmation 同款范式;.dialog 为 overflow:hidden,不限高则上下被裁)
      // v0.37.9: the OFFICIAL dialog frame itself ships width:min(380px,100%)
      // (ui-primitives Modal CSS) — that shell cap is why v0.37.8's body-level
      // override did nothing. Our custom dialog class lands on the SAME
      // element as the official _dialog_ class (de(Fn.dialog, className)), so
      // a same-specificity width override here wins on cascade order (plugin
      // styles attach after the host stylesheet). 560px fits the per-state
      // pulse rows on one line; narrow windows fall back to 100%.
      '.bw-custom-dialog{max-height:100%;width:min(560px,100%)}',
      '.bw-custom-scroll{min-height:0;overflow-y:auto;overscroll-behavior:contain}',
      '@supports (height:100dvh){.bw-custom-dialog{max-height:calc(100dvh - 48px)}}',
      // The generic body cap (380px) must not re-clamp inside the widened
      // dialog — the shell width above is the single source of truth.
      '.bw-custom-dialog .bw-modal-body{max-width:none}',
      '.bw-field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--dsw-alias-label-secondary,#b8b8b8)}',
      '.bw-appearance{display:flex;flex-direction:column;gap:10px}',
      '.bw-appearance-box{margin-top:8px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.22));border-radius:8px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06))}',
      '.bw-hint{font-size:11px;color:var(--dsw-alias-label-quaternary,#8a8a8a);line-height:1.5;white-space:normal;word-break:break-word}',
      '.bw-modal-actions{display:flex;justify-content:flex-end;gap:8px}',
      '.bw-btn{height:28px;padding:0 14px;border-radius:6px;font-size:13px;cursor:pointer;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));background:transparent;color:var(--dsw-alias-label-primary,#e6e6e6);font-family:inherit}',
      '.bw-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}',
      // v0.39.1: same contrast fix as .bw-seg-btn-active (this is the fallback
      // button used only when the host has no official Button primitive).
      '.bw-btn-primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#5b8def));border-color:transparent;color:var(--dsw-alias-label-primary-foreground,#fff)}',
      '.bw-btn-primary:hover{background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary,#5b8def))}',
      '.bw-btn:disabled{opacity:.5;cursor:default}',
'.bw-error-text{font-size:13px;color:var(--dsw-alias-state-error-primary,#f85149);word-break:break-all;max-width:380px}',
      '.bw-dialog-input-row{display:flex;gap:6px;align-items:center}',
      '.bw-glow-row{display:flex;align-items:center;gap:10px}',
      '.bw-slider{flex:1;accent-color:var(--dsw-alias-brand-primary,#5b8def);height:22px}',
      '.bw-glow-value{min-width:44px;text-align:right;font-size:12px;color:var(--dsw-alias-label-secondary,#b8b8b8);font-variant-numeric:tabular-nums}',
      '.bw-preview{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px dashed var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:6px;min-height:28px}',
      '.bw-preview-icon{flex:none;display:grid;place-items:center;width:20px;height:20px;color:var(--dsw-alias-label-primary,#e6e6e6)}',
      '.bw-preview-icon svg{width:18px;height:18px}',
      '.bw-preview-label{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:18px;padding:3px;margin:-3px}',
      // v0.37.6 per-state pulse rows + recurse checkbox + preview dots.
      '.bw-pulse-row{display:flex;align-items:center;gap:8px}',
      '.bw-pulse-row + .bw-pulse-row{margin-top:6px}',
      '.bw-pulse-state{flex:none;width:70px;font-size:12px;color:var(--dsw-alias-label-secondary,#b8b8b8)}',
      '.bw-pulse-row .bw-dialog-input-row{flex:1;flex-wrap:wrap}',
      '.bw-pulse-recurse{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;color:var(--dsw-alias-label-secondary,#b8b8b8);cursor:pointer;user-select:none}',
      '.bw-pulse-recurse input{accent-color:var(--dsw-alias-brand-primary,#5b8def);margin:0}',
      '.bw-preview-pulses{flex:none;display:inline-flex;gap:6px;align-items:center;margin-left:2px}',
      '.bw-preview-pulse{width:10px;height:10px;border-radius:50%;background:var(--bw-pulse-color,#5b8def)}',
      '.bw-pulse{animation:bw-breathe 1.8s ease-in-out infinite}',
      // v0.37.10: the session-row running backdrop — a faint solid disc that
      // swells and fades in sync with the drop-shadow breathing. Runs both
      // animations on one timeline; the disc is themed off --bw-pulse-color
      // via color-mix, so a Customize pick would tint it too.
      '.bw-pulse-backdrop{display:grid;place-items:center;width:16px;height:16px;border-radius:50%;animation:bw-breathe 1.8s ease-in-out infinite,bw-backdrop 1.8s ease-in-out infinite}',
      '@keyframes bw-backdrop{0%,100%{background:transparent}50%{background:color-mix(in srgb,var(--bw-pulse-color) 22%,transparent)}}',
      // v0.37.7: the single 6px blur layer spread its energy too thin on a
      // 16px glyph — the peak read pale. Three stacked same-color shadows
      // now: a tight 2px layer keeps the core SATURATED (drop-shadow layers
      // composite additively), 7px widens the halo, 14px throws the outer
      // glow. The 0% trough stays a faint 1px+3px rest state.
      '@keyframes bw-breathe{0%,100%{filter:drop-shadow(0 0 1px var(--bw-pulse-color)) drop-shadow(0 0 3px var(--bw-pulse-color));opacity:.6}50%{filter:drop-shadow(0 0 2px var(--bw-pulse-color)) drop-shadow(0 0 7px var(--bw-pulse-color)) drop-shadow(0 0 14px var(--bw-pulse-color));opacity:1}}',
      '.bw-pulse-text{animation:bw-breathe-text 1.8s ease-in-out infinite}',
      '@keyframes bw-breathe-text{0%,100%{text-shadow:0 0 1px var(--bw-pulse-color);opacity:.65}50%{text-shadow:0 0 2px var(--bw-pulse-color),0 0 8px var(--bw-pulse-color),0 0 15px var(--bw-pulse-color);opacity:1}}',
      '.bw-sync-modes{display:flex;gap:6px;margin-top:8px}',
      '.bw-sync-mode{flex:1;padding:5px 10px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));background:transparent;color:var(--dsw-alias-label-secondary,#b8b8b8);cursor:pointer;font-size:12px}',
      '.bw-sync-mode-on{border-color:var(--dsw-alias-brand-primary,#5b8def);color:var(--dsw-alias-label-primary,#e6e6e6);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12))}',
      '.bw-sync-actions{display:flex;gap:8px;margin-top:8px}',
      '.bw-sync-btn{padding:5px 12px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));background:transparent;color:var(--dsw-alias-label-secondary,#b8b8b8);cursor:pointer;font-size:12px}',
      '.bw-sync-btn:disabled{opacity:.45;cursor:default}',
      '.bw-sync-btn-primary{border-color:var(--dsw-alias-brand-primary,#5b8def);color:var(--dsw-alias-label-primary,#e6e6e6)}',
      /*
       * In-app directory browser (Hosts composing the browse backend). Every
       * surface rides the theme token chain like the rest of the plugin — the
       * list panel uses bg-layer-2 so a transparent/background plugin still
       * reads correctly; nothing may hard-code an opaque background.
       */
    ].join('')

    const StyleNode = () => E('style', null, CSS_TEXT)

    /* ========================== view store =========================== */

    /**
     * The workspace NAME layer ("/" grouping) is OPT-IN as of v0.15: a fresh
     * install shows the official disk folders only, and titles render whole.
     * Hydration REPLACES the whole state and only runs when a snapshot exists,
     * so this one read separates three populations with no migration pass:
     *   true / false -> this browser already ran the 0.13 view options; honour
     *                   the user's own choice.
     *   undefined    -> a pre-0.13 snapshot. Those versions grouped by "/" by
     *                   default and had no switch to turn it off, so undefined
     *                   means "an existing tree that was built with grouping
     *                   ON". Upgrading must not silently reorganize a tree
     *                   someone already lives in: they stay ON.
     *   (a fresh install never hydrates, so init's `false` stands as-is.)
     */
    const workspaceSlashOf = (value) => value === undefined ? true : value === true

    // Issue #7 grouping strategy: 'disk' (official nesting only, default),
    // 'disk-slash' (nesting + "/" name groups — the old workspaceSlash-on),
    // 'slash' (name groups ONLY; disk nesting off). Reads migrate in place:
    // a persisted mode wins; otherwise the pre-0.21 workspaceTitleSlash
    // boolean decides, keeping the v0.15 upgrade semantics (an old snapshot
    // without the key stays grouped — workspaceSlashOf treats undefined ON).
    const workspaceGroupModeOf = (mode, legacySlash) => {
      if (mode === 'disk' || mode === 'disk-slash' || mode === 'slash') return mode
      return workspaceSlashOf(legacySlash) ? 'disk-slash' : 'disk'
    }

    // Issue #8 progressive listing. The official collapsedSessionRows mirror
    // this quota used to track is GONE in dsh 0.2.1-alpha.5 — the shipped
    // browser now folds per group behind a client-side watermark (base 5,
    // auto-raise to 50 for attention rows, +5 per "Show more"). The quota
    // stays a plugin-side opt-in (limit 0 = unlimited, the folder-style
    // default), but its always-visible set follows the official attention
    // semantics: blank, running, running-subagent and pinned rows stay
    // OUTSIDE the quota unconditionally, and so — within the first 50
    // non-blank rows, the official SESSION_WATERMARK_AUTO_MAX — do
    // pending-interaction, completed and the current session, exactly the
    // rows the shipped watermark refuses to fold away. Idle rows beyond the
    // quota hide behind one overflow row; a lifted workspace renders
    // everything again.
    const SESSION_ATTENTION_WINDOW = 50
    const limitSessionsForRender = (rows, limit, lifted, currentId) => {
      if (!rows || !limit || lifted) return { rows: rows || [], hidden: 0 }
      const keep = []
      const idle = []
      let seen = 0
      for (const row of rows) {
        if (!row.blank) seen += 1
        const attention = row.blank || row.running || row.subagents > 0 || row.pinned
          || (seen <= SESSION_ATTENTION_WINDOW && (row.pending || row.completed || row.id === currentId))
        if (attention) keep.push(row)
        else idle.push(row)
      }
      if (idle.length <= limit) return { rows, hidden: 0 }
      return { rows: [...keep, ...idle.slice(0, limit)], hidden: idle.length - limit }
    }

    /**
     * Progressive-listing quota (v0.21.0 issue #8; the DEFAULT since v0.38.6).
     * `limit` = how many ordinary entries a container shows before it folds the
     * rest behind one "more" row; 0 = unlimited (an explicit 「全部」 pick).
     *
     * v0.38.6 — the shipped default became 5 (user: 「大于5个则默认展示最新的
     * 五个…增加一个more的按钮」). The feature existed since v0.21.0 but shipped
     * OFF, which is why it never showed up. Old snapshots persisted
     * `prefs.sessionLimit: 0` from init(), which is INDISTINGUISHABLE from a
     * deliberate 「全部」 pick — so the read is generation-aware, the same trick
     * as workspaceSlashOf: the explicit `sessionLimitSet` marker (written by the
     * action on every pick) wins, an absent marker means "never touched" ⇒ the
     * 5 default. Zero migration, both populations keep their intent.
     */
    const DEFAULT_SESSION_LIMIT = 5
    const sessionLimitOf = (prefs) => {
      const p = prefs || {}
      if (p.sessionLimitSet !== true) return DEFAULT_SESSION_LIMIT
      const raw = Math.floor(Number(p.sessionLimit))
      return Number.isFinite(raw) && raw > 0 ? Math.min(raw, 500) : 0
    }

    /**
     * Normalize a declared group path: split on "/", drop blank segments (so
     * "  " and "a//b" cannot create nameless levels), trim each name. Returns
     * '' when nothing is left — the store actions treat that as "do nothing".
     */
    const declaredPathOf = (raw) => String(raw == null ? '' : raw)
      .split('/').map((s) => s.trim()).filter((s) => s !== '').join('/')

    /**
     * Project-group path/order helpers (v0.36.1). The bag alone cannot
     * express a manual order, so a flat `projectGroupOrder` list rides
     * beside it: every known group path appears at most once, and a level's
     * display order = the RELATIVE order of its same-parent entries in this
     * list (bag keys missing from it fall back to alphabetical). Positions
     * across different parents are meaningless and never read. Same
     * hydration discipline as the bag: old snapshots lack the list, every
     * read falls back and every write re-creates it.
     */
    const pgParentPathOf = (p) => {
      const s = String(p || '')
      const i = s.lastIndexOf('/')
      return i === -1 ? '' : s.slice(0, i)
    }
    const pgOrderEnsure = (d) => { if (!Array.isArray(d.projectGroupOrder)) d.projectGroupOrder = [] }
    const pgOrderAppend = (d, path) => { pgOrderEnsure(d); if (path !== '' && d.projectGroupOrder.indexOf(path) === -1) d.projectGroupOrder.push(path) }
    /** Rewrite `from` and its descendants' entries after a rename/reparent. */
    const pgOrderRewrite = (d, from, to) => {
      pgOrderEnsure(d)
      const prefix = from + '/'
      d.projectGroupOrder = d.projectGroupOrder.map((p) => (p === from ? to : (p.indexOf(prefix) === 0 ? to + '/' + p.slice(prefix.length) : p)))
    }
    /** Drop `path` and its descendants' entries (group removed). */
    const pgOrderStrip = (d, path) => {
      const prefix = path + '/'
      d.projectGroupOrder = (Array.isArray(d.projectGroupOrder) ? d.projectGroupOrder : []).filter((p) => p !== path && p.indexOf(prefix) !== 0)
    }

    const createViewStore = () => storeKit.defineStore({
      // prefs.appearance bakes the shipped default (v0.31.0: stroke OFF) so a
      // fresh install — which never hydrates — starts outline-free, while a
      // hydrated snapshot without an appearance record keeps the legacy ON
      // default through readAppearance (see DEFAULT_APPEARANCE for the full
      // workspaceSlashOf-style three-population story). The record is a
      // LITERAL, not a spread of DEFAULT_APPEARANCE: init() is eval-harness
      // friendly (no cross-section reference), and the smoke suite asserts the
      // two stay in lockstep field by field.
      // Session quota default 5 (v0.38.6): a fresh install shows the first five
      // entries of every expanded container plus one "more" row. Old snapshots
      // keep whatever they picked — see sessionLimitOf for the generation read.
      init: () => ({ expanded: {}, sessionsExpanded: {}, sessionGroups: {}, sessionOrder: {}, prefs: { compactChains: true, sessionLimit: 5, appearance: { color: '', glow: 0, weight: 0, shadow: false, stroke: false, strokeWidth: 1, strokeColor: '#808080' } }, styling: {}, groupBy: 'workspace-tree', orderBy: 'manual', archivedFilter: 'default', workspaceGroupMode: 'disk', sessionTitleSlash: true, workspaceTitleSlash: false, ungroupedOpen: true, folders: { ws: {}, sess: {} }, projectGroups: {}, projectGroupOrder: [], projectRootOpen: true, aliases: {} }),
      // NOTE: hydration REPLACES the state with the persisted whole value —
      // init defaults never merge. Every action must tolerate a missing key
      // (states persisted by older plugin versions lack sessionGroups), and
      // every selector read takes a fallback.
      persist: 'dsh.betterWorkspace.view.v1',
      actions: {
        // Manual-sync pull targets (overwrite / merge): the host settings
        // values land in the local store, and rendering keeps reading the
        // local selectors, so scope-less hosts keep working unchanged.
        importHost: (d, host) => {
          if (!host || typeof host !== 'object') return
          if (host.styling && typeof host.styling === 'object') d.styling = host.styling
          if (!d.prefs) d.prefs = {}
          if (host.compactChains !== undefined) d.prefs.compactChains = host.compactChains !== false
          if (host.statusPulse !== undefined) d.prefs.statusPulse = host.statusPulse !== false
          if (host.appearance && typeof host.appearance === 'object') d.prefs.appearance = host.appearance
        },
        // Merge mode: union of both sides, the PULLED (host) copy wins any
        // per-key conflict; prefs take the pulled booleans when present.
        mergeHost: (d, host) => {
          if (!host || typeof host !== 'object') return
          if (host.styling && typeof host.styling === 'object') d.styling = { ...(d.styling || {}), ...host.styling }
          if (!d.prefs) d.prefs = {}
          if (host.compactChains !== undefined) d.prefs.compactChains = host.compactChains !== false
          if (host.statusPulse !== undefined) d.prefs.statusPulse = host.statusPulse !== false
          if (host.appearance && typeof host.appearance === 'object') d.prefs.appearance = { ...(d.prefs.appearance || {}), ...host.appearance }
        },
        setExpanded: (d, key, value) => { if (!d.expanded) d.expanded = {}; d.expanded[key] = value },
        setSessionsExpanded: (d, key, value) => { if (!d.sessionsExpanded) d.sessionsExpanded = {}; d.sessionsExpanded[key] = value },
        setSessionGroupExpanded: (d, key, value) => { if (!d.sessionGroups) d.sessionGroups = {}; d.sessionGroups[key] = value },
        setPref: (d, key, value) => {
          if (!d.prefs) d.prefs = {}
          d.prefs[key] = value
          // v0.38.6: an explicit pick pins the choice — sessionLimitOf only
          // falls back to the 5-item default while this marker is absent.
          if (key === 'sessionLimit') d.prefs.sessionLimitSet = true
        },
        setStyling: (d, key, value) => { if (!d.styling) d.styling = {}; if (value === null) delete d.styling[key]; else d.styling[key] = value },
        // Workspace alias (v0.38.0): a per-workspace display prefix ("简称")
        // shown before the title in the tree, wrapped in 【】 by the row
        // renderer. Browser-local like the collapse state and the project
        // groups — never rides the cross-device sync. '' / whitespace clears.
        setWorkspaceAlias: (d, workspaceId, alias) => {
          const id = String(workspaceId == null ? '' : workspaceId)
          if (id === '') return
          if (!d.aliases || typeof d.aliases !== 'object') d.aliases = {}
          const clean = String(alias == null ? '' : alias).trim()
          if (clean === '') delete d.aliases[id]
          else d.aliases[id] = clean
        },
        // Browser-local session order (v0.10.2): the fallback channel for
        // drag-to-reorder on hosts that no longer inject insertSessionBefore
        // (dsh 0.1.6-alpha.1). Per-workspace and per-browser on purpose — the
        // host order stays authoritative wherever the action exists, and this
        // never rides the cross-device sync.
        setSessionOrder: (d, workspaceId, order) => {
          if (!d.sessionOrder || typeof d.sessionOrder !== 'object') d.sessionOrder = {}
          if (!Array.isArray(order) || order.length === 0) delete d.sessionOrder[workspaceId]
          else d.sessionOrder[workspaceId] = order.slice()
        },
        // View options (v0.13): mirror the official browser's group/order
        // menu plus the two slash-grouping toggles. groupBy mirrors the
        // official literal set; the bw defaults keep the founding behaviour
        // (tree + both slash layers on + manual host order).
        setGroupBy: (d, value) => { d.groupBy = value },
        setOrderBy: (d, value) => { d.orderBy = value },
        setArchivedFilter: (d, value) => { d.archivedFilter = value === 'show' || value === 'only' ? value : 'default' },
        setSessionTitleSlash: (d, value) => { d.sessionTitleSlash = value !== false },
        setWorkspaceTitleSlash: (d, value) => { d.workspaceTitleSlash = value !== false },
        // v0.21.0 tri-state grouping (issue #7). The legacy boolean rides
        // along so a plugin downgrade keeps a sane tree.
        setWorkspaceGroupMode: (d, value) => {
          d.workspaceGroupMode = value === 'slash' || value === 'disk-slash' ? value : 'disk'
          d.workspaceTitleSlash = d.workspaceGroupMode !== 'disk'
        },
        // v0.21.0 collapsible Ungrouped block (issue #6).
        setUngroupedOpen: (d, value) => { d.ungroupedOpen = value },
        // Explicit (possibly EMPTY) groups, v0.17.0. A group has always been a
        // projection of "/" in member titles, so a group with no members simply
        // did not exist and "create a group" had nothing to write. These two
        // actions are that missing write path: a declared path renders as a
        // real row even while it holds nothing, and disappears again when the
        // user deletes it. Scope keys follow the tree's own identities —
        // workspaces live in the DISK level they belong to (folders.ws keyed by
        // the level's idPrefix: '' for the top level, '<wsId>' one disk level
        // down, '<a>//<b>' deeper), sessions live in one workspace
        // (folders.sess keyed by workspaceId). Both bags are plain path lists.
        addFolder: (d, kind, scope, path) => {
          const clean = declaredPathOf(path)
          if (clean === '') return
          if (!d.folders || typeof d.folders !== 'object') d.folders = { ws: {}, sess: {} }
          const bagKey = kind === 'session' ? 'sess' : 'ws'
          if (!d.folders[bagKey] || typeof d.folders[bagKey] !== 'object') d.folders[bagKey] = {}
          const bag = d.folders[bagKey]
          const key = String(scope == null ? '' : scope)
          const cur = Array.isArray(bag[key]) ? bag[key].slice() : []
          if (cur.indexOf(clean) === -1) cur.push(clean)
          bag[key] = cur
        },
        // Deleting a declared group takes its declared DESCENDANTS with it —
        // "a", "a/b" and "a/b/c" are one branch, and leaving the children
        // behind would resurrect the parent as an implicit row.
        removeFolder: (d, kind, scope, path) => {
          const clean = declaredPathOf(path)
          if (clean === '') return
          if (!d.folders || typeof d.folders !== 'object') return
          const bag = d.folders[kind === 'session' ? 'sess' : 'ws']
          if (!bag || typeof bag !== 'object') return
          const key = String(scope == null ? '' : scope)
          const cur = Array.isArray(bag[key]) ? bag[key] : []
          const prefix = clean + '/'
          const next = cur.filter((p) => p !== clean && p.indexOf(prefix) !== 0)
          if (next.length === 0) delete bag[key]
          else bag[key] = next
        },
        // Project groups (v0.36.0): the store-driven layer ABOVE the workspace
        // tree. A group is a pure view-layer bin — membership NEVER rewrites
        // workspace titles (unlike the name layer, which is a title
        // projection). The bag maps a '/'-separated group path to the list of
        // workspaceIds assigned to that EXACT group; a path whose list is
        // empty declares the group (it renders even with no members, like
        // folders.ws declarations); a workspace absent from every list is
        // unassigned and stays at the tree root (wrapped in the collapsible
        // "Ungrouped" block while any group exists). Nesting is spelled with
        // '/': "客户端/招标" is the 招标 child of 客户端. Like every other key
        // here, old snapshots lack `projectGroups` — every read takes the
        // EMPTY fallback and every action re-creates the bag on write.
        // Assignment is single-membership: assignProjectGroup removes the id
        // from every other bucket before filing it.
        assignProjectGroup: (d, workspaceId, path) => {
          const id = String(workspaceId == null ? '' : workspaceId)
          if (id === '') return
          const clean = declaredPathOf(path)
          if (!d.projectGroups || typeof d.projectGroups !== 'object') d.projectGroups = {}
          // Buckets EMPTIED BY THIS MOVE — only those may self-clean: a bucket
          // that was declared empty beforehand is an explicit declaration and
          // must survive (this is what keeps "a" alive while "a/b" is a
          // declared empty child, and it never churns untouched state).
          const emptied = []
          for (const key of Object.keys(d.projectGroups)) {
            const list = Array.isArray(d.projectGroups[key]) ? d.projectGroups[key] : []
            const at = list.indexOf(id)
            if (at === -1 || key === clean) continue
            const next = list.slice()
            next.splice(at, 1)
            d.projectGroups[key] = next
            if (next.length === 0) emptied.push(key)
          }
          if (clean !== '') {
            const cur = Array.isArray(d.projectGroups[clean]) ? d.projectGroups[clean] : []
            if (cur.indexOf(id) === -1) {
              d.projectGroups[clean] = cur.concat([id])
              // A brand-new typed-in group lands at the END of the manual
              // order (pgOrderAppend is a no-op for known groups).
              pgOrderAppend(d, clean)
            }
          }
          // Self-cleaning: a bucket whose last member left disappears, UNLESS
          // a declared descendant still needs it as an intermediate row (a
          // lone "a/b" declaration keeps the emptied "a" alive).
          for (const key of emptied) {
            const list = d.projectGroups[key]
            if (!Array.isArray(list) || list.length !== 0) continue
            let hasDescendant = false
            const prefix = key + '/'
            for (const other of Object.keys(d.projectGroups)) {
              if (other !== key && other.indexOf(prefix) === 0) { hasDescendant = true; break }
            }
            if (!hasDescendant) delete d.projectGroups[key]
          }
        },
        // Explicit empty-group declaration (header-free creation path: the
        // move dialog types a new name, assignment creates the bucket
        // implicitly — this action exists for declared empties, mirroring
        // addFolder).
        declareProjectGroup: (d, path) => {
          const clean = declaredPathOf(path)
          if (clean === '') return
          if (!d.projectGroups || typeof d.projectGroups !== 'object') d.projectGroups = {}
          if (!Array.isArray(d.projectGroups[clean])) d.projectGroups[clean] = []
          // Declaring a group that predates the order list files it at the
          // end; re-declaring an ordered group is a no-op.
          pgOrderAppend(d, clean)
        },
        // Deleting a group takes its DECLARED DESCENDANTS with it (same
        // branch rule as removeFolder) and unassigns its members — they are
        // stored IN the bucket, so deleting the bucket returns them to the
        // root level. That is the one delete semantic the title-projection
        // groups cannot offer, and the reason the menu can honestly offer
        // this on a non-empty group.
        removeProjectGroup: (d, path) => {
          const clean = declaredPathOf(path)
          if (clean === '') return
          if (!d.projectGroups || typeof d.projectGroups !== 'object') return
          const prefix = clean + '/'
          for (const key of Object.keys(d.projectGroups)) {
            if (key === clean || key.indexOf(prefix) === 0) delete d.projectGroups[key]
          }
          pgOrderStrip(d, clean)
        },
        // Rename = re-key the bucket and rewrite its descendants' prefix;
        // members ride along untouched. A same-named existing bucket is a
        // merge (union, source order kept, duplicates dropped).
        renameProjectGroup: (d, oldPath, newPath) => {
          const from = declaredPathOf(oldPath)
          const to = declaredPathOf(newPath)
          if (from === '' || to === '' || from === to) return
          if (!d.projectGroups || typeof d.projectGroups !== 'object') return
          const prefix = from + '/'
          // Two passes so a rename ONTO an existing group appends AFTER the
          // group's current members (they were there first); unrelated keys
          // keep their relative order.
          const keep = []
          const move = []
          for (const key of Object.keys(d.projectGroups)) {
            const list = Array.isArray(d.projectGroups[key]) ? d.projectGroups[key] : []
            if (key === from) move.push([to, list])
            else if (key.indexOf(prefix) === 0) move.push([to + '/' + key.slice(prefix.length), list])
            else keep.push([key, list])
          }
          const next = {}
          const into = (key, list) => {
            const cur = Array.isArray(next[key]) ? next[key] : []
            next[key] = cur.concat(list.filter((id) => cur.indexOf(id) === -1))
          }
          for (const [key, list] of keep) into(key, list)
          for (const [key, list] of move) into(key, list)
          d.projectGroups = next
          pgOrderRewrite(d, from, to)
        },
        // Manual sibling order (v0.36.1): `path` lands before/after `anchor`
        // among their COMMON parent's children; anchor '' appends at the end
        // of the top level. Cross-parent calls are a no-op — the UI derives
        // the parent change (renameProjectGroup) separately and re-anchors
        // afterwards, so this action only ever sorts one level. The rebuilt
        // level sequence (listed entries first, unlisted bag keys appended
        // alphabetically) is written back as a whole: entries of OTHER
        // parents in the flat list are never touched.
        reorderProjectGroup: (d, path, anchor, half) => {
          const clean = declaredPathOf(path)
          if (clean === '') return
          const anc = declaredPathOf(anchor)
          if (anc === clean) return
          if (pgParentPathOf(clean) !== pgParentPathOf(anc)) return
          if (!d.projectGroups || typeof d.projectGroups !== 'object' || !Array.isArray(d.projectGroups[clean])) return
          pgOrderEnsure(d)
          const parent = pgParentPathOf(clean)
          const listed = d.projectGroupOrder.filter((p) => pgParentPathOf(p) === parent && p !== clean)
          const inOrder = new Set(d.projectGroupOrder)
          const missing = Object.keys(d.projectGroups)
            .filter((p) => pgParentPathOf(p) === parent && p !== clean && !inOrder.has(p))
            .sort((a, b) => a.localeCompare(b, 'zh'))
          const seq = listed.concat(missing)
          if (anc !== '') {
            const at = seq.indexOf(anc)
            if (at === -1) return
            seq.splice(at + (half === 'after' ? 1 : 0), 0, clean)
          } else {
            seq.push(clean)
          }
          d.projectGroupOrder = d.projectGroupOrder.filter((p) => pgParentPathOf(p) !== parent).concat(seq)
        },
        // Collapsible "Ungrouped" root block while any project group exists
        // (mirror of setUngroupedOpen; default open via the !== false read).
        setProjectRootOpen: (d, value) => { d.projectRootOpen = value },
        // Collapse-everything (v0.36.2): ONE dispatch folds the whole tree —
        // every workspace session list, every name folder / project-group
        // bin, every session sub-group, and both Ungrouped blocks. The store
        // knows state shapes but not tree shapes, so the CALLER walks the
        // rendered tree and hands over ready-made maps; they merge into the
        // existing state wholesale (hydration discipline as always: missing
        // maps are re-created on write).
        collapseAllTree: (d, patch) => {
          if (!patch || typeof patch !== 'object') return
          const merge = (key) => {
            const part = patch[key]
            if (!part || typeof part !== 'object') return
            if (!d[key] || typeof d[key] !== 'object') d[key] = {}
            for (const k of Object.keys(part)) d[key][k] = part[k]
          }
          merge('expanded')
          merge('sessionsExpanded')
          merge('sessionGroups')
          if (patch.ungroupedOpen === false) d.ungroupedOpen = false
          if (patch.projectRootOpen === false) d.projectRootOpen = false
        },
      },
    })

    /* ========================= title cache store ====================== */

    // Cold-restart title fallback. The host list serves titles only from the
    // persisted projection cache: sessions that never wrote a checkpoint —
    // and every fork-born (seeded) session, which the list skips entirely —
    // come back after a restart with title absent and displayTitle already
    // degraded to the workspace basename (dsh displayTitleOf: title → cwd
    // basename → id). The durable titles live on in each session's log, but
    // nothing reads a log for a cheap list row. This store remembers the
    // last REAL wire title per session id (learned only from snapshots where
    // summary.title exists — never from displayTitle, which is basename
    // degraded in exactly the window being patched), so the tree restores
    // the "/" grouping until the wire catches up. 0.9.6: plain module
    // state with one debounced whole-file save per real change batch
    // (issue #1: per-session reactive-store dispatches cost O(sessions)
    // immer produces per snapshot tick and froze large installs). Same-
    // value scans allocate nothing; entries evict oldest-at past the hard
    // cap. A stale remembered title (renamed
    // elsewhere, cleared browser storage) self-heals the moment the wire
    // carries the truth again; a missing entry just leaves today's fallback.
    const TITLE_CACHE_LIMIT = 3000
    const TITLE_CACHE_KEEP = 2400
    const TITLE_CACHE_KEY = 'dsh.betterWorkspace.titles.v1'
    const titleCache = { byId: {} }
    let titleSaveTimer = null
    const loadTitleCache = () => {
      try {
        const raw = localStorage.getItem(TITLE_CACHE_KEY)
        if (raw !== null) {
          const parsed = JSON.parse(raw)
          if (parsed && typeof parsed.byId === 'object' && parsed.byId !== null) titleCache.byId = parsed.byId
        }
      } catch (e) { /* storage unavailable/corrupt: cold start without cache */ }
    }
    const scheduleTitleSave = () => {
      clearTimeout(titleSaveTimer)
      titleSaveTimer = setTimeout(() => {
        try { localStorage.setItem(TITLE_CACHE_KEY, JSON.stringify(titleCache)) } catch (e) {}
      }, 200)
    }
    // One plain-object batch pass per snapshot (issue #1). Unchanged scans
    // cost one loop with zero allocation; only real changes mark dirty;
    // eviction runs once per changed batch followed by ONE debounced save.
    // v0.30.2 conversation-following titles: keep the "/" grouping prefix
    // when an automatic rename replaces only the leaf. prev is the LAST
    // title shown for the session (grafted display included); next is the
    // fresh wire title. Returns the grafted full title, or undefined when
    // next must stand alone: prev missing/prefix-free (nothing to keep),
    // next blank, or next carrying "/" itself (a deliberate regroup or a
    // self-grouping auto name — respected verbatim).
    const graftTitleDisplay = (prev, next) => {
      if (typeof prev !== 'string' || typeof next !== 'string') return undefined
      const segs = prev.split('/')
      if (segs.length < 2) return undefined
      while (segs.length > 1 && segs[segs.length - 1] === '') segs.pop()
      if (segs.length < 2) return undefined
      if (next === '' || next.includes('/')) return undefined
      segs.pop() // drop the old leaf: only the group prefix survives
      return segs.join('/') + '/' + next
    }

    const rememberAllTitles = (list) => {
      if (!list || !list.byId) return false
      const byId = titleCache.byId
      const now = Date.now()
      let changed = false
      for (const id of Object.keys(list.byId)) {
        const summary = list.byId[id]
        if (!summary || summary.blank) continue
        const title = summary.title
        if (typeof title !== 'string' || title === '') continue
        const prev = byId[id]
        if (prev && prev.title === title) continue
        const base = prev ? (prev.display || prev.title) : undefined
        const grafted = graftTitleDisplay(base, title)
        const entry = { title: title, at: now }
        if (grafted !== undefined) entry.display = grafted
        byId[id] = entry
        changed = true
      }
      if (!changed) return false
      const keys = Object.keys(byId)
      if (keys.length > TITLE_CACHE_LIMIT) {
        keys.sort((a, b) => ((byId[a] && byId[a].at) || 0) - ((byId[b] && byId[b].at) || 0))
        for (let i = 0; i < keys.length - TITLE_CACHE_KEEP; i++) delete byId[keys[i]]
      }
      scheduleTitleSave()
      return true
    }

    /* ======================= host settings sync ======================= */

    // Cross-device preferences: styling / the two toggles
    // live in the HOST settings store (~/.dsh/settings.yaml through the
    // better-workspace namespace). Web and the desktop app share one DSH_HOME,
    // so a style set in the browser follows the user into the Electron app and
    // back. The browser localStorage view store stays the rendering source and
    // the fallback: host values are MIRRORED into it one-way, and every write
    // goes to BOTH stores (local action for immediate echo, scope.set for
    // durable cross-device persistence). Hosts without the settingsScope
    // service — or non-loopback pages where the scope stays process-local —
    // simply never mirror and never sync, which is exactly the pre-0.9.5
    // browser-local behavior.
    let prefsScopeRef = null
    // 'settingsScope' (dsh <= 0.1.6, the shared ~/.dsh/settings.yaml home —
    // the only world where CROSS-DEVICE sync makes sense) or 'configForms'
    // (dsh >= 0.1.7, per-profile patch persistence). null = browser-local.
    let prefsScopeVia = null
    // v0.37.1: host->client signal for the Explorer "Open as workspace" menu.
    // After the host watcher adopts an inbox line (workspace + session
    // created), it publishes { token, workspaceId, sessionId } through the
    // 'better-workspace' settings namespace (settingsController.update — the
    // same document the configForms mirror derives from, so the client form
    // subscription below fires). The subscribe callback stages the newest
    // token here; BetterBrowser consumes it once the session snapshot
    // contains the new session. Module-level on purpose: the subscription
    // lives in apply(), the consumption in the component.
    const explorerOpenSignal = { handled: null, pending: null }
    const HOST_SNAP_UNAVAILABLE = { status: 'unavailable', value: undefined }
    const hostPrefsOf = (snap) => (snap && snap.status === 'ready' && snap.value && typeof snap.value === 'object'
      ? snap.value
      : null)
    const scopeSet = (field, value) => {
      const scope = prefsScopeRef
      if (!scope || typeof scope.set !== 'function') return
      try {
        Promise.resolve(scope.set(field, value)).catch((error) => {
          console.warn('[dsh-better-workspace] host settings write failed: ' + field, error)
        })
      } catch (error) {
        console.warn('[dsh-better-workspace] host settings write threw: ' + field, error)
      }
    }
    // React hook over the scope snapshot; degrades to a stable "unavailable"
    // constant when the scope is absent so useSyncExternalStore never re-binds.
    // The hook call itself is unconditional (React discipline: no conditional
    // hooks) — capability probing lives inside the callbacks.
    const HAS_USE_SYNC_EXTERNAL_STORE = typeof React.useSyncExternalStore === 'function'
    const useHostScope = () => {
      const scope = prefsScopeRef
      return HAS_USE_SYNC_EXTERNAL_STORE
        ? React.useSyncExternalStore(
          (onChange) => (scope && typeof scope.subscribe === 'function' ? scope.subscribe(onChange) : () => {}),
          () => {
            try { return scope && typeof scope.getSnapshot === 'function' ? scope.getSnapshot() : HOST_SNAP_UNAVAILABLE } catch { return HOST_SNAP_UNAVAILABLE }
          },
        )
        : HOST_SNAP_UNAVAILABLE
    }

    // MANUAL cross-device sync (user-chosen, never automatic): the settings
    // card offers a pull button ("从客户端获取" on the web / "从 Web 获取" in
    // the desktop app — the other surface's copy arrives through the host
    // settings store) with an overwrite-or-merge mode choice, plus a push
    // button that uploads THIS device's current values (pre-0.9.5 history was
    // never uploaded, so a first explicit push is needed once). Routine new
    // writes already dual-write through makeSharedWrites, so the host copy
    // stays fresh after the first push.

    // Shared write wrappers: local action first (immediate echo + fallback
    // store), then the durable host write computed from the CURRENT rendered
    // values — after a manual pull the local store already holds the host
    // copy, so host-only entries written on the other surface survive.
    const makeSharedWrites = (actions, stylingMap) => ({
      setStyling: (key, value) => {
        if (actions && typeof actions.setStyling === 'function') actions.setStyling(key, value)
        const next = { ...stylingMap }
        if (value === null) delete next[key]
        else next[key] = value
        scopeSet('styling', next)
      },
      /**
       * Auto-assignment writes SEVERAL keys in one pass (every new item of a
       * snapshot). The host write is derived from the rendered snapshot, so
       * writing them one by one would leave the host copy holding only the
       * last one — batch them into a single local+host update instead.
       * @param entries - `[key, value]` pairs; null values delete.
       */
      setStylingMany: (entries) => {
        if (!Array.isArray(entries) || entries.length === 0) return
        if (actions && typeof actions.setStyling === 'function') {
          for (const entry of entries) actions.setStyling(entry[0], entry[1])
        }
        const next = { ...stylingMap }
        for (const entry of entries) {
          if (entry[1] === null) delete next[entry[0]]
          else next[entry[0]] = entry[1]
        }
        scopeSet('styling', next)
      },
      setPref: (key, value) => {
        if (actions && typeof actions.setPref === 'function') actions.setPref(key, value)
        scopeSet(key, value)
      },
    })

    /* ==================== directory-picker capability ================== */

    // The host composes exactly ONE directory-picking backend
    // (@deepseek-ai/dsh-host-directory-picker-auto): a loopback-only webserver
    // bind on a display-bearing host gets `native` — one OS chooser on the
    // HOST's own screen — while every other bind (all-interfaces/LAN, SSH,
    // headless) gets `browse`, whose wire verbs are list/createDirectory ONLY
    // and whose `pick` is refused BY DESIGN with `directory-picker/unavailable`
    // ("... needs the native capability; the composed picker serves browse").
    // v0.16.0: the sidebar no longer draws its own in-app browser. The browse
    // backend SHIPS one (dsh-client-ui-directory-picker-browse, mounted as a
    // host+surface pair, its client half registering into both directory-flow
    // holes) — but it can only be RENDER-AUTHORIZED by the entry that
    // DECLARED the child hole (the shipped WorkspaceBrowser), and a child
    // declaration is exclusive, so shadowing that seat forfeits that
    // authorization for good (ui-renderer: "not declared by this entry's
    // children").
    // v0.28.0: that gap no longer punts browse hosts to the empty-state page.
    // The shipped occupant registers into BOTH holes (the sidebar hole
    // included), so the sidebar reads its component off the slot ledger —
    // the v0.22.0 hero read, third use of the shipped-occupant pattern — and
    // renders it with its own owner conversation. A native Host still gets
    // the official OS chooser; a ledger that hides the entry keeps the
    // add-guide pointer as the floor. The probe stays: it decides which of
    // the two this page gets, and a refused pick still classifies the
    // backend.
    const pickerState = { kind: 'unknown', probe: null, api: null }
    /**
     * True for the refusal a Host serving the OTHER capability throws: the wire
     * code when the caller still carries it, the Host's fixed sentence
     * otherwise (uiWorkspace.pickDirectory wraps the RPC failure in a plain
     * Error, so the code is gone by the time the flow sees it).
     */
    const pickerRefusal = (error) => {
      if (error && typeof error === 'object' && error.rpcError
        && error.rpcError.code === 'directory-picker/unavailable') return true
      const message = messageOf(error)
      return message.indexOf('needs the native capability') !== -1
        || message.indexOf('directory-picker/unavailable') !== -1
    }
    /**
     * Resolve which backend this page's Host composes. `list` succeeds exactly
     * on `browse` and is refused with the capability code on `native`, so one
     * call answers both worlds without ever opening a chooser or creating a
     * directory. An unclassified failure (a carrier still connecting at boot)
     * is NOT cached: the next open re-probes, and the flow falls back to trying
     * the chooser itself.
     */
    const pickerCapabilityNow = () => {
      if (pickerState.kind !== 'unknown') return Promise.resolve(pickerState.kind)
      if (pickerState.probe !== null) return pickerState.probe
      const api = pickerState.api
      if (!api || typeof api.listDirectory !== 'function') return Promise.resolve('unknown')
      const probe = Promise.resolve()
        .then(() => api.listDirectory(undefined, undefined))
        .then(
          () => 'browse',
          (error) => (pickerRefusal(error) ? 'native' : 'unknown'),
        )
      pickerState.probe = probe.then((kind) => {
        if (kind === 'unknown') { pickerState.probe = null; return kind }
        pickerState.kind = kind
        return kind
      })
      return pickerState.probe
    }

    /* ============================ flow dialog ========================= */

    const BTN = (props) => (
      ui.Button
        ? E(ui.Button, props)
        : E('button', { type: 'button', className: cls('bw-btn', props.variant === 'primary' && 'bw-btn-primary'), onClick: props.onClick, disabled: props.disabled }, props.children)
    )

    function TextDialog({ title, hint, initial, confirmLabel, onConfirm, onClose, t }) {
      const [value, setValue] = React.useState(initial)
      const inputRef = React.useRef(null)
      React.useEffect(() => { if (inputRef.current) { inputRef.current.focus(); inputRef.current.select() } }, [])
      const commit = () => onConfirm(value)
      return E(ui.Modal, {
        open: true,
        onClose,
        closeLabel: t('close'),
        title,
        footer: E('div', { className: 'bw-modal-actions' },
          E(BTN, { variant: 'outline', onClick: onClose }, t('cancel')),
          E(BTN, { variant: 'primary', onClick: commit }, confirmLabel || t('confirm')),
        ),
      },
        E('div', { className: 'bw-modal-body' },
          E('div', { className: 'bw-field' },
            E('input', {
              ref: inputRef,
              className: 'bw-input',
              value,
              onChange: (e) => setValue(e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter') commit() },
            }),
            hint ? E('div', { className: 'bw-hint' }, hint) : null,
          ),
        ),
        StyleNode(),
      )
    }

    function ConfirmDialog({ title, body, confirmLabel, onConfirm, onClose, t }) {
      return E(ui.Modal, {
        open: true,
        onClose,
        closeLabel: t('close'),
        title,
        footer: E('div', { className: 'bw-modal-actions' },
          E(BTN, { variant: 'outline', onClick: onClose }, t('cancel')),
          E(BTN, { variant: 'primary', onClick: onConfirm }, confirmLabel || t('confirm')),
        ),
      }, E('div', { className: 'bw-modal-body' }, E('div', { className: 'bw-hint' }, body)), StyleNode())
    }

    /**
     * One picker over the official primitives Menu, used wherever this plugin
     * would otherwise reach for a native <select> / <datalist>.
     *
     * WHY NOT NATIVE: the OS draws a native select's popup itself, so over this
     * plugin's translucent panel it comes back as a light system list that
     * ignores the theme entirely. dsh-ide-git hit the same defect twice and
     * replaced its selects with a button-over-menu for exactly that reason (see
     * the RepoSelect / FilterSelect notes there) — but it had to lay that menu
     * out INSIDE the panel, because dsh-better-sidebar declares
     * `contain: layout` and would strand a portal off-screen. This plugin sits
     * in a native DSH sidebar slot with no such constraint, so it can use the
     * real primitives Menu: official look and keyboard model, portal above the
     * modal (z-index 1100 vs 1000), and its own scrolling list — which the
     * workspace x session target list needs.
     *
     * Degradation: callers keep a native control for hosts whose primitives
     * have no Menu, so picking never becomes impossible.
     */

    function MenuPicker({ options, value, onPick, placeholder, chevronOnly, title, t }) {
      const [open, setOpen] = React.useState(false)
      const list = Array.isArray(options) ? options : []
      let current = null
      for (const option of list) { if (String(option.value) === String(value)) { current = option; break } }
      const chevron = icon('IconChevronDownOutline14', 14)
      return E(ui.Menu, {
        open,
        onClose: () => { setOpen(false) },
        items: list.map((option) => ({ id: String(option.value), label: String(option.label) })),
        selectedId: current === null ? undefined : String(current.value),
        onSelect: (id) => { setOpen(false); onPick(id) },
        align: 'start',
        dense: true,
        portal: true,
        className: cls('bw-menu-block', chevronOnly && 'bw-menu-inline'),
        anchor: E('button', {
          type: 'button',
          className: cls('bw-select', chevronOnly && 'bw-select-icon'),
          title: title === undefined ? undefined : title,
          onClick: () => setOpen(v => !v),
        },
          chevronOnly ? null : E('span', { className: 'bw-select-label' }, current === null ? (placeholder || '') : String(current.label)),
          E('span', { className: 'bw-select-chevron' }, chevron || '\u25be')),
      })
    }

    /**
     * "Move to group…": the discoverable front door for the name-projection
     * grouping this plugin has always had (no empty groups — moving an entry
     * just rewrites its title prefix). Two shapes share one dialog:
     * - a free target (the header "New group" button, or a row drop on it)
     *   locks the entry and only asks for the group name;
     * - the picker shape (header button click) asks which entry first.
     * Both dropdowns are MenuPicker (see its note): a native select's popup and
     * a native datalist's suggestions are drawn by the OS and ignore the panel
     * theme, which is exactly what users reported here.
     */
    function GroupDialog({ title, hint, initial, targets, groupPaths, onConfirm, onClose, t }) {
      const hasTargets = Array.isArray(targets) && targets.length > 0
      const [value, setValue] = React.useState(initial || '')
      const [targetValue, setTargetValue] = React.useState(hasTargets ? targets[0].value : '')
      const inputRef = React.useRef(null)
      React.useEffect(() => { if (inputRef.current) { inputRef.current.focus(); inputRef.current.select() } }, [])
      const commit = () => onConfirm(hasTargets ? targetValue : undefined, value)
      const hintList = Array.isArray(groupPaths) ? groupPaths.filter((p) => p !== '') : []
      const menuReady = typeof ui.Menu === 'function'
      return E(ui.Modal, {
        open: true,
        onClose,
        closeLabel: t('close'),
        title,
        footer: E('div', { className: 'bw-modal-actions' },
          E(BTN, { variant: 'outline', onClick: onClose }, t('cancel')),
          E(BTN, { variant: 'primary', onClick: commit }, t('confirm')),
        ),
      },
        E('div', { className: 'bw-modal-body' },
          hasTargets
            ? E('div', { className: 'bw-field' },
              menuReady
                ? E(MenuPicker, {
                  options: targets.map((item) => ({ value: item.value, label: item.label })),
                  value: targetValue,
                  onPick: setTargetValue,
                  t,
                })
                : E('select', {
                  className: 'bw-input',
                  defaultValue: targets[0].value,
                  onChange: (e) => setTargetValue(e.target.value),
                }, targets.map((item) => E('option', { key: String(item.value), value: String(item.value) }, item.label))),
            )
            : null,
          E('div', { className: 'bw-field' },
            E('div', { className: 'bw-combo' },
              E('input', {
                ref: inputRef,
                className: 'bw-input',
                value,
                onChange: (e) => setValue(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') commit() },
              }),
              // The old datalist's suggestions, as a real menu: one chevron
              // button beside the field. Typing a brand-new group name still
              // works exactly as before.
              (menuReady && hintList.length > 0)
                ? E(MenuPicker, {
                  options: hintList.map((path) => ({ value: path, label: path })),
                  value,
                  onPick: setValue,
                  chevronOnly: true,
                  title: t('group.pick'),
                  t,
                })
                : null,
            ),
            hint ? E('div', { className: 'bw-hint' }, hint) : null,
          ),
        ),
        StyleNode(),
      )
    }

    /**
     * "Change workspace default preset" (v0.32.0): a workspace's default
     * preset IS the agentPreset projection of its standing BLANK session, so
     * this dialog reads the preset roster (the same remote channel the
     * official hero chip reads) and swaps that blank's composition. Without a
     * blank the workspace follows the GLOBAL default — say so instead of
     * promising an edit; a host refusal surfaces inline with its own reason.
     * applyPreset is null exactly when no blank exists (or the face is
     * absent); the roster is a feature-probed plugin-side read.
     */
    /* BUILT-IN preset id → this plugin's dictionary key. Mirrors the official
     * display fold (agent-preset-registry display.ts isBuiltInPreset: built-ins
     * publish NO name) because that registry package is not on the client boot
     * graph and cannot be required here. Custom presets keep their authored
     * name; the id itself is the last-resort fallback. Host-follow: delete this
     * fold and require the official one once it ships on the boot graph. */
    const BUILT_IN_PRESET_LABEL_KEYS = {
      standard: 'presetStandardName',
      ptc: 'presetPtcName',
      minimal: 'presetMinimalName',
      cordis: 'presetCordisName',
    }
    const presetDisplayLabel = (row, t) => {
      if (row && row.name === undefined && BUILT_IN_PRESET_LABEL_KEYS[row.id] !== undefined) return t(BUILT_IN_PRESET_LABEL_KEYS[row.id])
      return (row && row.name) || (row && row.id) || ''
    }

    function WorkspacePresetDialog({ applyPreset, hasBlank, loadRoster, current, onApplied, onClose, t }) {
      const editable = typeof applyPreset === 'function' && hasBlank !== false
      const menuReady = typeof ui.Menu === 'function'
      const [status, setStatus] = React.useState('loading') // loading | ready | error
      const [rows, setRows] = React.useState([])
      const [picked, setPicked] = React.useState('')
      const [errorText, setErrorText] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      React.useEffect(() => {
        if (typeof loadRoster !== 'function') { setStatus('error'); setErrorText(t('wsPreset.loadFailed')); return undefined }
        let alive = true
        Promise.resolve().then(loadRoster).then((roster) => {
          if (!alive) return
          if (!roster || !roster.ok) {
            setStatus('error')
            setErrorText(roster && roster.error ? String(roster.error) : t('wsPreset.loadFailed'))
            return
          }
          // Selector discipline (official preset picker): broken rows drop.
          const list = (Array.isArray(roster.presets) ? roster.presets : [])
            .filter((row) => row && row.id && row.broken !== true)
          setRows(list)
          // Pre-pick the workspace's CURRENT preset, like the official chip
          // shows the live selection; unknown (projection not loaded yet)
          // leaves confirm disabled until the user picks one.
          if (current && list.some((row) => row.id === current)) setPicked(current)
          setStatus('ready')
        }, (reason) => {
          if (!alive) return
          setStatus('error')
          setErrorText(reason instanceof Error ? reason.message : String(reason || t('wsPreset.loadFailed')))
        })
        return () => { alive = false }
      }, [])
      const nameOf = (id) => {
        for (const row of rows) { if (row.id === id) return presetDisplayLabel(row, t) }
        return id
      }
      const options = rows.map((row) => ({
        value: row.id,
        label: presetDisplayLabel(row, t) + (row.isDefault ? ' (' + t('wsPreset.globalDefault') + ')' : ''),
      }))
      const commit = () => {
        if (busy || !picked) { onClose(); return }
        // Picking the CURRENT preset is a no-op: no host round-trip, just close.
        if (picked === current) { onClose(); return }
        setBusy(true)
        setErrorText('')
        Promise.resolve().then(() => applyPreset(picked)).then((result) => {
          if (result && result.ok) { onApplied(); onClose(); return }
          setBusy(false)
          setErrorText(result && result.refusal ? String(result.refusal) : t('wsPreset.loadFailed'))
        }, (reason) => {
          setBusy(false)
          setErrorText(reason instanceof Error ? reason.message : String(reason || t('wsPreset.loadFailed')))
        })
      }
      // No standing draft → the confirm PREPARES one with the picked preset
      // (see the ws-preset menu branch); the hint line spells that out.
      const currentLine = !editable ? t('wsPreset.createHint')
        : current ? t('wsPreset.current') + ': ' + nameOf(current)
          : t('wsPreset.currentUnknown')
      return E(ui.Modal, {
        open: true,
        onClose,
        closeLabel: t('close'),
        title: t('wsPreset.title'),
        footer: E('div', { className: 'bw-modal-actions' },
          E(BTN, { variant: 'outline', onClick: onClose, disabled: busy }, t('cancel')),
          E(BTN, { variant: 'primary', onClick: commit, disabled: busy || !picked || picked === current }, t('confirm')),
        ),
      },
        E('div', { className: 'bw-modal-body' },
          status === 'error' ? E('div', { className: 'bw-error-text', role: 'alert' }, errorText) : null,
          status === 'ready' ? (
            rows.length === 0
              ? E('div', { className: 'bw-hint' }, t('wsPreset.empty'))
              : E('div', { className: 'bw-field' },
                menuReady
                  ? E(MenuPicker, { options, value: picked, onPick: setPicked, t })
                  : E('select', {
                    className: 'bw-input',
                    value: picked,
                    onChange: (e) => setPicked(e.target.value),
                  }, rows.map((row) => {
                    const option = options.find((item) => item.value === row.id)
                    return E('option', { key: row.id, value: row.id }, option ? option.label : row.id)
                  })),
              )
          ) : null,
          E('div', { className: 'bw-hint' }, currentLine),
          status === 'ready' && errorText !== ''
            ? E('div', { className: 'bw-error-text', role: 'alert' }, errorText)
            : null,
        ),
        StyleNode(),
      )
    }

    /**
     * Render crash insurance: dsh boots all-or-nothing (one failed entry
     * fails the whole web boot) and React unmounts the root on an uncaught
     * render error — so our registrations render behind this boundary and a
     * bug degrades to "region renders nothing", never a blank application.
     */
    class QuietBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }
      static getDerivedStateFromError() {
        return { failed: true }
      }
      componentDidCatch(error, info) {
        console.error('[dsh-better-workspace] render error (region degraded to empty)', error, info)
      }
      render() {
        return this.state.failed ? null : this.props.children
      }
    }




    /* ============================== rows ============================== */

    /** Folder glyph variants from the primitives family (solid / outline / hidden). */
    /**
     * Custom icon value → glyph: legacy slots (solid/outline/none) or any
     * primitives icon name, resolved through ICON_ALIASES so a value persisted
     * before a host renamed its icon set still renders something.
     */
    const iconOf = (mode, expanded) => {
      if (!mode || mode === 'none') return null
      if (mode === 'solid') return icon(expanded ? 'IconFolderOpen16' : 'IconFolderClose16')
      if (mode === 'outline') return icon('IconFolderOpenOutline16')
      return icon(resolveIconName(mode))
    }

    const colorToRgb = (hex) => {
      if (!hex) return null
      const m = /^#?([0-9a-fA-F]{6})$/.exec(hex)
      if (!m) return null
      const v = parseInt(m[1], 16)
      return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
    }
    const rgbToHex = (r, g, b) => '#' + [r, g, b]
      .map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('')

    /* ---------- auto palette slots + theme resolution (v0.25.0, pure) ---------- */
    /**
     * Two palettes, one slot table — the "auto color" of a row is stored as the
     * SLOT TOKEN (`auto:3`), never as a hex. Rendering resolves it against the
     * live theme, so a theme flip re-colours every auto-assigned row with no
     * migration, no rewrite of stored data and no cross-device mismatch (the
     * host settings copy carries the token, and each device paints its own
     * theme). Manual colours stay plain hex and are never touched.
     *
     * APPEND-ONLY, like ICON_CHOICES / ICON_ALIASES: a stored token must keep
     * resolving forever, so never reorder or delete a slot (an out-of-range index
     * clamps to slot 0 rather than rendering nothing).
     *
     * Contrast rule: each slot's LIGHT colour clears WCAG **4.5 (normal-text AA)**
     * against the measured light row surface, and each slot's DARK colour clears
     * 4.5 against the measured dark row surface. Backgrounds are not guesses —
     * they were read off a live instance (see CHANGELOG v0.25.0): light
     * `--dsw-alias-bg-base` #ffffff with a hover/current overlay around #f7f8fa,
     * dark base #151517 with tokens up to #2c2c2e. The pairs below are computed
     * against the CONSERVATIVE ends (#ebedf0 light, #2c2c2e dark), which is why
     * the numbers in the comments sit above 5.0 — on the real surfaces they are
     * higher still. Change a hex ⇒ re-run the contrast test in tests/smoke.mjs.
     */
    const AUTO_COLOR_SLOTS = [
      { name: 'red', light: '#c40d00', dark: '#ff7369' }, // h=4   5.26 / 5.25
      { name: 'amber', light: '#965000', dark: '#f08000' }, // h=32  5.20 / 5.17
      { name: 'lime', light: '#496e00', dark: '#74ad00' }, // h=80  5.10 / 5.12
      { name: 'green', light: '#007330', dark: '#00b54b' }, // h=145 5.12 / 5.12
      { name: 'teal', light: '#006e65', dark: '#00b0a1' }, // h=175 5.24 / 5.13
      { name: 'cyan', light: '#006a85', dark: '#00abd6' }, // h=192 5.27 / 5.17
      { name: 'sky', light: '#0065ad', dark: '#24a4ff' }, // h=205 5.17 / 5.20
      { name: 'blue', light: '#0055e8', dark: '#669eff' }, // h=218 5.17 / 5.24
      { name: 'indigo', light: '#5938ff', dark: '#a28fff' }, // h=250 5.21 / 5.25
      { name: 'violet', light: '#8700fc', dark: '#c480ff' }, // h=272 5.21 / 5.23
      { name: 'magenta', light: '#b50097', dark: '#ff59e3' }, // h=310 5.25 / 5.17
      { name: 'pink', light: '#c40052', dark: '#ff69a7' }, // h=335 5.16 / 5.20
      { name: 'grey', light: '#5e6268', dark: '#9b9ea4' }, // h=220 5.23 / 5.19
    ]
    /** The values the shuffle bag draws — slot tokens, not colours. */
    const AUTO_COLOR_TOKENS = AUTO_COLOR_SLOTS.map((slot, index) => 'auto:' + index)
    const AUTO_TOKEN_RE = /^auto:(\d+)$/
    const isAutoColorToken = (value) => typeof value === 'string' && AUTO_TOKEN_RE.test(value)
    /**
     * Token → hex for one theme. `dark` is explicit so the same function serves
     * rendering (live flag), tests (both themes) and the pickers (preview).
     */
    const resolveAutoColor = (token, dark) => {
      const match = AUTO_TOKEN_RE.exec(typeof token === 'string' ? token : '')
      if (!match) return ''
      const index = Number(match[1])
      // Append-only table: an unknown index clamps to slot 0 instead of painting
      // an invalid CSS colour (a row must never end up colourless by accident).
      const slot = AUTO_COLOR_SLOTS[index] || AUTO_COLOR_SLOTS[0]
      if (!slot) return ''
      return dark === true ? slot.dark : slot.light
    }
    /** Any stored colour value → the hex to paint: tokens resolve, hexes pass. */
    const resolveColorValue = (value, dark) => {
      if (typeof value !== 'string' || value === '') return ''
      return isAutoColorToken(value) ? resolveAutoColor(value, dark === undefined ? autoThemeDarkNow() : dark) : value
    }
    /* ---------- end of the auto palette slot block ---------- */


    /* ------------------- appearance: defaults + outline ------------------- */

    // Text outline. Width and color are DERIVED, never hand-picked: an outline
    // only helps when it contrasts with the label, and the label color is
    // whatever the theme — or a background plugin's light/dark switch — hands
    // us at that moment. contrastStrokeColor() reads the effective font color
    // and returns the opposite pole; rows without a custom color inherit
    // --bw-stroke-color, sampled from the live computed style (see the sampler
    // in BetterBrowser) so a palette flip needs no React render.
    // The slider is the rim the eye actually sees (0.5..2px). strokeStyleOf
    // paints twice that because paint-order hides the inner half of the band.
    const STROKE_MAX = 2
    // The outline color defaults to a plain gray: it reads on light and dark
    // backgrounds alike without shouting like pure black/white. "auto" derives
    // the contrasting pole from the font color instead.
    // Since v0.31.0 the outline SHIPS OFF: on a clean theme it reads as
    // embossed noise, and only a background image ever needed it. The legacy
    // ON default survives for existing installs through readAppearance (the
    // workspaceSlashOf pattern: hydration runs only when a snapshot exists,
    // so a missing appearance record means "this browser predates the flip"
    // and keeps the outline it was built with). Fresh installs never hydrate;
    // createViewStore's init bakes this default into prefs.appearance.
    const DEFAULT_APPEARANCE = { color: '', glow: 0, weight: 0, shadow: false, stroke: false, strokeWidth: 1, strokeColor: '#808080' }
    const APPEARANCE_FIELDS = ['color', 'glow', 'weight', 'shadow', 'stroke', 'strokeWidth', 'strokeColor']
    const clampStrokeWidth = (raw) => {
      const n = Number(raw)
      if (!isFinite(n) || n <= 0) return DEFAULT_APPEARANCE.strokeWidth
      return Math.min(STROKE_MAX, Math.max(0.5, Math.round(n * 2) / 2))
    }
    // Persisted values arrive from older plugin versions and from the other
    // surface: every read tolerates missing keys and falls back to the default
    // (hydration replaces state wholesale — the 0.9.x hard rule). For stroke
    // the fallback is the LEGACY ON, not DEFAULT_APPEARANCE.stroke: a missing
    // key means a snapshot from before v0.31.0, and those builds shipped the
    // outline enabled — an upgrade must not silently restyle an existing tree.
    const readAppearance = (raw) => {
      const src = raw && typeof raw === 'object' ? raw : {}
      return {
        color: typeof src.color === 'string' ? src.color : '',
        glow: Math.max(0, Number(src.glow) || 0),
        weight: Number(src.weight) || 0,
        shadow: src.shadow === true,
        stroke: src.stroke !== false,
        strokeWidth: src.strokeWidth === undefined ? DEFAULT_APPEARANCE.strokeWidth : clampStrokeWidth(src.strokeWidth),
        strokeColor: typeof src.strokeColor === 'string' && src.strokeColor !== '' ? src.strokeColor : DEFAULT_APPEARANCE.strokeColor,
      }
    }
    // A row's own entry overrides the default appearance FIELD BY FIELD, so a
    // row customized before this version (no stroke key) still inherits the
    // effective base — the legacy ON on upgraded installs, the shipped OFF on
    // fresh ones — instead of being reset to a different era's look.
    const mergeAppearance = (base, entry) => {
      if (!entry || typeof entry !== 'object') return readAppearance(base)
      const merged = { ...base }
      for (const field of APPEARANCE_FIELDS) {
        if (entry[field] !== undefined) merged[field] = entry[field]
      }
      return readAppearance(merged)
    }
    const parseCssColor = (css) => {
      const text = String(css || '')
      const rgb = /^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)/.exec(text)
      if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
      const srgb = /^color\(srgb\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)/.exec(text)
      if (srgb) return [Number(srgb[1]) * 255, Number(srgb[2]) * 255, Number(srgb[3]) * 255]
      return null
    }
    const relativeLuminance = (rgb) => {
      const [r, g, b] = rgb.map((channel) => {
        const s = Math.max(0, Math.min(255, Number(channel) || 0)) / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    // WCAG contrast against both poles: the outline takes whichever of black /
    // white stands out more from the label color.
    const contrastStrokeColor = (rgb) => {
      if (!rgb) return '#000000'
      const luminance = relativeLuminance(rgb)
      return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? '#000000' : '#ffffff'
    }
    const STROKE_FALLBACK = 'var(--bw-stroke-color, rgba(0,0,0,.75))'
    const STROKE_AUTO = 'auto'
    // A picked color wins; "auto" derives the contrasting pole from the row's
    // font color — computed in JS when the row carries one, read from the
    // sampled --bw-stroke-color variable otherwise (so a theme or background
    // plugin flip needs no render).
    const strokeColorOf = (appearance) => {
      const picked = appearance && typeof appearance.strokeColor === 'string' && appearance.strokeColor !== ''
        ? appearance.strokeColor
        : DEFAULT_APPEARANCE.strokeColor
      if (picked === STROKE_AUTO) {
        const fontColor = resolveColorValue(appearance.color)
        const rgb = fontColor ? colorToRgb(fontColor) : null
        return rgb ? contrastStrokeColor(rgb) : STROKE_FALLBACK
      }
      return colorToRgb(picked) ? picked : DEFAULT_APPEARANCE.strokeColor
    }
    // paint-order keeps the stroke UNDER the fill so the glyph does not thin out
    // — the whole point of an outer outline. The price is half the band:
    // -webkit-text-stroke centres it on the outline and the fill covers the inner
    // half, so the painted width must be TWICE the rim the slider promises.
    // Painting the configured value (0.10.x) left a 0.5px rim that antialiasing
    // blended away into a pale, uneven edge.
    //
    // 0.11.1 replaced this with eight offset glyph copies. It measured better and
    // looked worse: eight directions are only four diagonal samples, so every
    // slope and curve came out as a string of detached blocks instead of a filled
    // rim. A geometric stroke is continuous by construction — it really is a path
    // stroke — so the answer is to give it enough width to survive antialiasing,
    // not to fake it out of copies.
    const strokeStyleOf = (appearance) => {
      if (!appearance || appearance.stroke === false) return null
      return {
        WebkitTextStrokeWidth: clampStrokeWidth(appearance.strokeWidth) * 2 + 'px',
        WebkitTextStrokeColor: strokeColorOf(appearance),
        paintOrder: 'stroke fill',
      }
    }

    function FolderRow({ node, depth, expanded, onToggle, onContextMenu, dropHalf, dropInto, dragEvents, custStyle, iconMode, pulse, active, dataRowKey, t }) {
      const total = countWorkspaces(node)
      const iconEl = iconOf(iconMode, expanded)
      // v0.37.6: the per-state pick rides in custStyle as --bw-pulse-<state>;
      // a state the row (or its recurse ancestor) left unset falls back to
      // the official color.
      const pulseColor = pulse ? ((custStyle && custStyle['--bw-pulse-' + pulse]) || PULSE_COLORS[pulse] || PULSE_COLORS.ongoing) : null
      // Hidden status dots breathe on the icon; with the icon hidden (mode
      // "none" or a missing primitive) the official StateDot stands in.
      const iconChild = pulse
        ? E(PulseGlow, { state: pulse, color: pulseColor }, iconEl || (typeof ui.StateDot === 'function' ? E(ui.StateDot, { state: pulse, size: 10 }) : null))
        : iconEl
      return E('div', {
        // dropHalf (v0.36.1): project-group ROW drags reorder by halves, the
        // same affordance workspace rows already use; bin drops keep the
        // whole-row dropInto highlight.
        className: cls('bw-row', 'bw-container-row', dropHalf === 'before' && 'bw-drop-before', dropHalf === 'after' && 'bw-drop-after', dropInto && 'bw-drop-into', dropInto && 'bw-drop-into-strong'),
        'data-row-key': dataRowKey,
        style: { '--bw-indent': (depth * 12) + 'px', ...(custStyle || {}), ...(pulseColor ? { '--bw-pulse-color': pulseColor } : null) },
        onClick: onToggle,
        onContextMenu: onContextMenu,
        role: 'treeitem',
        'aria-expanded': expanded,
        ...(dragEvents || {}),
      },
        // Official projectRow duality (Rows.module.css): the chevron hides
        // until hover, swapping in for the folder glyph; the arrow spins
        // open with the row.
        E('span', { className: cls('bw-chevron', expanded && 'bw-chevron-open') }, E('span', { className: 'bw-arrow' }, icon('IconTriangleRightFill14', 14))),
        E('span', { className: cls('bw-row-icon', 'bw-folder-cell', active && !pulse && 'bw-folder-active') }, iconChild),
        // A row that already carries a custom label glow breathes in sync.
        E('span', { className: cls('bw-row-label', pulse && custStyle && custStyle.textShadow && 'bw-pulse-text') }, node.name),
        total > 0 ? E('span', { className: 'bw-row-count' }, String(total)) : null,
      )
    }

    function WorkspaceRow({ workspace, depth, count, sessionsOpen, onToggle, onStart, onContextMenu, currentInside, menuOpen, dropHalf, dropInto, dragEvents, custStyle, iconMode, pulse, newSessionLabel, newSessionAria, hoverBody, dataRowKey, t, alias }) {
      const iconEl = iconOf(iconMode, sessionsOpen)
      // v0.37.6: same per-state pick as FolderRow (see the note there).
      const pulseColor = pulse ? ((custStyle && custStyle['--bw-pulse-' + pulse]) || PULSE_COLORS[pulse] || PULSE_COLORS.ongoing) : null
      const iconChild = pulse
        ? E(PulseGlow, { state: pulse, color: pulseColor }, iconEl || (typeof ui.StateDot === 'function' ? E(ui.StateDot, { state: pulse, size: 10 }) : null))
        : iconEl
      let row = E('div', {
        className: cls('bw-row', 'bw-container-row', menuOpen && 'menu-open', dropHalf === 'before' && 'bw-drop-before', dropHalf === 'after' && 'bw-drop-after', dropInto && 'bw-drop-into', dropInto && 'bw-drop-into-strong'),
        'data-row-key': dataRowKey,
        style: { '--bw-indent': (depth * 12) + 'px', ...(custStyle || {}), ...(pulseColor ? { '--bw-pulse-color': pulseColor } : null) },
        onClick: onToggle,
        onContextMenu: onContextMenu,
        role: 'treeitem',
        'aria-expanded': sessionsOpen,
        ...(dragEvents || {}),
      },
        // Official projectRow duality (Rows.module.css): the chevron hides
        // until hover, swapping in for the folder glyph; the arrow spins
        // open with the row; a subtree holding the current session tints
        // the folder glyph blue (folderActive), not the whole row.
        E('span', { className: cls('bw-chevron', sessionsOpen && 'bw-chevron-open') }, E('span', { className: 'bw-arrow' }, icon('IconTriangleRightFill14', 14))),
        E('span', { className: cls('bw-row-icon', 'bw-folder-cell', currentInside && !pulse && 'bw-folder-active') }, iconChild),
        // Workspace alias (v0.38.0): the 【简称】 prefix renders BEFORE the
        // leaf in the user's accent color; the row tooltip carries it too.
        E('span', { className: cls('bw-row-label', pulse && custStyle && custStyle.textShadow && 'bw-pulse-text'), title: (alias ? '【' + alias + '】' : '') + (workspace.title || workspace.leaf) },
          alias ? E('span', { className: 'bw-ws-alias' }, '【' + alias + '】') : null,
          workspace.leaf,
        ),
        count > 0 ? E('span', { className: 'bw-row-count' }, String(count)) : null,
        // The in-row ellipsis is retired (mirrors the session-row decision):
        // the ctx surface is the right-click path; hover keeps only the
        // new-session affordance.
        E('span', { className: 'bw-row-actions', onClick: (e) => e.stopPropagation() },
          E('button', {
            type: 'button',
            className: 'bw-row-btn',
            'aria-label': newSessionLabel || t('session.new'),
            'aria-keyshortcuts': newSessionAria,
            title: newSessionLabel || t('session.new'),
            onClick: (e) => { e.stopPropagation(); onStart() },
          }, icon('IconNewChatOutline16')),
        ),
      )
      // Official workspace hover card (Rows.tsx WorkspaceHoverContent): the
      // full label plus the abbreviated path. Workspace rows carry no
      // createdAt here, so the created line is absent.
      if (typeof ui.HoverCard === 'function' && typeof hoverBody === 'function') {
        row = E(ui.HoverCard, { key: 'hover', anchor: row, content: hoverBody(workspace), openDelayMs: 800, grouped: true })
      }
      return row
    }

    // Official status priority: pending interaction > running > running
    // subagents > completed reminder; idle rows show no dot at all.
    const sessionStateOf = (row) => {
      if (!row) return null
      if (row.pending === 'approval' || row.pending === 'plan-review' || row.pending === 'question') return 'warning'
      if (row.running || row.subagents > 0) return 'ongoing'
      if (row.completed) return 'done'
      return null
    }

    /**
     * Status breathing light (preference-controlled, default ON): status dots
     * hidden by a collapse bubble outward to the nearest visible container
     * row. Workspace/folder rows breathe on their icon (drop-shadow glow in
     * the status color; a hidden/no icon falls back to the official StateDot);
     * session-group rows carry a breathing StateDot in front of the label.
     * Colors mirror the official dots: warning amber > ongoing blue > done
     * green, so the glow always matches the lamp it relays.
     */
    const PULSE_RANK = { warning: 3, ongoing: 2, done: 1 }
    const PULSE_COLORS = { warning: '#d29922', ongoing: '#5b8def', done: '#3fb950' }
    // v0.37.5 Customize picker presets: the three official state colors first,
    // then three distinct hues. The free color input covers everything else.
    const PULSE_PRESETS = ['#3fb950', '#d29922', '#5b8def', '#e5534b', '#a371f7', '#f778ba']
    const PULSE_STATES = ['warning', 'ongoing', 'done']
    // v0.37.6: a pick is PER-STATE now — { warning?, ongoing?, done?, recurse }
    // with hex-validated values; unset states follow the official colors. The
    // v0.37.5 shape (a single hex string pinning every state) still reads.
    // `recurse` extends the pick to the row's descendants; it only means
    // something on rows that HAVE descendants (folder / project-group).
    const pulsePickOf = (entry) => {
      const raw = entry && entry.pulse
      const out = {}
      if (typeof raw === 'string') {
        if (!colorToRgb(raw)) return null
        out.warning = raw
        out.ongoing = raw
        out.done = raw
      } else if (raw && typeof raw === 'object') {
        for (const state of PULSE_STATES) {
          if (typeof raw[state] === 'string' && colorToRgb(raw[state])) out[state] = raw[state]
        }
        if (raw.recurse === true) out.recurse = true
      } else {
        return null
      }
      return PULSE_STATES.some((state) => out[state]) || out.recurse ? out : null
    }
    // Dialog draft shape: every field present, invalid values blanked.
    const normalizePulseDraft = (raw) => {
      const pick = pulsePickOf({ pulse: raw }) || {}
      return {
        warning: pick.warning || '',
        ongoing: pick.ongoing || '',
        done: pick.done || '',
        recurse: pick.recurse === true,
      }
    }
    // "Unchanged" comparison for the commit-as-null decision.
    const samePulseDraft = (a, b) => {
      const x = a && typeof a === 'object' ? a : {}
      const y = b && typeof b === 'object' ? b : {}
      return PULSE_STATES.every((state) => (x[state] || '') === (y[state] || '')) && !!x.recurse === !!y.recurse
    }
    // Commit shape: absent keys ARE "follow status"; an empty pick commits as
    // undefined so the whole key disappears from the styling entry.
    const pulseEntryFromDraft = (draft) => {
      const src = draft && typeof draft === 'object' ? draft : {}
      const out = {}
      for (const state of PULSE_STATES) {
        if (typeof src[state] === 'string' && colorToRgb(src[state])) out[state] = src[state]
      }
      if (src.recurse === true) out.recurse = true
      return PULSE_STATES.some((state) => out[state]) || out.recurse ? out : undefined
    }
    const pulseRank = (state) => (state ? (PULSE_RANK[state] || 0) : 0)

    // v0.39.0: per-row SORT setting (Customize dialog → 排序). Stored on the
    // styling entry as `sort: { by: 'manual' | 'updated', recurse?: true }`.
    //   by 'updated' = children ordered by the latest activity in their subtree
    //                  (newest first); 'manual' = the existing order.
    //   recurse      = the same rule flows down to descendants (a descendant's
    //                  own pick overrides it).
    // Absent key = inherit from the nearest recurse-marked ancestor (or manual
    // at the top). Draft shape: { by: '' | 'manual' | 'updated', recurse }.
    const sortPickOf = (entry) => {
      const raw = entry && entry.sort
      if (!raw || typeof raw !== 'object') return null
      if (raw.by !== 'manual' && raw.by !== 'updated') return null
      const out = { by: raw.by }
      if (raw.recurse === true) out.recurse = true
      return out
    }
    const normalizeSortDraft = (raw) => {
      const pick = sortPickOf({ sort: raw }) || {}
      return { by: pick.by || '', recurse: pick.recurse === true }
    }
    const sameSortDraft = (a, b) => {
      const x = a && typeof a === 'object' ? a : {}
      const y = b && typeof b === 'object' ? b : {}
      return (x.by || '') === (y.by || '') && !!x.recurse === !!y.recurse
    }
    const sortEntryFromDraft = (draft) => {
      const src = draft && typeof draft === 'object' ? draft : {}
      if (src.by !== 'manual' && src.by !== 'updated') return undefined
      const out = { by: src.by }
      if (src.recurse === true) out.recurse = true
      return out
    }

    // `color` (v0.37.5): a row's Customize "status glow" pick. The span's own
    // inline var would shadow any row-level override, so the pick must arrive
    // here explicitly — absent, the official state color applies.
    // `backdrop` (v0.37.10): adds a faint SOLID disc behind the children that
    // swells and fades with the same period. A drop-shadow halo alone is
    // nearly invisible on a light theme's white background (the session-row
    // running spinner is a thin ring — its halo vanished), a real tinted disc
    // reads on both themes without touching the row background.
    function PulseGlow({ state, color, backdrop, children }) {
      return E('span', {
        className: cls('bw-pulse', backdrop && 'bw-pulse-backdrop'),
        style: { '--bw-pulse-color': color || PULSE_COLORS[state] || PULSE_COLORS.ongoing },
      }, children)
    }

    // v0.37.11: RUNNING now bubbles outward exactly like pending-amber and
    // done-green — a collapsed workspace whose hidden sessions are running
    // breathes blue on its icon (same drop-shadow treatment, same priority
    // slot: pending > running > done). The old "running never relays" filter
    // (relayStateOf) is retired: the user retired the decision on 2026-11-18
    // ("这个我不记得我说过,你帮忙加一下吧,就和已完成/待审批一样的效果") — the
    // running ring already breathes ON the session row, and with the
    // v0.37.10 backdrop disc it is no longer the noisy blur it once was.
    // The settings-card hint always promised 运行蓝 in the relay list; the
    // implementation finally matches the copy.

    // Official title marquee (Rows.tsx useTitleMarquee): on hover an
    // overflowing title scrolls at the shipped constant speed so the hidden
    // tail becomes readable; scroll progress is exposed through data
    // attributes that drive the CSS edge-fade masks. Reduced motion jumps
    // straight to the end; leaving the row resets instantly.
    const MIN_TITLE_REVEAL_PX = 8
    const TITLE_MARQUEE_PX_PER_MS = 0.03
    const marqueePlace = (title, left, range) => {
      if (!title) return
      if (typeof title.scrollTo === 'function') title.scrollTo({ left, behavior: 'instant' })
      else title.scrollLeft = left
      if (left > 0) title.dataset.scrolled = ''
      else delete title.dataset.scrolled
      if (left < range) title.dataset.clipped = ''
      else delete title.dataset.clipped
    }
    function useTitleMarquee() {
      const titleRef = React.useRef(null)
      const frameRef = React.useRef(0)
      React.useEffect(() => () => {
        if (frameRef.current) cancelAnimationFrame(frameRef.current)
        frameRef.current = 0
      }, [])
      const onPointerEnter = () => {
        const title = titleRef.current
        if (!title) return
        const range = title.scrollWidth - title.clientWidth
        if (!(range > MIN_TITLE_REVEAL_PX)) return
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          marqueePlace(title, range, range)
          return
        }
        let position = 0
        let previous = performance.now()
        const step = (timestamp) => {
          position = Math.min(position + (timestamp - previous) * TITLE_MARQUEE_PX_PER_MS, range)
          previous = timestamp
          marqueePlace(titleRef.current, position, range)
          if (position < range) frameRef.current = requestAnimationFrame(step)
        }
        frameRef.current = requestAnimationFrame(step)
      }
      const onPointerLeave = () => {
        if (frameRef.current) cancelAnimationFrame(frameRef.current)
        frameRef.current = 0
        const title = titleRef.current
        if (!title) return
        marqueePlace(title, 0, 0)
        delete title.dataset.scrolled
        delete title.dataset.clipped
      }
      return { titleRef, onPointerEnter, onPointerLeave }
    }

    function SessionRow({ node, depth, current, onOpen, onContextMenu, now, dropHalf, dragEvents, custStyle, breathing, sessionActions, scheduleSeat, dataRowKey, t }) {
      const state = sessionStateOf(node)
      const status = state === null ? null : {
        state,
        title: state === 'warning'
          ? t('status.' + (node.pending === 'plan-review' ? 'planReview' : node.pending))
          : state === 'ongoing'
            ? (node.running ? t('status.running') : t('status.subagents', { n: node.subagents }))
            : t('status.completed'),
      }
      // Ambient Schedule mark, two host generations, exactly one of them live:
      // · dsh 0.1.7-rc.2+ — the shipped row's leading seat
      //   (`sidebar.session.row.leading`), declared by an entry this seat
      //   shadows, so its occupant is rendered here (see scheduleSeatOf). The
      //   shipped rule holds: the cell belongs to the mark only while the row's
      //   own primary state is idle — a status dot and a seat occupant never
      //   share it — and an archived or blank row keeps the cell empty.
      // · up to 0.1.7-rc.1 — the active-Schedule list projection, which rc.2
      //   deleted; the legacy badge below still serves those hosts, and its
      //   `!markNode` gate is what keeps the two marks from ever doubling up.
      const markNode = scheduleSeat && !status && !node.archived && !node.blank
        ? E(QuietBoundary, { key: 'schedule-seat' }, E(ShippedSeatOccupant, {
          seat: scheduleSeat,
          ownerProps: { sessionId: node.id },
          t: scheduleSeat.t,
        }))
        : null
      // Official mirror surface (dsh 0.1.7 Rows.tsx): pinned rows carry the
      // pin marker; archived rows render grayed and never open; the hover
      // strip hosts the "..." trigger and the pin/archive quick buttons.
      // The strip replaces the time cell on hover exactly like the official
      // row, and its clicks never reach the row (stopPropagation).
      const ot = sessionActions ? sessionActions.ot : null
      const official = (key, params) => {
        if (typeof ot !== 'function') return null
        const value = ot(key, params)
        return typeof value === 'string' && value !== '' && value !== key ? value : null
      }
      const archivedTitle = official('row.archived')
      const pinnedTitle = official('row.pinned')
      // Row-trailing quick actions: the shipped row.action seat renders the
      // OFFICIAL pin/archive buttons; our own fallback buttons render only
      // where the seat has no entries, so the row never shows two sets. The
      // in-row "..." menu (added v0.34.0) is RETIRED (issue #12): the context
      // menu already carries every entry, and the menu.item occupants depend
      // on slot-level inject hooks (useShortcuts on 0.2.1-rc.2) that an
      // in-row reproduction cannot supply — one missing hook took the whole
      // sidebar down. Each seat occupant sits in a QuietBoundary so a broken
      // seat degrades to a missing button, never a blank panel.
      const quickSeatUsed = Array.isArray(sessionActions.rowActionSeat) && sessionActions.rowActionSeat.length > 0
      const strip = !node.blank && sessionActions && sessionActions.quick && (quickSeatUsed || sessionActions.pin || sessionActions.archive)
        ? E('span', { className: 'bw-row-actions', onClick: (e) => e.stopPropagation() },
            quickSeatUsed
              ? sessionActions.rowActionSeat.map((seat, index) => E(QuietBoundary, { key: 'row-action-seat-' + index },
                E(ShippedSeatOccupant, {
                  key: 'row-action-seat-' + index,
                  seat,
                  ownerProps: { sessionId: node.id, displayTitle: node.leaf || node.title },
                  t: seat.t,
                })))
              : null,
            !quickSeatUsed && sessionActions.pin && !node.archived ? E('button', {
              type: 'button',
              className: 'bw-icon-btn',
              'aria-label': official(node.pinned ? 'menu.unpinSession' : 'menu.pinSession') || '',
              title: official(node.pinned ? 'actions.unpin' : 'actions.pin') || undefined,
              onClick: (e) => { e.stopPropagation(); sessionActions.pin(node.id, !node.pinned) },
            }, icon(node.pinned ? 'IconPinFillRegular' : 'IconPinOutlineRegular', 14)) : null,
            !quickSeatUsed && sessionActions.quick && sessionActions.archive ? E('button', {
              type: 'button',
              className: 'bw-icon-btn',
              'aria-label': official(node.archived ? 'menu.unarchiveSession' : 'menu.archiveSession') || '',
              title: official(node.archived ? 'actions.unarchive' : 'actions.archive') || undefined,
              onClick: (e) => { e.stopPropagation(); sessionActions.archive(node.id, !node.archived) },
            }, icon(node.archived ? 'IconUnarchiveOutlineRegular' : 'IconArchiveOutline20', 14)) : null,
          )
        : null
      const marquee = useTitleMarquee()
      const title = node.leaf || node.title
      // Official HoverCard (Rows.tsx 693-703): the row is its own anchor; the
      // card yields while the row menu is open. Title copy rides the official
      // copy/copyLabels; a blank row copies nothing (official rule).
      const hoverCard = typeof ui.HoverCard === 'function' && sessionActions && typeof sessionActions.hoverBody === 'function'
      let row = E('div', {
        className: cls('bw-row', 'bw-session-row', current && 'bw-row-current',
          node.archived && 'bw-row-archived',
          dropHalf === 'before' && 'bw-drop-before', dropHalf === 'after' && 'bw-drop-after'),
        'data-row-key': dataRowKey,
        style: { '--bw-indent': (depth * 12) + 'px', ...(custStyle || {}) },
        onClick: () => {
          if (node.archived) {
            // Official semantics (guardedOpen): an archived row is not
            // openable — the click explains instead of navigating.
            if (sessionActions && typeof sessionActions.explainArchived === 'function') sessionActions.explainArchived()
            return
          }
          onOpen(node.id)
        },
        onDoubleClick: node.blank ? undefined : (e) => {
          // Official rename affordance (Rows.tsx title onDoubleClick): the
          // double click never reaches the row's open handler.
          e.stopPropagation()
          if (sessionActions && typeof sessionActions.rename === 'function') sessionActions.rename(node)
        },
        onPointerEnter: marquee.onPointerEnter,
        onPointerLeave: marquee.onPointerLeave,
        onContextMenu: onContextMenu,
        role: 'treeitem',
        'aria-description': node.archived ? archivedTitle || undefined : undefined,
        ...(dragEvents || {}),
      },
        E('span', { className: 'bw-row-icon', title: status ? status.title : undefined },
          status && typeof ui.StateDot === 'function'
            ? (state === 'ongoing' && breathing
              // Running breathes blue ON the session row only (never relays);
              // the settings toggle covers this breathing too. The dot takes
              // its official size (14px spinner / 10px lamp), inside the
              // fixed 16px leading cell. v0.37.10: the breathing carries a
              // faint solid disc — the bare drop-shadow halo on the thin
              // ring was invisible on a light theme, and users could not
              // find their running sessions in a long list.
              ? E(PulseGlow, { state: 'ongoing', backdrop: true }, E(ui.StateDot, { state: status.state }))
              : E(ui.StateDot, { state: status.state }))
            : (markNode || E('span', { className: 'bw-dot' })),
        ),
        E('span', { className: 'bw-row-label', ref: marquee.titleRef }, title),
        // Legacy projection mark (see markNode): only ever renders where the
        // shipped seat does not exist, so the row never shows two marks.
        node.hasActiveSchedule && !markNode
          ? E('span', { className: 'bw-schedule-badge', role: 'img', 'aria-label': t('schedule.active'), title: t('schedule.active') }, icon('IconAlarmClockOutline16', 14))
          : null,
        // Official blank rows carry no time, no pin, no actions (a standing
        // "new session" placeholder, not a session).
        !node.blank ? E('span', { className: 'bw-row-time' }, timeLabel(node.updatedAt, now, t)) : null,
        !node.blank && node.pinned ? E('span', { className: 'bw-pin-indicator', role: 'img', 'aria-label': pinnedTitle || undefined, title: pinnedTitle || undefined }, icon('IconPinFillRegular', 13)) : null,
        strip,
      )
      if (hoverCard) {
        const copyText = node.blank || title === '' ? undefined : title
        const copyLabel = official('copy')
        const copiedLabel = official('hover.copied')
        row = E(ui.HoverCard, Object.assign({
          key: 'hover',
          anchor: row,
          content: sessionActions.hoverBody(node, status, state),
          openDelayMs: 800,
          grouped: true,
          // copyText present REQUIRES both labels (primitives HoverCard
          // contract): copy only renders where the official copy survives.
        }, copyText && copyLabel && copiedLabel ? { copyText, copyLabel, copiedLabel } : {}))
      }
      return row
    }

    /**
     * Session sub-group inside a workspace (same "/" convention on session
     * titles). Deliberately NOT styled like a workspace folder — no folder
     * icon, tertiary color — so a session level never reads as a workspace.
     */
    function SessionGroupRow({ name, depth, expanded, count, onToggle, onContextMenu, dropInto, dragEvents, custStyle, pulse, dataRowKey, t }) {
      return E('div', {
        className: cls('bw-row', 'bw-sgroup-row', dropInto && 'bw-drop-into', dropInto && 'bw-drop-into-strong'),
        'data-row-key': dataRowKey,
        style: { '--bw-indent': (depth * 12) + 'px', ...(custStyle || {}) },
        onClick: onToggle,
        onContextMenu: onContextMenu,
        role: 'treeitem',
        'aria-expanded': expanded,
        ...(dragEvents || {}),
      },
        // Session groups are a plugin concept: their chevron stays visible
        // (only the official container rows hide it until hover).
        E('span', { className: cls('bw-chevron', expanded && 'bw-chevron-open') }, E('span', { className: 'bw-arrow' }, icon('IconTriangleRightFill14', 14))),
        // Session groups have no icon slot: a collapsed group with hidden
        // status relays through a breathing official StateDot instead —
        // colored by the row's Customize status-glow pick when one exists.
        pulse ? E(PulseGlow, { state: pulse, color: custStyle && custStyle['--bw-pulse-' + pulse] }, typeof ui.StateDot === 'function' ? E(ui.StateDot, { state: pulse, size: 10 }) : null) : null,
        E('span', { className: 'bw-row-label' }, name),
        count > 0 ? E('span', { className: 'bw-row-count' }, String(count)) : null,
      )
    }

    /* ------------------------- view options menu ---------------------- */

    /**
     * View options (v0.13): mirrors the official browser's ViewOptionsMenu —
     * primitives Menu, label/separator/selectedIds structure, portal + dense
     * + end alignment. Group/order picks close the menu; the two slash
     * toggles flip in place (they ride selectedIds: present = on) and stay
     * open. Options that cannot affect the current mode render disabled:
     * slash toggles mean nothing in the flat list, and the WORKSPACE-name
     * toggle only shapes the tree mode (the flat workspace level has no
     * name layer). The primitives Menu is feature-probed like every
     * component — without it the button simply never renders.
     */
    function ViewOptionsMenu({ groupBy, orderBy, sessionSlash, archivedFilter, workspaceGroupMode, onPick, onToggle, onFilterPick, onWsGroupPick, ot, t }) {
      const [open, setOpen] = React.useState(false)
      if (typeof ui.Menu !== 'function') return null
      // Archived filter (dsh 0.1.7 official ViewOptionsMenu mirror): the
      // section rides the OFFICIAL dictionary — when the host's 'workspace'
      // dictionary lacks the keys (pre-filter hosts) the whole section stays
      // hidden, matching that host's native menu. ot(key) returns the key
      // itself for a missing entry, which is the detection.
      const official = (key) => {
        if (typeof ot !== 'function') return null
        const value = ot(key)
        return typeof value === 'string' && value !== '' && value !== key ? value : null
      }
      const filterLabel = official('filterBy.label')
      const hideLabel = official('viewOptions.hideArchived')
      const showLabel = official('viewOptions.showArchived')
      const onlyLabel = official('viewOptions.onlyArchived')
      // rc.2 turns the filter into three explicit radio-style picks (hide /
      // show / only) and names the default one; pre-rc.2 hosts only ship the
      // two toggles, where re-picking the selected item returns to the default
      // view. The presence of the hide label is the era probe, and the icons
      // follow the same generation split (the rc.2 glyphs are absent earlier).
      const threeState = hideLabel !== null
      const hasFilter = filterLabel !== null && showLabel !== null && onlyLabel !== null
        && typeof onFilterPick === 'function'
      const filter = archivedFilter === 'show' || archivedFilter === 'only' ? archivedFilter : 'default'
      return E(ui.Menu, {
        open,
        onClose: () => { setOpen(false) },
        items: [
          { type: 'label', id: 'bw-group-by', text: t('viewOptions.groupBy') },
          { id: 'workspace', label: t('viewOptions.byWorkspace') },
          { id: 'workspace-tree', label: t('viewOptions.byWorkspaceTree') },
          { id: 'flat', label: t('viewOptions.flat') },
          { type: 'separator', id: 'bw-order-sep' },
          { type: 'label', id: 'bw-order-by', text: t('viewOptions.orderBy') },
          { id: 'manual', label: t('viewOptions.manualOrder') },
          { id: 'updated', label: t('viewOptions.updatedOrder') },
          ...(hasFilter ? [
            { type: 'separator', id: 'bw-filter-sep' },
            { type: 'label', id: 'bw-filter-by', text: filterLabel },
            ...(threeState ? [{ id: 'hide-archived', label: hideLabel, icon: icon('IconArchiveOffOutlineRegular', 16) }] : []),
            { id: 'show-archived', label: showLabel, icon: icon(threeState ? 'IconQueueOutlineRegular' : 'IconArchiveOutline20', 16) },
            { id: 'only-archived', label: onlyLabel, icon: icon('IconArchiveCheckOutlineRegular', 16) },
          ] : []),
          { type: 'separator', id: 'bw-wsgroup-sep' },
          // Issue #7 grouping strategy (v0.21.0): the same tri-state the
          // settings card drives; both faces read and write the one store
          // key. Meaningless without the tree, so flat mode disables it.
          { type: 'label', id: 'bw-ws-group-by', text: t('viewOptions.wsGroupBy') },
          { id: 'ws-disk', label: t('viewOptions.wsByDisk'), disabled: groupBy === 'flat' },
          { id: 'ws-disk-slash', label: t('viewOptions.wsByDiskSlash'), disabled: groupBy === 'flat' },
          { id: 'ws-slash', label: t('viewOptions.wsBySlash'), disabled: groupBy === 'flat' },
          { type: 'separator', id: 'bw-slash-sep' },
          // Session grouping keeps its v0.13 toggle here; the workspace name
          // layer gained the strategy section above in v0.21.0.
          { id: 'session-slash', label: t('viewOptions.sessionSlash'), disabled: groupBy === 'flat' },
        ],
        selectedIds: [groupBy, orderBy]
          .concat(sessionSlash ? ['session-slash'] : [])
          // rc.2 keeps exactly one filter pick selected (the default one is a
          // real item); the pre-rc.2 pair only shows a selection when it is on.
          .concat(filter === 'show' ? ['show-archived'] : filter === 'only' ? ['only-archived'] : (threeState ? ['hide-archived'] : []))
          .concat(workspaceGroupMode === 'disk' ? ['ws-disk'] : [])
          .concat(workspaceGroupMode === 'disk-slash' ? ['ws-disk-slash'] : [])
          .concat(workspaceGroupMode === 'slash' ? ['ws-slash'] : []),
        onSelect: (id) => {
          if (id === 'workspace' || id === 'workspace-tree' || id === 'flat') { onPick('groupBy', id); setOpen(false); return }
          if (id === 'manual' || id === 'updated') { onPick('orderBy', id); setOpen(false); return }
          if (id === 'hide-archived') { onFilterPick('default'); setOpen(false); return }
          if (id === 'show-archived') { onFilterPick(threeState ? 'show' : (filter === 'show' ? 'default' : 'show')); setOpen(false); return }
          if (id === 'only-archived') { onFilterPick(threeState ? 'only' : (filter === 'only' ? 'default' : 'only')); setOpen(false); return }
          if (id === 'ws-disk' || id === 'ws-disk-slash' || id === 'ws-slash') { onWsGroupPick(id.slice(3)); setOpen(false); return }
          if (id === 'session-slash') { onToggle('sessionTitleSlash', !sessionSlash); return }
        },
        align: 'end',
        dense: true,
        portal: true,
        anchor: E('button', {
          type: 'button',
          className: 'bw-icon-btn',
          'aria-label': t('viewOptions.label'),
          title: t('viewOptions.label'),
          onClick: () => { setOpen(v => !v) },
        }, icon('IconPersonalizationOutline16')),
      })
    }

    /* --------------------- customization dialog ----------------------- */

    const SWATCHES = ['', '#5b8def', '#3fb950', '#d29922', '#f85149', '#a371f7', '#39c5cf', '#ec6cb9', '#ff9f45', '#6e7681']
    // Outline-color presets: gray (the default), black, white, brand blue — the
    // native picker next to them covers everything else, and "auto" derives the
    // contrasting pole from the font color.
    const STROKE_PRESETS = ['#808080', '#000000', '#ffffff', '#5b8def']
    const GLOW_MAX = 14
    const ICON_CHOICES = [
      'solid', 'outline', 'none',
      'IconProjectAddOutline16', 'IconBranchOutline16', 'IconArchiveOutline20', 'IconCodeOutline16',
      'IconDataOutline16', 'IconGoalOutline16', 'IconGlobeOutline14', 'IconInspectOutline12',
      'IconCopyOutline16', 'IconLinkOutline16', 'IconListPenOutline16', 'IconChecklistOutline14',
      'IconBrowseOutline16', 'IconDownloadOutline16', 'IconContextInjectionOutline16',
      'IconCordisPluginOutline14', 'IconApiOutline14', 'IconAgentPresetOutline16', 'IconEnhanceOutline16',
      'IconSkillOutline16', 'IconSparkle16', 'IconNewChatOutline16',
      'IconCheckOutline14', 'IconCheckOutline16', 'IconChevronDownOutline14', 'IconChevronLeftOutline14',
      'IconChevronRightOutline14', 'IconChevronUpOutline14', 'IconCloseOutline16', 'IconDarkOutline16',
      'IconEditOutline16', 'IconFolderClose16', 'IconFolderOpen16',
      'IconFolderOpenOutline16', 'IconFullscreenOutline16', 'IconLightOutline16', 'IconLinkOutline14',
      'IconLoadingOutline16', 'IconPanelLeftOutline16', 'IconPaperclipOutline16', 'IconPersonalizationOutline16',
      'IconPlayOutline16', 'IconPauseOutline16', 'IconPlusOutline16', 'IconQuestionOutline14',
      'IconQueueOutline14', 'IconRefreshOutline14', 'IconRefreshOutline16', 'IconRightUpOutline14',
      'IconSearchOutline16', 'IconSendOutline14', 'IconSettingsOutline14',
      'IconSettingsOutline16', 'IconShareOutline16', 'IconStopFill16', 'IconThinkOutline14',
      'IconThinkOutline16', 'IconTrashOutline16', 'IconUserOutline16', 'IconWarningOutline16',
      'IconLikeOutline16', 'IconDislikeOutline16', 'IconFollowsystemOutline16',
      'IconAlarmClockOutline16', 'IconClockOutline16', 'IconDatabaseOutline16',
      // Added with dsh 0.1.6-alpha.1 — absent on older hosts, where the picker
      // filters them out (see ICON_PICKER_CHOICES).
      'IconPaperPlaneOutline14', 'IconShieldOutline16', 'IconPlanOutline14',
      'IconWrapLinesOutline16', 'IconCompactOutline16',
      // dsh 0.1.7 generation (resolveIconName filters them out on older
      // hosts): the renamed set added pin/archive-check/tree/list glyphs the
      // native browser now ships. Historical names above resolve through the
      // Regular/Medium generation fallback, so both spellings coexist here.
      'IconPinOutlineRegular', 'IconPinFillRegular', 'IconSlidersTwoOutlineRegular',
      'IconArchiveCheckOutlineRegular', 'IconUnarchiveOutlineRegular',
      'IconWorkspaceTreeOutlineRegular', 'IconFlatListOutlineRegular',
      'IconChevronsUpDownOutlineRegular', 'IconGaugeOutlineRegular',
      'IconInfoOutlineRegular', 'IconWarningTriangleOutlineRegular',
      'IconCompareSplitOutlineRegular', 'IconPluginPinwheelOutlineRegular',
      'IconMicrophoneOutlineRegular', 'IconSendOutlineRegular',
      'IconTreeCornerRegular', 'IconDeliverDocRegular', 'IconWrapFillRegular',
      // dsh 0.1.7-rc.1 added the users pair (agent-team / subagent surfaces);
      // committed here first and filtered on hosts that lack them.
      'IconUsersOutlineRegular', 'IconUsersOutlineMedium',
    ]

    /**
     * What the picker actually offers on THIS host: every legacy slot, plus the
     * primitives this page's icon module really exports, deduped by resolved
     * name so a retired alias can never double a cell. Computed once — the icon
     * module is fixed for the lifetime of the page.
     */
    const ICON_PICKER_CHOICES = (() => {
      const seen = new Set()
      return ICON_CHOICES.filter((mode) => {
        if (mode === 'solid' || mode === 'outline' || mode === 'none') return true
        const name = resolveIconName(mode)
        if (name === '' || seen.has(name)) return false
        seen.add(name)
        return true
      })
    })()

    /* ========= theme-aware auto appearance for NEW items (v0.25.0) ========= */

    /**
     * Live light/dark signal. The shipped theme runtime toggles the BOOLEAN
     * attribute `data-ds-dark-theme` on <body>
     * (packages/client/ui-theme/src/boot-theme.ts), so that attribute — not a
     * luminance guess and not `prefers-color-scheme` (the host resolves `system`
     * itself and may disagree with the OS) — is the authority.
     *
     * A module-level store lets every row re-render on a flip without threading a
     * prop through the tree, and it keeps the pure resolvers below testable:
     * they take the flag as an argument.
     */
    let autoThemeDark = false
    const autoThemeListeners = new Set()
    let autoThemeObserver = null
    const readThemeDark = () => {
      try { return document.body.hasAttribute('data-ds-dark-theme') === true } catch (error) { return false }
    }
    // getSnapshot must stay cheap and stable: a boolean read per render.
    const autoThemeDarkNow = () => {
      const next = readThemeDark()
      if (next !== autoThemeDark) autoThemeDark = next
      return autoThemeDark
    }
    const subscribeAutoTheme = (listener) => {
      autoThemeListeners.add(listener)
      if (autoThemeObserver === null) {
        autoThemeDarkNow()
        try {
          autoThemeObserver = new MutationObserver(() => {
            const next = readThemeDark()
            if (next === autoThemeDark) return
            autoThemeDark = next
            for (const fn of [...autoThemeListeners]) {
              try { fn() } catch (error) { /* a listener must never break the flip */ }
            }
          })
          autoThemeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
        } catch (error) { autoThemeObserver = undefined }
      }
      return () => { autoThemeListeners.delete(listener) }
    }
    /** Subscribe a component to the theme flip (rows repaint with the other pool). */
    const useAutoThemeDark = () => {
      if (typeof React.useSyncExternalStore !== 'function') return autoThemeDarkNow()
      return React.useSyncExternalStore(subscribeAutoTheme, autoThemeDarkNow, autoThemeDarkNow)
    }


    /**
     * Icon pool of the same toggle: names from the EXISTING candidate list
     * (ICON_CHOICES), so the set stays the host's own and the runtime filter
     * below drops whatever this host does not export — exactly like the icon
     * picker. Legacy folder modes (solid/outline) and 'none' stay out: the
     * point is a visible, distinct glyph per item.
     */
    const AUTO_ICON_POOL = [
      'IconBranchOutline16', 'IconCodeOutline16', 'IconDataOutline16', 'IconGoalOutline16',
      'IconGlobeOutline14', 'IconListPenOutline16', 'IconChecklistOutline14', 'IconBrowseOutline16',
      'IconDownloadOutline16', 'IconApiOutline14', 'IconSkillOutline16', 'IconSparkle16',
    ]

    /** How many recent draws the next draw tries to avoid (per pool). */
    const AUTO_RECENT_WINDOW = 3

    /** Fisher-Yates on a copy; `random` is injectable so tests are deterministic. */
    const autoShuffle = (list, random) => {
      const out = list.slice()
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1))
        const swap = out[i]
        out[i] = out[j]
        out[j] = swap
      }
      return out
    }

    /**
     * Draw-without-replacement drawer: a shuffled BAG per pool, refilled with
     * the pool minus the last AUTO_RECENT_WINDOW draws. One bag cycle never
     * repeats a value, and the refill keeps a value from coming back
     * immediately after the cycle boundary — consecutive new items therefore
     * look clearly different, which pure Math.random() would not guarantee.
     * Colors and icons draw from independent bags. (Pure; unit-tested.)
     * @param colors - fixed color pool.
     * @param icons - fixed icon pool (already filtered for this host).
     * @param random - [0,1) source, defaults to Math.random.
     * @returns `{ nextColor(), nextIcon() }`, each null when its pool is empty.
     */
    const createAutoStyler = (colors, icons, random = Math.random) => {
      const bags = { color: [], icon: [] }
      const recent = { color: [], icon: [] }
      const draw = (kind, pool) => {
        if (!Array.isArray(pool) || pool.length === 0) return null
        if (bags[kind].length === 0) {
          const blocked = new Set(recent[kind])
          const fresh = pool.filter((value) => !blocked.has(value))
          bags[kind] = autoShuffle(fresh.length > 0 ? fresh : pool.slice(), random)
          recent[kind] = []
        }
        const value = bags[kind].pop()
        recent[kind].push(value)
        while (recent[kind].length > AUTO_RECENT_WINDOW) recent[kind].shift()
        return value
      }
      return {
        nextColor: () => draw('color', colors),
        nextIcon: () => draw('icon', icons),
      }
    }

    /* ------------------ end of the pure auto-style block ------------------ */

    /** What this host can actually render, resolved once (the icon set is fixed per page). */
    const AUTO_ICON_CHOICES = AUTO_ICON_POOL.filter((name) => resolveIconName(name) !== '')
    // The bag draws SLOT TOKENS (not colours): the same draw stays valid in both
    // themes, so a theme flip never invalidates the recent-draw window.
    const autoStyler = createAutoStyler(AUTO_COLOR_TOKENS, AUTO_ICON_CHOICES)

    /**
     * Appearance controls shared by the per-row dialog and the settings card's
     * "default appearance" section: color, glow, weight, shadow, the text
     * outline (on/off + width + color) and — where the row actually renders
     * one — the folder glyph. Since v0.10.1 the outline color is a normal
     * choice (presets + picker, gray by default); "auto" is the mode that
     * derives the contrasting pole from the effective font color, so a palette
     * flip keeps working without a re-render.
     */
    function AppearanceControls({ value, onChange, allowIcon, allowPulse, allowRecurse, allowSort, t }) {
      const appearance = readAppearance(value)
      // Subscribe to the theme flip: a row may carry an `auto:N` token, and the
      // controls must show/preview the colour that token paints right now.
      useAutoThemeDark()
      // Displayed/every control below uses the RESOLVED hex; the raw value stays
      // in the draft, so committing without touching the colour keeps the token
      // (and with it the theme-following behaviour).
      const color = resolveColorValue(appearance.color || '')
      const glow = appearance.glow
      const weight = appearance.weight
      const shadow = appearance.shadow
      const stroke = appearance.stroke
      const strokeWidth = appearance.strokeWidth
      const strokeColor = appearance.strokeColor
      const iconMode = value && value.icon ? value.icon : 'solid'
      // v0.37.6 per-state status-glow pick: lives OUTSIDE readAppearance (it
      // is a per-row override, never part of the default appearance). Draft
      // shape: { warning, ongoing, done, recurse } with '' = follow status.
      const rawPulse = value && value.pulse && typeof value.pulse === 'object' ? value.pulse : {}
      const pulseOf = (state) => (typeof rawPulse[state] === 'string' && colorToRgb(rawPulse[state]) ? rawPulse[state] : '')
      const patchPulseState = (state, next) => patch({ pulse: { ...rawPulse, [state]: next } })
      // v0.39.0 per-row sort pick: { by: '' | 'manual' | 'updated', recurse }.
      // '' = inherit from a recurse-marked ancestor (or the manual default).
      const sortDraft = normalizeSortDraft(value && value.sort)
      const patchSort = (next) => patch({ sort: { ...sortDraft, ...next } })
      // The glyph this choice actually resolves to on THIS host: a value saved
      // before the host renamed its icon set still highlights a real cell.
      const activeGlyph = resolveIconName(iconMode)
      const patch = (next) => { if (typeof onChange === 'function') onChange(next) }
      const channels = colorToRgb(color)
      const setChannel = (index, raw) => {
        const n = Math.max(0, Math.min(255, parseInt(raw, 10) || 0))
        const base = channels || [0, 0, 0]
        const next = base.slice()
        next[index] = n
        patch({ color: rgbToHex(next[0], next[1], next[2]) })
      }
      const previewShadows = []
      if (glow > 0 && color) previewShadows.push('0 0 ' + glow + 'px ' + color)
      if (shadow) previewShadows.push('1px 1px 2px rgba(0,0,0,.85)')
      // The preview must show the REAL outline: with no custom color the pole
      // comes from the preview text's own computed color, so it reads correctly
      // in the current theme (including a background plugin's light/dark flip).
      const previewRef = React.useRef(null)
      React.useEffect(() => {
        const el = previewRef.current
        if (!el || typeof getComputedStyle !== 'function') return undefined
        const sample = () => {
          try {
            const rgb = parseCssColor(getComputedStyle(el).color)
            if (rgb) el.style.setProperty('--bw-stroke-color', contrastStrokeColor(rgb))
          } catch (error) { /* best effort: the CSS fallback stays in place */ }
        }
        sample()
        const poll = setInterval(sample, 1500)
        return () => clearInterval(poll)
      }, [color, stroke])
      const previewStroke = strokeStyleOf(appearance)
      return E('div', { className: 'bw-appearance' },
        E('div', { className: 'bw-field' },
          t('custom.color'),
          E('div', { className: 'bw-dialog-input-row' },
            SWATCHES.map((swatch) => E('button', {
              key: swatch || 'none',
              type: 'button',
              className: cls('bw-swatch', color === swatch && 'bw-swatch-active'),
              style: swatch === '' ? undefined : { background: swatch },
              'aria-label': swatch === '' ? t('custom.reset') : swatch,
              onClick: () => patch({ color: swatch }),
            })),
            E('input', {
              type: 'color',
              className: 'bw-color-input',
              value: color || '#5b8def',
              onChange: (e) => patch({ color: e.target.value }),
            }),
          ),
          E('div', { className: 'bw-rgb-row' },
            ['R', 'G', 'B'].map((label, index) => E('label', { key: label, className: 'bw-rgb-label' },
              label,
              E('input', {
                type: 'number',
                className: 'bw-rgb-input',
                min: 0,
                max: 255,
                value: channels ? channels[index] : '',
                placeholder: '—',
                onChange: (e) => setChannel(index, e.target.value),
              }),
            )),
          ),
        ),
        E('div', { className: 'bw-field' },
          t('custom.glow'),
          E('div', { className: 'bw-glow-row' },
            E('input', {
              type: 'range',
              className: 'bw-slider',
              min: 0,
              max: GLOW_MAX,
              step: 1,
              value: glow,
              'aria-label': t('custom.glow'),
              onChange: (e) => patch({ glow: Number(e.target.value) }),
            }),
            E('span', { className: 'bw-glow-value' }, glow === 0 ? t('custom.none') : glow + 'px'),
          ),
        ),
        E('div', { className: 'bw-field' },
          t('custom.weight'),
          E('div', { className: 'bw-seg' },
            [400, 500, 600, 700].map((wt) => E('button', {
              key: String(wt),
              type: 'button',
              className: cls('bw-seg-btn', weight === wt && 'bw-seg-btn-active'),
              onClick: () => patch({ weight: wt }),
            }, wt === 400 ? t('custom.weight.regular') : wt === 500 ? t('custom.weight.medium') : wt === 600 ? t('custom.weight.semibold') : t('custom.weight.bold'))),
          ),
        ),
        E('div', { className: 'bw-field' },
          t('custom.shadow'),
          E('div', { className: 'bw-seg' },
            E('button', { type: 'button', className: cls('bw-seg-btn', !shadow && 'bw-seg-btn-active'), onClick: () => patch({ shadow: false }) }, t('custom.none')),
            E('button', { type: 'button', className: cls('bw-seg-btn', shadow && 'bw-seg-btn-active'), onClick: () => patch({ shadow: true }) }, t('settings.on')),
          ),
        ),
        E('div', { className: 'bw-field' },
          t('custom.stroke'),
          E('div', { className: 'bw-seg' },
            E('button', { type: 'button', className: cls('bw-seg-btn', !stroke && 'bw-seg-btn-active'), onClick: () => patch({ stroke: false }) }, t('settings.off')),
            E('button', { type: 'button', className: cls('bw-seg-btn', stroke && 'bw-seg-btn-active'), onClick: () => patch({ stroke: true }) }, t('settings.on')),
          ),
          E('div', { className: 'bw-glow-row' },
            E('input', {
              type: 'range',
              className: 'bw-slider',
              min: 0.5,
              max: STROKE_MAX,
              step: 0.5,
              value: strokeWidth,
              'aria-label': t('custom.strokeWidth'),
              onChange: (e) => patch({ strokeWidth: Number(e.target.value) }),
            }),
            E('span', { className: 'bw-glow-value' }, strokeWidth + 'px'),
          ),
        ),
        E('div', { className: 'bw-field' },
          t('custom.strokeColor'),
          E('div', { className: 'bw-dialog-input-row' },
            E('button', {
              type: 'button',
              className: cls('bw-swatch', 'bw-swatch-wide', strokeColor === STROKE_AUTO && 'bw-swatch-active'),
              title: t('custom.strokeColor.auto'),
              onClick: () => patch({ strokeColor: STROKE_AUTO }),
            }, t('custom.strokeColor.auto')),
            STROKE_PRESETS.map((value) => E('button', {
              key: value,
              type: 'button',
              className: cls('bw-swatch', strokeColor === value && 'bw-swatch-active'),
              style: { background: value },
              'aria-label': value,
              title: value,
              onClick: () => patch({ strokeColor: value }),
            })),
            E('input', {
              type: 'color',
              className: 'bw-color-input',
              value: colorToRgb(strokeColor) ? strokeColor : DEFAULT_APPEARANCE.strokeColor,
              onChange: (e) => patch({ strokeColor: e.target.value }),
            }),
          ),
          E('div', { className: 'bw-hint' }, t('custom.stroke.hint')),
        ),
        allowIcon ? E('div', { className: 'bw-field' },
          t('custom.icon'),
          E('div', { className: 'bw-icon-grid' },
            ICON_PICKER_CHOICES.map((mode) => E('button', {
              key: mode,
              type: 'button',
              // A value saved before an alias flip still highlights the cell it
              // now resolves to, instead of leaving the grid with no selection.
              className: cls('bw-icon-cell',
                (iconMode === mode || (activeGlyph !== '' && resolveIconName(mode) === activeGlyph)) && 'bw-icon-cell-active'),
              title: mode === 'solid' ? t('custom.icon.solid') : (mode === 'outline' ? t('custom.icon.outline') : mode),
              'aria-label': mode === 'solid' ? t('custom.icon.solid') : (mode === 'outline' ? t('custom.icon.outline') : mode),
              onClick: () => patch({ icon: mode }),
            }, mode === 'none' ? E('span', { className: 'bw-icon-none' }) : iconOf(mode, false))),
          ),
        ) : null,
        // v0.37.6: PER-STATE breathing colors for the rows that relay hidden
        // status lights. Each state colors independently; "Follow status"
        // keeps the official color for that state; the recurse checkbox (only
        // rows that have descendants) extends the whole pick to the subtree.
        allowPulse ? E('div', { className: 'bw-field' },
          t('custom.pulse'),
          PULSE_STATES.map((state) => E('div', { className: 'bw-pulse-row', key: state },
            E('span', { className: 'bw-pulse-state' }, t('custom.pulse.' + state)),
            E('div', { className: 'bw-dialog-input-row' },
              E('button', {
                type: 'button',
                className: cls('bw-swatch', 'bw-swatch-wide', pulseOf(state) === '' && 'bw-swatch-active'),
                title: t('custom.pulse.auto'),
                onClick: () => patchPulseState(state, ''),
              }, t('custom.pulse.auto')),
              PULSE_PRESETS.map((preset) => E('button', {
                key: preset,
                type: 'button',
                className: cls('bw-swatch', pulseOf(state) === preset && 'bw-swatch-active'),
                style: { background: preset },
                'aria-label': preset,
                title: preset,
                onClick: () => patchPulseState(state, preset),
              })),
              E('input', {
                type: 'color',
                className: 'bw-color-input',
                value: pulseOf(state) || PULSE_COLORS[state],
                onChange: (e) => patchPulseState(state, e.target.value),
              }),
            ),
          )),
          allowRecurse ? E('label', { className: 'bw-pulse-recurse' },
            E('input', {
              type: 'checkbox',
              checked: rawPulse.recurse === true,
              onChange: (e) => patch({ pulse: { ...rawPulse, recurse: e.target.checked } }),
            }),
            t('custom.pulse.recurse'),
          ) : null,
          E('div', { className: 'bw-hint' }, t('custom.pulse.hint')),
        ) : null,
        // v0.39.0: per-row SORT — the children of this directory (sub-folders,
        // workspaces, sessions) ordered by their latest activity, or left in
        // the manual order. "Inherit" keeps whatever a recurse-marked ancestor
        // decided; the checkbox extends this row's rule to its descendants.
        allowSort ? E('div', { className: 'bw-field' },
          t('custom.sort'),
          E('div', { className: 'bw-seg' },
            [['', t('custom.sort.inherit')], ['manual', t('custom.sort.manual')], ['updated', t('custom.sort.updated')]].map(([mode, label]) =>
              E('button', {
                key: mode || 'inherit',
                type: 'button',
                className: cls('bw-seg-btn', sortDraft.by === mode && 'bw-seg-btn-active'),
                onClick: () => patchSort({ by: mode }),
              }, label)),
          ),
          E('label', { className: 'bw-pulse-recurse' },
            E('input', {
              type: 'checkbox',
              checked: sortDraft.recurse === true,
              disabled: sortDraft.by === '',
              onChange: (e) => patchSort({ recurse: e.target.checked }),
            }),
            t('custom.sort.recurse'),
          ),
          E('div', { className: 'bw-hint' }, t('custom.sort.hint')),
        ) : null,
        E('div', { className: 'bw-field' },
          t('custom.preview'),
          E('div', {
            ref: previewRef,
            className: 'bw-preview',
            style: {
              color: color || undefined,
              fontWeight: weight > 0 ? weight : undefined,
              textShadow: previewShadows.length > 0 ? previewShadows.join(',') : undefined,
              ...(previewStroke || null),
            },
          },
            allowIcon ? E('span', { className: 'bw-preview-icon' }, iconOf(iconMode, true)) : null,
            E('span', { className: 'bw-preview-label' }, t('custom.preview.sample')),
            // v0.37.6: one breathing dot per state, each in its effective
            // color (the pick or the official fallback) — the exact glow the
            // row's icon shows for that state.
            allowPulse ? E('span', { className: 'bw-preview-pulses' },
              PULSE_STATES.map((state) => E('span', {
                key: state,
                className: 'bw-preview-pulse bw-pulse',
                style: { '--bw-pulse-color': pulseOf(state) || PULSE_COLORS[state] },
              })),
            ) : null,
          ),
        ),
      )
    }

    /**
     * Per-row appearance dialog: the shared controls plus the commit / reset
     * semantics. Committing exactly the default appearance (with the default
     * solid icon) clears the row's entry instead of pinning a redundant copy;
     * Reset removes the entry outright.
     */
    function CustomizeDialog({ open, seedKey, initial, defaults, kind, onChange, onReset, onClose, t }) {
      // Icons render only for workspace / workspace-folder / project-group
      // rows. Session rows already carry the official status dot
      // (pending/running/done) in the leading slot, and session sub-group
      // rows have no icon either — so the icon grid is offered only where it
      // actually displays.
      const allowIcon = kind === 'folder' || kind === 'workspace' || kind === 'pgroup'
      // v0.37.5 status-glow pick: offered for every row that relays hidden
      // status lights — workspace/folder/pgroup icons and session-group dots.
      // Session rows keep the official lamp and get no pick.
      const allowPulse = kind === 'folder' || kind === 'workspace' || kind === 'pgroup' || kind === 'sgroup'
      // Recurse only means something on rows that have descendants.
      const allowRecurse = kind === 'folder' || kind === 'pgroup'
      // v0.39.0: sort is offered for rows that own children — folders, project
      // groups, workspaces (their sessions) and session sub-groups.
      const allowSort = kind === 'folder' || kind === 'pgroup' || kind === 'workspace' || kind === 'sgroup'
      const fallback = readAppearance(defaults)
      const fallbackPulse = normalizePulseDraft(defaults && defaults.pulse)
      const fallbackSort = normalizeSortDraft(defaults && defaults.sort)
      const [draft, setDraft] = React.useState(DEFAULT_APPEARANCE)
      // The seed reads the CURRENT initial through a ref, and the effect keys
      // on the edited row (seedKey) instead of the initial object: the owner
      // rebuilds that object on every render, and a running Session re-renders
      // the browser every few seconds — keying on the object re-seeded the
      // draft mid-edit and threw the operator's picks away (the "flash back to
      // default" report). Only opening the dialog or switching rows re-seeds.
      const initialRef = React.useRef(initial)
      initialRef.current = initial
      React.useEffect(() => {
        if (!open) return
        const seed = initialRef.current
        const base = readAppearance(seed)
        setDraft({
          ...base,
          icon: (seed && seed.icon) || 'solid',
          pulse: normalizePulseDraft(seed && seed.pulse),
          sort: normalizeSortDraft(seed && seed.sort),
        })
      }, [open, seedKey])
      if (!open) return null
      const unchanged = APPEARANCE_FIELDS.every((field) => draft[field] === fallback[field])
        && (!allowIcon || (draft.icon || 'solid') === 'solid')
        && (!allowPulse || samePulseDraft(draft.pulse, fallbackPulse))
        && (!allowSort || sameSortDraft(draft.sort, fallbackSort))
      const commit = () => {
        const entry = {
          color: draft.color,
          glow: draft.glow,
          weight: draft.weight > 0 ? draft.weight : undefined,
          shadow: draft.shadow || undefined,
          stroke: draft.stroke,
          strokeWidth: draft.strokeWidth,
          ...(allowIcon ? { icon: draft.icon || 'solid' } : {}),
          // "Follow status" everywhere commits as an ABSENT key: the key
          // disappearing IS the auto behavior (pulseEntryFromDraft returns
          // undefined when every state is unset).
          ...(allowPulse ? { pulse: pulseEntryFromDraft(draft.pulse) } : {}),
          // v0.39.0: the per-row sort pick — absent when "inherit" (the default).
          ...(allowSort ? { sort: sortEntryFromDraft(draft.sort) } : {}),
        }
        onChange(unchanged ? null : entry)
        onClose()
      }
      return E(ui.Modal, {
        open: true,
        onClose,
        closeLabel: t('close'),
        title: t('custom.title'),
        // issue #10: 限高 + 内容滚动,窗口矮于内容时 footer 按钮仍可见可点
        className: 'bw-custom-dialog',
        contentClassName: 'bw-custom-scroll',
        footer: E('div', { className: 'bw-modal-actions' },
          E(BTN, { variant: 'outline', onClick: () => { onReset(); onClose() } }, t('custom.reset')),
          E(BTN, { variant: 'primary', onClick: commit }, t('custom.done')),
        ),
      },
        E('div', { className: 'bw-modal-body' },
          E(AppearanceControls, {
            value: draft,
            // patch.icon must WIN: the trailing fallback only fills the
            // field readAppearance drops, never overrides a fresh pick
            // (issue #9: the old spelling made the icon grid a no-op).
            // The same holds for pulse: readAppearance drops it, so the
            // reducer must carry the previous pick object forward across
            // patches of unrelated fields (color/glow/...) or it would reset.
            onChange: (patch) => setDraft((prev) => ({ ...readAppearance(prev), pulse: prev.pulse && typeof prev.pulse === 'object' ? prev.pulse : { warning: '', ongoing: '', done: '', recurse: false }, sort: prev.sort && typeof prev.sort === 'object' ? prev.sort : { by: '', recurse: false }, ...patch, icon: patch.icon || prev.icon || 'solid' })),
            allowIcon,
            allowPulse,
            allowRecurse,
            allowSort,
            t,
          }),
        ),
        StyleNode(),
      )
    }

    /* ------------------------- settings page ------------------------- */

    // The desktop renderer serves the shell over the private dsh-app: scheme;
    // every other context (http/https) is the web profile.
    const IS_DESKTOP_SURFACE = typeof location !== 'undefined' && location.protocol === 'dsh-app:'

    function BetterWorkspaceSettings({ useStore, actions, t }) {
      const prefs = useStore ? (useStore(s => s.prefs) || {}) : {}
      const localStyling = useStore ? (useStore(s => s.styling) || {}) : {}
      const compactChains = prefs.compactChains !== false
      const statusPulse = prefs.statusPulse !== false
      const rowActions = prefs.rowActions !== false
      // v0.30.2: auto titles keep the '/' group prefix — on unless opted out.
      const graftPrefix = prefs.graftTitlePrefix !== false
      // Auto color + icon for new items (v0.24.0): OFF unless explicitly on —
      // the switch is opt-in, and an absent key means off.
      const autoStyle = prefs.autoStyle === true
      // Progressive listing quota (v0.21.0 issue #8; default 5 since v0.38.6 —
      // see sessionLimitOf for the generation-aware read).
      const sessionLimit = sessionLimitOf(prefs)
      // Row density (v0.34.0): Comfortable rides the shipped sidebar row
      // heights (the default); Compact/Roomy drive the --bw-row-h dials.
      const densityRaw = String(prefs.density || 'comfortable')
      const density = densityRaw === 'compact' || densityRaw === 'roomy' ? densityRaw : 'comfortable'
      // Session count badge: the shipped sidebar retired it; default OFF.
      const showCount = prefs.showCount === true
      // Grouping strategy (v0.21.0, issue #7): rides the view store top-level
      // key next to groupBy/orderBy and stays browser-local, like every other
      // view option. The legacy workspaceTitleSlash boolean is consulted only
      // when no mode was ever persisted.
      const workspaceGroupMode = useStore
        ? workspaceGroupModeOf(useStore(s => s.workspaceGroupMode), useStore(s => s.workspaceTitleSlash))
        : 'disk'
      // Default appearance: the base every row inherits unless it carries its
      // own per-row entry. The outline ships ON — text over a background image
      // is often unreadable without it.
      const appearance = readAppearance(prefs.appearance)
      const setPref = (key, value) => {
        if (actions && typeof actions.setPref === 'function') actions.setPref(key, value)
        scopeSet(key, value)
      }
      const setAppearance = (next) => setPref('appearance', readAppearance(next))
      // Foldable sections, HAND-DRAWN (mirrors dsh-gitbash-shell v0.38.4).
      // The official disclosure row was tried there first (v0.38.0-0.38.3)
      // and never rendered on the real machine: the plugin's restricted
      // require does not reach it (the icon lookup inside the ui-primitives
      // module comes back null there), so every section silently degraded to
      // a static title+stack pile. One button + one conditional instead;
      // header rows stay visible at all times, every section ships collapsed.
      const foldsState = React.useState({})
      const folds = foldsState[0]
      const setFolds = foldsState[1]
      const toggleFold = (key) => {
        setFolds((prev) => {
          const next = { ...prev }
          next[key] = !prev[key]
          return next
        })
      }
      const fold = (titleKey, ...body) => {
        const open = folds[titleKey] === true
        return E('div', { className: 'bw-fold' },
          E('button', {
            type: 'button',
            className: 'bw-foldHead',
            'aria-expanded': open ? 'true' : 'false',
            onClick: () => { toggleFold(titleKey) },
          },
            E('span', { className: cls('bw-foldChevron', open && 'bw-foldChevronOpen'), 'aria-hidden': 'true' }, '▸'),
            E('span', { className: 'bw-foldTitle' }, t(titleKey)),
          ),
          open ? E('div', { className: 'bw-stack' }, body) : null,
        )
      }
      // Manual cross-device sync state.
      const [syncMode, setSyncMode] = React.useState('overwrite')
      const [syncMsg, setSyncMsg] = React.useState(null)
      const snap = useHostScope()
      const host = hostPrefsOf(snap)
      const scopeLive = prefsScopeRef !== null
      const onPull = () => {
        if (host === null) { setSyncMsg(t('sync.empty')); return }
        if (syncMode === 'merge' && actions && typeof actions.mergeHost === 'function') actions.mergeHost(host)
        else if (actions && typeof actions.importHost === 'function') actions.importHost(host)
        else { setSyncMsg(t('sync.off')); return }
        setSyncMsg(t('sync.done'))
      }
      const onPush = () => {
        scopeSet('styling', localStyling)
        scopeSet('compactChains', prefs.compactChains !== false)
        scopeSet('statusPulse', prefs.statusPulse !== false)
        scopeSet('appearance', appearance)
        setSyncMsg(t('sync.done'))
      }
      const modeButton = (id, label) => E('button', {
        type: 'button',
        className: cls('bw-sync-mode', syncMode === id && 'bw-sync-mode-on'),
        'aria-pressed': syncMode === id,
        onClick: () => { setSyncMode(id); setSyncMsg(null) },
      }, label)
      const syncActionButton = (label, onClick, primary, disabled) => E('button', {
        type: 'button',
        className: cls('bw-sync-btn', primary && 'bw-sync-btn-primary'),
        disabled,
        onClick,
      }, label)
      return E('div', { className: 'bw-settings' },
        StyleNode(),
        fold('settings.group.tree',
        E('div', { className: 'bw-setting-row' },
          E('div', { className: 'bw-setting-label' }, t('settings.compactChains')),
          E('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': compactChains,
            'aria-label': t('settings.compactChains'),
            className: cls('bw-switch', compactChains && 'bw-switch-on'),
            onClick: () => { setPref('compactChains', !compactChains) },
          }, E('span', { className: 'bw-switch-thumb' })),
        ),
        E('div', { className: 'bw-hint' }, t('settings.compactChains.hint')),
        E('div', { className: 'bw-setting-row', style: { marginTop: 10 } },
          E('div', { className: 'bw-setting-label' }, t('settings.workspaceGroup')),
          E('div', { className: 'bw-seg' },
            E('button', {
              type: 'button',
              className: cls('bw-seg-btn', workspaceGroupMode === 'disk' && 'bw-seg-btn-active'),
              onClick: () => { if (actions && typeof actions.setWorkspaceGroupMode === 'function') actions.setWorkspaceGroupMode('disk') },
            }, t('viewOptions.wsByDisk')),
            E('button', {
              type: 'button',
              className: cls('bw-seg-btn', workspaceGroupMode === 'disk-slash' && 'bw-seg-btn-active'),
              onClick: () => { if (actions && typeof actions.setWorkspaceGroupMode === 'function') actions.setWorkspaceGroupMode('disk-slash') },
            }, t('viewOptions.wsByDiskSlash')),
            E('button', {
              type: 'button',
              className: cls('bw-seg-btn', workspaceGroupMode === 'slash' && 'bw-seg-btn-active'),
              onClick: () => { if (actions && typeof actions.setWorkspaceGroupMode === 'function') actions.setWorkspaceGroupMode('slash') },
            }, t('viewOptions.wsBySlash')),
          ),
        ),
        E('div', { className: 'bw-hint' }, t('settings.workspaceGroup.hint')),
        E('div', { className: 'bw-setting-row' },
          E('div', { className: 'bw-setting-label' }, t('settings.sessionLimit')),
          E('div', { className: 'bw-seg' },
            [[0, t('settings.sessionLimit.all')], [5, '5'], [10, '10'], [25, '25']].map(([value, label]) =>
              E('button', {
                type: 'button',
                key: String(value),
                className: cls('bw-seg-btn', sessionLimit === value && 'bw-seg-btn-active'),
                onClick: () => { setPref('sessionLimit', value) },
              }, label)),
          ),
        ),
        E('div', { className: 'bw-hint' }, t('settings.sessionLimit.hint')),
        ),
        fold('settings.group.interaction',
        E('div', { className: 'bw-setting-row' },
          E('div', { className: 'bw-setting-label' }, t('settings.graft.title')),
          E('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': graftPrefix,
            'aria-label': t('settings.graft.title'),
            className: cls('bw-switch', graftPrefix && 'bw-switch-on'),
            onClick: () => { setPref('graftTitlePrefix', !graftPrefix) },
          }, E('span', { className: 'bw-switch-thumb' })),
        ),
        E('div', { className: 'bw-hint' }, t('settings.graft.hint')),
        E('div', { className: 'bw-setting-row', style: { marginTop: 10 } },
          E('div', { className: 'bw-setting-label' }, t('settings.rowActions')),
          E('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': rowActions,
            'aria-label': t('settings.rowActions'),
            className: cls('bw-switch', rowActions && 'bw-switch-on'),
            onClick: () => { setPref('rowActions', !rowActions) },
          }, E('span', { className: 'bw-switch-thumb' })),
        ),
        E('div', { className: 'bw-hint' }, t('settings.rowActions.hint')),
        ),
        fold('settings.group.appearance',
        E('div', { className: 'bw-setting-row' },
          E('div', { className: 'bw-setting-label' }, t('settings.statusPulse')),
          E('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': statusPulse,
            'aria-label': t('settings.statusPulse'),
            className: cls('bw-switch', statusPulse && 'bw-switch-on'),
            onClick: () => { setPref('statusPulse', !statusPulse) },
          }, E('span', { className: 'bw-switch-thumb' })),
        ),
        E('div', { className: 'bw-hint' }, t('settings.statusPulse.hint')),
        E('div', { className: 'bw-setting-row' },
          E('div', { className: 'bw-setting-label' }, t('settings.density')),
          E('div', { className: 'bw-seg' },
            ['compact', 'comfortable', 'roomy'].map((mode) =>
              E('button', {
                type: 'button',
                key: mode,
                className: cls('bw-seg-btn', density === mode && 'bw-seg-btn-active'),
                onClick: () => { setPref('density', mode) },
              }, t('settings.density.' + mode)),
            ),
          ),
        ),
        E('div', { className: 'bw-hint' }, t('settings.density.hint')),
        E('div', { className: 'bw-setting-row' },
          E('div', { className: 'bw-setting-label' }, t('settings.showCount')),
          E('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': showCount,
            'aria-label': t('settings.showCount'),
            className: cls('bw-switch', showCount && 'bw-switch-on'),
            onClick: () => { setPref('showCount', !showCount) },
          }, E('span', { className: 'bw-switch-thumb' })),
        ),
        E('div', { className: 'bw-hint' }, t('settings.showCount.hint')),
        E('div', { className: 'bw-setting-row' },
          E('div', { className: 'bw-setting-label' }, t('settings.autoStyle')),
          E('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': autoStyle,
            'aria-label': t('settings.autoStyle'),
            className: cls('bw-switch', autoStyle && 'bw-switch-on'),
            onClick: () => { setPref('autoStyle', !autoStyle) },
          }, E('span', { className: 'bw-switch-thumb' })),
        ),
        E('div', { className: 'bw-hint' }, t('settings.autoStyle.hint')),
        E('div', { className: 'bw-setting-label' }, t('settings.appearance')),
        E('div', { className: 'bw-hint' }, t('settings.appearance.hint')),
        E('div', { className: 'bw-appearance-box' },
          E(AppearanceControls, {
            value: appearance,
            onChange: (patch) => setAppearance({ ...appearance, ...patch }),
            allowIcon: false,
            t,
          }),
          E('div', { style: { marginTop: 10 } },
            E(BTN, { variant: 'outline', onClick: () => setAppearance(DEFAULT_APPEARANCE) }, t('settings.appearance.reset')),
          ),
        ),
        // Manual cross-device sync exists only where a SHARED host home does
        // (dsh <= 0.1.6 settings.yaml; both surfaces read one file). On
        // dsh >= 0.1.7 settings persist per profile, so the section hides.
        ),
        prefsScopeVia === 'settingsScope' ? fold('settings.group.sync',
          E('div', { className: 'bw-hint' }, t('sync.desc')),
          E('div', { className: 'bw-sync-modes' },
            modeButton('overwrite', t('sync.mode.overwrite')),
            modeButton('merge', t('sync.mode.merge')),
          ),
          E('div', { className: 'bw-sync-actions' },
            syncActionButton(t(IS_DESKTOP_SURFACE ? 'sync.pull.web' : 'sync.pull.desktop'), onPull, true, !scopeLive || snap.status === 'loading'),
            syncActionButton(t('sync.push'), onPush, false, !scopeLive),
          ),
          syncMsg !== null ? E('div', { className: 'bw-hint' }, syncMsg)
            : (scopeLive ? null : E('div', { className: 'bw-hint' }, t('sync.off'))),
          scopeLive && snap.status === 'loading' ? E('div', { className: 'bw-hint' }, t('sync.loading')) : null,
        ) : null,
      )
    }

    /* --------- settings → plug-ins card (accordion like official cards) --------- */

    function BetterWorkspacePluginCard(props) {
      const { useStore: injectedUseStore, actions: injectedActions, localStore: localStoreProp, t } = props
      // Issue #13: same private-store switch as the browser seat — the card
      // keeps working no matter what a shadowing occupant does to the props.
      const localStoreFace = typeof localStoreProp === 'function' ? localStoreProp() : null
      const useStore = localStoreFace && typeof localStoreFace.useStore === 'function'
        ? localStoreFace.useStore
        : injectedUseStore
      const actions = localStoreFace && localStoreFace.actions ? localStoreFace.actions : injectedActions
      // The bundle page (plugins.bundle.config, dsh 0.1.6-alpha.2+) renders
      // this card inline with view: 'page' — no accordion chrome there, the
      // settings body sits directly under a one-line title.
      const pageView = props.view === 'page'
      const [open, setOpen] = React.useState(false)
      const Chevron = ui.IconChevronDownOutline14
      if (pageView) {
        return E('div', { className: 'bw-plugin-card' },
          E('div', { className: 'bw-plugin-head' },
            E('span', { className: 'bw-plugin-headtext' },
              E('span', { className: 'bw-plugin-name' }, t('settings.title')),
              E('span', { className: 'bw-plugin-desc' }, t('settings.desc')),
            ),
          ),
          E('div', { className: 'bw-plugin-body' },
            E(BetterWorkspaceSettings, { useStore, actions, t }),
          ),
        )
      }
      return E('li', { className: cls('bw-plugin-card', open && 'bw-plugin-card-open') },
        E('button', {
          type: 'button',
          className: 'bw-plugin-head',
          'aria-expanded': open,
          'aria-label': (open ? t('settings.collapse') : t('settings.expand')) + ': ' + t('settings.title'),
          onClick: () => setOpen(!open),
        },
          E('span', { className: 'bw-plugin-headtext' },
            E('span', { className: 'bw-plugin-name' }, t('settings.title')),
            E('span', { className: 'bw-plugin-desc' }, t('settings.desc')),
          ),
          Chevron ? E(Chevron, { className: cls('bw-plugin-chevron', open && 'bw-plugin-chevron-open') }) : null,
        ),
        open ? E('div', { className: 'bw-plugin-body' },
          E(BetterWorkspaceSettings, { useStore, actions, t }),
        ) : null,
      )
    }

    /* ====================== hero workspace picker ===================== */

    /** The conversation empty-state picker's directory-flow hole (declared and owned by the shipped picker entry). */
    const HERO_FLOW_HOLE = 'conversation.hero.workspace.directoryFlow'
    /** Menu id of the picker's pinned add action — namespaced so it can never collide with a workspace id. */
    const HERO_ADD_ID = '::bw-hero-add'
    /** Stable empty array for memo dependencies. */
    const EMPTY_LIST = []

    /**
     * One picker row. The row is drawn here rather than through the primitives
     * MenuItemButton because the tree needs its own layout — an indentation
     * gutter, the folder chevron and the trailing check — while the fixed
     * 14px icon cell of that row crops any indentation placed inside it. The
     * list chrome (card, scroll, outside click, arrow walk, focus return) is
     * still the primitives Menu's: its keyboard walk reads
     * `button[role="menuitem"]`, which is exactly what this renders.
     */
    function PickerRow({ depth, glyph, label, folder, checked, onSelect }) {
      return E('button', {
        type: 'button',
        role: 'menuitem',
        className: 'bw-pick-row',
        onClick: onSelect,
      },
        E('span', { className: 'bw-pick-indent', style: { width: (depth * 14) + 'px' } }),
        E('span', { className: 'bw-pick-glyph' }, glyph),
        E('span', { className: cls('bw-pick-name', folder && 'bw-pick-folder') }, label),
        checked ? E('span', { className: 'bw-pick-check' }, icon('IconCheckOutlineRegular', 14)) : null,
      )
    }

    /**
     * Conversation empty-state workspace picker (v0.22.0).
     *
     * The shipped picker lists every workspace title flat, in one level, with
     * no disk nesting at all; this seat shadows it (priority -1 — lowest
     * renders) and draws the SAME store-backed tree the sidebar draws: disk
     * nesting by the official owning-parent semantics, the tri-state "/" name
     * layer and chain compression all read the one view store, so a view
     * option changed on either surface moves both. The chip, its anchor and
     * the pick semantics stay with ui-conversation — this component renders the
     * popover only and reports a pick through the owner's onPick.
     *
     * Adding a workspace stays official. Shadowing the seat forfeits the
     * child-hole render authorization (a children declaration is exclusive,
     * and the shipped entry keeps owning HERO_FLOW_HOLE), so the shipped
     * occupant COMPONENT is read off the slot ledger and rendered directly —
     * with this surface supplying the same owner conversation the shipped
     * picker would, plus that entry's own injected face. Native and browse
     * hosts therefore keep the interaction they shipped with; a host whose
     * ledger hides the entry loses the add action, never the picker.
     */
    function HeroWorkspacePicker(props) {
      const t = typeof props.t === 'function' ? props.t : (key => key)
      const useWorkspaces = props.useWorkspaces
      const useStore = props.useStore
      const useDirectoryFlow = props.useDirectoryFlow
      // Hook order must not depend on the injection face arriving: the fallback
      // is a plain function (not a hook), so both branches call the same way.
      const useFlowOccupancy = typeof useDirectoryFlow === 'function' ? useDirectoryFlow : () => 0
      const anchorRef = props.anchorRef
      const selectedId = props.selectedId
      const onPick = props.onPick
      const onClose = props.onClose
      const heroFlowEntry = props.heroFlowEntry
      const createWorkspace = props.createWorkspace

      const snapshot = typeof useWorkspaces === 'function' ? useWorkspaces(state => state) : null
      const groupBy = typeof useStore === 'function'
        ? useStore(state => (state && state.groupBy) || 'workspace-tree')
        : 'workspace-tree'
      const groupMode = typeof useStore === 'function'
        ? useStore(state => workspaceGroupModeOf(state && state.workspaceGroupMode, state && state.workspaceTitleSlash))
        : 'disk'
      const compactChains = typeof useStore === 'function'
        ? useStore(state => !state || !state.prefs || state.prefs.compactChains !== false)
        : true
      const wsFolders = typeof useStore === 'function'
        ? useStore(state => (state && state.folders && state.folders.ws) || EMPTY_FOLDERS)
        : EMPTY_FOLDERS
      // Project groups ride the same store key the sidebar reads: the picker
      // renders the same bins (folding is picker-local, as with folders).
      const projectGroupsMap = typeof useStore === 'function'
        ? useStore(state => (state && state.projectGroups) || EMPTY_FOLDERS)
        : EMPTY_FOLDERS
      const projectGroupOrderList = typeof useStore === 'function'
        ? useStore(state => (state && state.projectGroupOrder) || EMPTY_LIST)
        : EMPTY_LIST
      // Workspace aliases (v0.38.0): the picker mirrors the sidebar tree, so
      // the same 【简称】 prefix rides in front of the leaf here too.
      const aliasesMap = typeof useStore === 'function'
        ? useStore(state => (state && state.aliases) || EMPTY_FOLDERS)
        : EMPTY_FOLDERS
      // Occupancy is the only reactive fact here: the ledger read re-runs on
      // every render, so the count just forces the re-render when the shipped
      // occupant loads or unloads (its identity is stable while occupied).
      const flowCount = useFlowOccupancy(count => count)
      /** Picker-local collapse: the tree opens fully expanded (a chooser must show its targets) and a folder row folds only here. */
      const [folded, setFolded] = React.useState(EMPTY_FOLDERS)
      const [flowOpen, setFlowOpen] = React.useState(false)
      const [picking, setPicking] = React.useState(false)
      const [errorText, setErrorText] = React.useState(null)

      // Same resolved first-use name as the sidebar (see withDisplayTitles):
      // the picker must label a Workspace exactly like the tree does.
      const defaultWorkspaceName = t('workspace.defaultName')
      const rawItems = snapshot && Array.isArray(snapshot.items) ? snapshot.items : EMPTY_LIST
      const items = React.useMemo(
        () => withDisplayTitles(rawItems, defaultWorkspaceName),
        [rawItems, defaultWorkspaceName],
      )
      // Same construction the sidebar runs (buildTree + optional chain
      // compression + project-group bins), so both surfaces answer the same
      // view options.
      const tree = React.useMemo(() => {
        const built = buildTree(items, groupMode, wsFolders)
        const base = !compactChains
          ? built
          : { ...built, folders: built.folders.map((f) => materializeChain(compressTree(f))), workspaces: built.workspaces }
        return applyProjectGroups(base, projectGroupsMap, projectGroupOrderList)
      }, [items, groupMode, wsFolders, compactChains, projectGroupsMap, projectGroupOrderList])

      const rows = React.useMemo(() => {
        const out = []
        const flatMode = groupBy !== 'workspace-tree'
        const isFolded = (key) => folded[key] === true
        const toggle = (key) => {
          setFolded((prev) => {
            const next = { ...prev }
            if (next[key] === true) delete next[key]
            else next[key] = true
            return next
          })
        }
        const pick = (workspace) => {
          if (!workspace || workspace.workspaceId === undefined) return
          if (typeof onPick === 'function') onPick(workspace.workspaceId)
        }
        // Tree rows carry the leaf the sidebar shows; flat rows carry the full
        // title (official 'workspace' mode shows whole titles, and a picker
        // must stay unambiguous once the folder context is gone).
        const labelOf = (workspace) => String((flatMode ? workspace.title : workspace.leaf)
          || workspace.title || workspace.leaf || '')
        const workspaceRows = (entry, depth, deep) => {
          const workspace = entry.workspace || entry
          const alias = workspace.workspaceId !== undefined && aliasesMap
            ? (typeof aliasesMap[workspace.workspaceId] === 'string' ? aliasesMap[workspace.workspaceId] : '')
            : ''
          const label = labelOf(workspace)
          out.push(E(PickerRow, {
            key: 'w:' + String(workspace.workspaceId),
            depth,
            glyph: icon('IconFolderCloseRegular', 16),
            label: alias ? [E('span', { className: 'bw-ws-alias' }, '【' + alias + '】'), label] : label,
            checked: workspace.workspaceId === selectedId,
            onSelect: () => pick(workspace),
          }))
          // Disk-nested child workspaces always render: folding them away would
          // put them out of reach of a chooser.
          if (deep !== false && entry.sub) levelRows(entry.sub, depth + 1)
        }
        const folderRows = (node, depth) => {
          // compressTree materialises a single-child chain ending in exactly
          // one workspace as a 'ws' row: that row IS the workspace row.
          if (node.kind === 'ws') { workspaceRows({ workspace: node.workspace }, depth, true); return }
          const idPath = node.idPath || node.path
          const collapsed = isFolded(idPath)
          out.push(E(PickerRow, {
            key: 'f:' + String(idPath),
            depth,
            glyph: E('span', { className: cls('bw-chevron', !collapsed && 'bw-chevron-open') }, icon('IconTriangleRightFill14', 14)),
            label: folderLabelOf(node),
            folder: true,
            checked: false,
            onSelect: () => toggle(idPath),
          }))
          if (collapsed) return
          for (const child of node.folders) folderRows(child, depth + 1)
          for (const entry of node.workspaces) workspaceRows(entry, depth + 1, true)
        }
        const levelRows = (level, depth) => {
          for (const node of level.folders) folderRows(node, depth)
          for (const entry of level.workspaces) workspaceRows(entry, depth, true)
        }
        if (!flatMode) levelRows(tree, 0)
        else {
          // Flat surfaces (official 'workspace' mode, and 'flat' where the
          // sidebar carries no workspace rows at all): one level, full titles —
          // a picker still has to offer every workspace.
          const all = []
          const collect = (level) => {
            for (const node of level.folders) collect(node)
            for (const entry of level.workspaces) { all.push(entry); if (entry.sub) collect(entry.sub) }
          }
          collect(tree)
          for (const entry of all) workspaceRows(entry, 0, false)
        }
        return out
      }, [tree, groupBy, folded, selectedId, onPick, aliasesMap])

      const flowAvailable = flowCount > 0
      const addEntry = flowAvailable
        ? { id: HERO_ADD_ID, label: t('add'), icon: icon('IconPlusOutlineRegular', 16) }
        : null
      const flowEntry = flowAvailable && typeof heroFlowEntry === 'function' ? heroFlowEntry() : null
      const flowComponent = flowEntry && flowEntry.component ? flowEntry.component : null
      let flowFace = null
      if (flowEntry && typeof flowEntry.inject === 'function') {
        try { flowFace = flowEntry.inject() } catch (error) { flowFace = null }
      }
      const openFlow = () => {
        setErrorText(null)
        setFlowOpen(true)
        if (typeof onClose === 'function') onClose()
      }
      const adoptPath = (path) => {
        setPicking(true)
        Promise.resolve()
          .then(() => createWorkspace({ path: String(path) }))
          .then((workspace) => {
            setFlowOpen(false)
            if (workspace && workspace.workspaceId !== undefined && typeof onPick === 'function') onPick(workspace.workspaceId)
          })
          .catch((reason) => {
            // The picker's own error surface: the shared picker flow answers a
            // failed adoption with a retryable notice, and so does this one.
            setFlowOpen(false)
            setErrorText(messageOf(reason))
          })
          .then(() => { setPicking(false) })
      }
      const menuReady = typeof ui.Menu === 'function'
      const menuOpen = props.open === true && (rows.length > 0 || addEntry !== null)
      const flowNode = flowComponent && flowOpen
        ? E(flowComponent, {
          key: 'bw-hero-flow',
          open: true,
          busy: picking,
          onPicked: adoptPath,
          onCancel: () => { setFlowOpen(false) },
          onError: (message) => { setFlowOpen(false); setErrorText(String(message)) },
          ...(flowFace || EMPTY_FOLDERS),
        })
        : null
      const errorNode = menuReady && errorText !== null
        ? E(ui.Modal, {
          open: true,
          title: t('heroPicker.error.title'),
          closeLabel: t('close'),
          onClose: () => { setErrorText(null) },
          footer: E('div', { className: 'bw-modal-actions' },
            E(BTN, { variant: 'outline', onClick: () => { setErrorText(null) } }, t('cancel')),
            E(BTN, { variant: 'primary', disabled: !flowAvailable, onClick: openFlow }, t('heroPicker.retry')),
          ),
        }, E('div', { className: 'bw-modal-body' }, E('div', { role: 'alert' }, errorText)))
        : null
      return E(React.Fragment, null,
        menuReady ? E(ui.Menu, {
          open: menuOpen,
          // portal mode anchored on the owner's chip: the menu is the popover,
          // never the trigger (ui-conversation renders the chip itself).
          anchor: null,
          items: EMPTY_LIST,
          ...(addEntry ? { footer: [addEntry] } : {}),
          portal: true,
          dense: true,
          side: 'bottom',
          // dsh 0.2.2-rc.5 replaced the `getAnchorRect` callback with a plain
          // `anchorRef` (the trigger element). Both spellings ride along:
          // pre-0.2.2 hosts position from the rect, newer ones from the ref.
          ...(anchorRef !== null && anchorRef !== undefined ? { anchorRef } : {}),
          getAnchorRect: () => (anchorRef && anchorRef.current ? anchorRef.current.getBoundingClientRect() : null),
          onClose: () => { if (typeof onClose === 'function') onClose() },
          onSelect: (id) => { if (id === HERO_ADD_ID) openFlow() },
        }, rows) : null,
        flowNode,
        errorNode,
      )
    }

    /* ============================= browser ============================ */

    function BetterBrowser(props) {
      const {
        wide, expandSidebar,
        useSessions, useSessionPendingInteraction, useSessionStatus, useWorkspaces,
        useStore: injectedUseStore, actions: injectedActions,
        localStore: localStoreProp,
        startSession, open, renameSession, forkSession, renameWorkspace, deleteWorkspace,
        archiveSession, createWorkspace, pinSession, unpinSession, unarchiveSession,
        insertWorkspaceBefore, insertSessionBefore,
        useDirectoryFlow,
        pickDirectory, listDirectory, createDirectory,
        sidebarFlowEntry,
        shippedBrowserFace, scheduleSeatReader, seatEntriesReader,
        officialT,
        presetFaceOf,
        revealFaceOf,
        t,
      } = props
      // Issue #13: local reads and writes go through OUR store instance, never
      // the renderer-synthesized props — a shadowing occupant can swap those
      // props for its own store (issue #13). Host projections (useSessions /
      // useWorkspaces) stay on the injected props; only the plugin's OWN view
      // state switches. Names keep their original spelling so the component
      // body needs no other change.
      const localStoreFace = typeof localStoreProp === 'function' ? localStoreProp() : null
      const useStore = localStoreFace && typeof localStoreFace.useStore === 'function'
        ? localStoreFace.useStore
        : injectedUseStore
      const actions = localStoreFace && localStoreFace.actions ? localStoreFace.actions : injectedActions
      // v0.32.2: resolve the stable getter ONCE per render (see
      // browserInjected for why this is a function and not a value prop).
      // Every consumer below keeps reading this local, so a late-arriving
      // agent-preset service is picked up by the next render's menu build.
      const presetFace = typeof presetFaceOf === 'function' ? presetFaceOf() : null
      // v0.37.4: "Show in Explorer" rides the official session Remote
      // namespace (see apply); resolved per render for the same late-arrival
      // reason as the preset face above.
      const revealFace = typeof revealFaceOf === 'function' ? revealFaceOf() : null

      if (typeof useWorkspaces !== 'function' || typeof useSessions !== 'function') {
        console.error('[dsh-better-workspace] standard snapshot hooks missing; browser renders nothing')
        return null
      }

      const storedItems = useWorkspaces(s => s.items)
      // Official rc.2 first-use naming (see withDisplayTitles): every surface
      // reads the RESOLVED name, exactly like the shipped browser's own
      // workspaces projection, so the tree, the group labels and the rename
      // prefill agree with the rest of the shell.
      const defaultWorkspaceName = t('workspace.defaultName')
      const items = React.useMemo(
        () => withDisplayTitles(storedItems, defaultWorkspaceName),
        [storedItems, defaultWorkspaceName],
      )
      const phase = useWorkspaces(s => s.phase)
      const archivedSessionIds = useWorkspaces(s => s.archivedSessionIds) || []
      // Registry-global pin set (dsh 0.1.7): absent on older hosts, which
      // simply never see pinned rows or pin actions.
      const pinnedSessionIds = useWorkspaces(s => s.pinnedSessionIds) || []
      const list = useSessions(s => s)
      // v0.37.1: reveal a session adopted through the Explorer "Open as
      // workspace" menu. The host watcher publishes { token, workspaceId,
      // sessionId } into the settings namespace after adopting; the
      // configForms subscription in apply() stages it in explorerOpenSignal
      // (module-level ref — no React state on purpose), and here — where the
      // session snapshot, the view-store actions and the injected open() are
      // all in scope — the workspace is force-expanded and the new session
      // becomes current. No deps array: the retry-until-visible loop rides on
      // the snapshot ticks that follow the adoption itself, and a 15s expiry
      // drops tokens whose session never materializes.
      React.useEffect(() => {
        const pendingOpen = explorerOpenSignal.pending
        if (!pendingOpen) return
        if (Date.now() - pendingOpen.at > 15000) { explorerOpenSignal.pending = null; return }
        if (!list || !list.byId || !list.byId[pendingOpen.sessionId]) return
        explorerOpenSignal.pending = null
        if (pendingOpen.workspaceId && actions && typeof actions.setSessionsExpanded === 'function') {
          actions.setSessionsExpanded(String(pendingOpen.workspaceId), true)
        }
        if (typeof open === 'function') open(pendingOpen.sessionId)
      })
      // Session UI status, BOTH eras: dsh 0.1.7 replaced the pending-only
      // hook with the unified status map (running / pendingInteraction /
      // completionUnread). Prefer it when bound; the legacy hook stays the
      // pre-0.1.7 source, and summary fields fill whatever neither carries.
      const pending = useSessionPendingInteraction ? useSessionPendingInteraction(s => s) : null
      const statusMap = typeof useSessionStatus === 'function' ? useSessionStatus(s => s) : null
      const statusOf = (id) => {
        if (!statusMap || typeof statusMap.get !== 'function') return undefined
        return statusMap.get(id)
      }
      const expandedMap = useStore ? (useStore(s => s.expanded) || {}) : {}
      const sessionsExpandedMap = useStore ? (useStore(s => s.sessionsExpanded) || {}) : {}
      const sessionGroupsMap = useStore ? (useStore(s => s.sessionGroups) || {}) : {}
      const prefsMap = useStore ? (useStore(s => s.prefs) || {}) : {}
      const stylingMap = useStore ? (useStore(s => s.styling) || {}) : {}
      const sessionOrderMap = useStore ? (useStore(s => s.sessionOrder) || {}) : {}
      // Declared (possibly empty) groups, v0.17.0. Hydration replaces the whole
      // state, so a snapshot written by an older version has no `folders` key —
      // the fallback object keeps every read below total.
      const foldersMap = useStore ? (useStore(s => s.folders) || {}) : {}
      const wsFolders = foldersMap && typeof foldersMap.ws === 'object' && foldersMap.ws !== null ? foldersMap.ws : EMPTY_FOLDERS
      const sessFolders = foldersMap && typeof foldersMap.sess === 'object' && foldersMap.sess !== null ? foldersMap.sess : EMPTY_FOLDERS
      // Project groups (v0.36.0): the store-driven bins ABOVE the workspace
      // tree. Same hydration discipline as folders — old snapshots lack the
      // key, so every read falls back to the empty bag.
      const projectGroupsMap = useStore ? (useStore(s => s.projectGroups) || EMPTY_FOLDERS) : EMPTY_FOLDERS
      const projectGroupOrderList = useStore ? (useStore(s => s.projectGroupOrder) || EMPTY_LIST) : EMPTY_LIST
      // Workspace aliases (v0.38.0): browser-local display prefixes, read with
      // the same missing-key tolerance as every other bag in this store (old
      // snapshots have no `aliases` key at all).
      const aliasesMap = useStore ? (useStore(s => s.aliases) || EMPTY_FOLDERS) : EMPTY_FOLDERS
      /** Alias prefix of one workspace ('' = none); stored keys are strings. */
      const wsAliasOf = (workspaceId) => {
        const v = aliasesMap ? aliasesMap[workspaceId] : undefined
        return typeof v === 'string' ? v : ''
      }
      const projectRootOpen = useStore ? (useStore(s => s.projectRootOpen) !== false) : true
      // View options (v0.13). Selector reads take fallbacks: hydration
      // replaces the whole persisted value, so states written by older
      // plugin versions lack these keys (hard store discipline).
      const groupBy = useStore ? (useStore(s => s.groupBy) || 'workspace-tree') : 'workspace-tree'
      const orderBy = useStore ? (useStore(s => s.orderBy) || 'manual') : 'manual'
      const sessionSlash = useStore ? (useStore(s => s.sessionTitleSlash) !== false) : true
      // Grouping strategy (v0.21.0, issue #7) plus its name-layer shorthand:
      // every pre-0.21 workspaceSlash gate keeps working unchanged.
      const workspaceGroupMode = useStore
        ? workspaceGroupModeOf(useStore(s => s.workspaceGroupMode), useStore(s => s.workspaceTitleSlash))
        : 'disk'
      const workspaceSlash = workspaceGroupMode !== 'disk'
      // Collapsible Ungrouped block (v0.21.0, issue #6); default open.
      const ungroupedOpen = useStore ? (useStore(s => s.ungroupedOpen) !== false) : true
      // Progressive listing (v0.21.0 issue #8; default 5 since v0.38.6). The
      // quota caps BOTH lists: a workspace's sessions and a container's
      // children (see capChildren).
      const sessionLimit = sessionLimitOf(prefsMap)
      // Tree density + count badge (v0.34.0), read fresh every render.
      const densityRaw = String(prefsMap.density || 'comfortable')
      const density = densityRaw === 'compact' || densityRaw === 'roomy' ? densityRaw : 'comfortable'
      const showCount = prefsMap.showCount === true
      // Dual-write wrappers: every preference mutation lands in the local
      // store (immediate echo + scope-less fallback) AND the host settings
      // store (durable cross-device copy for the manual pull on the other
      // surface). Computed from the CURRENT rendered values.
      const shared = makeSharedWrites(actions, stylingMap)
      const compactChains = prefsMap.compactChains !== false
      const statusPulse = prefsMap.statusPulse !== false
      // Session-action surface gate (v0.20.0): the hover quick buttons. The
      // right-click ctx menu is always on since the in-row "..." triggers
      // retired (session row v0.35.0, workspace row v0.35.1).
      const rowActionsEnabled = prefsMap.rowActions !== false
      // Auto color + icon for new items (v0.24.0). Default OFF: absent key =
      // off, so every existing snapshot keeps its behavior untouched.
      const autoStyle = prefsMap.autoStyle === true
      // Subscribe the ROW renderer to the theme flip (v0.25.0 P1): resolving a
      // stored `auto:N` token reads the live theme, but a read alone never
      // repaints — without this subscription the rows kept the light pool after
      // the Host switched to dark, so normal-text AA was broken on the switch
      // path (measured 2.49). The value is passed explicitly into the resolver
      // below so the colour and the outline pole come from one snapshot.
      //
      // Placement: this sits before every OTHER hook, so the hook order is fixed
      // for a mount. The one branch above it is the injected-hook shape gate
      // (`typeof useWorkspaces !== 'function' → return null`), which is constant
      // for the lifetime of a mount — the hook count therefore never varies, and
      // that branch renders no rows at all. If anyone ever turns that gate into a
      // condition that can CHANGE mid-mount, this subscription must move above it
      // first, or React sees a varying hook count.
      const autoDarkTheme = useAutoThemeDark()
      // Workspace stream state: a `ready` phase with a settled stream is the
      // first authoritative inventory — the point where "everything seen so
      // far is pre-existing" can be recorded once (older hosts without the
      // field simply report undefined, which is not 'loading').
      const workspaceStreamState = useWorkspaces(s => s.state)
      // Archived-row visibility (v0.20.0, official ArchivedFilter mirror);
      // persisted snapshots from older plugin versions lack the key.
      const archivedFilter = useStore ? (useStore(s => s.archivedFilter) || 'default') : 'default'
      const archivedSet = React.useMemo(() => new Set(archivedSessionIds), [archivedSessionIds])
      const pinnedSet = React.useMemo(() => new Set(pinnedSessionIds), [pinnedSessionIds])
      const subCounts = React.useMemo(() => subagentRunningCounts(list ? list.byId : {}), [list ? list.byId : null])

      /* ------------- auto appearance for new items (v0.24.0) -------------- */
      // One mount-scoped ledger of what has already been accounted for, so an
      // item is NEVER assigned twice and NEVER overwritten:
      // · a session counts as new only while the wire still reports it blank —
      //   the trustworthy birth mark this plugin already relies on elsewhere
      //   (pre-existing sessions are never blank, so a reload can never restyle
      //   the inventory, and a late-arriving old row is not restyled either);
      // · a workspace counts as new only once the FIRST authoritative inventory
      //   has been recorded (`phase: 'ready'` with a settled stream), so the
      //   progressive fill of the workspace list cannot masquerade as creation.
      // The ledger is maintained even while the toggle is OFF — that is exactly
      // what keeps items created during the off period from being styled later.
      // Existing styling wins: an entry the user set (or one pulled from the
      // host copy) makes the item skip, so nothing manual is ever repainted.
      const autoSeenRef = React.useRef(null)
      React.useEffect(() => {
        if (autoSeenRef.current === null) {
          autoSeenRef.current = {
            sessions: new Set(), workspaces: new Set(), sessionsSeeded: false, seeded: false,
          }
        }
        const seen = autoSeenRef.current
        const pending = []
        // Sessions: the FIRST authoritative session snapshot that actually
        // carries rows seeds the ledger — a blank row that already existed when
        // the toggle (or this mount) started is pre-existing, so it is recorded
        // WITHOUT being styled. That makes "only items created after you turn it
        // on" exact, and it is the same shape as the workspace seeding below.
        //
        // The seed flag is set only when a snapshot really registered something:
        // a cold-started Host can answer `ready` with an EMPTY list while the
        // real rows are still on their way, and a flag consumed there would style
        // every pre-existing row that shows up next (observed once in eight cold
        // starts). An intermediate snapshot therefore leaves the flag alone and
        // the next populated one seeds instead. `phase` is 'pending' | 'ready' in
        // the Host contract; an older host without the field counts as ready.
        if (list && list.byId && list.phase !== 'pending') {
          let sessionRowsSeen = false
          for (const id of Object.keys(list.byId)) {
            const summary = list.byId[id]
            if (!summary || summary.blank !== true || seen.sessions.has(id)) continue
            sessionRowsSeen = true
            if (!seen.sessionsSeeded) { seen.sessions.add(id); continue }
            seen.sessions.add(id)
            if (!autoStyle || stylingMap['session:' + id]) continue
            const color = autoStyler.nextColor()
            if (color) pending.push(['session:' + id, { color }])
          }
          if (sessionRowsSeen) seen.sessionsSeeded = true
        }
        // Workspaces: same rule — the first authoritative inventory that actually
        // has rows seeds; an empty `ready` snapshot must not consume the flag.
        if (phase === 'ready' && workspaceStreamState !== 'loading') {
          let workspaceRowsSeen = false
          for (const workspace of items || []) {
            const id = workspace ? workspace.workspaceId : undefined
            if (id === undefined || id === null) continue
            workspaceRowsSeen = true
            if (!seen.seeded) { seen.workspaces.add(id); continue }
            if (seen.workspaces.has(id)) continue
            seen.workspaces.add(id)
            if (!autoStyle || stylingMap['workspace:' + id]) continue
            // Colors and icons draw from independent bags; a host that exports
            // none of the pool icons still gets the color.
            const value = {}
            const color = autoStyler.nextColor()
            if (color) value.color = color
            const icon = autoStyler.nextIcon()
            if (icon) value.icon = icon
            if (Object.keys(value).length > 0) pending.push(['workspace:' + id, value])
          }
          if (workspaceRowsSeen) seen.seeded = true
        }
        // One batched write: local store + the host copy in a single update.
        if (pending.length > 0) shared.setStylingMany(pending)
      }, [autoStyle, list ? list.byId : null, items, phase, workspaceStreamState, stylingMap])

      /* --------------- shipped-browser channel (0.1.7-rc.2) --------------- */
      // Read per render, never memoized: the shipped entry registers beside the
      // slot declaration and the ledger must be re-read until it lands.
      const shippedFace = typeof shippedBrowserFace === 'function' ? shippedBrowserFace() : null
      const shortcutChannel = shippedFace && shippedFace.hooks ? shippedFace.hooks.workspaceShortcuts || null : null
      const shortcutCatalog = shippedFace && shippedFace.hooks ? shippedFace.hooks.shortcuts || null : null
      const shortcutState = useObservableSnapshot(shortcutChannel)
      const shortcutRows = useObservableSnapshot(shortcutCatalog)
      const shortcutStateOf = shortcutState && typeof shortcutState === 'object' ? shortcutState : null
      const searchRequest = shortcutStateOf ? shortcutStateOf.searchRequest : 0
      const addRequested = !!(shortcutStateOf && shortcutStateOf.addRequested)
      const forkError = shortcutStateOf ? shortcutStateOf.forkError : null
      const dismissForkError = shippedFace && typeof shippedFace.dismissForkError === 'function'
        ? shippedFace.dismissForkError
        : null
      const closeAddWorkspace = shippedFace && typeof shippedFace.closeAddWorkspace === 'function'
        ? shippedFace.closeAddWorkspace
        : null
      const reportDirectoryBusy = shippedFace && typeof shippedFace.setDirectoryBusy === 'function'
        ? shippedFace.setDirectoryBusy
        : null
      // The shipped schedule mark's seat occupant (see scheduleSeatOf); absent
      // whenever the Schedule overlay is off, which is the shipped default.
      const scheduleSeat = typeof scheduleSeatReader === 'function' ? scheduleSeatReader() : null
      // The shipped session-row seats (official Rows.tsx): row.action
      // occupants render the official pin/archive quick buttons (our own
      // fallback buttons step aside), session.row.hover decorates the hover
      // card. The menu.item seat is deliberately NOT read anymore: its
      // occupants need slot-level inject hooks (useShortcuts on 0.2.1-rc.2)
      // and the in-row menu they anchored was retired in issue #12. All read
      // off the ledger like the schedule mark.
      const seatEntriesOf = typeof seatEntriesReader === 'function' ? seatEntriesReader : null
      const rowActionSeat = seatEntriesOf ? seatEntriesOf('sidebar.workspaces.session.row.action') : []
      const hoverSeat = seatEntriesOf ? seatEntriesOf('sidebar.session.row.hover') : []
      /** Effective catalog row of one shipped command (current keybinding, label). */
      const shortcutRowOf = (id) => {
        const rows = Array.isArray(shortcutRows) ? shortcutRows : EMPTY_LIST
        for (const row of rows) if (row && row.id === id) return row
        return null
      }
      /**
       * Feature copy with the command's CURRENT keys appended — the shipped
       * sidebar shows them in its tooltips (Tooltip shortcutKeys) and this
       * surface has no tooltip primitive, so the same information rides the
       * native title/aria-label. Unbound (or an older host without the catalog)
       * keeps the copy alone.
       */
      const shortcutLabel = (label, id) => {
        const row = shortcutRowOf(id)
        const keys = row && Array.isArray(row.keys) ? row.keys : EMPTY_LIST
        return keys.length > 0 ? label + ' (' + keys.join('') + ')' : label
      }
      const shortcutAria = (id) => {
        const row = shortcutRowOf(id)
        return row && typeof row.aria === 'string' && row.aria !== '' ? row.aria : undefined
      }
      /**
       * Shipped-browser copy with this plugin's aligned fallback: the official
       * 'workspace' dictionary is the source of truth (upstream rewording lands
       * without a release), and a host that predates a key keeps the local copy
       * instead of printing the key itself.
       */
      const shippedText = (key, fallback) => {
        if (typeof officialT !== 'function') return fallback
        try {
          const value = officialT(key)
          return typeof value === 'string' && value !== '' && value !== key ? value : fallback
        } catch (error) {
          return fallback
        }
      }
      // Current session across both host generations (see mainSessionIdOf).
      // `current` belongs in the deps: 0.1.5-rc.x switches it without
      // necessarily handing back a new byId, so keying on byId alone would
      // freeze the highlight (and keep filtering blank rows) on those hosts.
      const currentId = React.useMemo(
        () => mainSessionIdOf(list),
        [list ? list.byId : null, list ? list.current : null],
      )
      // Last-known real titles for the cold-restart fallback window (see
      // the title-cache block). Read per render via getSnapshot: no
      // subscription, because a cache write only happens when summary.title
      // exists — at that moment the row already renders the wire truth and
      // no re-render is wanted.
      const remembered = (titleCacheRef && typeof titleCacheRef.getSnapshot === 'function')
        ? (titleCacheRef.getSnapshot().byId || {})
        : {}
      const rememberedTitleOf = (id) => (remembered[id] ? remembered[id].title : undefined)

      // v0.30.2 conversation-following titles: the wire carries no source
      // marker (user vs provider rename), so grafting is shape-based —
      // remembered display (prefix + previous leaves) wins only while the
      // wire title stays group-less. A wire title with "/" and manual
      // renames (renameByUser forgets the display) always stand verbatim.
      const rememberedDisplayOf = (id) => (remembered[id] && typeof remembered[id].display === 'string' ? remembered[id].display : undefined)
      const rowTitleOf = (id, summary, graftedOn) => {
        if (graftedOn) {
          const wire = summary && summary.title
          if (typeof wire === 'string' && wire !== '' && !wire.includes('/')) {
            const shown = rememberedDisplayOf(id)
            if (shown) return shown
          }
        }
        return sessionTitleOf(summary, t, rememberedTitleOf(id))
      }
      // Learn real titles from every snapshot: remember exactly what the
      // wire carried (summary.title), never displayTitle — that is already
      // basename-degraded in the very window this patches. Blank rows are
      // provisional New Sessions and never learn. One plain-object batch
      // call per snapshot (issue #1): unchanged scans cost one loop with
      // zero allocation, real changes schedule one debounced save.
      React.useEffect(() => {
        if (!list || !list.byId) return
        if (titleCacheRef && typeof titleCacheRef.rememberAllTitles === 'function') {
          titleCacheRef.rememberAllTitles(list)
        }
      }, [list ? list.byId : null])

      // Outline color sampler. The outline has to contrast with the LABEL
      // color, and the palette can flip (theme, or a background plugin's
      // light/dark switch) without any React render. So sample the tree's live
      // computed color into --bw-stroke-color: attribute mutations on
      // <html>/<body> catch class- and style-driven flips at once, and the slow
      // poll catches stylesheet-only rewrites (CSSOM variable swaps). Rows with
      // their own color compute the pole in JS and never read the variable.
      const treeRef = React.useRef(null)
      React.useEffect(() => {
        const el = treeRef.current
        if (!el || typeof getComputedStyle !== 'function') return undefined
        let stopped = false
        let pending = null
        const sample = () => {
          if (stopped) return
          try {
            const rgb = parseCssColor(getComputedStyle(el).color)
            if (rgb) el.style.setProperty('--bw-stroke-color', contrastStrokeColor(rgb))
          } catch (error) { /* best effort: the CSS fallback stays in place */ }
        }
        const schedule = () => {
          if (stopped || pending !== null) return
          pending = setTimeout(() => { pending = null; sample() }, 150)
        }
        sample()
        let observer = null
        if (typeof MutationObserver === 'function') {
          observer = new MutationObserver(schedule)
          try {
            observer.observe(document.documentElement, { attributes: true })
            if (document.body && document.body !== document.documentElement) observer.observe(document.body, { attributes: true })
          } catch (error) { /* observing is optional */ }
        }
        const poll = setInterval(sample, 1500)
        return () => {
          stopped = true
          if (pending !== null) clearTimeout(pending)
          clearInterval(poll)
          if (observer) observer.disconnect()
        }
      }, [])

      // Modal surface handoff for dsh-any-background: that plugin sorts dialog
      // surfaces by [aria-labelledby] (settings panels have it; confirm dialogs
      // do not and are pinned OPAQUE by design, exemptDefaultRule). The official
      // ui-primitives Modal never emits aria-labelledby (Modal.tsx: root gets
      // aria-label only, the <h2> has no id), so every Modal-built dialog lands
      // in the confirm bucket and stays solid no matter the sliders. Patch ONLY
      // our own dialogs (recognizable by .bw-modal-body/.bw-modal-actions):
      // point aria-labelledby at the header <h2>. Host confirm dialogs keep
      // their intentional opaque treatment.
      React.useEffect(() => {
        if (typeof MutationObserver !== 'function' || !document.body) return undefined
        let seq = 0
        const sweep = () => {
          const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"][aria-label]:not([aria-labelledby])')
          for (const dlg of dialogs) {
            if (!dlg.querySelector('.bw-modal-body, .bw-modal-actions')) continue
            const heading = dlg.querySelector('h2')
            if (!heading) continue
            if (!heading.id) { seq += 1; heading.id = 'bw-dialog-label-' + seq }
            dlg.setAttribute('aria-labelledby', heading.id)
          }
        }
        const observer = new MutationObserver(sweep)
        observer.observe(document.body, { childList: true, subtree: true })
        sweep()
        return () => observer.disconnect()
      }, [])

      const [query, setQuery] = React.useState('')
      const [searchOpen, setSearchOpen] = React.useState(false)
      const [flowBusy, setFlowBusy] = React.useState(false) // createWorkspace in flight after a pick
      // Occupancy of this surface's directory-flow hole. Since v0.16.0 the
      // occupant is the official backend's client half (native: a renderless
      // OS-chooser driver; browse: the shipped in-app browser), so this only
      // gates the add affordance: an uncomposed host has no way to pick at all.
      const flowAvailable = typeof useDirectoryFlow === 'function' ? useDirectoryFlow(occupied => occupied) : false
      const [dialog, setDialog] = React.useState(null) // { kind, ... }
      // Issue #8: workspaces whose overflow row was clicked this mount.
      // Component-local on purpose (official sessionLimits precedent): a
      // lifted fold resets when the sidebar unmounts.
      const [limitLifted, setLimitLifted] = React.useState({})
      // v0.39.2: a lifted "more" fold lives for ONE expansion, not the whole
      // mount — folding the container again drops its lift so the next expand
      // starts at the quota again (user: 「收起目录以后再展开没有只显示5条」).
      // Keys: workspaceId (session list), 'children:' + idPath (folder / pgroup
      // children), 'sub:' + workspaceId (disk-sub level).
      const clearLift = (key) => setLimitLifted((current) => {
        if (!current || current[key] !== true) return current
        const next = { ...current }
        delete next[key]
        return next
      })
      const [ctx, setCtx] = React.useState(null) // context menu { kind, payload, x, y }
      const [copyNotice, setCopyNotice] = React.useState(null) // { seq, ok } copy-session-id notice
      const [customize, setCustomize] = React.useState(null) // { kind, entryKey, name }
      const [errorText, setErrorText] = React.useState(null)
      const [drag, setDrag] = React.useState(null) // { kind: 'workspace'|'session', source, over } | null
      // Workspace drags arm their state one frame LATE (see workspaceDragEvents):
      // arming synchronously re-renders during the dragstart dispatch, the chain
      // expansion inserts rows above the drag source, the cursor leaves the
      // source element, and Chromium cancels the whole gesture. dragEnd clears
      // the timer so a same-tick cancel never leaves a ghost drag behind.
      const wsDragArmTimer = React.useRef(null)
      // Quote-on-land eligibility sets (mount-scoped):
      // - blankSeen: ids observed BLANK in any snapshot. A blank row is a
      //   freshly created New Session, so ONLY these may ever receive an
      //   automatic quote. A titled row missing from blankSeen — rows that
      //   stream into the store after mount, fork children (born titled),
      //   rows hidden by load-time filtering — predates this mount or was
      //   named deliberately, and is NEVER touched. (0.9.1 keyed "fresh" off
      //   the first snapshot instead, so late-arriving OLD sessions were
      //   misquoted; blank is the only trustworthy birth mark.)
      // - humanTouched: ids renamed through THIS component's user actions
      //   (rename dialog, drag into a group, group prefix rewrite). A
      //   user-written "/" is a deliberate grouping; a user-written quote
      //   pair is the verbatim escape. The host pins user titles (a later
      //   automatic name is superseded), so the mark is final.
      // - autoStable: id → { title, since } for freshly landed automatic
      //   titles waiting out the stabilization window below.
      const blankSeenRef = React.useRef(null)
      const humanTouchedRef = React.useRef(null)
      const autoStableRef = React.useRef(null)
      const stableTimerRef = React.useRef(null)
      const [stableTick, setStableTick] = React.useState(0)
      // The wire cannot tell the deterministic fallback title (first user
      // message echo, "/"-prone) from the async LLM name that replaces it
      // seconds later — SessionSummary carries no source field. So a landed
      // "/"-bearing title is quoted only after it survives 20s unchanged;
      // any rename resets the window, and the common slash-free LLM name
      // simply releases the session untouched. Only the "new session
      // auto-title stayed slashy" case gets wrapped.
      const TITLE_STABLE_MS = 20000

      // User-driven renames funnel through here: mark first so the
      // quote-on-land effect never second-guesses a deliberate title.
      const renameByUser = (sessionId, title) => {
        if (humanTouchedRef.current === null) humanTouchedRef.current = new Set()
        humanTouchedRef.current.add(String(sessionId))
        if (autoStableRef.current) autoStableRef.current.delete(String(sessionId))
        // A manual rename is authoritative: forget any grafted display so
        // the fresh wire title stands verbatim (no prefix re-applied).
        if (titleCacheRef && typeof titleCacheRef.forgetDisplay === 'function') titleCacheRef.forgetDisplay(String(sessionId))
        return renameSession(sessionId, title)
      }

      /* ------------ shipped-browser requests (dsh 0.1.7-rc.2) ------------ */
      // The shipped shortcut layer resolves session.search / workspace.add into
      // the shipped browser's private request store, whose only consumer is that
      // component's effect — shadowed here, so this plugin consumes the same
      // channel (see shippedBrowserFaceOf). Behavior mirrors the shipped
      // consumer: the search request opens and focuses the field (this tree
      // filters locally, which is this plugin's documented search surface), and
      // the add request runs the same flow as the header button. The focus is
      // deferred one render because the field mounts with the state flip.
      const [focusPending, setFocusPending] = React.useState(false)
      const searchInputRef = React.useRef(null)
      const startAddFlowRef = React.useRef(null)
      React.useEffect(() => {
        if (searchRequest === 0) return
        if (typeof closeAddWorkspace === 'function') closeAddWorkspace()
        // The shipped consumer expands the rail first: the field only exists in
        // the wide header, so the request has to surface the sidebar to land.
        if (!wide && typeof expandSidebar === 'function') expandSidebar()
        setSearchOpen(true)
        setFocusPending(true)
      }, [searchRequest])
      React.useEffect(() => {
        if (!focusPending) return
        const field = searchInputRef.current
        if (!field) return
        try { field.focus({ preventScroll: true }) } catch (error) { field.focus() }
        setFocusPending(false)
      }, [focusPending, searchOpen])
      React.useEffect(() => {
        if (!addRequested) return
        // Clear the request first: the flow is asynchronous and a re-render
        // during it must not start a second one.
        if (typeof closeAddWorkspace === 'function') closeAddWorkspace()
        const flow = startAddFlowRef.current
        if (typeof flow === 'function') flow()
      }, [addRequested])
      // The fork notification belongs to the shipped browser's own overlay,
      // which is shadowed with it; without this the shortcut's async failure
      // would be silent. Dismissal rides the shipped channel so both surfaces
      // agree on the notice's lifetime. dsh 0.2.1-alpha.5 retired the
      // forkError state (a frame-level shortcutForkFailed toast replaced it),
      // so on current hosts this mirror idles — the typeof defenses keep it
      // alive for rc.2-era hosts that still report the field.
      React.useEffect(() => {
        if (forkError === null || forkError === undefined) return
        const timer = setTimeout(() => {
          if (typeof dismissForkError === 'function') dismissForkError()
        }, 6000)
        return () => clearTimeout(timer)
      }, [forkError ? forkError.seq : null])
      // The copy notice normally self-dismisses (the official toast calls
      // onDone; the fallback chip rides this cap). Keyed on seq so a second
      // copy restarts the window.
      React.useEffect(() => {
        if (!copyNotice) return
        const timer = setTimeout(() => setCopyNotice(null), 6000)
        return () => clearTimeout(timer)
      }, [copyNotice ? copyNotice.seq : null])

      React.useEffect(() => {
        if (!list || !list.byId || typeof renameSession !== 'function') return
        if (blankSeenRef.current === null) blankSeenRef.current = new Set()
        if (humanTouchedRef.current === null) humanTouchedRef.current = new Set()
        if (autoStableRef.current === null) autoStableRef.current = new Map()
        const blankSeen = blankSeenRef.current
        const touched = humanTouchedRef.current
        const stable = autoStableRef.current
        const now = Date.now()
        const fixes = []
        let deadline = Infinity
        for (const id of Object.keys(list.byId)) {
          const summary = list.byId[id]
          if (!summary) continue
          if (summary.blank) { blankSeen.add(id); stable.delete(id); continue }
          if (!blankSeen.has(id) || touched.has(id)) { stable.delete(id); continue }
          const text = String(summary.title || '')
          if (text.trim() === '' || text.includes('“') || text.includes('"') || !text.includes('/')) {
            stable.delete(id) // quoted already, or the LLM name arrived slash-free: done
            continue
          }
          const prev = stable.get(id)
          if (prev && prev.title === text) {
            if (now - prev.since >= TITLE_STABLE_MS) {
              stable.delete(id)
              fixes.push([id, '“' + text + '”'])
            } else {
              deadline = Math.min(deadline, prev.since + TITLE_STABLE_MS)
            }
            continue
          }
          stable.set(id, { title: text, since: now }) // new landing or fallback→LLM rename: reset
          deadline = Math.min(deadline, now + TITLE_STABLE_MS)
        }
        for (const id of Array.from(stable.keys())) {
          if (!list.byId[id]) stable.delete(id) // session vanished (archived/deleted): drop the wait
        }
        if (stableTimerRef.current !== null) { clearTimeout(stableTimerRef.current); stableTimerRef.current = null }
        if (deadline !== Infinity) {
          stableTimerRef.current = setTimeout(() => {
            stableTimerRef.current = null
            setStableTick(t => t + 1) // re-evaluate through the effect, never rename from a stale closure
          }, Math.max(1, deadline - now))
        }
        if (fixes.length === 0) return
        Promise.resolve()
          .then(async () => { for (const [id, next] of fixes) await renameSession(id, next) })
          .catch(() => { /* display-layer fallback keeps the row flat; a later snapshot re-evaluates */ })
      }, [list, stableTick])
      React.useEffect(() => () => {
        if (stableTimerRef.current !== null) clearTimeout(stableTimerRef.current)
      }, [])
      const normalizedQuery = query.trim().toLowerCase()
      const now = Date.now()

      const fail = (text) => { setFlowOpen(false); setDialog(null); setErrorText(String(text || 'unknown error')) }

      const styleEntry = (key) => stylingMap[key] || null
      // Effective appearance = the settings card's default, overridden field by
      // field by this row's own entry.
      const defaultAppearance = readAppearance(prefsMap.appearance)
      const appearanceOf = (key) => mergeAppearance(defaultAppearance, styleEntry(key))
      const rowStyleOf = (key, inheritedPulse) => {
        const appearance = appearanceOf(key)
        // `auto:N` tokens resolve against the LIVE theme here, which is what makes
        // a theme flip re-colour every auto-assigned row. `autoDarkTheme` is the
        // subscribed snapshot, passed explicitly: reading the DOM would give the
        // same value, but only the subscription guarantees the repaint.
        const color = resolveColorValue(appearance.color || '', autoDarkTheme)
        const glow = Number(appearance.glow) || 0
        const weight = Number(appearance.weight) || 0
        const shadow = appearance.shadow === true
        const shadows = []
        if (glow > 0 && color) shadows.push('0 0 ' + glow + 'px ' + color)
        if (shadow) shadows.push('1px 1px 2px rgba(0,0,0,.85)')
        const style = {}
        if (color) style.color = color
        if (weight > 0) style.fontWeight = weight
        if (shadows.length > 0) style.textShadow = shadows.join(',')
        const stroke = strokeStyleOf(appearance)
        if (stroke) Object.assign(style, stroke)
        // v0.37.6 status-glow pick, PER STATE: the row entry's own pick wins,
        // any state it leaves unset falls through to the inherited pick (a
        // recurse-marked ancestor). Each state lands in its own CSS variable;
        // hex-only via colorToRgb, so `auto:N` tokens and garbage never reach
        // the CSS. Rows that do not breathe simply never read the variables.
        const entry = styleEntry(key)
        const pick = pulsePickOf(entry)
        for (const state of PULSE_STATES) {
          const color = (pick && pick[state]) || (inheritedPulse && inheritedPulse[state])
          if (color) style['--bw-pulse-' + state] = color
        }
        return Object.keys(style).length > 0 ? style : null
      }
      const keyOf = (kind, payload) => {
        if (kind === 'folder') return 'folder:' + payload.path
        if (kind === 'workspace') return 'workspace:' + payload.workspaceId
        if (kind === 'session') return 'session:' + payload.id
        if (kind === 'sgroup') return 'sgroup:' + payload.workspaceId + '|' + payload.path
        if (kind === 'pgroup') return 'pgroup:' + payload.path
        return String(kind)
      }

      const accounted = new Set()
      for (const workspace of items || []) for (const id of workspace.sessionIds || []) accounted.add(id)
      const ungrouped = []
      if (list && Array.isArray(list.ids)) {
        for (const id of list.ids) {
          const summary = list.byId[id]
          if (accounted.has(id) || !sessionVisible(summary, currentId, archivedSet, archivedFilter)) continue
          const st = statusOf(id)
          ungrouped.push({
            id,
            title: rowTitleOf(id, summary, prefsMap.graftTitlePrefix !== false),
            leaf: rowTitleOf(id, summary, prefsMap.graftTitlePrefix !== false),
            blank: !!summary.blank,
            running: (st && st.running === true) || !!summary.running,
            completed: summary.completed === true || (st && st.completionUnread === true),
            hasActiveSchedule: hasActiveScheduleOf(summary),
            subagents: subCounts.get(id) || 0,
            updatedAt: summary.updatedAt || 0,
            pending: visiblePendingKind(st && st.pendingInteraction && st.pendingInteraction.kind) || pendingKindOf(pending, id),
            pinned: pinnedSet.has(id) && !archivedSet.has(id),
            archived: archivedSet.has(id),
          })
        }
        ungrouped.sort((a, b) => b.updatedAt - a.updatedAt)
        pinnedPartitionInPlace(ungrouped)
      }

      // While a workspace drag is active, single-child chains render UNCOMPRESSED:
      // a merged "group/workspace" row hides every folder level of the chain inside
      // its label, and those levels are exactly the drop targets for "move into
      // this group". Suspending the merge for the drag's duration re-exposes each
      // level as a real folder row (folder expansion defaults apply); when the
      // drag ends, the chains merge back. Session drags keep the merged view —
      // their drop targets live inside workspace rows, which compression merges.
      const draggingWorkspace = drag !== null && drag.kind === 'workspace'
      const tree = React.useMemo(() => {
        const built = buildTree(items, workspaceGroupMode, wsFolders)
        const base = (!compactChains || draggingWorkspace)
          ? built
          : { ...built, folders: built.folders.map((f) => materializeChain(compressTree(f))), workspaces: built.workspaces }
        // Project groups wrap the finished (optionally compressed) root: the
        // pg nodes keep their flag/idPath and never pass through compressTree.
        return applyProjectGroups(base, projectGroupsMap, projectGroupOrderList)
      }, [items, compactChains, draggingWorkspace, workspaceGroupMode, wsFolders, projectGroupsMap, projectGroupOrderList])
      // UNCOMPRESSED tree, for the new-group dialog only. compressTree merges a
      // single-child chain into one row that stands for BOTH a group and the
      // workspace under it — fine for drawing, useless for choosing a
      // container: one half must stay unselectable and the other must be
      // selectable, and a merged row cannot be both. (It also carried no
      // `name`, which is how a lone "E" rendered blank.)
      const rawTree = React.useMemo(() => buildTree(items, workspaceGroupMode, wsFolders), [items, workspaceGroupMode, wsFolders])
      // Disk-layer ancestry for drag semantics (same derivation as buildTree).
      const diskParentMap = React.useMemo(() => diskParentMapOf(items), [items])

      /** Browser-local flat session order for one workspace (fallback channel). */
      const sessionOrderOf = (workspaceId) => {
        const map = sessionOrderMap && typeof sessionOrderMap === 'object' ? sessionOrderMap : {}
        const list = map[workspaceId]
        return Array.isArray(list) ? list : []
      }

      const sessionsOf = (workspace) => {
        const rows = []
        for (const id of workspace.sessionIds || []) {
          const summary = list && list.byId ? list.byId[id] : undefined
          if (!sessionVisible(summary, currentId, archivedSet, archivedFilter)) continue
          const st = statusOf(id)
          rows.push({
            id,
            title: rowTitleOf(id, summary, prefsMap.graftTitlePrefix !== false),
            leaf: rowTitleOf(id, summary, prefsMap.graftTitlePrefix !== false),
            blank: !!summary.blank,
            running: (st && st.running === true) || !!summary.running,
            completed: summary.completed === true || (st && st.completionUnread === true),
            hasActiveSchedule: hasActiveScheduleOf(summary),
            subagents: subCounts.get(id) || 0,
            updatedAt: summary.updatedAt || 0,
            pending: visiblePendingKind(st && st.pendingInteraction && st.pendingInteraction.kind) || pendingKindOf(pending, id),
            pinned: pinnedSet.has(id) && !archivedSet.has(id),
            archived: archivedSet.has(id),
          })
        }
        // Browser-local reorder fallback (dsh 0.1.6-alpha.1 stopped injecting
        // insertSessionBefore): the local flat order wins for the workspaces the
        // user dragged in, and is empty everywhere else — so a host that still
        // exposes the action keeps its authoritative order untouched.
        // Host order stays authoritative wherever the action exists.
        // Recency ordering (v0.13 view option, official orderBy semantics):
        // updatedAt descending with an id tie-break, and the CURRENT blank
        // session — the provisional New Session row — pinned on top. Purely
        // presentational: nothing is persisted, the host order is untouched,
        // and drag-to-reorder anchors are suppressed while active (an order
        // the very next render would re-sort is a lie).
        if (orderBy === 'updated') {
          const sorted = rows.slice().sort((a, b) => (b.updatedAt - a.updatedAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
          const pin = currentId !== undefined && sorted.find((row) => row.id === currentId && row.blank)
          if (pin) {
            const at = sorted.indexOf(pin)
            if (at > 0) { sorted.splice(at, 1); sorted.unshift(pin) }
          }
          return pinnedPartition(sorted)
        }
        const local = typeof insertSessionBefore === 'function' ? [] : sessionOrderOf(workspace.workspaceId)
        if (local.length === 0) return pinnedPartition(rows)
        const remaining = new Map(rows.map((row) => [row.id, row]))
        const out = []
        for (const id of local) {
          const row = remaining.get(id)
          if (row) { out.push(row); remaining.delete(id) }
        }
        for (const row of rows) if (remaining.has(row.id)) out.push(row)
        return pinnedPartition(out)
      }

      // v0.39.0: per-row SORT (Customize → 排序). A row's `sort` pick orders its
      // children: 'updated' = newest activity first, 'manual' = the existing
      // order. `recurse` lets the rule flow to descendants; a descendant's own
      // pick overrides it. The timestamp is the same `updatedAt` the row's
      // relative time shows — the latest visible session in the subtree.
      let latestAtCache = null
      const latestAtOfWorkspaceId = (workspaceId) => {
        if (!latestAtCache) {
          latestAtCache = new Map()
          for (const w of items || []) {
            let max = 0
            for (const row of sessionsOf(w)) if (row.updatedAt > max) max = row.updatedAt
            latestAtCache.set(w.workspaceId, max)
          }
        }
        return latestAtCache.get(workspaceId) || 0
      }
      const latestAtOfWorkspaceEntry = (entry) => {
        const ws = entry && entry.workspace ? entry.workspace : entry
        let max = latestAtOfWorkspaceId(ws && ws.workspaceId)
        if (entry && entry.sub) max = Math.max(max, latestAtOfLevel(entry.sub))
        return max
      }
      const latestAtOfFolderNode = (node) => {
        if (!node) return 0
        if (node.kind === 'ws') return latestAtOfWorkspaceEntry(node.workspace)
        let max = 0
        for (const f of node.folders || []) max = Math.max(max, latestAtOfFolderNode(f))
        for (const w of node.workspaces || []) max = Math.max(max, latestAtOfWorkspaceEntry(w))
        return max
      }
      const latestAtOfLevel = (level) => {
        if (!level) return 0
        let max = 0
        for (const f of level.folders || []) max = Math.max(max, latestAtOfFolderNode(f))
        for (const w of level.workspaces || []) max = Math.max(max, latestAtOfWorkspaceEntry(w))
        return max
      }
      const latestAtOfSessionNode = (node) => {
        let max = 0
        for (const s of node.sessions || []) if (s.updatedAt > max) max = s.updatedAt
        for (const g of node.groups || []) max = Math.max(max, latestAtOfSessionNode(g))
        return max
      }
      const sortKidsByLatest = (kids) => kids.slice().sort((a, b) => {
        const ka = a.kind === 'folder' ? latestAtOfFolderNode(a.item) : latestAtOfWorkspaceEntry(a.item)
        const kb = b.kind === 'folder' ? latestAtOfFolderNode(b.item) : latestAtOfWorkspaceEntry(b.item)
        return kb - ka
      })
      const sortSessionsByUpdated = (rows) => {
        const sorted = rows.slice().sort((a, b) => (b.updatedAt - a.updatedAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        const pin = currentId !== undefined && sorted.find((row) => row.id === currentId && row.blank)
        if (pin) {
          const at = sorted.indexOf(pin)
          if (at > 0) { sorted.splice(at, 1); sorted.unshift(pin) }
        }
        return pinnedPartition(sorted)
      }

      // Search flattens BOTH layers depth-first: every workspace (top level,
      // name groups, disk-nested levels alike) becomes an independent
      // candidate row; matches render at the top level. The name-group
      // structure is a display aid, not a search dimension.
      const searchCandidates = []
      {
        const collect = (node) => {
          for (const folder of node.folders) collect(folder)
          for (const w of node.workspaces) {
            searchCandidates.push(w)
            if (w.sub) collect(w.sub)
          }
        }
        collect(tree)
      }
      const searched = []
      if (normalizedQuery) {
        for (const w of searchCandidates) {
          const sessions = sessionsOf(w)
          // v0.38.1: the workspace alias matches as well — against the WRAPPED
          // form so queries with or without the 【】 brackets both hit.
          const alias = wsAliasOf(w.workspaceId)
          const wsHit = (alias !== '' && ('【' + alias + '】').toLowerCase().includes(normalizedQuery))
            || w.leaf.toLowerCase().includes(normalizedQuery)
            || w.title.toLowerCase().includes(normalizedQuery)
          if (wsHit || sessions.some((s) => s.title.toLowerCase().includes(normalizedQuery))) {
            searched.push({ workspace: w })
          }
        }
      }
      const searching = normalizedQuery !== ''

      /* --------------------- status breathing relay -------------------- */

      // Highest-priority status across a whole session subtree (groups + rows).
      const nodePulseOf = (sessionNode) => {
        let best = null
        for (const group of sessionNode.groups || []) {
          const s = nodePulseOf(group)
          if (pulseRank(s) > pulseRank(best)) best = s
        }
        for (const row of sessionNode.sessions || []) {
          const s = sessionStateOf(row)
          if (pulseRank(s) > pulseRank(best)) best = s
        }
        return best
      }
      // A COLLAPSED workspace row relays everything it hides — its session
      // tree AND its disk-nested child levels.
      const wsAllPulseOf = (workspace) => {
        if (!statusPulse || searching) return null
        let best = nodePulseOf(buildSessionTree(sessionsOf(workspace), sessionSlash, sessFolders, workspace.workspaceId))
        if (workspace.sub) {
          for (const folder of workspace.sub.folders) {
            const s = folderPulseOf(folder)
            if (pulseRank(s) > pulseRank(best)) best = s
          }
          for (const w of workspace.sub.workspaces) {
            const s = wsAllPulseOf(w)
            if (pulseRank(s) > pulseRank(best)) best = s
          }
        }
        return best
      }
      const wsPulseOf = (workspace) => (!statusPulse || searching || sessionsOpenOf(workspace.workspaceId))
        ? null
        : wsAllPulseOf(workspace)
      const folderPulseOf = (node) => {
        if (node.kind === 'ws') return wsAllPulseOf(node.workspace)
        let best = null
        for (const child of node.folders) {
          const s = folderPulseOf(child)
          if (pulseRank(s) > pulseRank(best)) best = s
        }
        for (const w of node.workspaces) {
          const s = wsAllPulseOf(w)
          if (pulseRank(s) > pulseRank(best)) best = s
        }
        return best
      }

      const folderExpanded = (path) => (expandedMap ? expandedMap[path] !== false : true)
      const sessionsOpenOf = (workspaceId) => (sessionsExpandedMap ? sessionsExpandedMap[workspaceId] !== false : true)
      const sessionGroupOpen = (key) => (sessionGroupsMap ? sessionGroupsMap[key] !== false : true)

      const openCtx = (kind, payload, e) => {
        if (e) e.preventDefault()
        setCtx({ kind, payload, x: e.clientX, y: e.clientY })
      }

      // Session-action surface (v0.20.0, official mirror): the right-click
      // menu, the hover "..." trigger, and the pin/archive quick buttons all
      // drive the same calls the official row entries make — pin/unpin and
      // unarchive go straight to the uiWorkspace service; archive raises the
      // stop-and-archive confirmation when the Host refuses a running
      // session (WorkspaceArchiveError, workspace/session-active). Copy rides
      // the official 'workspace' dictionary (auto-rewording), with graceful
      // degradation on hosts that lack a key.
      const officialText = (key, params, fallback) => {
        const value = typeof officialT === 'function' ? officialT(key, params) : null
        return typeof value === 'string' && value !== '' && value !== key ? value : fallback
      }

      // Official hover-card bodies (Rows.tsx WorkspaceHoverContent /
      // SessionHoverContent): the palette is FIXED in the shipped card
      // (#FFFFFF title, #CFD3D6 meta, #ADB2B8 status), and the copy rides
      // the official 'workspace' dictionary; a missing key degrades to the
      // aligned bw time label.
      const workspaceHoverBody = (workspace) => {
        // v0.38.0: the hover card mirrors the row label, alias prefix included.
        const alias = wsAliasOf(workspace.workspaceId)
        return E('div', { className: 'bw-hover-card' },
          E('div', { className: 'bw-hover-title' },
            alias ? E('span', { className: 'bw-ws-alias' }, '【' + alias + '】') : null,
            workspace.title || workspace.leaf,
          ),
          workspace.path ? E('div', { className: 'bw-hover-path' }, workspace.path) : null,
        )
      }
      const sessionHoverTime = (node) => {
        if (typeof ui.relativeTime !== 'function') return timeLabel(node.updatedAt, now, t)
        const r = ui.relativeTime(node.updatedAt, now)
        if (!r) return ''
        if (r.unit === 'now') return officialText('time.now', undefined, t('time.now'))
        const inner = officialText('time.' + r.unit, { n: r.n }, timeLabel(node.updatedAt, now, t))
        const ago = officialText('time.ago', { t: inner }, null)
        return ago || inner
      }
      const sessionHoverBody = (node, status) => E('div', { className: 'bw-hover-card' },
        E('div', { className: 'bw-hover-title' }, node.leaf || node.title),
        !node.blank ? E('div', { className: 'bw-hover-time' }, sessionHoverTime(node)) : null,
        // The shipped session.hover decorations render inside the card,
        // like the official renderSlot('sidebar.session.row.hover').
        ...(Array.isArray(hoverSeat) ? hoverSeat.map((seat, index) => E(QuietBoundary, { key: 'hover-seat-' + index }, E(ShippedSeatOccupant, {
          seat,
          ownerProps: { sessionId: node.id },
          t: seat.t,
        }))) : []),
        status && typeof ui.StateDot === 'function' ? E('div', { className: 'bw-hover-status' },
          E(ui.StateDot, { state: status.state }), E('span', null, status.title)) : null,
        node.archived && officialText('row.archived', undefined, '')
          ? E('div', { className: 'bw-hover-status' }, icon('IconArchiveOutline20', 14), E('span', null, officialText('row.archived', undefined, '')))
          : null,
      )
      const pinAvailable = typeof pinSession === 'function' && typeof unpinSession === 'function'
      const unarchiveAvailable = typeof unarchiveSession === 'function'
      const sessionActions = {
        ot: officialT,
        // Right-click is the only ctx trigger: the in-row "..." affordances
        // are retired (session row in v0.35.0, workspace row likewise).
        quick: rowActionsEnabled,
        pin: pinAvailable
          ? (id, pinning) => {
            Promise.resolve().then(() => (pinning ? pinSession : unpinSession)(id)).catch((reason) => {
              fail(officialText(pinning ? 'toast.pinFailed' : 'toast.unpinFailed', undefined, reason instanceof Error ? reason.message : String(reason || 'pin failed')))
            })
          }
          : undefined,
        archive: typeof archiveSession === 'function'
          ? (id, archiving) => {
            if (!archiving) {
              if (!unarchiveAvailable) return
              Promise.resolve().then(() => unarchiveSession(id)).catch((reason) => { console.warn('session unarchive rejected:', reason) })
              return
            }
            Promise.resolve().then(() => archiveSession(id)).catch((reason) => {
              // Official refusal flow: running work refuses the plain archive
              // (WorkspaceArchiveError / workspace/session-active) and the
              // confirmation offers to stop it first. Anything else reports
              // through the error modal.
              if (reason && reason.name === 'WorkspaceArchiveError') {
                setDialog({ kind: 'sess-archive-confirm', sessionId: id })
                return
              }
              fail(reason)
            })
          }
          : undefined,
        openMenu: (node, e) => openCtx('session', node, e),
        // Row-trailing quick actions: the shipped row.action seat carries the
        // official pin/archive buttons; our own buttons render only where the
        // seat is empty. The in-row "..." menu is RETIRED (issue #12 — its
        // menu.item occupants need slot-level inject hooks an in-row
        // reproduction cannot supply); the context menu keeps every entry
        // through sessionMenuEntriesFor + handleCtxPick.
        rowActionSeat,
        rename: (node) => setDialog({ kind: 'sess-rename', session: node }),
        hoverBody: (node, status) => sessionHoverBody(node, status),
        explainArchived: () => {
          const text = officialText('toast.archivedNotOpenable', undefined, '') || officialText('row.archived', undefined, '')
          if (text) setErrorText(text)
        },
      }

      /* ----------------------- group move helpers --------------------- */
      // Grouping is a NAME PROJECTION (v0.12.0 retired explicit empty
      // groups): a "group" is nothing but the slash-prefix of a title, so
      // moving an entry means rewriting that prefix — no store key, no
      // persistence, no schema. Everything below is derived from titles.

      const groupPrefixOf = (title) => {
        const s = splitTitleSegs(String(title || ''))
        return s.length > 1 ? s.slice(0, -1).join('/') : ''
      }
      const leafOf = (title, fallback) => {
        const s = splitTitleSegs(String(title || ''))
        return s.length > 0 ? s[s.length - 1] : (fallback || String(title || ''))
      }
      /**
       * Retitle `title` so its leaf lands in the group `anchorTitle` lives in
       * (v0.18.0). '' as the anchor group means the root level. Used by the
       * cross-group session drop: the visible order of session rows is decided
       * by these groups, so a drop that only reorders the flat list would leave
       * the row exactly where it was.
       */
      const titleMovedToGroup = (title, anchorTitle) => {
        const leaf = leafOf(title)
        const group = groupPrefixOf(anchorTitle)
        return group ? group + '/' + leaf : leaf
      }
      /**
       * Every existing group path, deduplicated (datalist source). `kind`
       * narrows it to the name layer the dialog is about: workspace rows
       * suggest workspace prefixes, session rows session prefixes; the
       * header picker takes both because it may target either kind.
       *
       * Called ONCE when a dialog opens and snapshotted onto the dialog state,
       * never during render: this walks every workspace and session title, so a
       * render-time call would redo that walk on every store tick (~44/s while
       * an agent runs). Same reason `targets` is snapshotted -- see the 0.9.6
       * lesson in AGENTS.md invariant 6.
       */
      const collectGroupPaths = (kind) => {
        const paths = new Set()
        const addPrefixes = (title) => {
          const segs = splitTitleSegs(String(title || ''))
          for (let i = 1; i < segs.length; i += 1) paths.add(segs.slice(0, i).join('/'))
        }
        for (const workspace of items || []) {
          if (kind !== 'session') addPrefixes(workspace.title)
          if (kind !== 'workspace') for (const session of sessionsOf(workspace)) addPrefixes(session.title)
        }
        return [...paths].sort()
      }
      /**
       * Project-group membership of one workspace ('' = unassigned). The bag
       * is small (tens of workspaces), a linear scan per row is nothing; the
       * module-level pgGroupOfIn keeps the walk itself testable.
       */
      const pgGroupOf = (workspaceId) => pgGroupOfIn(projectGroupsMap, workspaceId)
      /** Every declared project-group path (move-dialog datalist source). */
      const collectPgPaths = () => Object.keys(projectGroupsMap && typeof projectGroupsMap === 'object' ? projectGroupsMap : EMPTY_FOLDERS).sort()
      /** Rehydrate one 'ws:<id>' / 'sess:<id>' picker value (null when the row vanished). */
      const targetOfValue = (value) => {
        const text = String(value || '')
        if (text.startsWith('sess:')) {
          const id = text.slice(5)
          for (const workspace of items || []) {
            const row = sessionsOf(workspace).find((s) => s.id === id)
            if (row) return { kind: 'session', id: row.id, title: row.title, workspaceId: workspace.workspaceId }
          }
          return null
        }
        if (text.startsWith('ws:')) {
          const id = text.slice(3)
          const workspace = (items || []).find((w) => w.workspaceId === id)
          if (workspace) return { kind: 'workspace', id: workspace.workspaceId, title: workspace.title || workspace.leaf }
        }
        return null
      }
      /**
       * Commit one "move to group" for all four row kinds. Batch kinds
       * (folder / sgroup) rewrite the prefix of every member, exactly like
       * the existing rename-group dialogs; single kinds just retitle the
       * entry. All paths are user-driven renames, so sessions go through
       * renameByUser (humanTouched: never auto-quoted afterwards).
       */
      const submitGroupMove = (target, rawGroup) => {
        if (!target) { setDialog(null); return }
        const group = normPath(String(rawGroup || ''))
        const leaf = leafOf(target.title)
        const next = group ? group + '/' + leaf : leaf
        if (next === '' || next === target.title) { setDialog(null); return }
        if (target.kind === 'workspace') {
          Promise.resolve()
            .then(() => renameWorkspace(target.id, next))
            // The host action is optional (dsh 0.1.6-alpha.1 dropped it from
            // the browser contract); the rename above is the move either way.
            .then(() => { if (typeof insertWorkspaceBefore === 'function') insertWorkspaceBefore(target.id) })
            .then(() => setDialog(null))
            .catch(fail)
          return
        }
        if (target.kind === 'session') {
          Promise.resolve()
            .then(() => renameByUser(target.id, next))
            .then(() => setDialog(null))
            .catch(fail)
          return
        }
        if (target.kind === 'folder') {
          const affected = (items || []).filter((w) => String(w.title || '').startsWith(target.path + '/'))
          Promise.resolve()
            .then(async () => {
              for (const w of affected) {
                await renameWorkspace(w.workspaceId, next + String(w.title).slice(target.path.length))
              }
            })
            .then(() => setDialog(null))
            .catch(fail)
          return
        }
        if (target.kind === 'sgroup') {
          const workspace = (items || []).find((w) => w.workspaceId === target.workspaceId)
          if (!workspace) { setDialog(null); return }
          const node = findSessionGroup(buildSessionTree(sessionsOf(workspace), sessionSlash, sessFolders, workspace.workspaceId), target.path)
          if (!node) { setDialog(null); return }
          const affected = collectSessionRows(node)
          Promise.resolve()
            .then(async () => {
              for (const row of affected) {
                if (row.blank) continue
                await renameByUser(row.id, next + row.title.slice(target.path.length))
              }
            })
            .then(() => setDialog(null))
            .catch(fail)
          return
        }
        setDialog(null)
      }

      /* ------------------------- drag & drop -------------------------- */

      React.useEffect(() => {
        if (drag === null) return
        const accept = (event) => {
          event.preventDefault()
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
        }
        const acceptDrop = (event) => { event.preventDefault() }
        document.addEventListener('dragover', accept)
        document.addEventListener('drop', acceptDrop)
        return () => {
          document.removeEventListener('dragover', accept)
          document.removeEventListener('drop', acceptDrop)
        }
      }, [drag === null])

      const rowHalf = (event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
      }
      const dragMatches = (kind) => drag !== null && drag.kind === kind
      const canDragWorkspace = typeof insertWorkspaceBefore === 'function'
      // Session REORDER needs the host insertSessionBefore action; dragging a
      // session onto a sub-group row (a pure rename) stays available without it.
      // Session reorder keeps working either way: the host action is preferred
      // (authoritative, visible to every surface), while hosts that no longer
      // inject it — dsh 0.1.6-alpha.1 dropped insertSessionBefore from the
      // browser contract — fall back to the browser-local flat order.
      const canReorderSessions = true

      /* --------------------- workspace drag & drop -------------------- */

      const wsDropHalf = (workspaceId) => {
        if (!dragMatches('workspace')) return null
        const over = drag.over
        return over && over.kind === 'workspace' && over.target === workspaceId ? over.half : null
      }
      const wsDropInto = (path) => dragMatches('workspace') && drag.over && drag.over.kind === 'folder' && drag.over.target === path
      const workspaceDragEvents = (workspace, allowPg = true) => ({
        draggable: !searching && canDragWorkspace,
        onDragStart: (event) => {
          if (searching || !canDragWorkspace) return
          event.stopPropagation()
          try {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', workspace.workspaceId)
          } catch { /* drag payload is best-effort */ }
          // Drag identity derives from the RAW title, never the displayed leaf:
          // a compressed single-chain row shows "group/workspace" as its leaf with
          // folderPath '' — carrying that would make move-into / cross-folder
          // drops rebuild titles like "x/group/workspace". The real leaf and
          // folder keep every drop target's rename correct.
          const segs = splitTitleSegs(workspace.title)
          const sourceLeaf = segs.length > 0 ? segs[segs.length - 1] : (workspace.leaf || String(workspace.workspaceId))
          // ...unless the name layer is OFF: the tree then renders no groups at
          // all, so reporting a folder here would make every drop look like a
          // cross-group move and rewrite the title behind the user's back.
          // With '' on both sides the drop stays pure reordering.
          const sourceFolder = workspaceSlash && segs.length > 1 ? segs.slice(0, -1).join('/') : ''
          // The project-group membership rides along for drops onto workspace
          // rows (cross-bin drops re-bin the source). Disk-nested children
          // carry '' — they render inside their parent's disk level and can
          // never be re-binned into a project group (see applyProjectGroups).
          const sourcePg = allowPg ? pgGroupOf(workspace.workspaceId) : ''
          // Deferred by one frame on purpose (Chromium cancels a just-started
          // drag whose source element is moved out from under the cursor; see
          // wsDragArmTimer above). By the next frame the gesture has settled
          // and the chain expansion is an ordinary mid-drag update.
          if (wsDragArmTimer.current !== null) clearTimeout(wsDragArmTimer.current)
          wsDragArmTimer.current = setTimeout(() => {
            wsDragArmTimer.current = null
            setDrag({ kind: 'workspace', source: { workspaceId: workspace.workspaceId, leaf: sourceLeaf, folderPath: sourceFolder, disk: diskParentMap.get(workspace.workspaceId), pg: sourcePg }, over: null })
          }, 0)
        },
        onDragEnd: () => {
          if (wsDragArmTimer.current !== null) { clearTimeout(wsDragArmTimer.current); wsDragArmTimer.current = null }
          setDrag(null)
        },
        onDragOver: (event) => {
          // A SESSION dragged onto the workspace row lands at the root level of
          // its session tree — the way OUT of any group (v0.18.0). Only for
          // rows that actually sit in a group: a top-level session gains
          // nothing here, so this row must not light up for it (the browser
          // then shows its plain "no drop" cursor, which tells the truth).
          if (dragMatches('session')) {
            if (!sessionSlash || drag.source.workspaceId !== workspace.workspaceId) return
            if (leafOf(drag.source.title) === drag.source.title) return
            event.preventDefault()
            event.stopPropagation()
            try { event.dataTransfer.dropEffect = 'move' } catch { }
            setDrag(current => (current && current.over && current.over.kind === 'ws-root' && current.over.target === workspace.workspaceId)
              ? current
              : (current ? { ...current, over: { kind: 'ws-root', target: workspace.workspaceId } } : current))
            return
          }
          if (!dragMatches('workspace')) return
          event.preventDefault()
          event.stopPropagation()
          try { event.dataTransfer.dropEffect = 'move' } catch { }
          const half = rowHalf(event)
          setDrag(current => (current && current.over && current.over.kind === 'workspace' && current.over.target === workspace.workspaceId && current.over.half === half)
            ? current
            : (current ? { ...current, over: { kind: 'workspace', target: workspace.workspaceId, half } } : current))
        },
        onDrop: (event) => {
          if (dragMatches('session')) {
            if (!sessionSlash || drag.source.workspaceId !== workspace.workspaceId) return
            if (leafOf(drag.source.title) === drag.source.title) return
            event.preventDefault()
            event.stopPropagation()
            commitSessionMoveOut(workspace.workspaceId)
            return
          }
          if (!dragMatches('workspace')) return
          event.preventDefault()
          event.stopPropagation()
          const half = drag.over && drag.over.kind === 'workspace' && drag.over.target === workspace.workspaceId ? drag.over.half : rowHalf(event)
          commitWorkspaceDrop(workspace, half)
        },
      })
      const folderDropEvents = (path) => ({
        onDragOver: (event) => {
          if (!dragMatches('workspace')) return
          event.preventDefault()
          event.stopPropagation()
          try { event.dataTransfer.dropEffect = 'move' } catch { }
          setDrag(current => (current && current.over && current.over.kind === 'folder' && current.over.target === path)
            ? current
            : (current ? { ...current, over: { kind: 'folder', target: path } } : current))
        },
        onDrop: (event) => {
          if (!dragMatches('workspace')) return
          event.preventDefault()
          event.stopPropagation()
          commitWorkspaceMoveInto(path)
        },
      })
      /* -------------------- project-group drag & drop ------------------- */
      // A workspace dropped ONTO a project-group row is re-BINNED — pure store
      // write, no host call, the title is never touched (that is the whole
      // point of the layer). over.kind 'pgfolder' is its own identity so it
      // can never light a same-keyed name folder (kind 'folder').
      const pgDropInto = (idPath) => dragMatches('workspace') && drag.over && drag.over.kind === 'pgfolder' && drag.over.target === idPath
      // A project-group ROW dragged over another group row reorders by halves
      // among siblings (over.kind 'pgroup-row'); dropping on a group of a
      // DIFFERENT parent reparents first and re-anchors second, so one
      // gesture both nests and places. Rows refuse drops from their own
      // subtree (a group can never become its own descendant).
      const pgDropHalf = (idPath) => {
        if (!dragMatches('pgroup')) return null
        const over = drag.over
        return over && over.kind === 'pgroup-row' && over.target === idPath ? over.half : null
      }
      const commitPgGroupDrop = (targetPath, half) => {
        const source = drag.source
        setDrag(null)
        if (!source || source.path === undefined || source.path === '') return
        if (source.path === targetPath) return
        if (targetPath.indexOf(source.path + '/') === 0) return
        const srcParent = pgParentPathOf(source.path)
        const tgtParent = pgParentPathOf(targetPath)
        const name = source.path.slice(source.path.lastIndexOf('/') + 1)
        // Cross-parent: re-key the bucket (+descendants, +order entries) into
        // the target's parent; same-parent: order only.
        const newPath = srcParent === tgtParent ? source.path : (tgtParent !== '' ? tgtParent + '/' + name : name)
        if (newPath !== source.path) actions.renameProjectGroup(source.path, newPath)
        actions.reorderProjectGroup(newPath, targetPath, half)
      }
      const pgFolderDropEvents = (idPath, path) => ({
        // The row itself is draggable: group REORDER/Nesting rides the same
        // HTML5 gesture as everything else. No one-frame arm timer needed —
        // bins are always real rows (compression never folds them), so the
        // source element never moves out from under the cursor at dragstart.
        draggable: !searching,
        onDragStart: (event) => {
          if (searching) return
          event.stopPropagation()
          try {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', 'pg:' + path)
          } catch { /* drag payload is best-effort */ }
          setDrag({ kind: 'pgroup', source: { path }, over: null })
        },
        onDragEnd: () => setDrag(null),
        onDragOver: (event) => {
          if (dragMatches('workspace')) {
            event.preventDefault()
            event.stopPropagation()
            try { event.dataTransfer.dropEffect = 'move' } catch { }
            setDrag(current => (current && current.over && current.over.kind === 'pgfolder' && current.over.target === idPath)
              ? current
              : (current ? { ...current, over: { kind: 'pgfolder', target: idPath } } : current))
            return
          }
          if (!dragMatches('pgroup')) return
          if (drag.source.path === path || path.indexOf(drag.source.path + '/') === 0) return
          event.preventDefault()
          event.stopPropagation()
          try { event.dataTransfer.dropEffect = 'move' } catch { }
          const half = rowHalf(event)
          setDrag(current => (current && current.over && current.over.kind === 'pgroup-row' && current.over.target === idPath && current.over.half === half)
            ? current
            : (current ? { ...current, over: { kind: 'pgroup-row', target: idPath, half } } : current))
        },
        onDrop: (event) => {
          if (dragMatches('workspace')) {
            event.preventDefault()
            event.stopPropagation()
            const source = drag.source
            setDrag(null)
            if (!source) return
            actions.assignProjectGroup(source.workspaceId, path)
            return
          }
          if (!dragMatches('pgroup')) return
          event.preventDefault()
          event.stopPropagation()
          const half = drag.over && drag.over.kind === 'pgroup-row' && drag.over.target === idPath ? drag.over.half : rowHalf(event)
          commitPgGroupDrop(path, half)
        },
      })
      const nextWorkspaceAfter = (folderPath, workspaceId) => {
        const node = findTreeNode(tree, folderPath)
        if (!node) return undefined
        const index = node.workspaces.findIndex(w => w.workspaceId === workspaceId)
        return index === -1 ? undefined : (node.workspaces[index + 1] ? node.workspaces[index + 1].workspaceId : undefined)
      }
      const commitWorkspaceDrop = (targetWorkspace, half) => {
        const source = drag.source
        setDrag(null)
        if (source.workspaceId === targetWorkspace.workspaceId) return
        const targetFolder = targetWorkspace.folderPath || ''
        // A disk-only tree has no name groups to move between: force the reorder
        // path even if the source was armed before the switch flipped.
        const sameFolder = !workspaceSlash || targetFolder === source.folderPath
        // The disk layer is a filesystem fact and never changes here: an
        // in-level drop keeps the manual order next to the anchor, a
        // cross-level drop only re-groups the title (the registry append
        // lands it at the end of ITS disk level).
        const sameDisk = source.disk === diskParentMap.get(targetWorkspace.workspaceId)
        // Dropping onto a workspace row parked in ANOTHER project group
        // re-bins the source into that group (store write beside the title
        // rename — a drop can change both layers at once).
        const targetPg = pgGroupOf(targetWorkspace.workspaceId)
        const samePg = (source.pg || '') === targetPg
        const chain = (sameFolder && samePg)
          ? Promise.resolve()
          : Promise.resolve().then(() => {
            if (!samePg) actions.assignProjectGroup(source.workspaceId, targetPg)
            if (!sameFolder) {
              const newTitle = targetFolder !== '' ? targetFolder + '/' + source.leaf : source.leaf
              return renameWorkspace(source.workspaceId, newTitle)
            }
            return undefined
          })
        const anchor = !sameDisk
          ? undefined
          : (half === 'after'
            ? nextWorkspaceAfter(targetWorkspace.folderPath || '', targetWorkspace.workspaceId)
            : targetWorkspace.workspaceId)
        chain
          .then(() => (anchor !== undefined ? insertWorkspaceBefore(source.workspaceId, anchor) : insertWorkspaceBefore(source.workspaceId)))
          .catch(fail)
      }
      const commitWorkspaceMoveInto = (folderIdPath) => {
        const source = drag.source
        setDrag(null)
        // idPath = [<wsId>//]*<namePath>: the name path is everything after
        // the last separator.
        const cutAt = folderIdPath.lastIndexOf('//')
        const folderPath = cutAt === -1 ? folderIdPath : folderIdPath.slice(cutAt + 2)
        if (source.folderPath === folderPath) return
        const newTitle = folderPath !== '' ? folderPath + '/' + source.leaf : source.leaf
        Promise.resolve()
          .then(() => renameWorkspace(source.workspaceId, newTitle))
          .then(() => insertWorkspaceBefore(source.workspaceId))
          .catch(fail)
      }

      /* ---------------------- session drag & drop --------------------- */

      const sessDropHalf = (sessionId) => {
        // Recency ordering is purely presentational: an anchor for a move
        // the very next render would re-sort is a lie — suppress it.
        if (orderBy === 'updated') return null
        if (!dragMatches('session')) return null
        const over = drag.over
        return over && over.kind === 'session' && over.target === sessionId ? over.half : null
      }
      const sgroupDropInto = (workspaceId, path) => dragMatches('session') && drag.over && drag.over.kind === 'sgroup' && drag.over.target === path
      const sessionDragEvents = (session, workspaceId) => ({
        draggable: !searching,
        onDragStart: (event) => {
          if (searching) return
          event.stopPropagation()
          try {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', session.id)
          } catch { }
          setDrag({ kind: 'session', source: { sessionId: session.id, workspaceId, title: session.title, leaf: session.leaf || session.title }, over: null })
        },
        onDragEnd: () => setDrag(null),
        onDragOver: (event) => {
          if (!dragMatches('session') || !canReorderSessions || drag.source.workspaceId !== workspaceId) return
          event.preventDefault()
          event.stopPropagation()
          try { event.dataTransfer.dropEffect = 'move' } catch { }
          const half = rowHalf(event)
          setDrag(current => (current && current.over && current.over.kind === 'session' && current.over.target === session.id && current.over.half === half)
            ? current
            : (current ? { ...current, over: { kind: 'session', target: session.id, half } } : current))
        },
        onDrop: (event) => {
          if (!dragMatches('session') || !canReorderSessions || drag.source.workspaceId !== workspaceId) return
          event.preventDefault()
          event.stopPropagation()
          const half = drag.over && drag.over.kind === 'session' && drag.over.target === session.id ? drag.over.half : rowHalf(event)
          commitSessionDrop(workspaceId, session.id, half)
        },
      })
      const sgroupDropEvents = (workspaceId, path) => ({
        onDragOver: (event) => {
          if (!dragMatches('session') || drag.source.workspaceId !== workspaceId) return
          event.preventDefault()
          event.stopPropagation()
          try { event.dataTransfer.dropEffect = 'move' } catch { }
          setDrag(current => (current && current.over && current.over.kind === 'sgroup' && current.over.target === path)
            ? current
            : (current ? { ...current, over: { kind: 'sgroup', target: path } } : current))
        },
        onDrop: (event) => {
          if (!dragMatches('session') || drag.source.workspaceId !== workspaceId) return
          event.preventDefault()
          event.stopPropagation()
          commitSessionMoveInto(workspaceId, path)
        },
      })
      const commitSessionDrop = (workspaceId, targetSessionId, half) => {
        const source = drag.source
        setDrag(null)
        if (!canReorderSessions) return
        if (source.sessionId === targetSessionId) return
        const workspace = (items || []).find(w => w.workspaceId === workspaceId)
        if (!workspace) return
        const flat = sessionsOf(workspace)
        const index = flat.findIndex(s => s.id === targetSessionId)
        const anchor = half === 'after'
          ? (index === -1 ? undefined : (flat[index + 1] ? flat[index + 1].id : undefined))
          : targetSessionId
        // v0.18.0 — a drop on a row of ANOTHER group MOVES the row (the name
        // prefix is rewritten to the target row's group). Until then only the
        // flat list was reordered while the visible order is decided by the
        // groups, so a cross-group drop left the row exactly where it was and
        // read as "the drag did nothing" (user report). Same group keeps the
        // pure reorder; with the name layer off every group is '' — which is
        // the same thing.
        const target = flat.find(s => s.id === targetSessionId)
        const nextTitle = sessionSlash && target ? titleMovedToGroup(source.title, target.title) : null
        // Official pinned-block rule: a pinned row reorders only among pinned
        // rows. A cross-block drop that would be a pure reorder is ignored;
        // group moves keep working (the pin fronts the row in its new group).
        if (target && nextTitle === null) {
          const sourceRow = flat.find(s => s.id === source.sessionId)
          if (sourceRow && !!sourceRow.pinned !== !!target.pinned) return
        }
        const reorder = () => {
          if (typeof insertSessionBefore === 'function') {
            return (anchor !== undefined ? insertSessionBefore(workspaceId, source.sessionId, anchor) : insertSessionBefore(workspaceId, source.sessionId))
          }
          // Host channel gone: commit the same move into the browser-local order.
          if (actions && typeof actions.setSessionOrder === 'function') {
            actions.setSessionOrder(workspaceId, reorderIds(flat.map((s) => s.id), source.sessionId, anchor))
          }
          return undefined
        }
        const chain = nextTitle !== null && nextTitle !== source.title
          ? Promise.resolve().then(() => renameByUser(source.sessionId, nextTitle))
          : Promise.resolve()
        chain.then(reorder).catch(fail)
      }
      /**
       * Drop a session ON ITS OWN WORKSPACE ROW = leave the group (v0.18.0).
       * The workspace row is the root of the session tree, so it is the one
       * drop target that always exists OUTSIDE every group — the user's "drag
       * it out of 测试1" gesture had nowhere to land before this.
       */
      const commitSessionMoveOut = (workspaceId) => {
        const source = drag.source
        setDrag(null)
        if (!source || source.workspaceId !== workspaceId) return
        const leaf = leafOf(source.title)
        if (leaf === source.title) return
        Promise.resolve()
          .then(() => renameByUser(source.sessionId, leaf))
          .then(() => {
            // Append to the end of the workspace's flat order: the row now
            // lives at the root level, and the host order is what the tree
            // renders there — without this it would surface somewhere in the
            // middle of the top-level rows, wherever its id happens to sit.
            if (typeof insertSessionBefore === 'function') return insertSessionBefore(workspaceId, source.sessionId)
            return undefined
          })
          .catch(fail)
      }
      const wsRootDropActive = (workspaceId) => dragMatches('session') && drag.over !== null && drag.over.kind === 'ws-root' && drag.over.target === workspaceId
      const commitSessionMoveInto = (workspaceId, groupPath) => {
        const source = drag.source
        setDrag(null)
        const newTitle = groupPath !== '' ? groupPath + '/' + source.leaf : source.leaf
        if (newTitle === source.title) return
        Promise.resolve()
          .then(() => renameByUser(source.sessionId, newTitle))
          .catch(fail)
      }

      /* --------------------------- actions --------------------------- */

      const submitWorkspaceRename = (workspace, nextTitle) => {
        const title = String(nextTitle || '').trim()
        if (title === '' || title === workspace.title) { setDialog(null); return }
        Promise.resolve()
          .then(() => renameWorkspace(workspace.workspaceId, title))
          .then(() => setDialog(null))
          .catch(fail)
      }

      const submitWorkspaceDelete = (workspace) => {
        // v0.38.0: a deleted workspace takes its alias with it — the bag is
        // browser-local and no registry event would ever clean it up.
        if (actions && typeof actions.setWorkspaceAlias === 'function') actions.setWorkspaceAlias(workspace.workspaceId, '')
        Promise.resolve()
          .then(() => deleteWorkspace(workspace.workspaceId))
          .then(() => setDialog(null))
          .catch(fail)
      }

      const submitSessionRename = (session, nextTitle) => {
        const title = String(nextTitle || '').trim()
        if (title === '' || title === session.title) { setDialog(null); return }
        Promise.resolve()
          .then(() => renameByUser(session.id, title))
          .then(() => setDialog(null))
          .catch(fail)
      }

      /** Rename one session sub-group: rewrite the title prefix of every member. */
      const submitSessionGroupRename = (target, rawName) => {
        const name = normPath(rawName)
        if (name === '') { setErrorText(t('folder.error.empty')); return }
        if (name === target.name) { setDialog(null); return }
        const workspace = (items || []).find(w => w.workspaceId === target.workspaceId)
        if (!workspace) { setDialog(null); return }
        const node = findSessionGroup(buildSessionTree(sessionsOf(workspace), sessionSlash, sessFolders, workspace.workspaceId), target.path)
        if (!node) { setDialog(null); return }
        const parentPath = target.path.includes('/') ? target.path.slice(0, target.path.lastIndexOf('/')) : ''
        const nextPath = parentPath !== '' ? parentPath + '/' + name : name
        const affected = collectSessionRows(node)
        Promise.resolve()
          .then(async () => {
            for (const row of affected) {
              if (row.blank) continue
              const nextTitle = nextPath + row.title.slice(target.path.length)
              await renameByUser(row.id, nextTitle)
            }
          })
          .then(() => setDialog(null))
          .catch(fail)
      }

      const findTreeNode = (node, path) => {
        // Project-group bins share the path namespace with root name folders
        // ("web" can be both) — a name-path lookup must never resolve into a
        // bin, so pg subtrees are skipped here entirely.
        if (path !== '' && node.path === path && !node.pg) return node
        for (const folder of node.folders) {
          if (folder.pg) continue
          const hit = findTreeNode(folder, path)
          if (hit) return hit
        }
        for (const w of node.workspaces || []) {
          if (w.sub) {
            const hit = findTreeNode(w.sub, path)
            if (hit) return hit
          }
        }
        return null
      }

      const submitFolderRename = (oldPath, rawPath) => {
        const newPath = normPath(rawPath)
        if (newPath === '') { setErrorText(t('folder.error.empty')); return }
        if (newPath === oldPath) { setDialog(null); return }
        const node = findTreeNode(tree, oldPath)
        const hasChildren = node ? countWorkspaces(node) > 0 : false
        const prefix = oldPath + '/'
        const affected = hasChildren
          ? (items || []).filter(w => String(w.title || '').startsWith(prefix))
          : []
        Promise.resolve()
          .then(async () => {
            for (const w of affected) {
              const nextTitle = newPath + String(w.title).slice(oldPath.length)
              await renameWorkspace(w.workspaceId, nextTitle)
            }
          })
          .then(() => setDialog(null))
          .catch(fail)
      }

      /* ---------------------------- rows ----------------------------- */

      const renderSessionTree = (workspace, depth, effSort) => {
        // Folder semantics: a closed workspace shows no sessions at all (the
        // row keeps its count badge); an open one shows the full session tree.
        if (!searching && !sessionsOpenOf(workspace.workspaceId)) return []
        let full = sessionsOf(workspace)
        if (full.length === 0 && !hasDeclared(sessFolders, workspace.workspaceId)) return []
        // v0.39.0: per-row sort — newest activity first, BEFORE the quota so
        // the visible five are the five most recent.
        if (effSort && effSort.by === 'updated') full = sortSessionsByUpdated(full)
        // Issue #8 progressive listing: quota the IDLE rows of this folder
        // (attention rows stay visible — see limitSessionsForRender); one
        // overflow row hides the rest until clicked. SEARCH bypasses the
        // quota entirely (v0.36.2: a matched project shows its FULL session
        // record), and the current session is passed so it is never folded.
        const limited = limitSessionsForRender(full, searching ? 0 : sessionLimit, limitLifted[workspace.workspaceId], currentId)
        const out = renderSessionNode(buildSessionTree(limited.rows, sessionSlash, sessFolders, workspace.workspaceId), workspace.workspaceId, depth, effSort)
        if (limited.hidden > 0) {
          out.push(E('button', {
            key: 'lim-' + workspace.workspaceId,
            type: 'button',
            className: 'bw-row bw-overflow-row',
            style: { paddingLeft: 8 + (depth + 1) * 12 },
            onClick: () => setLimitLifted((current) => ({ ...current, [workspace.workspaceId]: true })),
          }, t('rows.more', { n: limited.hidden })))
        }
        return out
      }
      const renderSessionNode = (node, workspaceId, depth, parentSort) => {
        // v0.36.2: search renders the FULL session record — the old pruner
        // filtered every non-matching branch, so a workspace that matched by
        // NAME showed zero sessions ("the project cannot be expanded").
        // Groups stay force-open while searching (the invariant).
        const out = []
        // v0.39.0: per-row sort — the owning container's effective sort orders
        // its session groups (by their newest session) and its sessions.
        const byUpdated = !!(parentSort && parentSort.by === 'updated')
        const groups = byUpdated ? node.groups.slice().sort((a, b) => latestAtOfSessionNode(b) - latestAtOfSessionNode(a)) : node.groups
        const sessions = byUpdated ? pinnedPartition(node.sessions.slice().sort((a, b) => (b.updatedAt - a.updatedAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) : node.sessions
        for (const group of groups) {
          const key = workspaceId + '|' + group.path
          const open = searching || sessionGroupOpen(key)
          const ownSort = sortPickOf(styleEntry('sgroup:' + key))
          const inheritedSort = parentSort && parentSort.recurse ? parentSort : null
          const effSort = ownSort || inheritedSort || null
          out.push(E(SessionGroupRow, {
            key: 'sg-' + key,
            name: group.name,
            depth,
            expanded: open,
            pulse: (statusPulse && !open) ? nodePulseOf(group) : null,
            count: countSessionTree(group),
            onToggle: () => { if (!searching) actions.setSessionGroupExpanded(key, !open) },
            onContextMenu: (e) => openCtx('sgroup', { workspaceId, path: group.path, name: group.name, empty: countSessionTree(group) === 0 }, e),
            dropInto: sgroupDropInto(workspaceId, group.path),
            dragEvents: sgroupDropEvents(workspaceId, group.path),
            custStyle: rowStyleOf('sgroup:' + workspaceId + '|' + group.path),
            t,
          }))
          if (open) out.push(...renderSessionNode(group, workspaceId, depth + 1, effSort))
        }
        for (const s of sessions) out.push(renderSessionRow(s, depth, workspaceId, byUpdated))
        return out
      }

      const renderSessionRow = (session, depth, workspaceId, sortedByUpdated) => E(SessionRow, {
        key: session.id,
        node: session,
        depth,
        current: currentId === session.id,
        now,
        onOpen: (id) => open(id),
        onContextMenu: (e) => openCtx('session', session, e),
        // v0.39.0: a recency-sorted list has no meaningful drop anchor — the
        // very next render re-sorts it (same rule as the global orderBy).
        dropHalf: workspaceId && !session.archived && !sortedByUpdated ? sessDropHalf(session.id) : null,
        dragEvents: workspaceId && !session.archived ? sessionDragEvents(session, workspaceId) : undefined,
        custStyle: rowStyleOf('session:' + session.id),
        sessionActions,
        scheduleSeat,
        breathing: statusPulse,
        t,
      })

      /**
       * rc.2 archived-only rule (official tree.ts groupByWorkspace): that view
       * lists archives, not the Workspace inventory, so a Workspace whose
       * visible Sessions are empty contributes no row at all — and a name group
       * left without one is dropped with it (the shipped browser re-parents a
       * surviving descendant onto the nearest rendered ancestor; our groups are
       * derived from the members, so an emptied one simply disappears).
       * `sessionsOf` already applies the SAME visibility rule the rows render
       * with, so this can never disagree with the session list below the row.
       */
      const archivedOnly = archivedFilter === 'only'
      const workspaceVisible = (workspace) => !archivedOnly
        || !!(workspace && Array.isArray(workspace.sessionIds) && sessionsOf(workspace).length > 0)
      const countVisibleAt = (level) => {
        let total = 0
        for (const folder of level.folders) {
          total += folder.kind === 'ws'
            ? (workspaceVisible(folder.workspace) ? 1 : 0)
            : countVisibleAt(folder)
        }
        for (const entry of level.workspaces) {
          if (workspaceVisible(entry)) total += 1
          if (entry.sub) total += countVisibleAt(entry.sub)
        }
        return total
      }

      /**
       * `allowPg` marks rows that represent a ROOT-level workspace: the
       * project-group layer only redistributes those (a disk-nested child
       * renders inside its parent's level — see applyProjectGroups), so the
       * "移动到项目组…" menu entry and the drag payload's pg membership are
       * offered only here. Rows that cannot be binned carry `__bwNoPg` in
       * their ctx payload and a '' drag pg.
       */
      const renderWorkspaceEntry = (entry, depth, pulse, allowPg = true, inheritedPulse, inheritedSort) => {
        const { workspace } = entry
        if (!workspaceVisible(workspace)) return []
        const count = countSessionTree(buildSessionTree(sessionsOf(workspace), sessionSlash, sessFolders, workspace.workspaceId))
        // v0.39.0: per-row sort — own pick wins, else the recurse-marked
        // ancestor's; `childSort` is what descendants inherit.
        const ownSort = sortPickOf(styleEntry('workspace:' + workspace.workspaceId))
        const effSort = ownSort || inheritedSort || null
        const childSort = effSort && effSort.recurse ? effSort : null
        const rows = [E(WorkspaceRow, {
          key: 'ws-' + workspace.workspaceId,
          workspace,
          depth,
          count,
          sessionsOpen: searching ? true : sessionsOpenOf(workspace.workspaceId),
          currentInside: wsHasCurrent(workspace),
          onToggle: () => {
            if (searching) return
            const open = sessionsOpenOf(workspace.workspaceId)
            // v0.39.2: collapsing drops the "more" lift for the session list and
            // the disk-sub level — re-expanding starts at the quota again.
            if (open) { clearLift(workspace.workspaceId); clearLift('sub:' + workspace.workspaceId) }
            actions.setSessionsExpanded(workspace.workspaceId, !open)
          },
          // Starting a session force-expands the workspace row: the user must
          // SEE the new session appear, even if the row was collapsed.
          onStart: () => { actions.setSessionsExpanded(workspace.workspaceId, true); startSession(workspace.workspaceId) },
          onContextMenu: (e) => openCtx('workspace', allowPg ? workspace : { ...workspace, __bwNoPg: true }, e),
          // The in-row ellipsis is retired; the ctx surface stays the
          // right-click path. While the menu is open the row still pins
          // (hover fill + visible actions), matching the official menuOpen
          // state.
          menuOpen: !!(ctx && ctx.kind === 'workspace' && ctx.payload && ctx.payload.workspaceId === workspace.workspaceId),
          hoverBody: workspaceHoverBody,
          dropHalf: wsDropHalf(workspace.workspaceId),
          dropInto: wsRootDropActive(workspace.workspaceId),
          dragEvents: workspaceDragEvents(workspace, allowPg),
          custStyle: rowStyleOf('workspace:' + workspace.workspaceId, inheritedPulse),
          iconMode: (styleEntry('workspace:' + workspace.workspaceId) || {}).icon || 'solid',
          // Shipped sidebar parity: the row's new-session affordance names the
          // current binding (Tooltip shortcutKeys upstream, native title here).
          newSessionLabel: shortcutLabel(t('session.new'), 'session.new'),
          newSessionAria: shortcutAria('session.new'),
          pulse,
          t,
          alias: wsAliasOf(workspace.workspaceId),
        })]
        // Disk-nested child workspaces render under the SAME expansion
        // toggle, above the session tree — the nesting is a filesystem
        // fact; the sessions still belong to this row. Search views are
        // flattened, so sub levels never render there.
        if (workspace.sub && !searching && sessionsOpenOf(workspace.workspaceId)) {
          // Workspace rows have no recurse checkbox of their own — the pick
          // inherited from a recurse-marked ancestor flows through unchanged.
          rows.push(...renderLevelRows(workspace.sub, depth + 1, inheritedPulse, 'sub:' + workspace.workspaceId, effSort, childSort))
        }
        rows.push(...renderSessionTree(workspace, depth + 1, effSort))
        return rows
      }

      // Official folderActive semantics (Rows.tsx ProjectRow): a folder or
      // workspace whose SUBTREE holds the current session tints its folder
      // glyph blue, regardless of expansion. The plugin tree is path-folded,
      // so ancestor folders match by disk-path prefix, and disk-nested
      // workspace chains are walked through the sub levels.
      const pathHoldsCurrent = (ancestor, child) => !!ancestor && !!child
        && (child === ancestor || child.startsWith(ancestor.endsWith('/') ? ancestor : ancestor + '/'))
      const subHasCurrent = (level) => {
        if (!level || !currentId) return false
        for (const w of level.workspaces || []) if (wsHasCurrent(w)) return true
        for (const f of level.folders || []) {
          if (f.kind === 'ws') { if (wsHasCurrent(f.workspace)) return true } else if (subHasCurrent(f)) return true
        }
        return false
      }
      const wsHasCurrent = (w) => !!currentId && !!w
        && ((w.sessionIds || []).includes(currentId) || subHasCurrent(w.sub))
      const currentWsPath = currentId
        ? ((items || []).find((w) => (w.sessionIds || []).includes(currentId)) || {}).path
        : undefined
      /**
       * v0.38.6 — progressive listing for CONTAINER children (a name folder, a
       * project-group bin, a disk-sub level). Same quota the session lists use
       * (sessionLimit, 5 by default) and the same one-click lift.
       *
       * `keepOf(entry)` marks the entry that CONTAINS the current session: it
       * stays visible regardless of its position and does not consume quota —
       * the exact discipline limitSessionsForRender applies to the current row
       * (v0.30.0), so 「定位当前会话」 can always scroll to a rendered row
       * instead of hunting for a hidden one. Order is preserved.
       *
       * Search bypasses the cap (v0.36.2 discipline: a container that matched
       * shows its full record), `0` = unlimited, and the lift is component
       * local for the mount only — the official sessionLimits precedent
       * (a store key here would make the collapse state leak across
       * containers and never come back).
       */
      const capChildren = (key, entries, keepOf) => {
        if (searching || !sessionLimit || limitLifted[key]) return { entries, hidden: 0 }
        const visible = []
        const folded = []
        let counted = 0
        for (const entry of entries) {
          const kept = keepOf ? keepOf(entry) === true : false
          if (kept) visible.push(entry)
          else if (counted < sessionLimit) { visible.push(entry); counted += 1 }
          else folded.push(entry)
        }
        return { entries: visible, hidden: folded.length }
      }
      const moreChildrenRow = (key, depth, hidden) => E('button', {
        key: 'more-' + key,
        type: 'button',
        className: 'bw-row bw-overflow-row',
        style: { paddingLeft: 8 + depth * 12 },
        onClick: () => setLimitLifted((current) => ({ ...current, [key]: true })),
      }, t('rows.more', { n: hidden }))
      /**
       * Children of an expanded container: sub-folders first, then workspaces
       * (the shipped order), capped by the quota. `idPath` is the container's
       * identity — the lift key is namespaced so a name folder and a
       * project-group bin that happen to share a path never share it.
       */
      // The entry that holds the current session never folds (keepOf below).
      const kidHoldsCurrent = (kid) => (kid.kind === 'folder' ? subHasCurrent(kid.item) : wsHasCurrent(kid.item))
      const renderContainerChildren = (node, depth, allowPg, childPulse, idPath, effSort, childSort) => {
        const kids = []
        for (const folder of node.folders) kids.push({ kind: 'folder', item: folder })
        for (const workspace of node.workspaces) kids.push({ kind: 'ws', item: workspace })
        // v0.39.0: per-row sort — newest activity first, BEFORE the quota so
        // the visible five are the five most recent. Folders and workspaces
        // interleave by their subtree's latest timestamp.
        const ordered = effSort && effSort.by === 'updated' ? sortKidsByLatest(kids) : kids
        const key = 'children:' + idPath
        const capped = capChildren(key, ordered, kidHoldsCurrent)
        const out = []
        for (const kid of capped.entries) {
          if (kid.kind === 'folder') out.push(...renderPlainFolder(kid.item, depth, allowPg, childPulse, childSort))
          else out.push(...renderWorkspaceEntry({ workspace: kid.item }, depth, wsPulseOf(kid.item), allowPg, childPulse, childSort))
        }
        if (capped.hidden > 0) out.push(moreChildrenRow(key, depth, capped.hidden))
        return out
      }

      const renderLevelRows = (level, depth, inheritedPulse, limitKey, effSort, childSort) => {
        const rows = []
        // A disk-sub level: every workspace here is disk-nested under its
        // parent — never project-group assignable (allowPg=false).
        const entries = []
        for (const folder of level.folders) entries.push({ kind: 'folder', item: folder })
        for (const workspace of level.workspaces) entries.push({ kind: 'ws', item: workspace })
        const ordered = effSort && effSort.by === 'updated' ? sortKidsByLatest(entries) : entries
        const capped = limitKey ? capChildren(limitKey, ordered, kidHoldsCurrent) : { entries: ordered, hidden: 0 }
        for (const entry of capped.entries) {
          if (entry.kind === 'folder') rows.push(...renderPlainFolder(entry.item, depth, false, inheritedPulse, childSort))
          else rows.push(...renderWorkspaceEntry({ workspace: entry.item }, depth, wsPulseOf(entry.item), false, inheritedPulse, childSort))
        }
        if (capped.hidden > 0) rows.push(moreChildrenRow(limitKey, depth, capped.hidden))
        return rows
      }

      const renderPlainFolder = (node, depth, allowPg = true, inheritedPulse, inheritedSort) => {
        if (node.kind === 'ws') return renderWorkspaceEntry({ workspace: node.workspace }, depth, wsPulseOf(node.workspace), allowPg, inheritedPulse, inheritedSort)
        // Project-group bin (v0.36.0): same folder shape, store-driven
        // membership. Identity keys live in the 'pgroup:' namespace so a
        // same-named name folder at the root never shares expansion, styling
        // or drop state with the bin.
        if (node.pg) {
          // Archived-only view: a bin whose workspaces all lost their
          // archived sessions is as empty as a name group would be.
          if (archivedOnly && countVisibleAt(node) === 0) return []
          const idPath = node.idPath || ('pg//' + node.path)
          const expanded = searching || folderExpanded(idPath)
          const total = countWorkspaces(node)
          // v0.37.6 recurse: this bin's own pick styles the row; when marked
          // recurse the subtree adopts it, otherwise the inherited pick (from
          // the nearest recurse-marked ancestor) flows through.
          const ownPulse = pulsePickOf(styleEntry('pgroup:' + node.path))
          const childPulse = ownPulse && ownPulse.recurse ? ownPulse : inheritedPulse
          // v0.39.0: per-row sort — same own-wins / recurse-inherits rule.
          const ownSort = sortPickOf(styleEntry('pgroup:' + node.path))
          const effSort = ownSort || inheritedSort || null
          const childSort = effSort && effSort.recurse ? effSort : null
          const rows = [E(FolderRow, {
            key: 'pg-' + idPath,
            node,
            depth,
            expanded,
            onToggle: () => {
              if (searching) return
              // v0.39.2: collapsing drops the "more" lift — re-expanding shows
              // the quota again instead of the previously lifted full list.
              if (expanded) clearLift('children:' + idPath)
              actions.setExpanded(idPath, !expanded)
            },
            onContextMenu: (e) => openCtx('pgroup', { path: node.path, name: node.name, idPath, count: total, empty: total === 0 }, e),
            dropHalf: pgDropHalf(idPath),
            dropInto: pgDropInto(idPath),
            dragEvents: pgFolderDropEvents(idPath, node.path),
            custStyle: rowStyleOf('pgroup:' + node.path, inheritedPulse),
            iconMode: (styleEntry('pgroup:' + node.path) || {}).icon || 'solid',
            pulse: expanded ? null : folderPulseOf(node),
            active: subHasCurrent(node),
            t,
          })]
          if (expanded) {
            // v0.38.6: children ride the same quota as sessions — the first
            // 5 entries, the rest behind one "more" row.
            rows.push(...renderContainerChildren(node, depth + 1, true, childPulse, idPath, effSort, childSort))
          }
          return rows
        }
        // Archived-only view: a group whose Workspaces all lost their archived
        // Sessions is as empty as they are (see countVisibleAt).
        if (archivedOnly && countVisibleAt(node) === 0) return []
        // idPath disambiguates same-named name groups living in different
        // disk levels; path stays the semantic key (rename prefix logic).
        const idPath = node.idPath || node.path
        const expanded = searching || folderExpanded(idPath)
        // v0.37.6 recurse (same rule as the pg branch above).
        const ownPulse = pulsePickOf(styleEntry('folder:' + idPath))
        const childPulse = ownPulse && ownPulse.recurse ? ownPulse : inheritedPulse
        // v0.39.0: per-row sort — same own-wins / recurse-inherits rule.
        const ownSort = sortPickOf(styleEntry('folder:' + idPath))
        const effSort = ownSort || inheritedSort || null
        const childSort = effSort && effSort.recurse ? effSort : null
        const rows = [E(FolderRow, {
          key: 'f-' + idPath,
          node,
          depth,
          expanded,
          onToggle: () => {
            if (searching) return
            // v0.39.2: collapsing drops the "more" lift (see the pg branch).
            if (expanded) clearLift('children:' + idPath)
            actions.setExpanded(idPath, !expanded)
          },
          onContextMenu: (e) => openCtx('folder', { path: node.path, name: node.name, idPath, scope: node.scope, empty: countWorkspaces(node) === 0 }, e),
          dropInto: wsDropInto(idPath),
          dragEvents: folderDropEvents(idPath),
          custStyle: rowStyleOf('folder:' + idPath, inheritedPulse),
          iconMode: (styleEntry('folder:' + idPath) || {}).icon || 'solid',
          pulse: expanded ? null : folderPulseOf(node),
          active: pathHoldsCurrent(currentWsPath, node.path),
          t,
        })]
        if (expanded) {
          // v0.38.6: children ride the same quota as sessions (see
          // renderContainerChildren).
          rows.push(...renderContainerChildren(node, depth + 1, allowPg, childPulse, idPath, effSort, childSort))
        }
        return rows
      }

      // Single flat list (v0.13 groupBy:'flat', official FlatList semantics):
      // every visible session — each workspace's rows plus the ungrouped
      // account — as one depth-0 list. Rows keep their FULL title (no leaf
      // split, no levels), and render through the workspaceId-less path,
      // which carries no drag anchors by construction.
      const renderFlatRows = () => {
        const rows = []
        for (const workspace of items || []) rows.push(...sessionsOf(workspace))
        rows.push(...ungrouped)
        return rows.map((s) => renderSessionRow({ ...s, leaf: s.title }, 0, undefined))
      }
      const renderUngroupedBlock = () => {
        const rows = []
        if (ungrouped.length > 0) {
          // Issue #6: the Ungrouped bucket folds like every other group row
          // (chevron + live count); search keeps it expanded.
          const open = searching || ungroupedOpen
          rows.push(E('div', {
            key: 'ungrouped-label',
            className: 'bw-row bw-sgroup-row',
            style: { '--bw-indent': '0px' },
            onClick: () => { if (!searching && actions && typeof actions.setUngroupedOpen === 'function') actions.setUngroupedOpen(!open) },
            role: 'treeitem',
            'aria-expanded': open,
          },
            E('span', { className: cls('bw-chevron', open && 'bw-chevron-open') }, E('span', { className: 'bw-arrow' }, icon('IconTriangleRightFill14', 14))),
            E('span', { className: 'bw-row-label' }, t('group.ungrouped')),
            E('span', { className: 'bw-row-count' }, String(ungrouped.length)),
          ))
          if (open) for (const s of ungrouped) rows.push(renderSessionRow(s, 0))
        }
        return rows
      }
      // While any project group exists, the unassigned root workspaces fold
      // into a collapsible "Ungrouped" block (mirrors the sessions bucket);
      // with no groups at all the root renders exactly as it always did.
      const renderProjectRoot = (workspaces) => {
        const rows = []
        if (!workspaces || workspaces.length === 0) return rows
        const open = searching || projectRootOpen
        rows.push(E('div', {
          key: 'pg-root',
          className: 'bw-row bw-sgroup-row',
          style: { '--bw-indent': '0px' },
          onClick: () => { if (!searching && actions && typeof actions.setProjectRootOpen === 'function') actions.setProjectRootOpen(!open) },
          role: 'treeitem',
          'aria-expanded': open,
        },
          E('span', { className: cls('bw-chevron', open && 'bw-chevron-open') }, E('span', { className: 'bw-arrow' }, icon('IconTriangleRightFill14', 14))),
          E('span', { className: 'bw-row-label' }, t('group.ungrouped')),
          E('span', { className: 'bw-row-count' }, String(workspaces.length)),
        ))
        if (open) for (const workspace of workspaces) rows.push(...renderWorkspaceEntry({ workspace }, 0, wsPulseOf(workspace)))
        return rows
      }
      let bodyRows = []
      if (searching) {
        for (const entry of searched) bodyRows.push(...renderWorkspaceEntry(entry, 0))
      } else if (groupBy === 'flat') {
        bodyRows.push(...renderFlatRows())
      } else if (groupBy === 'workspace') {
        // Official 'workspace' mode (v0.13): one level — every workspace at
        // the root, no name groups, no disk nesting, no chain compression.
        // Session rows keep the slash toggle; disk-nested children do not
        // recurse here because raw items carry no .sub level.
        // flatWorkspaceEntry, never the raw item: see its note — the raw one
        // has no `leaf` and the row would render nameless.
        for (const workspace of items || []) {
          bodyRows.push(...renderWorkspaceEntry({ workspace: flatWorkspaceEntry(workspace) }, 0, wsPulseOf(workspace)))
        }
        bodyRows.push(...renderUngroupedBlock())
      } else {
        const hasPg = tree.folders.some((f) => f.pg === true)
        for (const folder of tree.folders) bodyRows.push(...renderPlainFolder(folder, 0))
        bodyRows.push(...(hasPg ? renderProjectRoot(tree.workspaces) : tree.workspaces.map((workspace) => renderWorkspaceEntry({ workspace }, 0, wsPulseOf(workspace))).flat()))
        bodyRows.push(...renderUngroupedBlock())
      }
      const isEmpty = bodyRows.length === 0
      if (isEmpty) {
        // rc.2 names the archived-only state and offers the way back
        // (official EmptySessions): the filter is a mode the user can get
        // stuck in, so the empty body explains it and leaves in one click.
        bodyRows = archivedOnly && !searching
          ? [E('div', { key: 'empty', className: 'bw-empty' },
              E('div', null, shippedText('empty.noneArchived', t('empty.noneArchived'))),
              E('button', {
                type: 'button',
                className: 'bw-empty-action',
                onClick: () => { if (actions && typeof actions.setArchivedFilter === 'function') actions.setArchivedFilter('default') },
              }, shippedText('empty.viewOthers', t('empty.viewOthers'))),
            )]
          : [E('div', { key: 'empty', className: 'bw-empty' }, searching ? t('empty.search') : (phase === 'pending' ? '…' : t('empty')))]
      }
      // Keyed-row handoff for AnimatedRows: every body row carries a stable
      // data-row-key (the element's React key when present, array index
      // otherwise) and the key list feeds the component's sameRows guard.
      bodyRows = bodyRows.filter((el) => el !== null && el !== false && el !== undefined)
      const bodyRowKeys = []
      bodyRows = bodyRows.map((el, index) => {
        if (!el || typeof el !== 'object') return el
        const rowKey = el.key != null ? String(el.key) : 'row-' + index
        bodyRowKeys.push(rowKey)
        return React.cloneElement(el, { 'data-row-key': rowKey, dataRowKey: rowKey })
      })

      /* ------------------------- context menu ------------------------ */

      // Context-menu entries mirror the OFFICIAL row menus item-for-item
      // (ui-workspace Rows.tsx workspaceMenuItems / sessionMenuItems): same
      // ids, same icons, same danger semantics, and — through the official
      // 'workspace' dictionary — the same copy, so upstream rewording lands
      // here without a plugin release. What the official menus cannot
      // provide is the bw-only surface: name-group / session-group rename
      // and Customize appearance, appended after a separator.
      const ot = typeof officialT === 'function' ? officialT : null
      // Shared session-menu builder + dispatcher: the right-click menu AND
      // the row's own "..." menu render the SAME entry list (official
      // mirror + bw extensions + trailing customize) and dispatch through
      // the SAME handler, so the two surfaces cannot drift. menuEntries
      // feeds it the ctx payload; sessionActions feeds it the row node.
      const sessionMenuEntriesFor = (payload) => {
        const customizeEntry = { id: 'customize', label: t('custom.title'), icon: icon('IconPersonalizationOutline16', 16) }
        const groupItem = { id: 'move-group', label: t('menu.moveToGroup'), icon: icon('IconFolderOpenOutline16', 16) }
        const ungroupItem = { id: 'move-out', label: t('menu.moveOutGroup'), icon: icon('IconRightUpOutline16', 16) }
        const sgroupItems = sessionSlash ? [groupItem] : []
        const sessionUngroupItems = sessionSlash && payload && groupPrefixOf(String(payload.title || '')) !== '' ? [ungroupItem] : []
        const official = (key, fallback) => {
          const value = typeof ot === 'function' ? ot(key) : null
          return typeof value === 'string' && value !== '' && value !== key ? value : fallback
        }
        const archived = !!(payload.archived || (archivedSet && archivedSet.has(payload.id)))
        const pinned = !!(payload.pinned || (pinnedSet && pinnedSet.has(payload.id)))
        // Official 0.1.7 mirror (Rows.tsx session menu + the shipped slot
        // entries): pin, rename, fork, archive — same order, same icons,
        // same archived-state behavior (pin hides; archive becomes
        // unarchive). Copy Session ID (order 450) rides the official
        // dictionary, so upstream rewording AND future item additions land
        // without a plugin release; every verb is gated on its service
        // method so older hosts simply never offer what they cannot do.
        return [
          ...(pinAvailable && !archived ? [{
            id: pinned ? 'unpin' : 'pin',
            label: official(pinned ? 'menu.unpinSession' : 'menu.pinSession', t('menu.archive')),
            icon: icon(pinned ? 'IconPinFillRegular' : 'IconPinOutlineRegular', 16),
          }] : []),
          { id: 'rename', label: official('rename', t('menu.rename')), icon: icon('IconEditOutline16', 16) },
          { id: 'fork', label: official('menu.fork', t('menu.fork')), icon: icon('IconBranchOutline16', 16) },
          // Official semantics: archive hides the row through the
          // registry-global archive set and never touches the session log
          // — deliberately NOT styled destructive. An archived row gets
          // the restore entry instead.
          archived
            ? { id: 'unarchive', label: official('menu.unarchiveSession', t('menu.archive')), icon: icon('IconUnarchiveOutlineRegular', 16) }
            : { id: 'archive', label: official('menu.archiveSession', t('menu.archive')), icon: icon('IconArchiveOutline20', 16) },
          ...(typeof ui.writeClipboard === 'function' ? [{
            id: 'copy-id',
            label: official('menu.sessionId', t('menu.sessionId')),
            icon: icon('IconCopyOutlineRegular', 16),
          }] : []),
          { type: 'separator', id: 'bw-sep' },
          ...sessionUngroupItems,
          ...sgroupItems,
          customizeEntry,
        ]
      }
      const pickSessionAction = (payload, id) => {
        if (id === 'rename') { setDialog({ kind: 'sess-rename', session: payload }); return true }
        if (id === 'fork') { forkSession(payload.id); return true }
        if ((id === 'pin' || id === 'unpin') && pinAvailable) {
          Promise.resolve().then(() => (id === 'pin' ? pinSession : unpinSession)(payload.id)).catch((reason) => {
            fail(officialText(id === 'pin' ? 'toast.pinFailed' : 'toast.unpinFailed', undefined, reason instanceof Error ? reason.message : String(reason || 'pin failed')))
          })
          return true
        }
        if (id === 'unarchive' && unarchiveAvailable) {
          Promise.resolve().then(() => unarchiveSession(payload.id)).catch((reason) => { console.warn('session unarchive rejected:', reason) })
          return true
        }
        if (id === 'archive' && typeof archiveSession === 'function') {
          Promise.resolve().then(() => archiveSession(payload.id)).catch((reason) => {
            // Official refusal flow: running work refuses the plain archive
            // (WorkspaceArchiveError / workspace/session-active) and the
            // confirmation offers to stop it first. Anything else reports
            // through the error modal.
            if (reason && reason.name === 'WorkspaceArchiveError') {
              setDialog({ kind: 'sess-archive-confirm', sessionId: payload.id })
              return
            }
            fail(reason)
          })
          return true
        }
        if (id === 'copy-id' && typeof ui.writeClipboard === 'function') {
          // Official mirror: copied → success notice, anything else → the
          // failure notice (official sessionIdInjected wiring).
          Promise.resolve(ui.writeClipboard(payload.id)).then((copied) => {
            setCopyNotice((prev) => ({ seq: (prev ? prev.seq : 0) + 1, ok: copied === true }))
          }, () => {
            setCopyNotice((prev) => ({ seq: (prev ? prev.seq : 0) + 1, ok: false }))
          })
          return true
        }
        // Plain retitle back to the leaf: the row leaves its group and
        // returns to the top level of its workspace (v0.18.0).
        if (id === 'move-out') {
          const leaf = leafOf(String(payload.title || ''))
          if (leaf !== payload.title) Promise.resolve().then(() => renameByUser(payload.id, leaf)).catch(fail)
          return true
        }
        return false
      }
      const menuEntries = () => {
        if (ctx === null) return []
        const customizeEntry = { id: 'customize', label: t('custom.title'), icon: icon('IconPersonalizationOutline16', 16) }
        // The discoverability entry (v0.15): a row can be moved into a name
        // group — but ONLY while the matching name layer is ON. With "/"
        // grouping off for workspaces there is no workspace group to move into,
        // and offering the item would promise a container the tree no longer
        // renders. The two layers gate independently, so a session row keeps
        // the entry even when workspaces have gone disk-only.
        // IconFolderOutline16 is NOT in this host's icon set (retired early):
        // probing it silently yielded a glyph-less row. IconFolderOpenOutline16
        // is present and reads as "move into a group" just as well.
        const groupItem = { id: 'move-group', label: t('menu.moveToGroup'), icon: icon('IconFolderOpenOutline16', 16) }
        const wsGroupItems = workspaceSlash ? [groupItem] : []
        const sgroupItems = sessionSlash ? [groupItem] : []
        // "Delete group" only makes sense for a DECLARED group that holds
        // nothing (v0.17.0): a group with members is a projection of their
        // titles, so removing the declaration would change nothing on screen
        // and the row would stay — offering it would be a lie.
        const deleteFolderEntry = { id: 'delete-folder', label: t('menu.deleteGroup'), icon: icon('IconTrashOutline16', 16), danger: true }
        const deleteSgroupEntry = { id: 'delete-sgroup', label: t('menu.deleteGroup'), icon: icon('IconTrashOutline16', 16), danger: true }
        if (ctx.kind === 'folder') return [
          { id: 'rename-folder', label: t('menu.renameFolder'), icon: icon('IconEditOutline16', 16) },
          ...(ctx.payload && ctx.payload.empty ? [deleteFolderEntry] : []),
          { type: 'separator', id: 'bw-sep' },
          ...wsGroupItems,
          customizeEntry,
        ]
        if (ctx.kind === 'workspace') {
          // Project-group entries (v0.36.0): always available for root-level
          // rows (the layer has no switch), unlike the name-layer entry above
          // which the workspaceSlash gate controls. Disk-nested children
          // carry __bwNoPg in the payload and get neither entry.
          const pgItems = ctx.payload && ctx.payload.__bwNoPg === true ? [] : [
            { id: 'move-pgroup', label: t('menu.moveToPgroup'), icon: icon('IconFolderOpenOutline16', 16) },
            ...(pgGroupOf(ctx.payload.workspaceId) !== '' ? [{ id: 'move-out-pgroup', label: t('menu.moveOutPgroup'), icon: icon('IconRightUpOutline16', 16) }] : []),
          ]
          return [
            { id: 'rename', label: ot ? ot('rename') : t('menu.rename'), icon: icon('IconEditOutline16', 16) },
            // v0.37.4: official file-manager hop (session.openWorkspacePath
            // with action 'reveal'). Hidden where the host does not serve the
            // namespace — never promise what the host cannot do.
            ...(revealFace ? [{ id: 'reveal', label: t('menu.revealInExplorer'), icon: icon('IconFolderOpenOutline16', 16) }] : []),
            { id: 'delete', label: ot ? ot('delete.workspace') : t('menu.delete'), icon: icon('IconTrashOutline16', 16), danger: true },
            { type: 'separator', id: 'bw-sep' },
            // v0.38.0: the workspace alias ("简称") — dialog input like
            // rename, but a pure display prefix that never touches the
            // stored title. A bw-only entry: it rides after the separator,
            // per the menu-hygiene rule.
            { id: 'ws-alias', label: t('menu.wsAlias'), icon: icon('IconEditOutline16', 16) },
            ...wsGroupItems,
            ...pgItems,
            customizeEntry,
            // v0.32.0: the workspace default preset. Rides the official
            // agent-preset roster + blank-composition channels (the hero
            // chip's remotes); hidden entirely where the host lacks them —
            // older hosts simply never offer what they cannot do.
            ...(presetFace ? [{ id: 'ws-preset', label: t('menu.workspacePreset'), icon: icon('IconAgentPresetOutlineRegular', 16) }] : []),
          ]
        }
        // Project-group bin row: rename / nest deeper (new child bin) /
        // reparent under another (or a brand-new) parent / delete (deleting
        // unbins the members) — then appearance.
        if (ctx.kind === 'pgroup') return [
          { id: 'rename-pgroup', label: t('menu.renamePgroup'), icon: icon('IconEditOutline16', 16) },
          { id: 'new-child-pgroup', label: t('menu.newChildPgroup'), icon: icon('IconPlusOutline16', 16) },
          { id: 'reparent-pgroup', label: t('menu.reparentPgroup'), icon: icon('IconFolderOpenOutline16', 16) },
          { id: 'delete-pgroup', label: t('menu.deletePgroup'), icon: icon('IconTrashOutline16', 16), danger: true },
          { type: 'separator', id: 'bw-sep' },
          customizeEntry,
        ]
        if (ctx.kind === 'session') {
          // The shared builder owns the session list (see
          // sessionMenuEntriesFor): the ctx menu and any future surface share
          // it, so the entries cannot drift.
          return sessionMenuEntriesFor(ctx.payload || {})
        }
        return [
          { id: 'rename-sgroup', label: t('menu.renameSgroup'), icon: icon('IconEditOutline16', 16) },
          ...(ctx.payload && ctx.payload.empty ? [deleteSgroupEntry] : []),
          ...sgroupItems,
          { type: 'separator', id: 'bw-sep' },
          customizeEntry,
        ]
      }
      const handleCtxPick = (id) => {
        const current = ctx
        if (current === null) return
        if (id === 'customize') {
          const payload = current.payload
          const name = current.kind === 'workspace' ? (payload.title || payload.leaf)
            : (current.kind === 'session' ? payload.title : payload.name)
          setCustomize({ kind: current.kind, entryKey: keyOf(current.kind, payload), name })
          setCtx(null)
          return
        }
        const { kind, payload } = current
        setCtx(null)
        if (id === 'move-group') {
          // Lock the clicked row as the dialog target; the group name starts
          // at its CURRENT prefix so "retype to move elsewhere" is one edit.
          const target = kind === 'folder' ? { kind: 'folder', path: payload.path, title: payload.path }
            : kind === 'workspace' ? { kind: 'workspace', id: payload.workspaceId, title: payload.title || payload.leaf }
              : kind === 'session' ? { kind: 'session', id: payload.id, title: payload.title }
                : { kind: 'sgroup', path: payload.path, title: payload.path, workspaceId: payload.workspaceId }
          setDialog({ kind: 'group-move', target, initial: groupPrefixOf(target.title), groupPaths: collectGroupPaths(target.kind) })
        }
        else if (id === 'move-pgroup' && kind === 'workspace') {
          // The project-group move dialog: the name starts at the CURRENT
          // group so retyping moves the workspace; clearing it moves it out.
          setDialog({ kind: 'pgroup-move', workspaceId: payload.workspaceId, initial: pgGroupOf(payload.workspaceId), groupPaths: collectPgPaths() })
        }
        else if (id === 'move-out-pgroup' && kind === 'workspace') {
          actions.assignProjectGroup(payload.workspaceId, '')
        }
        else if (kind === 'pgroup') {
          if (id === 'rename-pgroup') setDialog({ kind: 'pgroup-rename', path: payload.path, name: payload.name })
          else if (id === 'delete-pgroup') setDialog({ kind: 'pgroup-delete', path: payload.path, name: payload.name, count: payload.count || 0 })
          else if (id === 'new-child-pgroup') setDialog({ kind: 'pgroup-new-child', path: payload.path })
          else if (id === 'reparent-pgroup') setDialog({ kind: 'pgroup-reparent', path: payload.path, initial: pgParentPathOf(payload.path), groupPaths: collectPgPaths() })
        }
        else if (kind === 'folder' && id === 'rename-folder') setDialog({ kind: 'folder-rename', path: payload.path })
        else if (kind === 'folder' && id === 'delete-folder') setDialog({ kind: 'folder-delete', path: payload.path, scope: payload.scope, name: payload.name })
        else if (kind === 'sgroup' && id === 'delete-sgroup') setDialog({ kind: 'sgroup-delete', target: payload })
        else if (kind === 'workspace' && id === 'rename') setDialog({ kind: 'ws-rename', workspace: payload })
        else if (kind === 'workspace' && id === 'ws-alias') setDialog({ kind: 'ws-alias', workspace: payload })
        else if (kind === 'workspace' && id === 'reveal') {
          // v0.37.4: hand the workspace directory to the Host's native file
          // manager through the official channel (no shell strings of our
          // own, no path guessing — the Host validates it). Failures are
          // logged, not surfaced as a modal: a host without a desktop session
          // simply refuses, and that is not an error the user must dismiss.
          const targetPath = payload && payload.path ? String(payload.path) : ''
          if (revealFace && targetPath !== '') {
            void Promise.resolve(revealFace.reveal(targetPath)).then((result) => {
              if (result && result.ok === false) {
                console.warn('[dsh-better-workspace] reveal failed:', result.error)
              }
            }, (error) => {
              console.warn('[dsh-better-workspace] reveal failed:', error)
            })
          }
        }
        else if (kind === 'workspace' && id === 'delete') setDialog({ kind: 'ws-delete', workspace: payload })
        else if (kind === 'workspace' && id === 'ws-preset' && presetFace) {
          // Freeze the target NOW (the dialog outlives the menu ctx): the
          // blank lookup mirrors the official createInWorkspace rule — a
          // standing blank IS the workspace default (its preset projection
          // is what the hero chip shows). With NO standing blank the edit
          // still applies: ClientSessions.create prepares one WITH the
          // picked preset (the same channel as the official new-session
          // button), which makes it the workspace default. Creating a
          // session here is deliberate, not a side effect — the host has
          // no other per-workspace default store (agent-preset-registry
          // selectedDefault is GLOBAL; the standing blank IS the carrier).
          const raw = (storedItems || []).find((item) => item.workspaceId === payload.workspaceId)
          const blankIds = raw && Array.isArray(raw.sessionIds) ? raw.sessionIds : []
          const blankId = raw && raw.path
            ? (list.ids || []).find((sid) => {
              const summary = list.byId[sid]
              return summary && summary.blank === true && summary.cwd === raw.path
                && blankIds.indexOf(sid) !== -1 && !archivedSet.has(sid)
            })
            : undefined
          const blankSummary = blankId !== undefined ? list.byId[blankId] : undefined
          const projection = blankSummary ? blankSummary.projectionValues : undefined
          setDialog({
            kind: 'ws-preset',
            hasBlank: blankId !== undefined,
            applyPreset: blankId !== undefined
              ? (presetId) => presetFace.select(blankId, presetId)
              // Reuse declined / no draft to reuse: create WITH the preset.
              // Shape matches select's { ok } contract; a SessionCreateError
              // lands in the dialog as an inline refusal line.
              : (presetId) => Promise.resolve()
                .then(() => sessions.create({ cwd: raw.path, agentPreset: presetId }))
                .then(() => ({ ok: true }), (reason) => ({ ok: false, refusal: reason instanceof Error ? reason.message : String(reason || 'session create failed') })),
            current: projection && typeof projection.agentPreset === 'string' ? projection.agentPreset : undefined,
          })
        }
        else if (kind === 'sgroup' && id === 'rename-sgroup') setDialog({ kind: 'sgroup-rename', target: payload })
        else if (kind === 'session') {
          // The shared dispatcher owns every session verb (see
          // pickSessionAction); an unknown id falls through silently.
          if (!pickSessionAction(payload, id)) return
        }
      }

      /* --------------------------- dialogs --------------------------- */
      // TextDialog / ConfirmDialog are module-level components: a per-render
      // inline definition would remount on every parent tick and drop input.

      /* ---------------------------- render --------------------------- */

      if (!wide) {
        return E('div', { className: 'bw-rail' },
          StyleNode(),
          E('button', {
            type: 'button',
            className: 'bw-rail-btn',
            'aria-label': shortcutLabel(t('rail.search'), 'session.search'),
            'aria-keyshortcuts': shortcutAria('session.search'),
            title: shortcutLabel(t('rail.search'), 'session.search'),
            onClick: () => { expandSidebar(); setSearchOpen(true); setFocusPending(true) },
          }, icon('IconSearchOutline16', 18)),
          flowAvailable ? E('button', {
            type: 'button',
            className: 'bw-rail-btn',
            'aria-label': shortcutLabel(t('rail.add'), 'workspace.add'),
            'aria-keyshortcuts': shortcutAria('workspace.add'),
            title: shortcutLabel(t('rail.add'), 'workspace.add'),
            onClick: () => { expandSidebar(); startAddFlow() },
            disabled: flowBusy,
          }, icon('IconProjectAddOutline16', 18)) : null,
        )
      }

      const dialogElement = (() => {
        if (dialog === null) return null
        if (dialog.kind === 'ws-rename') return E(TextDialog, {
          key: 'ws-rename',
          title: t('ws.rename.title'),
          // The "/" hint only tells the truth while the name layer is ON; with
          // workspaces rendering disk-only it would advertise grouping that is
          // switched off.
          hint: workspaceSlash ? t('ws.rename.hint') : null,
          initial: dialog.workspace.title || dialog.workspace.leaf,
          onConfirm: (v) => submitWorkspaceRename(dialog.workspace, v),
          onClose: () => setDialog(null),
          t,
        })
        // v0.38.0: the workspace alias. Empty input CLEARS the prefix (the
        // action deletes the key) — the hint says so in every language.
        if (dialog.kind === 'ws-alias') return E(TextDialog, {
          key: 'ws-alias',
          title: t('ws.alias.title'),
          initial: wsAliasOf(dialog.workspace.workspaceId),
          hint: t('ws.alias.hint'),
          onConfirm: (v) => { actions.setWorkspaceAlias(dialog.workspace.workspaceId, v); setDialog(null) },
          onClose: () => setDialog(null),
          t,
        })
        // Declared-empty groups are the only ones that can be deleted (the menu
        // only offers it there): removing the declaration of a group whose
        // members still carry the prefix would change nothing on screen.
        if (dialog.kind === 'folder-delete') return E(ConfirmDialog, {
          key: 'folder-delete',
          title: t('group.delete.title'),
          body: t('group.delete.body', { name: dialog.name }),
          onConfirm: () => { actions.removeFolder('workspace', dialog.scope, dialog.path); setDialog(null) },
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'sgroup-delete') return E(ConfirmDialog, {
          key: 'sgroup-delete',
          title: t('group.delete.title'),
          body: t('group.delete.body', { name: dialog.target.name }),
          onConfirm: () => { actions.removeFolder('session', dialog.target.workspaceId, dialog.target.path); setDialog(null) },
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'ws-delete') return E(ConfirmDialog, {
          key: 'ws-delete',
          title: t('ws.delete.title'),
          body: t('ws.delete.body', { name: dialog.workspace.title || dialog.workspace.leaf }),
          onConfirm: () => submitWorkspaceDelete(dialog.workspace),
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'sess-rename') return E(TextDialog, {
          key: 'sess-rename',
          title: t('menu.rename'),
          initial: dialog.session.title,
          onConfirm: (v) => submitSessionRename(dialog.session, v),
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'sess-archive-confirm') {
          // Official stop-and-archive confirmation (dsh 0.1.7
          // SessionArchiveConfirmDialog mirror): the Host refused the plain
          // archive because this session still runs; confirming asks the
          // Host to stop that work first. Copy rides the official dictionary.
          const summary = list && list.byId ? list.byId[dialog.sessionId] : undefined
          const displayTitle = summary ? rowTitleOf(dialog.sessionId, summary, prefsMap.graftTitlePrefix !== false) : ''
          return E(ConfirmDialog, {
            key: 'sess-archive-confirm',
            title: officialText('archive.confirm.title', undefined, t('menu.archive')),
            body: officialText('archive.confirm.desc', { title: displayTitle }, ''),
            confirmLabel: officialText('archive.confirm.action', undefined, undefined),
            onConfirm: () => {
              Promise.resolve().then(() => archiveSession(dialog.sessionId, { stopActivity: true }))
                .then(() => setDialog(null))
                .catch(fail)
            },
            onClose: () => setDialog(null),
            t,
          })
        }
        if (dialog.kind === 'sgroup-rename') return E(TextDialog, {
          key: 'sgroup-rename',
          title: t('menu.renameSgroup'),
          hint: t('ws.rename.hint'),
          initial: dialog.target.name,
          onConfirm: (v) => submitSessionGroupRename(dialog.target, v),
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'folder-rename') return E(TextDialog, {
          key: 'folder-rename',
          title: t('folder.rename.title'),
          hint: t('folder.rename.hint'),
          initial: dialog.path,
          onConfirm: (v) => submitFolderRename(dialog.path, v),
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'group-move') return E(GroupDialog, {
          key: 'group-move',
          title: t('group.move.title'),
          hint: t('ws.rename.hint'),
          initial: dialog.initial || '',
          // targets present = the picker shape (header button / drop slot);
          // absent = the row was locked by the context menu or a drop.
          targets: dialog.targets || null,
          groupPaths: dialog.groupPaths || [],
          onConfirm: (tv, gv) => submitGroupMove(dialog.targets ? targetOfValue(tv) : dialog.target, gv),
          onClose: () => setDialog(null),
          t,
        })
        // Project-group move (v0.36.0): the same GroupDialog surface, but the
        // confirm is a STORE write — no host call, the workspace title is
        // never rewritten (unlike the name-layer move above).
        if (dialog.kind === 'pgroup-move') return E(GroupDialog, {
          key: 'pgroup-move',
          title: t('pgroup.move.title'),
          hint: t('pgroup.move.hint'),
          initial: dialog.initial || '',
          targets: null,
          groupPaths: dialog.groupPaths || [],
          onConfirm: (tv, gv) => { actions.assignProjectGroup(dialog.workspaceId, gv); setDialog(null) },
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'pgroup-rename') return E(TextDialog, {
          key: 'pgroup-rename',
          title: t('pgroup.rename.title'),
          initial: dialog.path,
          onConfirm: (v) => {
            const clean = declaredPathOf(v)
            if (clean === '') { setErrorText(t('folder.error.empty')); return }
            if (clean !== dialog.path) actions.renameProjectGroup(dialog.path, clean)
            setDialog(null)
          },
          onClose: () => setDialog(null),
          t,
        })
        // Nest deeper (v0.36.1): declare an empty child bin UNDER this group;
        // workspaces are dragged in afterwards.
        if (dialog.kind === 'pgroup-new-child') return E(TextDialog, {
          key: 'pgroup-new-child',
          title: t('pgroup.newChild.title'),
          hint: t('pgroup.newChild.hint'),
          initial: '',
          onConfirm: (v) => {
            const clean = declaredPathOf(v)
            if (clean === '') { setErrorText(t('folder.error.empty')); return }
            actions.declareProjectGroup(dialog.path + '/' + clean)
            setDialog(null)
          },
          onClose: () => setDialog(null),
          t,
        })
        // Reparent (v0.36.1): file this group under ANOTHER (typed-in or
        // existing) parent — "新名字" creates the layer above; '' climbs to
        // the top level. The group's own name and its descendants ride the
        // re-key; moving into itself or its own subtree is refused.
        if (dialog.kind === 'pgroup-reparent') return E(GroupDialog, {
          key: 'pgroup-reparent',
          title: t('pgroup.reparent.title'),
          hint: t('pgroup.reparent.hint'),
          initial: dialog.initial || '',
          targets: null,
          groupPaths: dialog.groupPaths || [],
          onConfirm: (tv, gv) => {
            const parent = declaredPathOf(gv)
            if (parent === dialog.path || parent.indexOf(dialog.path + '/') === 0) { setErrorText(t('pgroup.reparent.self')); return }
            const name = dialog.path.slice(dialog.path.lastIndexOf('/') + 1)
            const next = parent === '' ? name : parent + '/' + name
            if (next !== dialog.path) actions.renameProjectGroup(dialog.path, next)
            setDialog(null)
          },
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'pgroup-delete') return E(ConfirmDialog, {
          key: 'pgroup-delete',
          title: t('pgroup.delete.title'),
          body: (dialog.count || 0) > 0 ? t('pgroup.delete.full', { name: dialog.name, n: dialog.count }) : t('pgroup.delete.empty', { name: dialog.name }),
          onConfirm: () => { actions.removeProjectGroup(dialog.path); setDialog(null) },
          onClose: () => setDialog(null),
          t,
        })
        if (dialog.kind === 'add-guide' || dialog.kind === 'add-flow') {
          // v0.28.0: a browse host gets the SHIPPED in-app dialog right here.
          // The occupant's component is read off the sidebar hole's ledger
          // (the hero read, v0.22.0) and rendered with this seat's owner
          // conversation: a confirmed directory is adopted exactly like a
          // native pick, dismissal just closes. The ledger hiding the entry
          // (or an 'add-guide' outright) keeps the pointer dialog as the
          // floor. All references below are callback-scoped: adoptDirectory
          // and fail are defined after this IIFE, so no render-time TDZ.
          const flowEntry = dialog.kind === 'add-flow'
            && typeof sidebarFlowEntry === 'function' ? sidebarFlowEntry() : null
          if (flowEntry && flowEntry.component) {
            let flowFace = null
            if (typeof flowEntry.inject === 'function') {
              try { flowFace = flowEntry.inject() } catch (error) { flowFace = null }
            }
            return E(flowEntry.component, {
              key: 'bw-sidebar-flow',
              open: true,
              busy: flowBusy,
              onPicked: (path) => { setDialog(null); if (path) adoptDirectory(String(path)) },
              onCancel: () => { setDialog(null) },
              onError: (message) => { setDialog(null); fail(String(message)) },
              ...(flowFace || EMPTY_FOLDERS),
            })
          }
          return E(ui.Modal, {
            key: 'add-guide',
            open: true,
            onClose: () => setDialog(null),
            closeLabel: t('close'),
            title: t('add.guide.title'),
            footer: E('div', { className: 'bw-modal-actions' },
              E(BTN, { variant: 'primary', onClick: () => setDialog(null) }, t('confirm')),
            ),
          },
            E('div', { className: 'bw-modal-body' },
              E('div', { className: 'bw-hint' }, t('add.guide')),
            ),
          )
        }
        if (dialog.kind === 'ws-preset') return E(WorkspacePresetDialog, {
          key: 'ws-preset',
          applyPreset: dialog.applyPreset,
          loadRoster: presetFace ? presetFace.list : null,
          current: dialog.current,
          // Success closes with the same notice pipeline as copy-session-id
          // (see copyNoticeText); refusal errors stay inline in the dialog.
          onApplied: () => setCopyNotice((prev) => ({ seq: (prev ? prev.seq : 0) + 1, ok: true, text: t('wsPreset.done') })),
          onClose: () => setDialog(null),
          t,
        })
        return null
      })()

      // The owner side of the flow conversation: adopt keeps the flow open
      // (busy) until the Host answers, then startSession — exactly what the
      // shipped browser does after the same pick. Groups never ride this
      // flow (v0.12.0+): rename or drag to group instead.
      // Adopt keeps the busy flag up until the Host answers, then startSession —
      // exactly what the shipped browser does after the same pick. Groups never
      // ride this flow (v0.12.0+): rename or drag to group instead.
      const adoptDirectory = (path) => {
        setFlowBusy(true)
        return Promise.resolve()
          .then(() => createWorkspace({ path: String(path) }))
          .then((workspace) => {
            if (workspace && workspace.workspaceId && typeof startSession === 'function') startSession(workspace.workspaceId)
          })
          .catch((reason) => { fail(messageOf(reason)) })
          .then(() => setFlowBusy(false))
      }

      // v0.16.0: the sidebar add affordance rides the OFFICIAL chooser only.
      // A `browse` host refuses that pick by design — the click used to
      // explain where the official in-app flow lives instead. v0.28.0: the
      // browse host now gets that flow RIGHT HERE: 'add-flow' opens the
      // dialog that reads the shipped occupant off the sidebar hole's ledger
      // (see the dialog rendering above; the renderSlot authorization stays
      // with the shipped entry, but the component is on the ledger).
      //
      // The shipped shortcut channel also reports this interaction
      // (setDirectoryBusy): a second Cmd/Ctrl+O while the chooser is open is
      // answered with the host's own "already adding" reason instead of
      // stacking a second picker.
      const startAddFlow = () => {
        if (typeof reportDirectoryBusy === 'function') reportDirectoryBusy(true)
        const settle = () => { if (typeof reportDirectoryBusy === 'function') reportDirectoryBusy(false) }
        Promise.resolve(pickerCapabilityNow())
          .then((kind) => {
            if (kind === 'browse') { setDialog({ kind: 'add-flow' }); return undefined }
            return Promise.resolve()
              .then(() => pickDirectory())
              .then((path) => (path ? adoptDirectory(String(path)) : undefined))
              .catch((reason) => {
                if (pickerRefusal(reason)) { setDialog({ kind: 'add-flow' }); return }
                fail(messageOf(reason))
              })
          })
          .catch((reason) => { fail(messageOf(reason)) })
          .then(settle, settle)
      }
      // The shortcut consumer runs from an effect declared above, after this
      // definition: the ref is the one stable handle it can call.
      startAddFlowRef.current = startAddFlow

      // v0.18.0 — "drag it OUT" must never land on nothing. The row level
      // already covers the workspace row and the root-level session rows; this
      // catches everything else (the empty space below the tree, the header
      // gap), so a drop outside every group always means the same thing:
      // leave the group. Row handlers stopPropagation, so this only fires
      // where no row claimed the drop.
      const sessionCouldLeaveGroup = dragMatches('session') && sessionSlash && drag.source && leafOf(drag.source.title) !== drag.source.title
      // The project-group reading of the same promise: a grouped workspace
      // dropped on bare root space leaves its group (back to Ungrouped).
      const workspaceCouldLeaveGroup = dragMatches('workspace') && drag.source && (drag.source.pg || '') !== ''
      // ...and a NESTED project group dropped on bare root space climbs to
      // the top level (a top-level group's parent is already '').
      const pgroupCouldRelocate = dragMatches('pgroup') && drag.source && pgParentPathOf(drag.source.path) !== ''
      const rootCouldAccept = sessionCouldLeaveGroup || workspaceCouldLeaveGroup || pgroupCouldRelocate
      const rootDropEvents = {
        onDragOver: (event) => {
          if (!rootCouldAccept) return
          event.preventDefault()
          try { event.dataTransfer.dropEffect = 'move' } catch { }
        },
        onDrop: (event) => {
          if (!rootCouldAccept) return
          event.preventDefault()
          if (workspaceCouldLeaveGroup) actions.assignProjectGroup(drag.source.workspaceId, '')
          else if (pgroupCouldRelocate) {
            const p = drag.source.path
            const name = p.slice(p.lastIndexOf('/') + 1)
            actions.renameProjectGroup(p, name)
            actions.reorderProjectGroup(name, '', 'after')
          }
          else commitSessionMoveOut(drag.source.workspaceId)
        },
      }

      /* ------------------ reveal & collapse-everything ------------------- */

      // Reveal (v0.36.2): expand EVERY ancestor of the CURRENT session — its
      // workspace row and the disk chain above it, the project-group bins and
      // name folders along its path, its session sub-groups, and the
      // Ungrouped blocks — then scroll the session row into view. A no-op
      // without a current session. Folders/groups default OPEN, so the writes
      // only matter where the user folded something earlier — exactly the
      // keys reveal must win over.
      const revealCurrent = () => {
        if (currentId === undefined || currentId === null || !actions) return
        const holder = (items || []).find((w) => (w.sessionIds || []).includes(currentId))
        if (!holder) return
        const chain = []
        let ancestor = diskParentMap.get(holder.workspaceId)
        while (ancestor !== undefined) { chain.unshift(ancestor); ancestor = diskParentMap.get(ancestor) }
        if (typeof actions.setSessionsExpanded === 'function') {
          actions.setSessionsExpanded(holder.workspaceId, true)
          for (const id of chain) actions.setSessionsExpanded(id, true)
        }
        const pg = pgGroupOf(holder.workspaceId)
        if (pg !== '' && typeof actions.setExpanded === 'function') {
          let key = ''
          for (const seg of pg.split('/')) { key = key === '' ? seg : key + '/' + seg; actions.setExpanded('pg//' + key, true) }
        }
        const folderPath = groupPrefixOf(String(holder.title || ''))
        if (folderPath !== '' && typeof actions.setExpanded === 'function') {
          // Name-folder idPath inside a disk level: <ancestorChain>//<namePath>
          // (the chain is '' at the top level — the idPath is the bare path).
          const idPrefix = chain.join('//')
          let key = ''
          for (const seg of folderPath.split('/')) { key = key === '' ? seg : key + '/' + seg; actions.setExpanded(idPrefix === '' ? key : idPrefix + '//' + key, true) }
        }
        const summary = list && list.byId ? list.byId[currentId] : undefined
        const sessPrefix = groupPrefixOf(rowTitleOf(currentId, summary, prefsMap.graftTitlePrefix !== false))
        if (sessPrefix !== '' && typeof actions.setSessionGroupExpanded === 'function') {
          let key = ''
          for (const seg of sessPrefix.split('/')) { key = key === '' ? seg : key + '/' + seg; actions.setSessionGroupExpanded(holder.workspaceId + '|' + key, true) }
        }
        if (pg === '' && typeof actions.setProjectRootOpen === 'function') actions.setProjectRootOpen(true)
        // The dispatches re-render synchronously after the handler; scroll on
        // a short timer once the freshly-expanded rows exist in the DOM.
        window.setTimeout(() => {
          const rootEl = treeRef.current
          if (!rootEl || typeof rootEl.querySelector !== 'function') return
          const target = rootEl.querySelector('[data-row-key="' + String(currentId).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"]')
          if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'center' })
        }, 120)
      }

      // Collapse-everything (v0.36.2): fold the WHOLE tree in one dispatch —
      // every workspace session list, every name folder / project-group bin,
      // every session sub-group, and both Ungrouped blocks. The walk runs on
      // the rendered tree so compressed chains and disk-sub levels collapse
      // exactly as they appear.
      const collapseEntireTree = () => {
        if (!actions || typeof actions.collapseAllTree !== 'function') return
        const expanded = {}
        const sessionsExpanded = {}
        const sessionGroups = {}
        const collectGroups = (node, workspaceId) => {
          for (const g of node.groups || []) {
            sessionGroups[workspaceId + '|' + g.path] = false
            collectGroups(g, workspaceId)
          }
        }
        const foldWorkspace = (w) => {
          sessionsExpanded[w.workspaceId] = false
          collectGroups(buildSessionTree(sessionsOf(w), sessionSlash, sessFolders, w.workspaceId), w.workspaceId)
          collectLevel(w.sub)
        }
        const collectLevel = (level) => {
          if (!level) return
          for (const f of level.folders || []) {
            if (f.kind === 'ws') { foldWorkspace(f.workspace); continue }
            expanded[f.idPath || f.path] = false
            collectLevel(f)
          }
          for (const w of level.workspaces || []) foldWorkspace(w)
        }
        collectLevel(tree)
        actions.collapseAllTree({ expanded, sessionsExpanded, sessionGroups, ungroupedOpen: false, projectRootOpen: false })
        // v0.39.2: collapse-all also drops every "more" lift — the next expand
        // of any container starts at the quota again.
        setLimitLifted({})
      }

      // Copy-session-id notice copy: the official 'workspace' dictionary is
      // the source of truth, this plugin's aligned fallback covers older hosts.
      // Copy-session-id notice copy: the official 'workspace' dictionary is
      // the source of truth, this plugin's aligned fallback covers older
      // hosts. An explicit `text` override (v0.32.0 workspace-preset done
      // notice) reuses the same toast pipeline with its own copy.
      const copyNoticeText = copyNotice
        ? (typeof copyNotice.text === 'string' ? copyNotice.text
          : officialText(copyNotice.ok ? 'toast.sessionIdCopied' : 'toast.sessionIdCopyFailed',
              undefined, t(copyNotice.ok ? 'toast.sessionIdCopied' : 'toast.sessionIdCopyFailed')))
        : ''

      return E('div', { className: cls('bw-root', (sessionCouldLeaveGroup || workspaceCouldLeaveGroup || pgroupCouldRelocate) && 'bw-root-drop-out'), ...rootDropEvents },
        StyleNode(),
        // The shipped fork notice rides the shipped browser's overlay, which is
        // shadowed with it: the shortcut's async failure would otherwise be
        // silent. Copy follows the shipped dictionary, the lifetime follows the
        // shipped channel (the effect above dismisses it). Retired upstream in
        // dsh 0.2.1-alpha.5 (frame-level toast now); kept for rc.2-era hosts.
        (forkError && typeof forkError === 'object')
          ? E('div', { className: 'bw-toast', role: 'status' },
              E('span', { className: 'bw-toast-text' }, forkError.reason === 'unavailable'
                ? shippedText('shortcut.noCompletedTurn', t('shortcut.noCompletedTurn'))
                : shippedText('shortcut.forkFailed', t('shortcut.forkFailed'))),
              E('button', {
                type: 'button',
                className: 'bw-toast-close',
                'aria-label': t('close'),
                title: t('close'),
                onClick: () => { if (typeof dismissForkError === 'function') dismissForkError() },
              }, icon('IconCloseOutline16', 12)),
            )
          : null,
        // Copy-session-id notice (the dsh 0.2.1-alpha.5 menu mirror): the
        // official primitives Toast when this host ships it (body portal,
        // official look), otherwise the same chip the fork notice uses.
        (copyNotice && officialToast)
          ? E(officialToast, {
              key: 'bw-copy-' + copyNotice.seq,
              text: copyNoticeText,
              tone: copyNotice.ok ? 'success' : undefined,
              onDone: () => setCopyNotice(null),
            })
          : (copyNotice && !officialToast)
            ? E('div', { className: 'bw-toast', role: 'status' },
                E('span', { className: 'bw-toast-text' }, copyNoticeText),
                E('button', {
                  type: 'button',
                  className: 'bw-toast-close',
                  'aria-label': t('close'),
                  title: t('close'),
                  onClick: () => setCopyNotice(null),
                }, icon('IconCloseOutline16', 12)),
              )
            : null,
        E('div', { className: 'bw-header' },
          E('div', { className: 'bw-header-title' }, t('title')),
          // v0.36.2: two tree-wide affordances where the retired new-group
          // button used to sit — REVEAL expands every ancestor of the current
          // session and scrolls it into view; COLLAPSE-ALL folds the entire
          // tree (groups + session lists) in one dispatch.
          // v0.38.2: while the search input is open the two tree-wide
          // affordances step aside (they cost header width the input wants);
          // closing the input brings them straight back.
          ...((searchOpen || query !== '') ? [] : [
            E('button', {
              type: 'button',
              className: 'bw-icon-btn',
              'aria-label': t('action.reveal'),
              title: t('action.reveal'),
              onClick: revealCurrent,
              disabled: currentId === undefined || currentId === null,
            }, icon('IconGoalOutline16', 16)),
            E('button', {
              type: 'button',
              className: 'bw-icon-btn',
              'aria-label': t('action.collapseAll'),
              title: t('action.collapseAll'),
              onClick: collapseEntireTree,
              disabled: (items || []).length === 0,
            }, E('span', { className: 'bw-collapse-glyph', 'aria-hidden': 'true' },
              icon('IconChevronDownOutline14', 14),
              icon('IconChevronUpOutline14', 14),
            )),
          ]),
          (searchOpen || query !== '') ? E('input', {
            ref: searchInputRef,
            className: 'bw-input',
            style: { width: 130, flex: 'none' },
            value: query,
            autoFocus: true,
            placeholder: t('search.placeholder'),
            onChange: (e) => setQuery(e.target.value),
            onKeyDown: (e) => { if (e.key === 'Escape') { setQuery(''); setSearchOpen(false) } },
            onBlur: () => { if (query === '') setSearchOpen(false) },
          }) : null,
          E(ViewOptionsMenu, {
            groupBy,
            orderBy,
            sessionSlash,
            archivedFilter,
            workspaceGroupMode,
            onPick: (kind, value) => { if (kind === 'groupBy') actions.setGroupBy(value); else actions.setOrderBy(value) },
            onFilterPick: (value) => { if (actions && typeof actions.setArchivedFilter === 'function') actions.setArchivedFilter(value) },
            onWsGroupPick: (value) => { if (actions && typeof actions.setWorkspaceGroupMode === 'function') actions.setWorkspaceGroupMode(value) },
            ot: officialT,
            onToggle: (key, value) => { if (key === 'sessionTitleSlash') actions.setSessionTitleSlash(value) },
            t,
          }),
          E('button', {
            type: 'button',
            className: 'bw-icon-btn',
            'aria-label': shortcutLabel(t('search.placeholder'), 'session.search'),
            'aria-keyshortcuts': shortcutAria('session.search'),
            title: shortcutLabel(t('search.placeholder'), 'session.search'),
            onClick: () => setSearchOpen(v => !v),
          }, icon('IconSearchOutline16')),
          flowAvailable ? E('button', {
            type: 'button',
            className: 'bw-icon-btn',
            'aria-label': shortcutLabel(t('add'), 'workspace.add'),
            'aria-keyshortcuts': shortcutAria('workspace.add'),
            title: shortcutLabel(t('add'), 'workspace.add'),
            onClick: startAddFlow,
            disabled: flowBusy,
          }, icon('IconProjectAddOutline16')) : null,
        ),
        E(AnimatedRows, {
          className: 'bw-tree',
          label: t('title'),
          rowKeys: bodyRowKeys,
          // Drag reorders rows itself; animating under it fights the gesture.
          ready: drag === null,
          // View-replacing switches (search, filter, density, count) settle
          // instead of gliding — official resetKey semantics.
          resetKey: JSON.stringify([density, showCount, searching, archivedOnly, normalizedQuery]),
          innerRef: treeRef,
          attrs: { 'data-bw-density': density, ...(showCount ? { 'data-bw-count': '' } : {}) },
        }, bodyRows),
        dialogElement,
        (ctx !== null && typeof ui.Menu === 'function') ? E(ui.Menu, {
          // Right-click opens the SAME menu surface the official ⋯ button
          // renders (primitives Menu, portal, dense). dsh 0.2.2-rc.5 RETIRED
          // the `getAnchorRect` callback — the primitive now positions from
          // `anchorPoint` (a viewport coordinate, exactly what a right-click
          // has) with `contextual` for right-click semantics. Both spellings
          // ride along so pre-0.2.2 hosts keep working unchanged; the new
          // host ignores the unknown prop and the old one ignores this one.
          open: true,
          onClose: () => setCtx(null),
          items: menuEntries(),
          onSelect: handleCtxPick,
          align: 'start',
          dense: true,
          portal: true,
          anchor: null,
          anchorPoint: { x: ctx.x, y: ctx.y },
          contextual: true,
          autoFocus: true,
          getAnchorRect: () => new DOMRect(ctx.x, ctx.y, 0, 0),
        }) : (ctx !== null ? E('div', {
          className: 'bw-ctx-overlay',
          onMouseDown: () => setCtx(null),
          onContextMenu: (e) => e.preventDefault(),
        },
          E('div', {
            className: 'bw-ctx-menu',
            style: { left: Math.min(ctx.x, window.innerWidth - 190), top: Math.min(ctx.y, window.innerHeight - 240) },
            onMouseDown: (e) => e.stopPropagation(),
            onContextMenu: (e) => e.preventDefault(),
          },
            menuEntries().map((item, index) => item.type === 'separator'
              ? E('div', { key: 'sep-' + index, className: 'bw-ctx-sep' })
              : E('button', {
                key: item.id,
                type: 'button',
                className: cls('bw-ctx-item', item.danger && 'bw-ctx-danger'),
                onClick: () => handleCtxPick(item.id),
              }, item.label),
            ),
          ),
        ) : null),
        E(CustomizeDialog, {
          open: customize !== null,
          kind: customize ? customize.kind : undefined,
          // Row identity, not the rebuilt initial object, is what re-seeds the
          // draft (see the dialog's seed effect).
          seedKey: customize ? customize.entryKey : undefined,
          defaults: defaultAppearance,
          initial: customize
            ? {
                ...appearanceOf(customize.entryKey),
                icon: (styleEntry(customize.entryKey) || {}).icon || 'solid',
                // v0.37.5: mergeAppearance drops the per-row pulse pick (it is
                // not an appearance field), so the dialog seeds it from the
                // raw entry here.
                pulse: (styleEntry(customize.entryKey) || {}).pulse || '',
                // v0.39.0: the per-row sort pick (not an appearance field).
                sort: (styleEntry(customize.entryKey) || {}).sort || '',
              }
            : undefined,
          onChange: (style) => { if (customize) shared.setStyling(customize.entryKey, style) },
          onReset: () => { if (customize) shared.setStyling(customize.entryKey, null) },
          onClose: () => setCustomize(null),
          t,
        }),
        E(ui.Modal, {
          open: errorText !== null,
          onClose: () => setErrorText(null),
          closeLabel: t('close'),
          title: t('error.title'),
          footer: E('div', { className: 'bw-modal-actions' }, E(BTN, { variant: 'primary', onClick: () => setErrorText(null) }, t('close'))),
        }, E('div', { className: 'bw-modal-body' }, E('div', { className: 'bw-error-text', role: 'alert' }, errorText || '')), StyleNode()),
      )
    }

    /* ============================ plugin ============================== */

    // Live title-cache store instance, set once per apply() and read directly
    // by BetterBrowser. NOT a registration store seat: remembered titles only
    // matter before the wire catches up, and every write happens when the
    // wire already carries the same truth, so selector-hook re-renders would
    // be pure noise. One instance per activation (never per mount) keeps the
    // persist key single-writer — dsh-client-store warns same-key instances
    // cross-pollinate one localStorage entry.
    let titleCacheRef = null

    const flowSource = (slots, hole) => ({
      getSnapshot: () => {
        try { return slots.entries(hole).length > 0 } catch { return false }
      },
      subscribe: (listener) => {
        try { return slots.subscribe(hole, listener) } catch { return () => {} }
      },
    })

    function apply(ctx) {
      const slots = ctx.get('slots')
      if (slots === undefined || typeof slots.register !== 'function') {
        console.error('[dsh-better-workspace] slots service unavailable; plugin idle')
        return
      }
      const sessions = ctx.get('sessions')
      const workspaces = ctx.get('workspaces')
      const uiWorkspace = ctx.get('uiWorkspace')
      if (!sessions || !workspaces || !uiWorkspace) {
        console.error('[dsh-better-workspace] required services missing', {
          sessions: !!sessions, workspaces: !!workspaces, uiWorkspace: !!uiWorkspace,
        })
        return
      }
      // The capability probe talks to the composed backend through this
      // service (list is served by browse alone), so the state module needs
      // the handle before any flow can open.
      pickerState.api = uiWorkspace

      // The OFFICIAL browser's own dictionary (NS 'workspace'), bound so the
      // context menu COPY follows upstream wording automatically — the menu
      // mirrors the official row menus item-for-item (Rows.tsx), and this
      // way upstream rewording lands here without a plugin release. Falls
      // back to this plugin's aligned dictionary when bind fails.
      let officialT = null
      try { officialT = ctx.locale.bind('workspace') } catch { officialT = null }

      // v0.32.2: the agent-preset face — {list, select} over the same remote
      // channels the official hero preset chip uses. Root cause of the hidden
      // menu row, straight from the dsh 0.2.1 source (cordis 4.0.5): 'remote'
      // is a fiber service provided by the api-gateway bundle, and
      // 'remote.agentPresets' is a NAMESPACE service installed by api-remotes
      // ($mount) on its own child fiber. `ctx.remote` resolves through the
      // property chain only along the reading fiber's ancestry — v0.32.1
      // probed it from a fiber outside that subtree, the chain threw, and the
      // row hid; v0.32.0's strict ctx.get ran before the gateway went ACTIVE
      // and read undefined. The fix keeps NO hard inject (the settingsScope
      // lesson: a service the host lacks would pend this bundle forever):
      // probe synchronously for the common case, then WAIT with a soft
      // ctx.inject child fiber that fires once the two services go ACTIVE —
      // or pends harmlessly forever on hosts without them. The face reaches
      // the sidebar as a stable GETTER prop (see browserInjected) because the
      // slot renderer caches the inject result per entry and would otherwise
      // bake in a null until the entry re-registers.
      let presetFace = null
      const presetFaceReady = (candidate) => candidate
        && typeof candidate.list === 'function' && typeof candidate.select === 'function'
      const buildPresetFace = (agentPresets) => ({
        // readRoster mirror: a gateway hiccup
        // ('gateway/invocation-unavailable') maps to an EMPTY roster,
        // exactly like the official selector does; every other failure
        // surfaces with its message.
        list: async () => {
          try {
            const result = await agentPresets.list()
            if (result && result.ok) return { ok: true, presets: (result.value && result.value.presets) || [] }
            const code = result && result.error ? result.error.code : undefined
            if (code === 'gateway/invocation-unavailable') return { ok: true, presets: [] }
            return { ok: false, error: result && result.error ? result.error.message : 'preset roster read failed' }
          } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : String(error) }
          }
        },
        // seat-store apply() mirror: a refusal carries the host's reason
        // (error.details.reason when present); the outer call can throw,
        // so a throw folds into the same {ok:false} shape.
        select: async (sessionId, presetId) => {
          try {
            const result = await agentPresets.select(sessionId, presetId)
            if (result && result.ok) return { ok: true }
            const details = result && result.error ? result.error.details : undefined
            const reason = details && typeof details.reason === 'string'
              ? details.reason
              : (result && result.error ? result.error.message : 'preset select failed')
            return { ok: false, refusal: reason }
          } catch (error) {
            return { ok: false, refusal: error instanceof Error ? error.message : String(error) }
          }
        },
      })
      try {
        let agentPresets = null
        try {
          const remote = ctx.remote
          agentPresets = remote && remote.agentPresets
        } catch { /* the property chain needs the service on this fiber's path */ }
        if (!presetFaceReady(agentPresets)) {
          try {
            const remote = ctx.get('remote')
            agentPresets = remote && remote.agentPresets
          } catch { /* strict get yields nothing while the provider pends */ }
        }
        if (presetFaceReady(agentPresets)) presetFace = buildPresetFace(agentPresets)
      } catch (presetFaceError) {
        console.warn('[dsh-better-workspace] agent-preset face unavailable', presetFaceError)
        presetFace = null
      }
      if (!presetFace && ctx && typeof ctx.inject === 'function') {
        // Late arrival: a soft child fiber that fires when the 'remote' +
        // 'remote.agentPresets' services go ACTIVE (the official
        // ui-agent-preset declares exactly these two). On hosts that never
        // mount them the fiber just pends — no effect, no error. The
        // namespace reads by its strict service name off the child fiber,
        // where the inject mechanism has cached it.
        try {
          ctx.inject(['remote', 'remote.agentPresets'], (fctx) => {
            try {
              const agentPresets = fctx && fctx['remote.agentPresets']
              if (presetFaceReady(agentPresets)) {
                presetFace = buildPresetFace(agentPresets)
                console.info('[dsh-better-workspace] agent-preset face ready (late arrival)')
              }
            } catch (lateError) {
              console.warn('[dsh-better-workspace] agent-preset late face failed', lateError)
            }
          })
        } catch (injectError) {
          console.warn('[dsh-better-workspace] agent-preset soft inject failed', injectError)
        }
      }

      // v0.37.4: "Show in Explorer" for a workspace row. The OFFICIAL channel
      // was the session Remote namespace's openWorkspacePath — the host
      // verifies the path through the composed filesystem and hands it to the
      // native adapter; `action: 'reveal'` means file-manager navigation
      // (omitting it would open the file-type association instead).
      //
      // v0.38.7 — DSH 0.3.0-rc.2 RETIRED that method: `openWorkspacePath` has
      // 0 hits in the shipped asar. The native handoff moved to the
      // `desktopFiles` Remote namespace (host class DesktopFiles in
      // @deepseek-ai/dsh-api-workspace-files): `open({ path, action: 'reveal' })`
      // → RemoteResult<{ opened: true }>; the official ui-open-in-app plugin
      // calls exactly this channel. Both contracts are carried side by side
      // (the v0.38.3 Menu lesson): desktopFiles first, the retired
      // openWorkspacePath as the legacy arm for pre-0.3 hosts.
      //
      // Same late-arrival discipline as the preset face above: probe the
      // property chain, fall back to the strict get, then WAIT on a soft
      // inject so a host that mounts the namespace later still grows the menu
      // entry — and a host without it simply never shows the entry.
      let revealFace = null
      const revealTargetOf = (remote) => {
        const desktopFiles = remote && remote.desktopFiles
        if (desktopFiles && typeof desktopFiles.open === 'function') return { kind: 'desktopFiles', ns: desktopFiles }
        const session = remote && remote.session
        if (session && typeof session.openWorkspacePath === 'function') return { kind: 'session', ns: session }
        return null
      }
      const buildRevealFace = (target) => ({
        // Resolves { ok: true } or { ok: false, error } — the caller only
        // logs a failure; a missing native adapter is not a user-facing
        // emergency (the host refuses with its own code).
        reveal: async (path) => {
          const targetPath = String(path || '')
          if (targetPath === '') return { ok: false, error: 'no path' }
          try {
            const result = target.kind === 'desktopFiles'
              ? await target.ns.open({ path: targetPath, action: 'reveal' })
              : await target.ns.openWorkspacePath({ path: targetPath, action: 'reveal' })
            if (result && result.ok === false) {
              const message = result.error && result.error.message
                ? result.error.message
                : String(result.error && result.error.code || 'reveal refused')
              return { ok: false, error: message }
            }
            return { ok: true }
          } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : String(error) }
          }
        },
      })
      try {
        let target = null
        try { target = revealTargetOf(ctx.remote) } catch { /* property chain */ }
        if (!target) {
          try { target = revealTargetOf(ctx.get('remote')) } catch { /* provider pends */ }
        }
        if (target) revealFace = buildRevealFace(target)
      } catch (revealProbeError) {
        console.warn('[dsh-better-workspace] reveal face unavailable', revealProbeError)
      }
      if (!revealFace && ctx && typeof ctx.inject === 'function') {
        // 0.3.0+: the desktopFiles namespace service.
        try {
          ctx.inject(['remote', 'remote.desktopFiles'], (fctx) => {
            try {
              const ns = fctx && fctx['remote.desktopFiles']
              if (ns && typeof ns.open === 'function') revealFace = buildRevealFace({ kind: 'desktopFiles', ns })
            } catch (lateRevealError) {
              console.warn('[dsh-better-workspace] reveal late face failed', lateRevealError)
            }
          })
        } catch (revealInjectError) {
          console.warn('[dsh-better-workspace] reveal soft inject failed', revealInjectError)
        }
        // pre-0.3: the retired session namespace (pends harmlessly on 0.3+).
        try {
          ctx.inject(['remote', 'remote.session'], (fctx) => {
            try {
              const ns = fctx && fctx['remote.session']
              if (ns && typeof ns.openWorkspacePath === 'function') revealFace = buildRevealFace({ kind: 'session', ns })
            } catch (lateRevealError) {
              console.warn('[dsh-better-workspace] reveal late face failed', lateRevealError)
            }
          })
        } catch (revealInjectError) {
          console.warn('[dsh-better-workspace] reveal soft inject failed', revealInjectError)
        }
      }

      if (ctx.locale && typeof ctx.locale.register === 'function') {
        ctx.effect(() => {
          try {
            return ctx.locale.register(NS, Object.assign({ zh, en }, LOCALES))
          } catch (localeError) {
            console.warn('[dsh-better-workspace] dictionary registration failed', localeError)
            return () => {}
          }
        }, 'better-workspace: dictionaries')
      }

      const searchSessions = async (query, signal) => {
        const result = await sessions.search(query, signal)
        if (!result || !result.ok) throw new Error(result && result.error ? result.error.message : 'session search failed')
        return result.value
      }
      // dsh 0.1.6-alpha.2 retention contract: rename borrows through
      // sessions.using with an explicit source — the old plain binding(id)
      // only ever saw already-retained sessions, so renaming a closed row
      // reported "unknown session". Fork and open go through the uiWorkspace
      // navigation service: ISessions no longer carries open() at all
      // (navigation belongs to the view owner, replaceMain).
      //
      // Host-era compat (0.1.5-rc.x hosts ship ISessions.binding only — the
      // 0.1.6-alpha.2 contract replaced it with using): calling sessions.using
      // there died with "sessions.using is not a function", which took down
      // every rename path (row dialog, session-group batch, group move). Prefer
      // the new contract, fall back to the old one, and only then fail loud.
      const renameSession = async (sessionId, title) => {
        if (typeof sessions.using === 'function') {
          const result = await sessions.using(
            sessionId,
            { source: 'workspaceOperation' },
            (reference) => reference.binding.session.rename(title),
          )
          if (!result || !result.ok) throw new Error(result && result.error ? result.error.message : 'session rename failed')
          return
        }
        const binding = typeof sessions.binding === 'function' ? sessions.binding(sessionId) : undefined
        const face = binding ? binding.session : undefined
        if (!face || typeof face.rename !== 'function') throw new Error('session rename is unavailable on this host')
        const result = await face.rename(title)
        if (!result || !result.ok) throw new Error(result && result.error ? result.error.message : 'session rename failed')
      }
      const forkSession = (sessionId) => {
        uiWorkspace.forkSession(sessionId)
          .catch(() => { /* keep current selection */ })
      }

      const browserInjected = () => ({
        // Official 'workspace' dictionary translate (menu copy follows upstream);
        // null when the bind failed — the menu then uses the aligned bw copy.
        officialT,
        // v0.32.2: the agent-preset face rides a stable GETTER, not a value.
        // The slot renderer caches the inject result per StoredEntry
        // (ui-renderer scoped-slots rootInjectCache), so a value prop would
        // bake in whatever presetFace was at first render — null whenever the
        // remote services arrived after this face was cached, permanently
        // hiding the workspace-preset menu row. The getter reads the apply
        // closure live, so every render and every menu build re-asks; hosts
        // without the service keep returning null, which simply hides the row.
        presetFaceOf: () => presetFace,
        // v0.37.4: the "Show in Explorer" face (official session Remote
        // namespace). Same stable-getter discipline as presetFaceOf — the
        // renderer caches inject results, so a value would freeze the null
        // from the first render and permanently hide the menu entry.
        revealFaceOf: () => revealFace,
        // Issue #13: the PRIVATE store face — a stable getter like presetFaceOf
        // (the slot renderer caches inject results; keep the same discipline
        // even though this face never changes).
        localStore: () => ({ useStore: useViewStore, actions: viewInstance.actions }),
        // The shipped sidebar's OWN face (dsh 0.1.7-rc.2): the shortcut request
        // channel and the catalog of effective keybindings. Both belong to the
        // entry this seat shadows, so they are read off the ledger and consumed
        // here (see shippedBrowserFaceOf) — otherwise Cmd/Ctrl+K and Cmd/Ctrl+O
        // would be consumed by the shipped command with no consumer left.
        shippedBrowserFace: () => shippedBrowserFaceOf(slots, BetterBrowser),
        // The shipped schedule mark's seat occupant (dsh 0.1.7-rc.2), rendered
        // inside our own row (see scheduleSeatOf); its copy is bound to the
        // occupant's OWN dictionary namespace, like the slot renderer would.
        scheduleSeatReader: () => {
          if (typeof React.useSyncExternalStore !== 'function') return null
          const seat = scheduleSeatOf(slots)
          if (!seat) return null
          let seatT = null
          if (seat.locale && ctx.locale && typeof ctx.locale.bind === 'function') {
            try { seatT = ctx.locale.bind(seat.locale) } catch (error) { seatT = null }
          }
          return { component: seat.component, face: seat.face, t: seatT }
        },
        // The shipped session-row seat occupants, read off the ledger in a
        // LIST (same shape as scheduleSeatReader): one reader serves every
        // seat name (menu.item / row.action / session.row.hover).
        seatEntriesReader: (name) => {
          try {
            const entries = slots.entries(name)
            if (!Array.isArray(entries)) return []
            return entries.map((entry) => {
              if (!entry || !entry.component || typeof entry.inject !== 'function') return null
              let seatT = null
              if (entry.locale && ctx.locale && typeof ctx.locale.bind === 'function') {
                try { seatT = ctx.locale.bind(entry.locale) } catch (error) { seatT = null }
              }
              return { component: entry.component, face: entry.inject(), t: seatT }
            }).filter(Boolean)
          } catch (error) {
            return []
          }
        },
        startSession: (workspaceId) => { uiWorkspace.startSession(workspaceId) },
        open: (sessionId) => { uiWorkspace.openSession(sessionId) },
        searchSessions,
        searchResultLimit: sessions.searchResultLimit !== undefined ? sessions.searchResultLimit : 20,
        renameSession,
        forkSession,
        renameWorkspace: (workspaceId, title) => workspaces.rename(workspaceId, title),
        deleteWorkspace: (workspaceId) => workspaces.delete(workspaceId),
        insertWorkspaceBefore: typeof workspaces.insertBefore === 'function'
          ? (workspaceId, beforeWorkspaceId) => workspaces.insertBefore(workspaceId, beforeWorkspaceId)
          : undefined,
        // Official contract exposes session reorder through the WORKSPACES
        // service (see dsh ui-workspace client index.ts); feature-probed so
        // older hosts degrade to "group-move only" instead of a TypeError.
        insertSessionBefore: typeof workspaces.insertSessionBefore === 'function'
          ? (workspaceId, sessionId, beforeSessionId) => workspaces.insertSessionBefore(workspaceId, sessionId, beforeSessionId)
          : undefined,
        // options rides through for the 0.1.7 stop-and-archive hop; older
        // services simply never receive a second argument.
        archiveSession: (sessionId, options) => uiWorkspace.archiveSession(sessionId, options),
        pinSession: typeof uiWorkspace.pinSession === 'function' ? (sessionId) => uiWorkspace.pinSession(sessionId) : undefined,
        unpinSession: typeof uiWorkspace.unpinSession === 'function' ? (sessionId) => uiWorkspace.unpinSession(sessionId) : undefined,
        unarchiveSession: typeof uiWorkspace.unarchiveSession === 'function' ? (sessionId) => uiWorkspace.unarchiveSession(sessionId) : undefined,
        createWorkspace: (input) => workspaces.create(input),
        pickDirectory: () => uiWorkspace.pickDirectory(),
        // Browse-side primitives: the in-app dialog needs them whenever the
        // Host composes the browse backend instead of the OS chooser.
        listDirectory: (path, signal) => uiWorkspace.listDirectory(path, signal),
        createDirectory: (path, name) => uiWorkspace.createDirectory(path, name),
        // v0.28.0: the shipped occupant's ledger entry for the SIDEBAR flow
        // hole (same read as the hero one, v0.22.0). The browse surface
        // registers into both holes, so its in-app dialog renders from the
        // sidebar too; a native entry read this way is renderless and would
        // only re-run the OS chooser the native branch already drives
        // directly, so the browse probe keeps choosing the path.
        sidebarFlowEntry: () => {
          try {
            const list = slots.entries('sidebar.workspaces.directoryFlow')
            const entry = Array.isArray(list) && list.length > 0 ? list[0] : null
            return entry && entry.component ? entry : null
          } catch (error) {
            return null
          }
        },
        hooks: {
          directoryFlow: flowSource(slots, 'sidebar.workspaces.directoryFlow'),
        },
      })


      // Registration helper: a thrown register (semantics drift, vanishing
      // hole declaration mid-transition) degrades this one seat, never the
      // plugin fiber — the whole web boot is all-or-nothing.
      const guarded = (slotKey, options, component) => () => {
        try {
          return slots.register(options, (props) => E(QuietBoundary, null, E(component, props)))
        } catch (registerError) {
          console.warn('[dsh-better-workspace] register skipped for ' + slotKey, registerError)
          return undefined
        }
      }

      // The SIDEBAR hole's directory flow is NOT occupied by this plugin
      // (v0.16.0): a child-hole declaration is exclusive — the shipped
      // browser entry keeps owning 'sidebar.workspaces.directoryFlow' even
      // after losing the render race, and re-declaring throws — so the add
      // flow probes the backend itself: the OS chooser through the same
      // official host service on native Hosts, and since v0.28.0 the SHIPPED
      // in-app dialog on browse Hosts, read off the hole's ledger and
      // rendered with this seat's owner conversation (the hero read,
      // v0.22.0). The HERO hole is likewise never declared here; the
      // empty-state picker reads its occupant the same way.

      // One shared store handle: the browser and the settings page must see the
      // same persisted state (expansion, folder list, prefs, styling).
      const viewStore = createViewStore()
      // Issue #13 hardening: our OWN store instance. The renderer synthesizes
      // props.useStore/actions from the seat's store handle — and a third-party
      // occupant wrapper (im-connect, issue #13) that shadows the workspace seat
      // replaces those props with ITS channel store, silently severing every
      // local read and write. The bundle therefore keeps one PRIVATE instance,
      // handed to the components through the inject face: local state no longer
      // depends on what the renderer (or anything shadowing it) put into props.
      // Same persist key, so on a healthy host both instances hydrate the same
      // snapshot; the renderer-side instance simply never writes again (no
      // consumer dispatches it) and ours becomes the only live one.
      const viewInstance = viewStore.create()
      const useViewStore = typeof React.useSyncExternalStore === 'function'
        ? (selector) => React.useSyncExternalStore(
          viewInstance.subscribe,
          () => { try { return selector(viewInstance.getSnapshot()) } catch (error) { return undefined } })
        : null

      // Cold-restart title fallback (see the title-cache block). Hydration
      // reads localStorage synchronously here, before the first render, so a
      // restart's first tree already shows every remembered title.
      loadTitleCache()
      titleCacheRef = {
        getSnapshot: () => titleCache,
        rememberAllTitles,
        // Manual renames clear a grafted display (see renameByUser).
        forgetDisplay: (id) => {
          const entry = titleCache.byId[id]
          if (entry && entry.display !== undefined) { delete entry.display; scheduleTitleSave(); return true }
          return false
        },
      }

      // Cross-device settings scope (manual sync, see the host-settings-sync
      // block). Binding is best-effort: a missing/failed bind leaves the
      // plugin fully browser-local — the pre-0.9.5 behavior.
      prefsScopeRef = null
      prefsScopeVia = null
      try {
        // dsh >= 0.1.7 removed the settings service, and READING the service
        // property on a host that never injected it throws on the cordis
        // Context proxy ("cannot get property \"settingsScope\" without
        // inject") — the pre-0.1.7 probe wrote a stack trace into the console
        // on EVERY boot, noise that hides real failures and made this seat look
        // broken during the rc.1 audit. ctx.get is the era-safe read: it
        // answers with the service when it exists (both eras) and simply
        // reports absence when it does not, so the property is never touched.
        const scopeHost = ctx && typeof ctx.get === 'function' ? ctx.get('settingsScope') : null
        if (scopeHost && typeof scopeHost.bind === 'function') {
          prefsScopeRef = scopeHost.bind({ namespace: 'better-workspace' })
          prefsScopeVia = 'settingsScope'
        }
      } catch (error) {
        console.warn('[dsh-better-workspace] settings scope bind failed; sync stays local', error)
        prefsScopeRef = null
      }
      // dsh >= 0.1.7: the settings service is gone; one ConfigForm per live
      // profile entry replaces it (same getSnapshot/set/subscribe contract).
      // Values then persist in THIS profile's patch — there is no shared home
      // any more, so the manual cross-device sync section stays hidden.
      try {
        if (ctx.inject) {
          ctx.inject(['configForms'], (fctx) => {
            try {
              if (prefsScopeVia === 'settingsScope') return
              const forms = fctx && fctx.configForms
              if (forms && typeof forms.get === 'function') {
                prefsScopeRef = forms.get('better-workspace')
                prefsScopeVia = 'configForms'
                // v0.37.1: watch the host-published explorerOpen token (the
                // Explorer "Open as workspace" adoption signal). Live fields
                // may arrive as Volatile refs, so unwrap before comparing.
                const form = prefsScopeRef
                if (form && typeof form.subscribe === 'function' && typeof form.getSnapshot === 'function') {
                  const watchExplorerOpen = () => {
                    try {
                      const snap = form.getSnapshot()
                      const value = snap && snap.value
                      const box = value && value.explorerOpen
                      const token = box && (typeof box.get === 'function' ? box.get() : box)
                      if (token && typeof token === 'object' && token.token
                        && token.token !== explorerOpenSignal.handled) {
                        explorerOpenSignal.handled = token.token
                        explorerOpenSignal.pending = {
                          sessionId: token.sessionId,
                          workspaceId: token.workspaceId,
                          at: Date.now(),
                        }
                      }
                    } catch (error) {
                      console.warn('[dsh-better-workspace] explorerOpen watch failed', error)
                    }
                  }
                  watchExplorerOpen()
                  form.subscribe(watchExplorerOpen)
                }
              }
            } catch (error) {
              console.warn('[dsh-better-workspace] configForms acquisition failed', error)
            }
          })
        }
      } catch (error) {
        console.warn('[dsh-better-workspace] configForms wiring failed', error)
      }

      // dsh 0.1.6-alpha.2+ hosts third-party configuration on the Plugins
      // panel's bundle page: plugins.bundle.config, keyed by PACKAGE name and
      // rendered with view: 'page'. This is the only settings seat now — the
      // legacy settings-list card (the pre-alpha.2 Settings → Plugins list)
      // went away with the raised host floor. The inject waits for the
      // declaration, so older hosts simply never grow this seat.
      slots.inject('plugins.bundle.config', guarded(
        'plugins.bundle.config',
        {
          name: 'plugins.bundle.config',
          key: 'dsh-better-workspace',
          locale: NS,
          store: viewStore,
          // Issue #13: the settings card reads/writes through our PRIVATE store
          // instance too (same rationale as the browser seat).
          inject: () => ({ localStore: () => ({ useStore: useViewStore, actions: viewInstance.actions }) }),
        },
        BetterWorkspacePluginCard,
      ))

      // the browser itself — lowest priority renders, shadowing the shipped
      // entry. NO children declaration here (v0.12.1): the child-hole
      // declaration is exclusive and the shipped entry already owns it —
      // re-declaring would throw and silently unregister this seat (the
      // v0.12.0 regression). The add flow rides the sidebar-hole occupation
      // registered above instead.
      slots.inject('sidebar.workspaces', guarded(
        'sidebar.workspaces',
        {
          name: 'sidebar.workspaces',
          priority: -1,
          store: viewStore,
          inject: browserInjected,
          locale: NS,
        },
        BetterBrowser,
      ))

      // The HERO hole (v0.22.0): the shipped picker is shadowed at priority -1
      // and this seat draws the sidebar's own tree instead of a flat title
      // list. Same rules as the sidebar seat — NO children declaration (the
      // shipped picker entry keeps owning HERO_FLOW_HOLE even while shadowed,
      // and re-declaring throws), so the add action renders the shipped
      // occupant component read off the ledger (see HeroWorkspacePicker).
      // Hosts without a primitives Menu keep the shipped picker: shadowing
      // there would leave the hero with no popover at all.
      if (typeof ui.Menu === 'function') {
        const heroInjected = () => ({
          createWorkspace: (input) => workspaces.create(input),
          /**
           * The shipped occupant's ledger entry for the hero flow hole: the
           * renderer picks the lowest-priority live entry, and so does this
           * read (entries arrive priority-sorted). Best-effort by design — a
           * host that hides the ledger costs the add action, never the picker.
           */
          heroFlowEntry: () => {
            try {
              const list = slots.entries(HERO_FLOW_HOLE)
              const entry = Array.isArray(list) && list.length > 0 ? list[0] : null
              return entry && entry.component ? entry : null
            } catch (error) {
              return null
            }
          },
          hooks: { directoryFlow: flowSource(slots, HERO_FLOW_HOLE) },
        })
        slots.inject('conversation.hero.workspace', guarded(
          'conversation.hero.workspace',
          {
            name: 'conversation.hero.workspace',
            priority: -1,
            store: viewStore,
            inject: heroInjected,
            locale: NS,
          },
          HeroWorkspacePicker,
        ))
      }
    }

    return {
      name: 'dsh-better-workspace',
      // v0.32.2: the list stays at the five era-guaranteed services (the
      // settingsScope lesson — a hard inject of anything a host may lack
      // pends this whole bundle forever). 'remote' + 'remote.agentPresets'
      // are acquired SOFTLY inside apply: a synchronous probe plus a
      // ctx.inject child fiber that waits for their ACTIVE transition
      // (see the agent-preset face block above).
      inject: ['slots', 'sessions', 'workspaces', 'locale', 'uiWorkspace'],
      apply,
    }
  },
})
