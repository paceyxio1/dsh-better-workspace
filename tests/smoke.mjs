// Smoke tests: pure helper/file-level, no Cordis runtime, no network.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(root, p), 'utf8')

test('package.json declares a dual-face dsh web plugin', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.name, 'dsh-better-workspace')
  assert.equal(pkg.main, 'src/index.js')
  assert.equal(pkg.exports['./client'], './src/client.js')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.files.includes('src/client.js'), 'client entry must ship')
  assert.ok(pkg.files.includes('src/index.js'), 'host entry must ship')
})

test('package.json declares the dsh peers the 0.1.7+ compatibility gate reads', () => {
  // dsh 0.1.7-rc.1 enforces exactly one thing at install and boot
  // (packages/boot/app-boot/src/plugin-compatibility.ts): every
  // peerDependencies entry named `@deepseek-ai/dsh` or `@deepseek-ai/dsh-*`,
  // compared with prereleases participating. Without such an entry a plugin is
  // never validated at all, which is how this one used to be invisible to the
  // gate. The range mirrors engines.dsh and stays open-ended: an upper bound
  // would only disable the plugin on the next dsh line before any real break
  // was observed (dsh-any-background@0.3.0 was refused on 0.1.7-rc.1 for
  // exactly that).
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.peerDependencies['@deepseek-ai/dsh'], '>=0.1.6-alpha.2')
  // Both dsh peers must be OPTIONAL: the gate reads peerDependencies only, but
  // a package manager with autoInstallPeers (pnpm's default) resolves the range
  // against the registry — and every published version of both packages is a
  // prerelease, which a plain range excludes (ERR_PNPM_NO_MATCHING_VERSION).
  assert.equal(pkg.peerDependenciesMeta?.['@deepseek-ai/dsh']?.optional, true)
  assert.equal(pkg.peerDependenciesMeta?.['@deepseek-ai/dsh-settings']?.optional, true)
})

test('dsh.plugin.json version matches package.json', () => {
  const pkg = JSON.parse(read('package.json'))
  const manifest = JSON.parse(read('dsh.plugin.json'))
  assert.equal(manifest.id, 'dsh-external/dsh-better-workspace')
  assert.equal(manifest.version, pkg.version)
  assert.equal(manifest.main, './src/index.js')
})

test('cordis.patch.yml inserts exactly one plugin row', () => {
  const text = read('cordis.patch.yml')
  assert.match(text, /^- insert:/m)
  assert.match(text, /id: better-workspace/)
  assert.match(text, /name: 'dsh-better-workspace'/)
  const insertRows = text.match(/name: 'dsh-better-workspace'/g) || []
  assert.equal(insertRows.length, 2) // comment example + real row
})

test('package.json declares the dsh engine floor (plugin market requirement)', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.engines.node, '>=18')
  assert.equal(pkg.engines.dsh, '>=0.1.6-alpha.2')
})

test('client half is a __ModuleLoader__ bundle with baseline requires only', () => {
  const text = read('src/client.js')
  assert.match(text, /window\.__ModuleLoader__\.load\(/)
  assert.match(text, /id: 'dsh-better-workspace'/)
  const requires = [...text.matchAll(/require\('([^']+)'\)/g)].map((m) => m[1])
  const baseline = new Set([
    'react',
    'react/jsx-runtime',
    'react-dom',
    'react-dom/client',
    '@deepseek-ai/cordis',
    '@deepseek-ai/dsh-client-store',
    '@deepseek-ai/dsh-client-ui-slots',
    '@deepseek-ai/dsh-client-ui-primitives',
  ])
  for (const specifier of requires) {
    assert.ok(baseline.has(specifier), 'non-baseline require: ' + specifier)
  }
  assert.ok(requires.length > 0, 'expected at least one require')
})

test('client half registers the expected seats (v0.12.1)', () => {
  const text = read('src/client.js')
  assert.match(text, /slots\.inject\('sidebar\.workspaces'/)
  assert.match(text, /priority: -1/, 'browser shadowing needs the lowest rank')
  // NO children declaration, ever (the v0.12.0 regression): a child-hole
  // declaration is EXCLUSIVE and the shipped browser entry keeps owning
  // 'sidebar.workspaces.directoryFlow' even after losing the render race —
  // re-declaring throws and silently unregisters this whole seat.
  assert.doesNotMatch(text, /children:\s*\{[^}]*directoryFlow/,
    'a children declaration for the directory-flow hole must never return')
  // v0.16.0: NEITHER directory-flow hole is occupied. Shadowing the sidebar
  // seat forfeits the child-hole render authorization for good (ui-renderer:
  // "not declared by this entry's children"), so the shipped occupant — the OS
  // chooser driver on native, the 1052-line in-app browser on browse — stays
  // with the official owners instead of a second-hand copy.
  assert.doesNotMatch(text, /slots\.inject\('sidebar\.workspaces\.directoryFlow'/,
    'the sidebar hole must stay official (v0.16.0)')
  assert.doesNotMatch(text, /slots\.inject\('conversation\.hero\.workspace\.directoryFlow'/,
    'the hero hole must stay official')
  // Settings ride BOTH host eras.
  assert.doesNotMatch(text, /settings\.plugin\.item/, 'the legacy settings-list seat must stay gone')
  assert.match(text, /slots\.inject\('plugins\.bundle\.config',[\s\S]*?key: 'dsh-better-workspace',/)
  assert.match(text, /props\.view === 'page'/)
})

test('hero picker: the sidebar tree shadows the shipped flat picker (v0.22.0)', () => {
  const text = read('src/client.js')
  // Same shadowing rule as the sidebar seat: lowest rank renders, and the
  // shipped entry keeps its registration (and its child-hole declaration).
  assert.match(text, /slots\.inject\('conversation\.hero\.workspace', guarded\(/)
  assert.match(text, /name: 'conversation\.hero\.workspace',\s*\n\s*priority: -1,/)
  // Still NO children declaration for the hero flow hole, and no injection
  // into the hole itself: the shipped occupant component is rendered from the
  // slot ledger (component + its own injected face) instead.
  assert.doesNotMatch(text, /'conversation\.hero\.workspace\.directoryFlow':\s*\{/)
  assert.match(text, /slots\.entries\(HERO_FLOW_HOLE\)/)
  assert.match(text, /function HeroWorkspacePicker\(props\)/)
  assert.match(text, /function PickerRow\(/)
  // The tree reads the SAME view-store selectors the sidebar reads, so a view
  // option changed on either surface moves both.
  assert.match(text, /workspaceGroupModeOf\(state && state\.workspaceGroupMode, state && state\.workspaceTitleSlash\)/)
  assert.match(text, /materializeChain\(compressTree\(f\)\)/)
  // Rows are the primitives' keyboard currency, and a host without that Menu
  // keeps the shipped picker instead of being left with no popover.
  assert.match(text, /role: 'menuitem'/)
  assert.match(text, /if \(typeof ui\.Menu === 'function'\) \{\s*\n\s*const heroInjected/)
})

test('customize dialog seeds the draft by row identity, not the rebuilt initial (v0.22.0)', () => {
  const text = read('src/client.js')
  assert.match(text, /function CustomizeDialog\(\{ open, seedKey, initial, defaults, kind, onChange, onReset, onClose, t \}\)/)
  assert.match(text, /seedKey: customize \? customize\.entryKey : undefined,/)
  assert.match(text, /\}, \[open, seedKey\]\)/)
  // A running Session re-renders the browser every few seconds; keying the
  // seed on the rebuilt initial object threw the operator's picks away.
  assert.doesNotMatch(text, /\}, \[open, initial\]\)/,
    'the rebuilt initial object must never re-seed the draft')
})

test('client plugin exports the cordis plugin triple', () => {
  const text = read('src/client.js')
  assert.match(text, /name: 'dsh-better-workspace'/)
  // dsh 0.1.7 removed the settingsScope service: a hard inject would leave
  // the fiber PENDING forever, so only era-guaranteed services stay; the
  // settings face is acquired softly (settingsScope) / optionally
  // (configForms) inside apply.
  assert.match(text, /inject: \['slots', 'sessions', 'workspaces', 'locale', 'uiWorkspace'\]/)
  assert.match(text, /ctx\.inject\(\['configForms'\]/)
  assert.doesNotMatch(text, /'uiWorkspace', 'settingsScope'/)
  assert.match(text, /function apply\(ctx\)/)
})

test('client half stays plain JavaScript (no import/JSX/TS syntax)', () => {
  const text = read('src/client.js')
  assert.doesNotMatch(text, /(^|\n)\s*import\s/)
  assert.doesNotMatch(text, /(^|\n)\s*export\s/)
  assert.doesNotMatch(text, /=> </, 'JSX arrow syntax is forbidden')
  assert.doesNotMatch(text, /:\s*(string|number|boolean)\b/, 'TypeScript annotations are forbidden')
  // Compiles as a function body (never executed — window is absent in Node).
  new Function(text)
})

/**
 * Extract the pure title-splitting helpers from the client bundle and run
 * them for real. Everything between splitPlainSegs and normPath is plain,
 * dependency-free JavaScript, so evaluating the slice in one Function scope
 * executes exactly what ships.
 */
const loadTitleSegs = () => {
  const text = read('src/client.js')
  const start = text.indexOf('const splitPlainSegs = (text) => {')
  const end = text.indexOf('const normPath =')
  assert.ok(start !== -1 && end !== -1 && start < end, 'splitting helpers not found')
  const scope = new Function(text.slice(start, end) + '\nreturn { splitTitleSegs }')
  return scope()
}

test('splitTitleSegs: paired quotes verbatim, lone quotes are plain text', () => {
  const { splitTitleSegs } = loadTitleSegs()
  // Unquoted slashes split (deliberate user grouping).
  assert.deepEqual(splitTitleSegs('插件开发/更好的左侧边栏'), ['插件开发', '更好的左侧边栏'])
  // Paired quotes: one verbatim leaf including the quote characters.
  assert.deepEqual(splitTitleSegs('“插件开发/更好的左侧边栏”'), ['“插件开发/更好的左侧边栏”'])
  assert.deepEqual(splitTitleSegs('"a/b" and c/d'), ['"a/b"', 'and c', 'd'])
  // A lone opener (no matching closer) is an ORDINARY character — 0.9.1
  // swallowed the rest of the title instead.
  assert.deepEqual(splitTitleSegs('插件开发/"abc'), ['插件开发', '"abc'])
  assert.deepEqual(splitTitleSegs('say “hello'), ['say “hello'])
  // A closer without an opener never started a span.
  assert.deepEqual(splitTitleSegs('a/b”c'), ['a', 'b”c'])
  // URL tail stays opaque from the first :// onward.
  assert.deepEqual(splitTitleSegs('see https://x.dev/a/b'), ['see https://x.dev/a/b'])
})

/**
 * v0.37.3 user report: session rows sometimes gained several directory levels
 * ("对话会突然多几层目录结构"). Auto-generated titles echo the file path the
 * turn touched; splitting one shredded a path into a folder per level. A
 * path-shaped title is now ONE leaf, exactly like the URL tail.
 */
test('splitTitleSegs: path-shaped titles stay one leaf (v0.37.3)', () => {
  const { splitTitleSegs } = loadTitleSegs()
  // Drive-absolute path with FORWARD slashes (the shredding case).
  assert.deepEqual(
    splitTitleSegs('G:/ProjectWorkspace/zibo/code/bidjingjia/pages/cqjyjingjia'),
    ['G:/ProjectWorkspace/zibo/code/bidjingjia/pages/cqjyjingjia'],
  )
  // Backslash path was already opaque (no "/"), kept verbatim.
  assert.deepEqual(splitTitleSegs('C:\\Users\\Administrator\\Downloads\\wrapper'),
    ['C:\\Users\\Administrator\\Downloads\\wrapper'])
  // "@"-prefixed reference to a path stays whole.
  assert.deepEqual(splitTitleSegs('@C:/Users/Administrator/x'), ['@C:/Users/Administrator/x'])
  // UNC prefix.
  assert.deepEqual(splitTitleSegs('\\\\server\\share\\a'), ['\\\\server\\share\\a'])
  // Mixed separators are a path too.
  assert.deepEqual(splitTitleSegs('webapp\\bidjingjia/pages'), ['webapp\\bidjingjia/pages'])
  // Deliberate grouping still splits; paired quotes still win.
  assert.deepEqual(splitTitleSegs('前端/后端'), ['前端', '后端'])
  assert.deepEqual(splitTitleSegs('“a/b” c/d'), ['“a/b”', 'c', 'd'])
  // Structural guard: the path test runs before the bare "/" split.
  const text = read('src/client.js')
  const start = text.indexOf('const splitPlainSegs = (text) => {')
  const end = text.indexOf('const splitTitleSegs', start)
  const body = text.slice(start, end)
  assert.match(body, /\/\[A-Za-z\]:\[\\\\\/\]\//, 'drive-prefix probe present')
  assert.ok(body.indexOf('PATH-SHAPED') < body.indexOf("schemeAt = s.indexOf('://')"),
    'path guard precedes the URL-tail logic')
})

test('quote-on-land effect: blank-born only, user renames pinned, stability window', () => {
  const text = read('src/client.js')
  // Eligibility is keyed off an observed BLANK snapshot, not "first time seen".
  assert.match(text, /blankSeen\.add\(id\)/, 'blank birth mark must be recorded')
  assert.match(text, /!blankSeen\.has\(id\) \|\| touched\.has\(id\)/, 'untouched blankSeen/human guard')
  assert.doesNotMatch(text, /titledSeenRef/, '0.9.1 first-snapshot heuristic must be gone')
  // User renames route through the pinning wrapper; the automatic path alone
  // keeps the raw injected renameSession. 8 call sites: drag-into-session-group,
  // session rename dialog, session-group rename, the two group-move entry
  // points (single session / session-group batch), and the three v0.18.0
  // group-LEAVING moves (cross-group drop, workspace-row drop, menu entry).
  assert.match(text, /const renameByUser = \(sessionId, title\) => \{/)
  assert.equal((text.match(/renameByUser\(/g) || []).length, 8, 'exactly 8 user call sites')
  // The automatic quote waits out a stabilization window instead of racing
  // the async LLM name.
  assert.match(text, /TITLE_STABLE_MS = 20000/)
  assert.match(text, /prev\.title === text/, 'title change resets the window')
  assert.match(text, /\[list, stableTick\]/, 'stability tick re-runs the effect')
})

test('host half imports cleanly and applies without side effects', async () => {
  const plugin = await import('../src/index.js')
  assert.equal(plugin.name, 'dsh-better-workspace')
  assert.equal(typeof plugin.apply, 'function')
  let logged = ''
  plugin.apply({ logger: { info: (m) => { logged = String(m) } } })
  assert.match(logged, /dsh-better-workspace/)
  plugin.apply(undefined) // must not throw without a logger
})

/**
 * Host-half self-containment (0.21.1): `@deepseek-ai/schemastery` is a peer,
 * and a STATIC import of it made the whole row unloadable wherever the module
 * does not resolve (isolated profile / desktop runtime) — no fiber, no
 * `dsh.client` scan, no client half in the boot graph, and a silent fallback to
 * the official sidebar. The import must stay dynamic so the row always mounts.
 */
test('host half keeps its schemastery peer import lazy (0.21.1)', () => {
  const text = read('src/index.js')
  assert.doesNotMatch(text, /^import\s+\w+\s+from\s+'@deepseek-ai\/schemastery'/m, 'no static schemastery import may come back')
  assert.match(text, /await import\('@deepseek-ai\/schemastery'\)/, 'the module is resolved lazily')
  assert.match(text, /export const Config = Schema === null/, 'Config degrades to absent instead of throwing')
})

test('locale dictionaries cover every static t() key in both languages', () => {
  const text = read('src/client.js')
  const slice = (startMarker, endMarker) => {
    const start = text.indexOf(startMarker)
    assert.ok(start !== -1, 'missing block: ' + startMarker)
    const end = text.indexOf(endMarker, start)
    assert.ok(end !== -1, 'missing end marker for ' + startMarker)
    return text.slice(start, end)
  }
  const keysOf = (block) => new Set([...block.matchAll(/'([a-zA-Z][^']*)':/g)].map((m) => m[1]))
  const zhBlock = slice('const zh = {', 'const en = {')
  const enBlock = slice('const en = {', 'const LOCALES = {')
  const zhKeys = keysOf(zhBlock)
  const enKeys = keysOf(enBlock)
  assert.ok(zhKeys.size > 20, 'zh dictionary looks too small')
  assert.deepEqual([...enKeys].sort(), [...zhKeys].sort(), 'zh/en dictionaries must be key-aligned')
  const used = new Set([...text.matchAll(/\bt\('([^']+)'\)/g)].map((m) => m[1]))
  for (const key of used) {
    assert.ok(zhKeys.has(key), 't("' + key + '") missing from zh dictionary')
    assert.ok(enKeys.has(key), 't("' + key + '") missing from en dictionary')
  }
  // dynamic time keys
  for (const unit of ['minutes', 'hours', 'days', 'months', 'years']) {
    assert.ok(zhKeys.has('time.' + unit) && enKeys.has('time.' + unit), 'missing time.' + unit)
  }
})

// Same guard as dsh-ide-git's smoke suite. Every third-language block is
// preceded by a /* locale: <tag> */ marker, so the blocks can be sliced out of
// the file without parsing it. Equality matters because a key missing from a
// third language falls back to English at lookup time — a silent
// half-translated panel, which is exactly what this catches.
const SHIPPED_LOCALES = [
  'ar', 'de', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'nl', 'pl',
  'pt', 'ru', 'sv', 'th', 'tr', 'vi', 'zh-HK', 'zh-MO', 'zh-TW',
]

test('every shipped dictionary carries the same key set as zh', () => {
  const text = read('src/client.js')
  // Values may be single- OR double-quoted (apostrophe-bearing copy), so
  // the line pattern stops at the key's closing colon.
  const keyLines = (segment) => [...segment.matchAll(/^ +'([^']+)': (?!\{)/gm)].map((m) => m[1]).sort()
  const zhKeys = keyLines(text.slice(text.indexOf('const zh = {'), text.indexOf('const en = {')))
  assert.ok(zhKeys.length >= 80, 'the zh dictionary looks truncated: ' + zhKeys.length)

  const start = text.indexOf('const LOCALES = {')
  const end = text.indexOf('/* ============================= helpers', start)
  assert.ok(start !== -1 && end !== -1 && start < end, 'the LOCALES table is missing')
  const parts = text.slice(start, end).split('/* locale: ')
  assert.ok(
    parts.length - 1 >= SHIPPED_LOCALES.length,
    'expected at least ' + SHIPPED_LOCALES.length + ' third-language dictionaries, saw ' + (parts.length - 1),
  )
  const tags = []
  for (let index = 1; index < parts.length; index += 1) {
    const tag = parts[index].slice(0, parts[index].indexOf(' */'))
    tags.push(tag)
    assert.deepEqual(keyLines(parts[index]), zhKeys, 'dictionary ' + tag + ' does not match the zh key set')
  }
  assert.deepEqual(tags, SHIPPED_LOCALES, 'the shipped language list changed')
  // All dictionaries ride the one register call the host locale service reads;
  // a dropped locale here would leave that language on English.
  assert.match(
    text,
    /ctx\.locale\.register\(NS, Object\.assign\(\{ zh, en \}, LOCALES\)\)/,
    'every dictionary must be published through ctx.locale.register',
  )

  // Live switching is the host's job here. `t` is a seat the renderer binds
  // from the registration's locale: NS and rebuilds on every locale revision,
  // so nothing may resolve or capture a dictionary plugin-side — a
  // translatorOf / dictionaryFor (which dsh-ide-git needs only because its
  // panel is not a DSH slot) would fork that single source of truth and pin
  // the language until the next page load.
  assert.match(text, /locale: NS/, 'every registration must name the dictionary namespace')
  assert.doesNotMatch(
    text,
    /translatorOf|dictionaryFor|dictionaryOf\(/,
    'dictionary resolution belongs to the host locale service, not this plugin',
  )
})

/**
 * Cold-restart title fallback (0.9.4). The host list serves titles only from
 * the persisted projection cache; fork-born and never-checkpointed sessions
 * restart with title absent and displayTitle degraded to the workspace
 * basename. The plugin remembers last-known real wire titles and feeds them
 * through sessionTitleOf's third parameter.
 */
test('sessionTitleOf: wire title wins, remembered fills the cold-restart window', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const sessionTitleOf =')
  const end = text.indexOf('/**', start)
  assert.ok(start !== -1 && end !== -1, 'sessionTitleOf not found')
  const { sessionTitleOf } = new Function(text.slice(start, end) + '\nreturn { sessionTitleOf }')()
  const t = (k) => k
  assert.equal(sessionTitleOf({ blank: true }, t, 'x'), 'session.new', 'blank stays New Session')
  assert.equal(sessionTitleOf({ title: 'wire/real' }, t, 'old/name'), 'wire/real', 'wire title beats memory')
  assert.equal(sessionTitleOf({ displayTitle: 'basename' }, t, 'web/前端'), 'web/前端', 'remembered beats the basename fallback')
  assert.equal(sessionTitleOf({ displayTitle: 'basename' }, t), 'basename', 'no memory: fallback stands')
  assert.equal(sessionTitleOf({ displayTitle: 'basename' }, t, ''), 'basename', 'blank memory never masks the fallback')
  assert.equal(sessionTitleOf(undefined, t, 'x'), '', 'no summary renders nothing')
})

test('title cache: persisted key, batch learning, debounced save, bounded eviction (0.9.6)', async () => {
  const text = read('src/client.js')
  // 0.9.6 shape (issue #1): the cache is plain module state — no reactive
  // store, no per-session dispatch; one batch pass + one debounced save.
  assert.doesNotMatch(text, /createTitleCacheStore|actions\.rememberTitle/)
  assert.match(text, /const TITLE_CACHE_KEY = 'dsh\.betterWorkspace\.titles\.v1'/)
  // Learning discipline kept: only real wire titles (summary.title), never blank rows.
  assert.match(text, /if \(!summary \|\| summary\.blank\) continue/)
  assert.match(text, /typeof title !== 'string' \|\| title === ''\) continue/)
  assert.match(text, /titleCacheRef\.rememberAllTitles\(list\)/)
  // Rows render through the remembered fallback.
  // Rows render through the grafting wrapper (v0.30.2): display wins while
  // the wire title stays group-less; the fallback stays sessionTitleOf.
  assert.match(text, /const rowTitleOf = \(id, summary, graftedOn\) => \{/)
  assert.match(text, /return sessionTitleOf\(summary, t, rememberedTitleOf\(id\)\)/)
  assert.match(text, /title: rowTitleOf\(id, summary, prefsMap\.graftTitlePrefix !== false\)/)
  assert.match(text, /leaf: rowTitleOf\(id, summary, prefsMap\.graftTitlePrefix !== false\)/)
  assert.match(text, /rowTitleOf\(dialog\.sessionId, summary, prefsMap\.graftTitlePrefix !== false\)/)
  // Manual renames forget the grafted display (authoritative rename).
  assert.match(text, /forgetDisplay\(String\(sessionId\)\)/)
  // Drive the real block with a mocked localStorage.
  const start = text.indexOf('const TITLE_CACHE_LIMIT =')
  const end = text.indexOf('/* ======================= host settings sync')
  assert.ok(start !== -1 && end !== -1 && start < end, 'title cache block not found')
  const saved = new Map()
  const fakeLocalStorage = {
    getItem: (k) => (saved.has(k) ? saved.get(k) : null),
    setItem: (k, v) => { saved.set(k, String(v)) },
  }
  const scope = new Function('localStorage', 'setTimeout', 'clearTimeout',
    text.slice(start, end)
    + '\nreturn { titleCache, loadTitleCache, rememberAllTitles, graftTitleDisplay, TITLE_CACHE_LIMIT, TITLE_CACHE_KEEP }')
  const api = scope(fakeLocalStorage, setTimeout, clearTimeout)
  // Hydration: existing persisted state replaces the empty seed.
  saved.set('dsh.betterWorkspace.titles.v1', JSON.stringify({ byId: { old: { title: 'a/b', at: 1 } } }))
  api.loadTitleCache()
  assert.equal(api.titleCache.byId.old.title, 'a/b')
  // Batch learning: blank and empty-title rows never learn; real titles do.
  const list = { byId: { a: { title: 'web/one' }, b: { blank: true }, c: { title: '' }, d: { title: 'web/two' } } }
  assert.equal(api.rememberAllTitles(list), true, 'first pass learns')
  assert.ok(api.titleCache.byId.a && api.titleCache.byId.d)
  assert.ok(!api.titleCache.byId.b && !api.titleCache.byId.c)
  assert.equal(typeof api.titleCache.byId.a.at, 'number')
  // Same values again: nothing changes, nothing schedules a save.
  assert.equal(api.rememberAllTitles(list), false, 'unchanged pass is a no-op')
  // Eviction past the cap keeps the newest TITLE_CACHE_KEEP entries.
  const big = { byId: {} }
  for (let i = 0; i < api.TITLE_CACHE_LIMIT + 1; i++) big.byId['k' + i] = { title: 't' + i }
  api.rememberAllTitles(big)
  assert.equal(Object.keys(api.titleCache.byId).length, api.TITLE_CACHE_KEEP)
  assert.ok(api.titleCache.byId['k' + api.TITLE_CACHE_LIMIT], 'newest survives')
  assert.ok(!api.titleCache.byId.old, 'oldest evicted')
  // Debounced save lands under the same persist key (~200 ms).
  await new Promise((r) => setTimeout(r, 260))
  assert.ok(saved.has('dsh.betterWorkspace.titles.v1'), 'debounced save persisted')
  const persisted = JSON.parse(saved.get('dsh.betterWorkspace.titles.v1'))
  assert.ok(persisted && typeof persisted.byId === 'object')
  // v0.30.2 grafting: a fresh group-less title after a grouped one learns a
  // display entry; a grouped title stands verbatim and clears any display.
  assert.equal(typeof api.graftTitleDisplay, 'function')
  assert.equal(api.graftTitleDisplay('A/old', 'fresh'), 'A/fresh')
  assert.equal(api.graftTitleDisplay('A/B/old', 'fresh'), 'A/B/fresh')
  assert.equal(api.graftTitleDisplay('plain', 'fresh'), undefined, 'no prefix: nothing to keep')
  assert.equal(api.graftTitleDisplay(undefined, 'fresh'), undefined)
  assert.equal(api.graftTitleDisplay('A/old', ''), undefined, 'blank next never grafts')
  assert.equal(api.graftTitleDisplay('A/old', 'X/new'), undefined, 'a grouped next stands verbatim')
  assert.equal(api.graftTitleDisplay('A/', 'fresh'), undefined, 'empty leaf: no prefix to keep')
  const list2 = { byId: { g1: { title: 'A/one' }, g2: { title: 'X/two' } } }
  api.rememberAllTitles(list2)
  assert.equal(api.titleCache.byId.g1.display, undefined, 'first learn has no previous display')
  const list3 = { byId: { g1: { title: 'leafonly' } } }
  api.rememberAllTitles(list3)
  assert.equal(api.titleCache.byId.g1.title, 'leafonly')
  assert.equal(api.titleCache.byId.g1.display, 'A/leafonly', 'grafted display learned')
  const list4 = { byId: { g1: { title: 'Other/renamed' } } }
  api.rememberAllTitles(list4)
  assert.equal(api.titleCache.byId.g1.title, 'Other/renamed')
  assert.equal(api.titleCache.byId.g1.display, undefined, 'grouped rename clears the display')
})


test('manual cross-device sync: host scope bind, dual writes, pull modes', () => {
  const text = read('src/client.js')
  // Scope bound once per activation; failures degrade to browser-local.
  // v0.21.1: the probe goes through ctx.get — reading the service PROPERTY on
  // a host that never injected it throws on the cordis proxy ("cannot get
  // property \"settingsScope\" without inject"), which put a stack trace in the
  // console on every 0.1.7 boot.
  assert.match(text, /ctx\.get\('settingsScope'\)/, 'the soft probe reads the service without injecting it')
  assert.doesNotMatch(text, /ctx\.settingsScope/, 'the throwing property read is gone')
  assert.match(text, /typeof scopeHost\.bind === 'function'/)
  assert.match(text, /bind\(\{ namespace: 'better-workspace' \}\)/)
  // Dual-write wrappers exist and route every preference mutation through them.
  // v0.12.0 dropped the explicit-folder channel with the feature itself.
  assert.match(text, /const makeSharedWrites = \(actions, stylingMap\)/)
  assert.equal((text.match(/shared\.setStyling\(/g) || []).length, 2,
    'the customize dialog writes through the shared wrapper')
  assert.doesNotMatch(text, /shared\.(addFolder|removeFolder|renameFolder)\(/, 'explicit folders are gone (v0.12.0)')
  // Pull modes: overwrite replaces, merge unions with the pulled copy winning.
  assert.match(text, /importHost: \(d, host\)/)
  assert.match(text, /mergeHost: \(d, host\)/)
  // Surface detection picks the pull label direction.
  assert.match(text, /location\.protocol === 'dsh-app:'/)
  assert.match(text, /t\(IS_DESKTOP_SURFACE \? 'sync\.pull\.web' : 'sync\.pull\.desktop'\)/)
  // No automatic mirror/migration remains: sync is manual by user decision.
  assert.doesNotMatch(text, /useHostMirror/)
  assert.doesNotMatch(text, /HOST_SYNC_MARK/)
  for (const key of ['sync.pull.desktop', 'sync.pull.web', 'sync.mode.overwrite', 'sync.mode.merge', 'sync.push']) {
    assert.ok(text.includes("'" + key + "':"), 'missing dictionary key ' + key)
  }
})

/**
 * Appearance defaults + the derived text outline (0.10.0). The outline color is
 * never picked by hand: it is the pole that contrasts with the label color, so
 * it survives a theme or background-plugin light/dark flip.
 */
test('appearance: stroke ships OFF (v0.31.0, legacy ON preserved), gray color default, field-by-field merge (0.10.0)', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const colorToRgb =')
  const end = text.indexOf('function FolderRow(')
  assert.ok(start !== -1 && end !== -1 && start < end, 'appearance helpers not found')
  const loaded = new Function(text.slice(start, end) +
    '\nreturn { DEFAULT_APPEARANCE, readAppearance, mergeAppearance, contrastStrokeColor, parseCssColor, strokeStyleOf }')()
  const { DEFAULT_APPEARANCE, readAppearance, mergeAppearance, contrastStrokeColor, parseCssColor, strokeStyleOf } = loaded
  // The outline ships OFF for fresh installs (v0.31.0): on a clean theme the
  // rim reads as embossed noise, and only a background image ever needed it.
  assert.equal(DEFAULT_APPEARANCE.stroke, false)
  assert.equal(DEFAULT_APPEARANCE.strokeWidth, 1)
  assert.equal(DEFAULT_APPEARANCE.color, '')
  assert.equal(DEFAULT_APPEARANCE.strokeColor, '#808080', 'the outline defaults to gray')
  // Hydration replaces state wholesale: every read tolerates missing keys.
  // Upgrade semantics follow workspaceSlashOf: a hydrated snapshot WITHOUT an
  // appearance record predates the flip and keeps the legacy ON outline; the
  // shipped OFF reaches users only through init's baked record (asserted at
  // the end of this test) or through an explicit value.
  assert.deepEqual(readAppearance(undefined), { color: '', glow: 0, weight: 0, shadow: false, stroke: true, strokeWidth: 1, strokeColor: '#808080' }, 'missing keys fall back, stroke to the LEGACY on')
  assert.equal(readAppearance({}).stroke, true, 'a missing stroke key keeps the legacy outline')
  assert.equal(readAppearance({}).strokeColor, '#808080', 'a missing color key keeps the gray default')
  assert.equal(readAppearance({ stroke: true }).stroke, true, 'an explicit on survives')
  assert.equal(readAppearance({ stroke: false }).stroke, false, 'an explicit off survives')
  assert.equal(readAppearance({ strokeWidth: 99 }).strokeWidth, 2, 'width clamps to the slider range')
  assert.equal(readAppearance({ strokeWidth: 0 }).strokeWidth, 1, 'a zero width falls back to the default')
  // Row entries override the default FIELD BY FIELD: entries written before the
  // outline existed still inherit the effective base of their install.
  const merged = mergeAppearance(readAppearance(undefined), { color: '#f85149', glow: 6 })
  assert.equal(merged.color, '#f85149')
  assert.equal(merged.glow, 6)
  assert.equal(merged.stroke, true, 'older entries inherit the legacy outline')
  assert.equal(merged.strokeWidth, 1)
  assert.equal(mergeAppearance(DEFAULT_APPEARANCE, { color: '#f85149' }).stroke, false, 'fresh installs inherit OFF')
  assert.equal(mergeAppearance(DEFAULT_APPEARANCE, { stroke: false }).stroke, false, 'a row can turn it off')
  assert.equal(mergeAppearance(DEFAULT_APPEARANCE, { stroke: true }).stroke, true, 'a row can turn it on')
  // The pole follows the LABEL color (WCAG contrast against both poles).
  assert.equal(contrastStrokeColor([255, 255, 255]), '#000000')
  assert.equal(contrastStrokeColor([0, 0, 0]), '#ffffff')
  assert.equal(contrastStrokeColor([230, 230, 230]), '#000000')
  assert.equal(contrastStrokeColor([91, 141, 239]), '#000000')
  assert.equal(contrastStrokeColor(null), '#000000')
  assert.equal(parseCssColor('rgb(230, 230, 230)')[0], 230)
  assert.equal(parseCssColor('rgba(18, 18, 20, 0.9)')[2], 20)
  assert.equal(parseCssColor('color(srgb 0.9 0.9 0.9)')[0], 229.5, 'color(srgb ...) is understood too')
  assert.equal(parseCssColor('nonsense'), null)
  // Custom colors compute their own pole; rows without one read the sampled
  // variable so a palette flip needs no React render.
  assert.equal(strokeStyleOf({ color: '#ffffff', stroke: true, strokeWidth: 2 }).WebkitTextStrokeColor, '#808080', 'gray is the default pick')
  assert.equal(strokeStyleOf({ color: '#ffffff', stroke: true, strokeWidth: 2, strokeColor: '#f85149' }).WebkitTextStrokeColor, '#f85149', 'a picked color wins')
  assert.equal(strokeStyleOf({ color: '#ffffff', stroke: true, strokeWidth: 2, strokeColor: 'not-a-color' }).WebkitTextStrokeColor, '#808080', 'a malformed pick falls back to gray')
  assert.equal(strokeStyleOf({ color: '#ffffff', stroke: true, strokeWidth: 2, strokeColor: 'auto' }).WebkitTextStrokeColor, '#000000', 'auto derives the pole')
  assert.equal(strokeStyleOf({ color: '#0b0b0b', stroke: true, strokeWidth: 1, strokeColor: 'auto' }).WebkitTextStrokeColor, '#ffffff')
  assert.match(strokeStyleOf({ color: '', stroke: true, strokeWidth: 1, strokeColor: 'auto' }).WebkitTextStrokeColor, /--bw-stroke-color/)
  // paint-order hides the inner half of the band, so the painted width is TWICE
  // the rim the slider promises: painting the configured value left a 0.5px rim
  // that antialiasing blended away into the pale, uneven edge users reported.
  assert.equal(strokeStyleOf({ color: '#ffffff', stroke: true, strokeWidth: 1 }).WebkitTextStrokeWidth, '2px', 'a 1px rim is painted 2px wide')
  assert.equal(strokeStyleOf({ color: '#ffffff', stroke: true, strokeWidth: 2 }).WebkitTextStrokeWidth, '4px')
  assert.equal(strokeStyleOf({ color: '#ffffff', stroke: true, strokeWidth: 2 }).paintOrder, 'stroke fill')
  assert.equal(strokeStyleOf({ color: '#fff', stroke: false }), null, 'off renders no stroke style')
  // 0.11.1's offset-copy rim is gone: eight directions are four diagonal
  // samples, so slopes and curves came out as detached blocks.
  assert.doesNotMatch(text, /STROKE_DIRECTIONS|strokeShadowsOf/, 'the rim must stay a real geometric stroke')
  // Host schema + cross-device sync carry the new field.
  assert.match(read('src/index.js'), /appearance: Schema\.dict/, 'host namespace must declare appearance')
  assert.match(text, /host\.appearance && typeof host\.appearance === 'object'/, 'pull paths must carry appearance')
  assert.match(text, /scopeSet\('appearance'/, 'the push path must carry appearance')
  assert.match(text, /--bw-stroke-color/, 'the sampled variable is what unattributed rows read')
  // Fresh installs never hydrate: createViewStore's init bakes the shipped
  // default (stroke OFF) into prefs.appearance, and the baked literal must
  // stay in lockstep with DEFAULT_APPEARANCE.
  const initPrefs = /prefs: \{ compactChains: true, sessionLimit: 5, appearance: \{([^}]*)\}/.exec(text)
  assert.ok(initPrefs, 'init must bake an appearance record for fresh installs')
  const baked = {}
  for (const pair of initPrefs[1].matchAll(/(\w+): ('[^']*'|[^,}]+)/g)) baked[pair[1]] = String(pair[2]).replace(/^'|'$/g, '')
  assert.equal(baked.stroke, String(DEFAULT_APPEARANCE.stroke), 'init appearance must match DEFAULT_APPEARANCE.stroke')
  assert.equal(baked.strokeWidth, String(DEFAULT_APPEARANCE.strokeWidth), 'init appearance must match DEFAULT_APPEARANCE.strokeWidth')
  assert.equal(baked.strokeColor, DEFAULT_APPEARANCE.strokeColor, 'init appearance must match DEFAULT_APPEARANCE.strokeColor')
})

/**
 * Outline clipping + meta-column rules (0.10.1): an outer outline overflows the
 * glyph box, so the label's overflow:hidden (needed for the ellipsis) cut it off
 * at the left edge; the 11px meta column must not be stroked at all.
 */
test('outline: label keeps a bleed, meta column stays unstroked (0.10.1)', () => {
  const text = read('src/client.js')
  assert.match(text, /\.bw-row-label\{[^}]*padding:3px;margin:-3px/, 'the label needs a bleed for the rim')
  assert.match(text, /\.bw-row-label\{[^}]*overflow:hidden/, 'the ellipsis overflow must stay')
  assert.match(text, /\.bw-preview-label\{[^}]*padding:3px;margin:-3px/, 'the preview label bleeds too')
  assert.match(text, /\.bw-row-count,\.bw-row-time\{-webkit-text-stroke-width:0\}/, 'count/time must not be stroked')
  // The rim never travels through text-shadow, so the halo and the breathing
  // keyframes keep working exactly as they did before 0.11.1.
  assert.doesNotMatch(text, /--bw-stroke-shadow|--bw-glow-shadow|--bw-text-glow/, 'the rim must not ride in text-shadow')
  assert.match(text, /@keyframes bw-breathe-text\{0%,100%\{text-shadow:0 0 1px var\(--bw-pulse-color\)/, 'the pulse keyframes are untouched')
})

/**
 * Status-glow pick (v0.37.5, reworked in v0.37.6): the Customize dialog gains
 * a per-row breathing color for the rows that relay hidden status lights —
 * PER STATE since v0.37.6, with "apply to subfolders" recursion. Auto (no
 * key / unset state) keeps the official per-state colors. The pick rides the
 * styling entry as `pulse`, is hex-validated, and must reach PulseGlow
 * explicitly — the span's own inline --bw-pulse-color would otherwise shadow
 * any row-level override.
 */
test('customize: pulse pick helpers normalize legacy strings, per-state objects and drafts (v0.37.6)', () => {
  const text = read('src/client.js')
  const helpers = ['const colorToRgb =', 'const rgbToHex =']
  const colorStart = text.indexOf(helpers[0])
  const colorEnd = text.indexOf("const strokeStyleOf", colorStart)
  const pulseStart = text.indexOf('const PULSE_STATES =')
  const pulseEnd = text.indexOf('const pulseRank =')
  assert.ok(colorStart !== -1 && colorEnd !== -1 && pulseStart !== -1 && pulseEnd !== -1, 'pulse helpers not found')
  const loaded = new Function(
    'PULSE_PRESETS',
    text.slice(colorStart, colorEnd) + '\n' + text.slice(pulseStart, pulseEnd) +
    '\nreturn { pulsePickOf, normalizePulseDraft, pulseEntryFromDraft, samePulseDraft }',
  )(['#3fb950'])
  const { pulsePickOf, normalizePulseDraft, pulseEntryFromDraft, samePulseDraft } = loaded
  // v0.37.5 legacy single-string picks pin ALL THREE states.
  assert.deepEqual(
    pulsePickOf({ pulse: '#ff0000' }),
    { warning: '#ff0000', ongoing: '#ff0000', done: '#ff0000' },
    'a legacy string pick pins every state',
  )
  // Per-state objects validate field by field; garbage and auto:N drop out.
  assert.deepEqual(
    pulsePickOf({ pulse: { done: '#00ff00', warning: 'nope', ongoing: 'auto:3', recurse: true } }),
    { done: '#00ff00', recurse: true },
    'invalid state values are dropped, recurse is kept',
  )
  assert.equal(pulsePickOf({ pulse: {} }), null, 'an empty object is no pick')
  assert.equal(pulsePickOf({}), null)
  assert.equal(pulsePickOf({ pulse: 42 }), null)
  assert.equal(pulsePickOf({ pulse: { warning: '#ff0000' } }).warning, '#ff0000')
  // Draft round trip: full shape in, commit shape out; all-follow = absent.
  assert.deepEqual(
    normalizePulseDraft({ done: '#00ff00', recurse: true }),
    { warning: '', ongoing: '', done: '#00ff00', recurse: true },
  )
  assert.deepEqual(pulseEntryFromDraft(normalizePulseDraft('#ff0000')), {
    warning: '#ff0000', ongoing: '#ff0000', done: '#ff0000',
  }, 'recurse=false must not be stored')
  assert.equal(pulseEntryFromDraft(normalizePulseDraft({})), undefined, 'all-follow commits as an ABSENT key')
  assert.deepEqual(pulseEntryFromDraft(normalizePulseDraft({ recurse: true })), { recurse: true },
    'recurse alone persists the checkbox (no visual effect until a state color exists)')
  assert.equal(samePulseDraft({ warning: '#111111' }, {}), false)
  assert.equal(samePulseDraft({ recurse: true }, { recurse: true }), true)
  assert.equal(samePulseDraft(normalizePulseDraft('#123456'), normalizePulseDraft('#123456')), true)
  // Presets are plain hex (the color inputs inherit them verbatim).
  const presets = new Function('return ' + /const PULSE_PRESETS = (\[[^\]]*\])/.exec(text)[1])()
  assert.ok(presets.length >= 6, 'the preset row ships the official colors plus distinct hues')
  for (const preset of presets) assert.match(preset, /^#[0-9a-f]{6}$/, 'presets are plain hex colors')
})

test('customize: per-state pulse rides the render chain with recurse threading (v0.37.6)', () => {
  const text = read('src/client.js')
  // The pick is offered exactly for the rows that can breathe (workspace /
  // folder / project-group icons, session-group dots) — never for sessions;
  // the recurse checkbox only where descendants exist.
  assert.match(text, /const allowPulse = kind === 'folder' \|\| kind === 'workspace' \|\| kind === 'pgroup' \|\| kind === 'sgroup'/,
    'the dialog gates the pick to the breathing kinds')
  assert.match(text, /const allowRecurse = kind === 'folder' \|\| kind === 'pgroup'/,
    'recurse only means something on rows with descendants')
  assert.equal((text.match(/allowPulse \? E\('div', \{ className: 'bw-field' \}/g) || []).length, 1,
    'exactly one pulse field, inside AppearanceControls (allowPulse default falsy keeps the settings card clean)')
  assert.match(text, /allowRecurse \? E\('label', \{ className: 'bw-pulse-recurse' \}/,
    'the recurse checkbox rides its own labeled row')
  // rowStyleOf emits one variable per state: the row's own pick first, the
  // inherited pick (recurse ancestor) as the per-state fallback.
  assert.match(text, /const color = \(pick && pick\[state\]\) \|\| \(inheritedPulse && inheritedPulse\[state\]\)/,
    'own pick wins per state, inherited fills the rest')
  assert.match(text, /style\['--bw-pulse-' \+ state\] = color/, 'rowStyleOf emits --bw-pulse-<state>')
  // PulseGlow honors an explicit override; official state colors stay the
  // fallback; every breathing row reads its state variable.
  assert.match(text, /function PulseGlow\(\{ state, color, backdrop, children \}\)/, 'PulseGlow takes the explicit color')
  assert.match(text, /color \|\| PULSE_COLORS\[state\] \|\| PULSE_COLORS\.ongoing/, 'state colors remain the fallback')
  assert.equal((text.match(/custStyle\['--bw-pulse-' \+ pulse\]/g) || []).length, 3,
    'folder + workspace rows resolve their state color, session-group dots read it directly')
  // Recurse threading: both folder branches (name group + project-group bin)
  // hand the subtree to the recurse-marked pick, everything else passes the
  // inherited pick through; disk-sub levels under a workspace inherit too.
  assert.equal((text.match(/const childPulse = ownPulse && ownPulse\.recurse \? ownPulse : inheritedPulse/g) || []).length, 2,
    'both folder branches compute the subtree pick')
  // v0.38.6: the folder branches hand their children to the shared quota
  // renderer, which forwards the pick unchanged (see the listing-quota test).
  assert.match(text, /renderContainerChildren\(node, depth \+ 1, true, childPulse, idPath, effSort, childSort\)/)
  assert.match(text, /renderContainerChildren\(node, depth \+ 1, allowPg, childPulse, idPath, effSort, childSort\)/)
  assert.match(text, /renderWorkspaceEntry\(\{ workspace: kid\.item \}, depth, wsPulseOf\(kid\.item\), allowPg, childPulse, childSort\)/)
  assert.match(text, /renderLevelRows\(workspace\.sub, depth \+ 1, inheritedPulse, 'sub:' \+ workspace\.workspaceId, effSort, childSort\)/,
    'a workspace passes the inherited pick — and its own limit key — to its disk-sub level')
  // Dialog wiring: seeding normalizes (legacy strings included), the reducer
  // carries the pick object forward, "follow status everywhere" commits absent.
  assert.match(text, /pulse: normalizePulseDraft\(seed && seed\.pulse\)/,
    'the draft seeds through the normalizer (legacy strings included)')
  assert.match(text, /pulse: prev\.pulse && typeof prev\.pulse === 'object' \? prev\.pulse : \{ warning: '', ongoing: '', done: '', recurse: false \}/,
    'the reducer carries the pick object across patches of unrelated fields')
  assert.match(text, /\.\.\.\(allowPulse \? \{ pulse: pulseEntryFromDraft\(draft\.pulse\) \} : \{\}\)/,
    'the commit runs through pulseEntryFromDraft (absent key = auto)')
  // Preview: one breathing dot per state in its effective color.
  assert.match(text, /className: 'bw-preview-pulse bw-pulse'/, 'the preview breathes one dot per state')
})

/**
 * Per-row SORT (v0.39.0, user: 「目录个性化的设置弹窗里面帮忙加一个排序的设置…按照
 * 地市内最新对话的最后一次更新时间排序还是手动排序…还可以勾选是否递归」). The
 * Customize dialog gains a sort pick stored on the styling entry as
 * `sort: { by: 'manual' | 'updated', recurse? }`; the render chain orders a
 * row's children (sub-folders, workspaces, sessions) by the latest activity in
 * their subtree, newest first, and `recurse` lets the rule flow down.
 */
test('customize: per-row sort — helpers, dialog wiring, render threading (v0.39.0)', () => {
  const text = read('src/client.js')
  // Helpers: round trip + validation (evaluated verbatim, like the pulse test).
  const start = text.indexOf('const sortPickOf =')
  const stop = text.indexOf('// `color` (v0.37.5)')
  assert.ok(start !== -1 && stop > start, 'sort helpers not found')
  const loaded = new Function(text.slice(start, stop) + '\nreturn { sortPickOf, normalizeSortDraft, sameSortDraft, sortEntryFromDraft }')()
  const { sortPickOf, normalizeSortDraft, sameSortDraft, sortEntryFromDraft } = loaded
  assert.deepEqual(sortPickOf({ sort: { by: 'updated', recurse: true } }), { by: 'updated', recurse: true })
  assert.deepEqual(sortPickOf({ sort: { by: 'manual' } }), { by: 'manual' })
  assert.equal(sortPickOf({ sort: { by: 'nope' } }), null)
  assert.equal(sortPickOf({}), null)
  assert.equal(sortPickOf({ sort: 'updated' }), null)
  assert.deepEqual(normalizeSortDraft(undefined), { by: '', recurse: false })
  assert.deepEqual(normalizeSortDraft({ by: 'updated', recurse: true }), { by: 'updated', recurse: true })
  assert.equal(sortEntryFromDraft({ by: '', recurse: false }), undefined, 'inherit commits as an ABSENT key')
  assert.deepEqual(sortEntryFromDraft({ by: 'manual', recurse: false }), { by: 'manual' }, 'explicit manual is stored (it overrides an inherited rule)')
  assert.deepEqual(sortEntryFromDraft({ by: 'updated', recurse: true }), { by: 'updated', recurse: true })
  assert.equal(sameSortDraft({ by: 'updated', recurse: true }, { by: 'updated', recurse: true }), true)
  assert.equal(sameSortDraft({ by: 'updated' }, { by: 'manual' }), false)
  // Dialog: offered for rows that own children, seeded, carried, committed.
  assert.match(text, /const allowSort = kind === 'folder' \|\| kind === 'pgroup' \|\| kind === 'workspace' \|\| kind === 'sgroup'/)
  assert.match(text, /allowSort \? E\('div', \{ className: 'bw-field' \}/)
  assert.match(text, /sort: normalizeSortDraft\(seed && seed\.sort\)/)
  assert.match(text, /sort: prev\.sort && typeof prev\.sort === 'object' \? prev\.sort : \{ by: '', recurse: false \}/)
  assert.match(text, /\.\.\.\(allowSort \? \{ sort: sortEntryFromDraft\(draft\.sort\) \} : \{\}\)/)
  assert.match(text, /sort: \(styleEntry\(customize\.entryKey\) \|\| \{\}\)\.sort \|\| ''/)
  assert.match(text, /&& \(!allowSort \|\| sameSortDraft\(draft\.sort, fallbackSort\)\)/)
  // Render threading: own pick wins, recurse-marked ancestor flows down.
  assert.match(text, /const ownSort = sortPickOf\(styleEntry\('pgroup:' \+ node\.path\)\)/)
  assert.match(text, /const ownSort = sortPickOf\(styleEntry\('folder:' \+ idPath\)\)/)
  assert.match(text, /const ownSort = sortPickOf\(styleEntry\('workspace:' \+ workspace\.workspaceId\)\)/)
  assert.match(text, /const ownSort = sortPickOf\(styleEntry\('sgroup:' \+ key\)\)/)
  assert.match(text, /const effSort = ownSort \|\| inheritedSort \|\| null/)
  assert.match(text, /const childSort = effSort && effSort\.recurse \? effSort : null/)
  assert.match(text, /const ordered = effSort && effSort\.by === 'updated' \? sortKidsByLatest\(kids\) : kids/)
  assert.match(text, /const ordered = effSort && effSort\.by === 'updated' \? sortKidsByLatest\(entries\) : entries/)
  assert.match(text, /if \(effSort && effSort\.by === 'updated'\) full = sortSessionsByUpdated\(full\)/)
  assert.match(text, /const byUpdated = !!\(parentSort && parentSort\.by === 'updated'\)/)
  assert.match(text, /const inheritedSort = parentSort && parentSort\.recurse \? parentSort : null/)
  // The timestamp is the latest visible session in the subtree.
  assert.match(text, /const latestAtOfWorkspaceId = \(workspaceId\) => \{/)
  assert.match(text, /for \(const row of sessionsOf\(w\)\) if \(row\.updatedAt > max\) max = row\.updatedAt/)
  assert.match(text, /const latestAtOfFolderNode = \(node\) => \{/)
  assert.match(text, /const latestAtOfSessionNode = \(node\) => \{/)
  // i18n: the six new keys exist in every dictionary.
  for (const key of ['custom.sort', 'custom.sort.inherit', 'custom.sort.manual', 'custom.sort.updated', 'custom.sort.recurse', 'custom.sort.hint']) {
    const count = (text.match(new RegExp("'" + key.replace(/\./g, '\\.') + "':", 'g')) || []).length
    assert.equal(count, 21, key + ' must exist in all 21 dictionaries')
  }
})

/**
 * v0.39.1: DSH 0.3.0-rc.2 re-pointed --dsw-alias-brand-primary and
 * --dsw-alias-brand-text at the SAME neutral token, so the selected segment
 * (and the fallback primary button) rendered black-on-black (white-on-white in
 * dark). The fill/text pair must be the official primary pairing:
 * button-primary-fill + label-primary-foreground.
 */
test('customize: selected segment text contrasts with its fill (v0.39.1)', () => {
  const text = read('src/client.js')
  assert.match(
    text,
    /\.bw-seg-btn-active\{background:var\(--dsw-alias-button-primary-fill,var\(--dsw-alias-brand-primary,#5b8def\)\);border-color:transparent;color:var\(--dsw-alias-label-primary-foreground,#fff\)\}/,
    'the active segment pairs the primary fill with the foreground text token',
  )
  assert.match(
    text,
    /\.bw-btn-primary\{background:var\(--dsw-alias-button-primary-fill,var\(--dsw-alias-brand-primary,#5b8def\)\);border-color:transparent;color:var\(--dsw-alias-label-primary-foreground,#fff\)\}/,
    'the fallback primary button uses the same contrast pair',
  )
  assert.doesNotMatch(text, /color:var\(--dsw-alias-brand-text/, 'the same-token text pairing must not come back')
  assert.match(text, /\.bw-seg-btn-active:hover\{background:var\(--dsw-alias-button-primary-hover,var\(--dsw-alias-brand-primary,#5b8def\)\);border-color:transparent\}/)
})

/**
 * Session-row running breathing (v0.37.10): the row already wrapped the
 * official spinner in a drop-shadow pulse, but a halo on the thin ring was
 * invisible on a light theme's white background — users could not find their
 * running sessions in a long list. The breathing now carries a faint SOLID
 * disc (color-mix off --bw-pulse-color) that swells and fades on the same
 * timeline; the row background itself is never touched, so hover/current
 * highlights stay intact and the official spinner keeps its slot.
 */
test('session rows: running breathing carries a visible solid backdrop (v0.37.10)', () => {
  const text = read('src/client.js')
  assert.match(text, /E\(PulseGlow, \{ state: 'ongoing', backdrop: true \}, E\(ui\.StateDot, \{ state: status\.state \}\)\)/,
    'the session-row running breathing wraps the official StateDot with the backdrop disc')
  assert.match(text, /function PulseGlow\(\{ state, color, backdrop, children \}\)/,
    'PulseGlow takes the backdrop flag')
  assert.match(text, /backdrop && 'bw-pulse-backdrop'/, 'the flag lands as an extra class')
  // The disc is fixed to the leading cell, rides --bw-pulse-color, and runs
  // on the same 1.8s timeline as the drop-shadow breathing.
  assert.match(text, /\.bw-pulse-backdrop\{[^}]*display:grid;place-items:center;width:16px;height:16px;border-radius:50%[^}]*animation:bw-breathe 1\.8s ease-in-out infinite,bw-backdrop 1\.8s ease-in-out infinite\}/,
    'the backdrop disc breathes on the shared timeline')
  assert.match(text, /@keyframes bw-backdrop\{0%,100%\{background:transparent\}50%\{background:color-mix\(in srgb,var\(--bw-pulse-color\) 22%,transparent\)\}\}/,
    'the disc swells from transparent to a 22% tint of the state color')
})

/**
 * Running relays outward (v0.37.11): the old rule kept running ON the session
 * row only ("the user found the ongoing relay noisy") — relayStateOf filtered
 * 'ongoing' out of every collapsed-container aggregation, so a folded
 * workspace never breathed blue while it hid running sessions. The user
 * retired that decision on 2026-11-18 ("就和已完成/待审批一样的效果"): the
 * subtree aggregation now reads the row state directly, running holds its
 * official priority slot (pending > running > done), and the settings-card
 * hint — which always listed 运行蓝 among the relayed colors — finally
 * matches the implementation across all 21 dictionaries.
 */
test('status relay: running bubbles outward exactly like done/pending (v0.37.11)', () => {
  const text = read('src/client.js')
  assert.doesNotMatch(text, /return s === 'ongoing' \? null : s/,
    'the ongoing relay filter must stay deleted')
  assert.doesNotMatch(text, /const relayStateOf = \(row\)/,
    'the relayStateOf helper must not come back')
  assert.match(text, /const s = sessionStateOf\(row\)\n {10}if \(pulseRank\(s\) > pulseRank\(best\)\) best = s/,
    'the session-subtree aggregation reads the row state directly')
  // Priority order unchanged: a pending interaction still outranks running.
  assert.match(text, /const PULSE_RANK = \{ warning: 3, ongoing: 2, done: 1 \}/,
    'official status priority stays pending > running > done')
})

/**
 * Icon compatibility (0.10.2): dsh 0.1.6-alpha.1 replaced part of the
 * primitives icon set (IconSendOutline16 -> IconPaperPlaneOutline14 and
 * friends), so a persisted custom icon naming a retired glyph must resolve to a
 * surviving equivalent instead of rendering an empty cell.
 */
test('icons: retired glyphs resolve to a survivor; the picker follows the host set (0.10.2)', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const ICON_ALIASES =')
  const end = text.indexOf('/** Render a primitives icon by name')
  assert.ok(start !== -1 && end !== -1 && start < end, 'icon resolution helpers not found')
  const load = (ui) => new Function('ui', text.slice(start, end) + '\nreturn { resolveIconName }')(ui)

  const oldUi = { IconSendOutline16: () => null, IconSendOutline14: () => null, IconSearchOutline16: () => null }
  assert.equal(load(oldUi).resolveIconName('IconSendOutline16'), 'IconSendOutline16', 'a live glyph is used as-is')
  assert.equal(load(oldUi).resolveIconName('IconNope'), '', 'an unknown glyph degrades to empty')
  assert.equal(load(oldUi).resolveIconName(''), '')
  assert.equal(load(oldUi).resolveIconName(undefined), '')
  assert.equal(load(oldUi).resolveIconName('solid'), '', 'legacy slots are not glyph names')

  const added = ['IconPaperPlaneOutline14', 'IconShieldOutline16', 'IconCompactOutline16', 'IconWrapLinesOutline16', 'IconPlanOutline14']
  const newUi = { IconSendOutline14: () => null }
  for (const name of added) newUi[name] = () => null
  assert.equal(load(newUi).resolveIconName('IconSendOutline16'), 'IconSendOutline14', 'a retired glyph follows its alias chain')
  assert.equal(load(newUi).resolveIconName('IconSendOutline14'), 'IconSendOutline14')
  assert.equal(load({}).resolveIconName('IconSendOutline16'), '', 'an alias with no survivor stays empty rather than crashing')

  const choicesStart = text.indexOf('const ICON_CHOICES = [')
  const choicesEnd = text.indexOf('})()', choicesStart) + 4
  assert.ok(choicesStart !== -1 && choicesEnd > choicesStart, 'icon choice list not found')
  const aliasCode = text.slice(start, end)
  const pickerCode = aliasCode + '\n' + text.slice(choicesStart, choicesEnd)
  const listOf = (ui) => new Function('ui', pickerCode + '\nreturn { ICON_CHOICES, ICON_PICKER_CHOICES }')(ui)
  const onNew = listOf(newUi)
  assert.ok(!onNew.ICON_CHOICES.includes('IconSendOutline16'), 'the retired name is gone from the committed list')
  assert.ok(onNew.ICON_CHOICES.includes('IconSendOutline14'), 'the surviving glyph is committed')
  assert.ok(onNew.ICON_PICKER_CHOICES.includes('IconSendOutline14'), 'the surviving glyph is offered')
  assert.equal(new Set(onNew.ICON_PICKER_CHOICES).size, onNew.ICON_PICKER_CHOICES.length, 'no duplicate cells')
  assert.ok(onNew.ICON_PICKER_CHOICES.includes('solid') && onNew.ICON_PICKER_CHOICES.includes('none'), 'legacy slots always survive')
  assert.ok(onNew.ICON_PICKER_CHOICES.length < onNew.ICON_CHOICES.length, 'glyphs this host lacks are filtered out')
  for (const name of added) {
    assert.ok(onNew.ICON_CHOICES.includes(name), name + ' is part of the committed list')
    assert.ok(onNew.ICON_PICKER_CHOICES.includes(name), name + ' is offered on a host that exports it')
  }
  // A host that lacks the newer glyphs still offers the survivors, never them.
  const bare = listOf({ IconSendOutline14: () => null })
  for (const name of added) assert.ok(!bare.ICON_PICKER_CHOICES.includes(name), name + ' must be filtered out on a host that lacks it')
  assert.ok(bare.ICON_PICKER_CHOICES.includes('IconSendOutline14'), 'the survivor stays offered')
})

/**
 * dsh 0.1.7-rc.1 added exactly two glyphs to the primitives set (the users
 * pair used by the agent-team / subagent surfaces). Invariant 12: a new glyph
 * is committed to the candidate list first; the runtime filter is what keeps a
 * host without it from rendering an empty cell. The generation fallback must
 * also land the historical pixel-suffix spelling on the new name.
 */
test('icons: the 0.1.7-rc.1 users pair is committed and host-filtered (0.21.1)', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const ICON_ALIASES =')
  const end = text.indexOf('/** Render a primitives icon by name')
  const choicesStart = text.indexOf('const ICON_CHOICES = [')
  const choicesEnd = text.indexOf('})()', choicesStart) + 4
  const pickerCode = text.slice(start, end) + '\n' + text.slice(choicesStart, choicesEnd)
  const listOf = (ui) => new Function('ui', pickerCode + '\nreturn { ICON_CHOICES, ICON_PICKER_CHOICES, resolveIconName }')(ui)

  const pair = ['IconUsersOutlineRegular', 'IconUsersOutlineMedium']
  const rc1 = { IconFolderOpenRegular: () => null }
  for (const name of pair) rc1[name] = () => null
  const onRc1 = listOf(rc1)
  for (const name of pair) {
    assert.ok(onRc1.ICON_CHOICES.includes(name), name + ' is committed to the candidate list')
    assert.ok(onRc1.ICON_PICKER_CHOICES.includes(name), name + ' is offered on a host that exports it')
  }
  assert.equal(
    onRc1.resolveIconName('IconUsersOutline16'), 'IconUsersOutlineRegular',
    'the pixel-suffix spelling lands on the new generation name',
  )
  // Pre-0.1.7 hosts: the pair is unknown, so both disappear from the grid
  // (never an empty cell) while the legacy spellings keep resolving.
  const oldHost = listOf({ IconFolderOpen16: () => null })
  for (const name of pair) {
    assert.ok(!oldHost.ICON_PICKER_CHOICES.includes(name), name + ' must not become an empty icon cell on an old host')
    assert.equal(oldHost.resolveIconName(name), '', name + ' resolves to nothing there')
  }
  assert.ok(oldHost.ICON_PICKER_CHOICES.includes('IconFolderOpen16'), 'the host’s own legacy spellings stay offered')
  assert.ok(oldHost.ICON_PICKER_CHOICES.includes('solid') && oldHost.ICON_PICKER_CHOICES.includes('none'), 'legacy slots always survive')
})

/**
 * Session reorder fallback (0.10.2): dsh 0.1.6-alpha.1 stopped injecting
 * insertSessionBefore, which used to be the only reorder channel — the browser
 * keeps its own flat order so the gesture keeps working.
 */
test('session reorder: host action preferred, browser-local order as the fallback (0.10.2)', () => {
  const text = read('src/client.js')

  const start = text.indexOf('function reorderIds(ids, id, anchor)')
  const end = text.indexOf('const countSessionTree = (node) =>')
  assert.ok(start !== -1 && end !== -1 && start < end, 'reorderIds not found')
  const { reorderIds } = new Function(text.slice(start, end) + '\nreturn { reorderIds }')()
  assert.deepEqual(reorderIds(['a', 'b', 'c'], 'c', 'a'), ['c', 'a', 'b'], 'move before an anchor')
  assert.deepEqual(reorderIds(['a', 'b', 'c'], 'a', 'c'), ['b', 'a', 'c'])
  assert.deepEqual(reorderIds(['a', 'b', 'c'], 'a', undefined), ['b', 'c', 'a'], 'no anchor appends')
  assert.deepEqual(reorderIds(['a', 'b', 'c'], 'b', 'gone'), ['a', 'c', 'b'], 'a vanished anchor appends')
  assert.deepEqual(reorderIds([], 'a', undefined), ['a'])
  assert.deepEqual(reorderIds(undefined, 'a', undefined), ['a'], 'a missing list is tolerated')

  // Store action: hydration replaces state wholesale, so a state persisted
  // before this key existed must still accept the write. The slice starts at
  // declaredPathOf: the pg actions normalize through it and the pg order
  // helpers (pgParentPathOf et al.) live between it and the store.
  const storeStart = text.indexOf('const declaredPathOf =')
  const storeEnd = text.indexOf('/* ========================= title cache store')
  assert.ok(storeStart !== -1 && storeEnd !== -1 && storeStart < storeEnd, 'view store not found')
  const def = new Function('storeKit', text.slice(storeStart, storeEnd) + '\nreturn createViewStore()')({ defineStore: (d) => d })
  assert.deepEqual(def.init().sessionOrder, {}, 'init carries the new key')
  const setSessionOrder = def.actions.setSessionOrder
  const stale = { folders: [] }
  setSessionOrder(stale, 'ws1', ['a', 'b'])
  assert.deepEqual(stale.sessionOrder.ws1, ['a', 'b'])
  setSessionOrder(stale, 'ws1', [])
  assert.equal('ws1' in stale.sessionOrder, false, 'an empty order clears the entry')
  setSessionOrder(stale, 'ws2', undefined)
  assert.equal('ws2' in stale.sessionOrder, false)
  setSessionOrder(stale, 'ws3', 'not-a-list')
  assert.equal('ws3' in stale.sessionOrder, false)

  // Wiring: the host action stays authoritative; the local order only applies
  // where the host no longer injects one.
  assert.match(text, /typeof insertSessionBefore === 'function' \? \[\] : sessionOrderOf\(workspace\.workspaceId\)/,
    'the host order must win wherever the action exists')
  assert.match(text, /actions\.setSessionOrder\(workspaceId, reorderIds\(flat\.map/,
    'the fallback commits the move into the local order')
  assert.match(text, /const sessionOrderMap = useStore \? \(useStore\(s => s\.sessionOrder\) \|\| \{\}\) : \{\}/,
    'the browser subscribes to the local order')
  // v0.18.0 wrapped the commit in a `reorder` closure — the cross-group rename
  // runs first, then the order. What this guards is unchanged: the host
  // channel is still tried before the browser-local fallback.
  const dropStart = text.indexOf('const commitSessionDrop = (workspaceId, targetSessionId, half) => {')
  const dropEnd = text.indexOf('const commitSessionMoveOut = (workspaceId) => {', dropStart)
  assert.ok(dropStart !== -1 && dropEnd !== -1 && dropStart < dropEnd, 'the session drop commit is missing')
  const dropBody = text.slice(dropStart, dropEnd)
  assert.ok(
    dropBody.indexOf("typeof insertSessionBefore === 'function'") < dropBody.indexOf('actions.setSessionOrder'),
    'the host channel is tried first in the drop commit',
  )
})

/**
 * The two-layer tree (v0.12.0). Disk nesting follows the official
 * owningParentFolder semantics — a workspace row nests under its nearest
 * registered ancestor directory, no virtual nodes for unregistered paths —
 * while name groups ("/" in titles) live INSIDE each level. This drives
 * buildTree for real across both layers.
 */
test('buildTree: disk nesting + name groups inside each level (0.12.0)', () => {
  const text = read('src/client.js')
  const helpers = new Function(text.slice(
    text.indexOf('const basename ='),
    text.indexOf('const splitPlainSegs ='),
  ) + text.slice(
    text.indexOf('const splitPlainSegs ='),
    text.indexOf('const normPath ='),
  ) + text.slice(
    text.indexOf('const DISK_SEP ='),
    text.indexOf('const countWorkspaces ='),
  ) + '\nreturn { buildTree, diskParentMapOf, normDiskPath }')()
  const { buildTree, diskParentMapOf, normDiskPath } = helpers

  // Windows paths normalize for comparison without interpreting POSIX
  // backslashes as separators.
  assert.equal(normDiskPath('C:\\Users\\kanna'), 'C:/Users/kanna')
  assert.equal(normDiskPath('/home/u/'), '/home/u')

  const items = [
    { workspaceId: 'a', title: 'web/前端', path: '/home/u/web' },
    { workspaceId: 'b', title: 'api', path: '/home/u/web/api' },
    { workspaceId: 'c', title: 'web/后端', path: '/home/u/other' },
    { workspaceId: 'd', title: 'deep/nested/x', path: '/home/u/web/api/d' },
    { workspaceId: 'top', title: '独立', path: '/srv' },
  ]
  // Disk ancestry: b and d nest under a; nothing nests under c (its
  // directory /home/u/other has no registered child).
  const parents = diskParentMapOf(items)
  assert.equal(parents.get('a'), undefined)
  assert.equal(parents.get('b'), 'a')
  assert.equal(parents.get('d'), 'b')
  assert.equal(parents.get('top'), undefined)

  const tree = buildTree(items)
  // Root level: one name group (web) holding a and c; the standalone row.
  assert.deepEqual(tree.folders.map((f) => f.name), ['web'])
  assert.deepEqual(tree.folders[0].workspaces.map((w) => w.workspaceId), ['a', 'c'])
  assert.deepEqual(tree.workspaces.map((w) => w.workspaceId), ['top'])
  // a's disk children form a nested LEVEL with its own name groups.
  const a = tree.folders[0].workspaces[0]
  assert.ok(a.sub, 'a has nested workspaces')
  assert.deepEqual(a.sub.workspaces.map((w) => w.workspaceId), ['b'])
  assert.deepEqual(a.sub.folders, [], "b's title has no '/', so a's nested level holds no name groups")
  // Sub-level folder identity keys carry the owning chain so same-named
  // groups in different levels never share expansion/styling state.
  // (checked on b's nested level below, where d's title forms groups)
  // d (b's disk child) sits inside b's sub level, inside the deep group.
  const b = a.sub.workspaces[0]
  assert.ok(b.sub)
  // d's title 'deep/nested/x' forms the chain deep → nested inside b's level.
  assert.deepEqual(b.sub.folders.map((f) => f.name), ['deep'])
  assert.deepEqual(b.sub.folders[0].folders.map((f) => f.name), ['nested'])
  assert.deepEqual(b.sub.folders[0].folders[0].workspaces.map((w) => w.workspaceId), ['d'])
  assert.equal(b.sub.folders[0].idPath, 'a//b//deep')
  // c has no nested level: sub is null, the row stays a leaf.
  assert.equal(tree.folders[0].workspaces[1].sub, null)
})

/**
 * View options (v0.13): the official group/order menu plus the two
 * slash-grouping toggles. Guards the store contract (defaults in init,
 * fallback reads), the toggle-aware tree builders, and the menu wiring
 * (feature-probed primitives Menu, disabled rows for options that cannot
 * affect the current mode, anchor suppression while recency sorts).
 */
test('view options: group/order menu + the two slash toggles (0.13.0)', () => {
  const text = read('src/client.js')
  // v0.15: the workspace name layer ships OFF (see the opt-in test below);
  // session grouping keeps its 0.13 default.
  assert.match(text, /groupBy: 'workspace-tree', orderBy: 'manual', archivedFilter: 'default', workspaceGroupMode: 'disk', sessionTitleSlash: true, workspaceTitleSlash: false, ungroupedOpen: true/)
  // v0.20.0: the archived filter rides the same store (official mirror).
  assert.match(text, /setArchivedFilter: \(d, value\)/)
  assert.match(text, /useStore\(s => s\.archivedFilter\) \|\| 'default'/)
  // v0.21.0: grouping strategy, collapsible Ungrouped, listing quota.
  assert.match(text, /setWorkspaceGroupMode: \(d, value\)/)
  assert.match(text, /setUngroupedOpen: \(d, value\)/)
  // v0.31.0: init bakes prefs.appearance (stroke ships OFF) for fresh installs.
  // v0.38.6: the listing quota ships at 5 (was 0 = unlimited).
  assert.match(text, /prefs: \{ compactChains: true, sessionLimit: 5, appearance: \{ color: '', glow: 0, weight: 0, shadow: false, stroke: false, strokeWidth: 1, strokeColor: '#808080' \} \}/)
  assert.match(text, /useStore\(s => s\.ungroupedOpen\) !== false/)
  for (const action of ['setGroupBy', 'setOrderBy', 'setSessionTitleSlash', 'setWorkspaceTitleSlash']) {
    assert.ok(text.includes(action + ': (d, value)'), 'store action ' + action)
  }
  assert.match(text, /useStore\(s => s\.groupBy\) \|\| 'workspace-tree'/)
  assert.match(text, /useStore\(s => s\.sessionTitleSlash\) !== false/)

  const helpers = new Function(text.slice(
    text.indexOf('const basename ='),
    text.indexOf('const splitPlainSegs ='),
  ) + text.slice(
    text.indexOf('const splitPlainSegs ='),
    text.indexOf('const normPath ='),
  ) + text.slice(
    text.indexOf('function buildSessionTree'),
    text.indexOf('function reorderIds'),
  ) + text.slice(
    text.indexOf('const DISK_SEP ='),
    text.indexOf('const countWorkspaces ='),
  ) + '\nreturn { buildTree, buildSessionTree }')()
  const { buildTree, buildSessionTree } = helpers

  const items = [
    { workspaceId: 'a', title: 'web/前端', path: '/home/u/web' },
    { workspaceId: 'b', title: 'api', path: '/home/u/web/api' },
  ]
  // 'disk' strategy: no name layer — workspaces mount straight at their disk
  // level; the DISK layer is a filesystem fact and survives.
  const flat = buildTree(items, 'disk')
  assert.deepEqual(flat.folders, [], 'no name groups')
  assert.deepEqual(flat.workspaces.map((w) => w.workspaceId), ['a'])
  assert.equal(flat.workspaces[0].leaf, 'web/前端', 'leaf keeps the full title')
  assert.equal(flat.workspaces[0].folderPath, '')
  assert.ok(flat.workspaces[0].sub, 'disk nesting survives')
  assert.equal(flat.workspaces[0].sub.workspaces[0].leaf, 'api')
  // 'slash' strategy (issue #7): name groups WITHOUT disk nesting — b is no
  // longer inferred to be a's child from the shared directory.
  const slashOnly = buildTree(items, 'slash')
  assert.equal(slashOnly.workspaces.map((w) => w.workspaceId).join(','), 'b', 'no disk inference at the root')
  assert.equal(slashOnly.folders.length, 1, 'the slash of the title groups')
  assert.equal(slashOnly.folders[0].name, 'web')
  assert.equal(slashOnly.folders[0].workspaces[0].leaf, '前端')
  assert.equal(slashOnly.folders[0].workspaces[0].sub, null, 'no disk children exist')
  // 'disk-slash' strategy: both layers, the historical workspaceSlash-on shape.
  const both = buildTree(items, 'disk-slash')
  assert.equal(both.folders[0].workspaces[0].leaf, '前端')
  assert.ok(both.folders[0].workspaces[0].sub, 'disk nesting survives under the name folder')
  assert.equal(both.folders[0].workspaces[0].sub.workspaces[0].leaf, 'api')

  const rows = [
    { id: '1', title: 'proj/设计' },
    { id: '2', title: 'plain' },
  ]
  // Session slash toggle OFF: every row at the root, full title as leaf.
  const sess = buildSessionTree(rows, false)
  assert.deepEqual(sess.groups, [])
  assert.deepEqual(sess.sessions.map((s) => s.leaf), ['proj/设计', 'plain'])
  // Default (toggle on) keeps the founding grouping behavior.
  const grouped = buildSessionTree(rows, true)
  assert.equal(grouped.groups.length, 1)
  assert.equal(grouped.groups[0].name, 'proj')

  // The menu mirrors the official ViewOptionsMenu and feature-probes Menu;
  // options that cannot affect the current mode render disabled.
  assert.match(text, /function ViewOptionsMenu/)
  assert.match(text, /typeof ui\.Menu !== 'function'\) return null/)
  assert.match(text, /disabled: groupBy === 'flat'/)
  // v0.15: the workspace slash toggle LEFT this menu (it lives in the settings
  // card now), so the workspace-tree-only disable rule is gone with it.
  assert.doesNotMatch(text, /id: 'workspace-slash'/, 'workspace toggle no longer rides the view menu')
  // Recency ordering is presentational: reorder anchors suppressed.
  assert.match(text, /if \(orderBy === 'updated'\) return null/)
  // alpha.2 retention contract: open goes through the navigation service.
  assert.match(text, /open: \(sessionId\) => \{ uiWorkspace\.openSession\(sessionId\) \}/)
  assert.match(text, /mainSessionIdOf/)
})

/**
 * The add-workspace flow runs the OFFICIAL interaction (v0.12.0): the
 * browser is the owner (open/busy/onPicked/onCancel/onError), the composed
 * picker serves the declared child hole, and a picked directory is adopted
 * with createWorkspace + startSession — the shipped browser's behavior.
 * v0.28.0: a browse Host renders the SHIPPED in-app dialog right in the
 * sidebar — the occupant's component read off the sidebar hole's ledger
 * (the v0.22.0 hero read) — instead of being pointed at the empty-state
 * page; the pointer dialog stays as the floor when the ledger hides the
 * entry.
 */
test('add-workspace flow: official chooser, browse Host renders the shipped dialog in place (v0.28.0)', () => {
  const text = read('src/client.js')
  // The affordance probes the composed backend and rides the OFFICIAL chooser;
  // a browse Host opens 'add-flow', which renders the SHIPPED occupant read
  // off the sidebar hole's ledger (never a plugin-built browser — the seat
  // shadowing makes that unrenderable for good).
  assert.match(text, /pickerCapabilityNow\(\)/)
  assert.match(text, /const startAddFlow = \(\) => \{/)
  assert.match(text, /if \(kind === 'browse'\) \{ setDialog\(\{ kind: 'add-flow' \}\); return undefined \}/)
  assert.match(text, /if \(pickerRefusal\(reason\)\) \{ setDialog\(\{ kind: 'add-flow' \}\); return \}/)
  // The ledger read: browserInjected exposes it, the browser consumes it, and
  // the dialog branch renders the occupant with this seat's owner
  // conversation — falling back to the add-guide pointer when absent.
  assert.match(text, /sidebarFlowEntry: \(\) => \{/)
  assert.match(text, /slots\.entries\('sidebar\.workspaces\.directoryFlow'\)/)
  assert.match(text, /pickDirectory, listDirectory, createDirectory,\s*\n\s*sidebarFlowEntry,/)
  assert.match(text, /if \(dialog\.kind === 'add-guide' \|\| dialog\.kind === 'add-flow'\) \{/)
  assert.match(text, /const flowEntry = dialog\.kind === 'add-flow'/)
  assert.match(text, /E\(flowEntry\.component, \{/)
  assert.match(text, /onPicked: \(path\) => \{ setDialog\(null\); if \(path\) adoptDirectory\(String\(path\)\) \}/)
  assert.match(text, /'add\.guide'/, 'the pointer dialog stays as the fallback floor')
  assert.doesNotMatch(text, /DirectoryBrowseDialog|BetterFlow|markPickerBrowse/,
    'the hand-made directory browser must never return')
  // Native Hosts ride the SAME official host service (no custom chooser).
  assert.match(text, /pickDirectory: \(\) => uiWorkspace\.pickDirectory\(\)/)
  // The owner adopts with create + startSession; no parent-group popup.
  assert.match(text, /createWorkspace\(\{ path: String\(path\) \}\)/)
  assert.match(text, /startSession\(workspace\.workspaceId\)/)
  assert.doesNotMatch(text, /'flow\.parent'|'flow\.picked'|initialParent/,
    'the parent-group popup must not return')
})


/**
 * Context menu (v0.14.0): mirrors the OFFICIAL row menus item-for-item —
 * same ids, icons, danger semantics, and the official 'workspace'
 * dictionary COPY bound at apply time so upstream rewording follows
 * without a release. Customize appearance appends after a separator; the
 * session archive entry is deliberately NOT destructive (official
 * semantics), and the menu renders through the official primitives Menu.
 */
test('context menu: official alignment via the workspace dictionary (0.14.0)', () => {
  const text = read('src/client.js')
  assert.match(text, /ctx\.locale\.bind\('workspace'\)/, 'binds the official dictionary')
  assert.match(text, /let officialT = null/)
  assert.match(text, /officialT,/)
  // Menu entries follow official ids, icons, and danger semantics; the
  // v0.20.0 mirror (pin/rename/fork/archive-unarchive) reads the official
  // dictionary through the params-aware official() wrapper.
  assert.match(text, /ot\('delete\.workspace'\)/)
  assert.match(text, /official\('menu\.fork', t\('menu\.fork'\)\)/)
  assert.match(text, /official\('menu\.archiveSession', t\('menu\.archive'\)\)/)
  assert.match(text, /official\('menu\.unarchiveSession', t\('menu\.archive'\)\)/)
  assert.match(text, /official\(pinned \? 'menu\.unpinSession' : 'menu\.pinSession'/)
  assert.match(text, /official\('rename', t\('menu\.rename'\)\)/)
  assert.match(text, /icon\('IconArchiveOutline20', 16\)/)
  assert.match(text, /icon\('IconTrashOutline16', 16\), danger: true/)
  // The archive entry must NOT be destructive (official Rows.tsx comment).
  assert.match(text, /deliberately NOT styled destructive/)
  // Rendered through the official primitives Menu, positioned by the event.
  assert.match(text, /typeof ui\.Menu === 'function'\) \? E\(ui\.Menu/)
  // dsh 0.2.2-rc.5 RETIRED the `getAnchorRect` callback: the primitive now
  // positions from `anchorPoint` (a viewport coordinate) and `contextual`
  // marks right-click semantics. Both spellings ship together so a pre-0.2.2
  // host keeps the old callback and the new host ignores it — losing the
  // anchorPoint arm is exactly what silently broke right-click after the app
  // update, so it is asserted here.
  assert.match(text, /anchorPoint: \{ x: ctx\.x, y: ctx\.y \}/, 'right-click menu carries the new anchorPoint contract')
  assert.match(text, /contextual: true/, 'right-click menu opts into contextual semantics')
  assert.match(text, /getAnchorRect: \(\) => new DOMRect\(ctx\.x, ctx\.y, 0, 0\)/, 'the pre-0.2.2 callback stays for older hosts')
  // The empty-state hero picker anchors through `anchorRef` on 0.2.2+ and the
  // retired rect callback on older hosts.
  assert.match(text, /anchorRef !== null && anchorRef !== undefined \? \{ anchorRef \} : \{\}/, 'hero picker forwards anchorRef')
  assert.match(text, /getAnchorRect: \(\) => \(anchorRef && anchorRef\.current/, 'hero picker keeps the rect fallback')
  // dsh 0.2.1-alpha.5's fifth official entry rides after archive (order 450):
  // the clipboard write is feature-probed on the host primitive, so the whole
  // row hides where the primitives lack it.
  assert.match(text, /official\('menu\.sessionId', t\('menu\.sessionId'\)\)/)
  assert.match(text, /id: 'copy-id',/)
  assert.match(text, /icon\('IconCopyOutlineRegular', 16\)/)
  assert.match(text, /typeof ui\.writeClipboard === 'function' \? \[\{\n\s*id: 'copy-id',/)
  // The bw-only entries ride after a separator.
  assert.match(text, /id: 'customize', label: t\('custom\.title'\), icon: icon\('IconPersonalizationOutline16', 16\)/)
})

/**
 * Official 0.1.7 mirror (v0.20.0): the session-action surface follows the
 * shipped row entries — pin/rename/fork/archive(-unarchive) in official
 * order, the stop-and-archive confirmation on the Host refusal, the
 * archived-filter view option, pinned-row fronting, and the two settings
 * gates (right-click trigger vs the official-style "..." button, row hover
 * buttons). Also guards the 0.1.7 status-hook migration and the icon-set
 * generation fallback that keeps pre-0.1.7 glyph names rendering.
 */
test('official mirror: pin/archive surface, archived filter, gates, status migration (v0.20.0)', () => {
  const text = read('src/client.js')
  // Status hooks, BOTH eras: useSessionStatus preferred, the pending-only
  // hook kept for pre-0.1.7 hosts, summary fields filling the rest.
  assert.match(text, /useSessionPendingInteraction, useSessionStatus, useWorkspaces/)
  assert.match(text, /statusMap = typeof useSessionStatus === 'function' \? useSessionStatus\(s => s\) : null/)
  assert.match(text, /visiblePendingKind\(st && st\.pendingInteraction && st\.pendingInteraction\.kind\) \|\| pendingKindOf\(pending, id\)/)
  assert.match(text, /completed: summary\.completed === true \|\| \(st && st\.completionUnread === true\)/)
  // Pin/unpin/unarchive reach the injected face feature-probed; archive
  // passes the stopActivity hop through for the confirmation flow.
  assert.match(text, /pinSession: typeof uiWorkspace\.pinSession === 'function'/)
  assert.match(text, /unpinSession: typeof uiWorkspace\.unpinSession === 'function'/)
  assert.match(text, /unarchiveSession: typeof uiWorkspace\.unarchiveSession === 'function'/)
  assert.match(text, /archiveSession: \(sessionId, options\) => uiWorkspace\.archiveSession\(sessionId, options\)/)
  assert.match(text, /reason\.name === 'WorkspaceArchiveError'/)
  assert.match(text, /stopActivity: true/)
  // The archived filter mirrors the official ArchivedFilter semantics and
  // lives in the view store next to groupBy/orderBy.
  assert.match(text, /if \(archivedFilter === 'show'\) return true/)
  assert.match(text, /if \(archivedFilter === 'only'\) return !!archived/)
  assert.match(text, /setArchivedFilter: \(d, value\)/)
  // Pinned rows front their section (official sectionMembers partition) and
  // archived rows never open or drag.
  assert.match(text, /const pinnedPartition = \(rows\)/)
  assert.match(text, /pinnedSet\.has\(id\) && !archivedSet\.has\(id\)/)
  assert.match(text, /dragEvents: workspaceId && !session\.archived \? sessionDragEvents/)
  // The settings gate: the hover quick buttons (absent key = enabled). The
  // right-click menu is the only ctx trigger since the in-row "..."
  // affordances retired — session row (v0.35.0) and workspace row (v0.35.1):
  // no onMenu prop, no ellipsis icon, no sessionMenu setting anywhere.
  assert.match(text, /rowActionsEnabled = prefsMap\.rowActions !== false/)
  assert.match(text, /quick: rowActionsEnabled/)
  assert.doesNotMatch(text, /sessionMenuEnabled/)
  assert.doesNotMatch(text, /'settings\.sessionMenu/)
  assert.doesNotMatch(text, /IconEllipsisOutline16/)
  assert.doesNotMatch(text, /function WorkspaceRow\(\{ workspace, depth, count, sessionsOpen, onToggle, onStart, onMenu,/)
  // The view options menu rides the OFFICIAL dictionary for the filter
  // section and hides it entirely where the host lacks the keys.
  assert.match(text, /official\('filterBy\.label'\)/)
  assert.match(text, /hasFilter \? \[/)
  // Icon-set generation fallback: pre-0.1.7 pixel-suffix names resolve to
  // the Regular/Medium spellings before degrading to null.
  assert.match(text, /if \(ui\[base \+ 'Regular'\]\) return base \+ 'Regular'/)
  assert.match(text, /const C = ui\[resolveIconName\(name\)\]/)
})

/**
 * dsh 0.2.1-alpha.5 mirror (v0.30.0): the session-id menu row reports through
 * the official primitives Toast when the host ships it (body portal, official
 * look) and falls back to the plugin's own chip otherwise; the quota's
 * always-visible set follows the official attention semantics (see the issue
 * round test), and the retired forkError mirror keeps its typeof defenses.
 */
test('copy-session-id notice: official toast or fallback chip (v0.30.0)', () => {
  const text = read('src/client.js')
  // Feature probes, both directions.
  assert.match(text, /const officialToast = typeof ui\.Toast === 'function' \? ui\.Toast : null/)
  assert.match(text, /id === 'copy-id' && typeof ui\.writeClipboard === 'function'/)
  // Official wiring: copied === true is success, everything else fails.
  assert.match(text, /ok: copied === true/)
  // The official path keys on seq; the fallback chip rides the fork-notice
  // styling with its own close button; both self-dismiss (onDone / cap).
  assert.match(text, /key: 'bw-copy-' \+ copyNotice\.seq/)
  assert.match(text, /tone: copyNotice\.ok \? 'success' : undefined/)
  assert.match(text, /onDone: \(\) => setCopyNotice\(null\)/)
  assert.match(text, /\(copyNotice && !officialToast\)\n\s*\? E\('div', \{ className: 'bw-toast', role: 'status' \}/)
  assert.match(text, /onClick: \(\) => setCopyNotice\(null\),/)
  // Copy rides the official dictionary with the aligned local fallback, for
  // both outcomes.
  assert.match(text, /officialText\(copyNotice\.ok \? 'toast\.sessionIdCopied' : 'toast\.sessionIdCopyFailed',/)
  // The retired forkError mirror stays defensive (rc.2-era hosts).
  assert.match(text, /typeof dismissForkError === 'function'/)
  // Dictionary: all three keys are local (pre-0.2.1 hosts have no official
  // copy) — zh carries them and the key-set test pins the other 20.
  const zhKeys = text.slice(text.indexOf('const zh = {'), text.indexOf('const en = {'))
  assert.match(zhKeys, /'menu\.sessionId': '复制 Session ID',/)
  assert.match(zhKeys, /'toast\.sessionIdCopied': 'Session ID 已复制',/)
  assert.match(zhKeys, /'toast\.sessionIdCopyFailed': '复制失败，请重试',/)
})

/**
 * Issue round v0.21.0: four reports, one release. #9's two defects (the
 * missing ./package.json export that kept the client half out of the desktop
 * boot graph, and the customize-dialog icon pick that overwrote itself),
 * #6's collapsible Ungrouped block, #7's tri-state grouping wired to BOTH
 * faces, and #8's progressive session listing.
 */
test('issue round: exports fix, icon pick, ungrouped fold, tri-state, quota (v0.21.0)', () => {
  const text = read('src/client.js')
  // #9-1: desktop module discovery resolves <pkg>/package.json through the
  // exports map; without this row the client half never enters the boot
  // graph (ERR_PACKAGE_PATH_NOT_EXPORTED, silently swallowed).
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.exports['./package.json'], './package.json', 'the manifest subpath is exported')
  // #9-2: the dialog fallback only FILLS the field readAppearance drops —
  // a fresh pick must always win over it.
  assert.match(text, /icon: patch\.icon \|\| prev\.icon \|\| 'solid'/)
  assert.doesNotMatch(text, /icon: prev\.icon \|\| 'solid'/)
  // #6: the Ungrouped bucket folds like a group row; search keeps it open.
  assert.match(text, /const open = searching \|\| ungroupedOpen/)
  assert.match(text, /setUngroupedOpen\(!open\)/)
  // #7: the menu section and the settings segmented control write the ONE
  // store key through the same action; buildTree speaks all three modes and
  // slash-only skips the disk parent map entirely.
  assert.match(text, /id: 'ws-disk-slash'/)
  assert.match(text, /onWsGroupPick\(id\.slice\(3\)\)/)
  assert.match(text, /setWorkspaceGroupMode\('slash'\)/)
  assert.match(text, /const diskParentOf = diskOn \? diskParentMapOf\(list\) : new Map\(\)/)
  assert.match(text, /d\.workspaceTitleSlash = d\.workspaceGroupMode !== 'disk'/, 'the legacy boolean rides along for downgrades')
  // #8: the quota skips blank/running/subagent/pinned rows (v0.30.0: plus the
  // official attention window — pending/completed/current stay visible within
  // the first 50 non-blank rows, the shipped watermark's auto cap); the
  // overflow row rides the legacy sessions.expand copy; search bypasses the
  // quota.
  assert.match(text, /row\.blank \|\| row\.running \|\| row\.subagents > 0 \|\| row\.pinned/)
  assert.match(text, /const SESSION_ATTENTION_WINDOW = 50/)
  assert.match(text, /row\.pending \|\| row\.completed \|\| row\.id === currentId/)
  assert.match(text, /limitSessionsForRender\(full, searching \? 0 : sessionLimit, limitLifted\[workspace\.workspaceId\], currentId\)/)
  // v0.38.6: one shared "more" row for BOTH lists (sessions and container
  // children) — the legacy sessions.expand copy is retired in favour of it.
  assert.match(text, /t\('rows\.more', \{ n: limited\.hidden \}\)/)
  // v0.36.2: search renders the FULL session record under a matched
  // workspace — the pruner (searchSessionNode) is gone, a title-matched
  // project no longer shows zero sessions.
  assert.doesNotMatch(text, /const searchSessionNode|searchSessionNode\(/, 'the session pruner must not come back')
  assert.match(text, /for \(const s of sessions\) out\.push\(renderSessionRow\(s, depth, workspaceId, byUpdated\)\)/)
})

/**
 * Progressive listing ON BY DEFAULT + container children (v0.38.6, user:
 * 「文件夹下面的子目录或者子会话大于5个则默认展示最新的五个…增加一个more的
 * 按钮查看更多」). The quota shipped since v0.21.0 but OFF, so nothing was ever
 * capped; the default became 5, and a folder's own children (sub-folders AND
 * workspaces) now ride the same quota as the session lists.
 */
test('listing quota: 5 by default, containers capped, one "more" row', () => {
  const text = read('src/client.js')
  // The default + the generation-aware read: an explicit pick (marker written
  // by setPref) wins, an absent marker means "never touched" ⇒ 5. Old
  // snapshots persisted 0 from init, which must NOT read as "unlimited".
  assert.match(text, /const DEFAULT_SESSION_LIMIT = 5/)
  assert.match(text, /const sessionLimitOf = \(prefs\) => \{/)
  assert.match(text, /if \(p\.sessionLimitSet !== true\) return DEFAULT_SESSION_LIMIT/)
  assert.match(text, /const raw = Math\.floor\(Number\(p\.sessionLimit\)\)/)
  assert.match(text, /return Number\.isFinite\(raw\) && raw > 0 \? Math\.min\(raw, 500\) : 0/)
  // Both surfaces read through it (the browser tree and the settings card).
  assert.match(text, /const sessionLimit = sessionLimitOf\(prefs\)/)
  assert.match(text, /const sessionLimit = sessionLimitOf\(prefsMap\)/)
  assert.doesNotMatch(text, /Math\.floor\(Number\(prefs\.sessionLimit\)\)|Math\.floor\(Number\(prefsMap\.sessionLimit\)\)/,
    'no surface may read the raw key — the default would be lost')
  // An explicit pick pins itself, otherwise the user could never keep "All".
  assert.match(text, /if \(key === 'sessionLimit'\) d\.prefs\.sessionLimitSet = true/)
  // Container children: same quota, same one-click lift, search bypasses.
  assert.match(text, /const capChildren = \(key, entries, keepOf\) => \{/)
  assert.match(text, /if \(searching \|\| !sessionLimit \|\| limitLifted\[key\]\) return \{ entries, hidden: 0 \}/)
  assert.match(text, /else if \(counted < sessionLimit\) \{ visible\.push\(entry\); counted \+= 1 \}/)
  assert.match(text, /return \{ entries: visible, hidden: folded\.length \}/)
  // The entry holding the current session is never folded and never counted —
  // same discipline as the session quota, so 定位当前会话 always finds a row.
  assert.match(text, /const kidHoldsCurrent = \(kid\) => \(kid\.kind === 'folder' \? subHasCurrent\(kid\.item\) : wsHasCurrent\(kid\.item\)\)/)
  assert.match(text, /const kept = keepOf \? keepOf\(entry\) === true : false/)
  assert.match(text, /capChildren\(key, ordered, kidHoldsCurrent\)/)
  assert.match(text, /capChildren\(limitKey, ordered, kidHoldsCurrent\)/)
  assert.match(text, /const moreChildrenRow = \(key, depth, hidden\) => E\('button', \{/, 'the more row is a real button')
  assert.match(text, /className: 'bw-row bw-overflow-row'/)
  assert.match(text, /t\('rows\.more', \{ n: hidden \}\)/)
  assert.match(text, /onClick: \(\) => setLimitLifted\(\(current\) => \(\{ \.\.\.current, \[key\]: true \}\)\)/)
  // Folders come first, then workspaces — the shipped order — and the flag
  // keeps a workspace row's project-group menu entry (allowPg) intact.
  assert.match(text, /for \(const folder of node\.folders\) kids\.push\(\{ kind: 'folder', item: folder \}\)/)
  assert.match(text, /for \(const workspace of node\.workspaces\) kids\.push\(\{ kind: 'ws', item: workspace \}\)/)
  assert.match(text, /const key = 'children:' \+ idPath/)
  // The settings control still offers the four states (0 = unlimited).
  assert.match(text, /\[\[0, t\('settings\.sessionLimit\.all'\)\], \[5, '5'\], \[10, '10'\], \[25, '25'\]\]/)
  // i18n: the new key exists in every dictionary (key-set equality is asserted
  // elsewhere; this pins the specific key the more row reads).
  const more = (text.match(/'rows\.more':/g) || []).length
  assert.equal(more, 21, 'rows.more exists in all 21 dictionaries')
})

/**
 * v0.39.2: a lifted "more" fold must live for ONE expansion, not the whole
 * mount (user: 「为什么我收起目录以后再展开没有只显示5条,下面的自动收起」).
 * Collapsing a container drops its lift so the next expand starts at the quota
 * again; collapse-all drops every lift.
 */
test('listing quota: collapsing a container drops its "more" lift (v0.39.2)', () => {
  const text = read('src/client.js')
  assert.match(text, /const clearLift = \(key\) => setLimitLifted\(\(current\) => \{/)
  assert.match(text, /if \(!current \|\| current\[key\] !== true\) return current/)
  assert.match(text, /delete next\[key\]/)
  // Both folder branches (project-group bin + name folder) drop the lift when
  // they collapse; the lift key is the same 'children:' + idPath the cap reads.
  assert.equal((text.match(/if \(expanded\) clearLift\('children:' \+ idPath\)/g) || []).length, 2,
    'both folder branches drop the children lift on collapse')
  // A workspace's own session list and its disk-sub level drop theirs too.
  assert.match(text, /if \(open\) \{ clearLift\(workspace\.workspaceId\); clearLift\('sub:' \+ workspace\.workspaceId\) \}/)
  // Collapse-all drops every lift.
  assert.match(text, /actions\.collapseAllTree\(\{ expanded, sessionsExpanded, sessionGroups, ungroupedOpen: false, projectRootOpen: false \}\)[\s\S]{0,200}?setLimitLifted\(\{\}\)/)
  // The lift is still set by the "more" row (unchanged).
  assert.match(text, /onClick: \(\) => setLimitLifted\(\(current\) => \(\{ \.\.\.current, \[key\]: true \}\)\)/)
})

/**
 * Group discoverability (v0.15.0): a row could always be grouped by retyping
 * its title, but nothing in the UI said so — no "new group" affordance, and
 * drag-into-group only worked once a group already existed. The header button
 * + drop slot and the menu entry funnel into one dialog, and grouping stays a
 * name projection: no empty group container, no new store key.
 */
test('group move: one shared menu entry on every row kind, one dialog for both entry paths', () => {
  const text = read('src/client.js')
  // One shared item object, gated PER NAME LAYER (v0.15): a workspace row
  // offers "move to group" only while "/" grouping is on for workspaces, a
  // session row while its own layer is on. The two switches are independent —
  // a disk-only workspace tree must not promise a container it cannot render.
  assert.match(text, /const groupItem = \{ id: 'move-group', label: t\('menu\.moveToGroup'\)/, 'shared group item')
  assert.match(text, /const wsGroupItems = workspaceSlash \? \[groupItem\] : \[\]/, 'workspace rows gate on the workspace layer')
  assert.match(text, /const sgroupItems = sessionSlash \? \[groupItem\] : \[\]/, 'session rows gate on the session layer')
  assert.equal((text.match(/\.\.\.wsGroupItems,/g) || []).length, 2, 'workspace + folder branches')
  assert.equal((text.match(/\.\.\.sgroupItems,/g) || []).length, 2, 'session + session-group branches')
  // One dialog serves the row menu (target locked) and the header picker.
  assert.match(text, /if \(dialog\.kind === 'group-move'\) return E\(GroupDialog/, 'dialog wiring')
  assert.match(text, /targets: dialog\.targets \|\| null/)
  assert.match(text, /onConfirm: \(tv, gv\) => submitGroupMove\(dialog\.targets \? targetOfValue\(tv\) : dialog\.target, gv\)/)
  // Module-level component: an inline definition would remount and drop input.
  assert.match(text, /function GroupDialog\(\{ title, hint, initial, targets, groupPaths, onConfirm, onClose, t \}\)/)
})

test('group move: the retired header "New group" button (v0.36.2) and its two successors', () => {
  const text = read('src/client.js')
  // v0.36.2 retirement (user decision): the header new-group button and its
  // whole cluster went away — button, drop slot, dialog, container-tree
  // helpers, picker narrowing, and the 14 group.new.* dictionary keys.
  assert.doesNotMatch(text, /bw-newgroup-btn/, 'the header button must stay retired')
  assert.doesNotMatch(text, /function GroupNewDialog/, 'the dialog must stay retired')
  assert.doesNotMatch(text, /newGroupLabel|newGroupLayers|defaultNewGroupLayer|newGroupTreeOf|wsFolderNodesOf|sessGroupNodesOf/, 'helpers stay retired')
  assert.doesNotMatch(text, /const groupDropEvents|const groupDropTarget|over: \{ kind: 'newgroup' \}/, 'the drop slot stays retired')
  assert.doesNotMatch(text, /pickerKindOf|targetListOf/, 'dead picker helpers stay retired')
  assert.doesNotMatch(text, /kind: 'group-new'/, 'no opener remains')
  assert.doesNotMatch(text, /'group\.new/, 'the 21×14 dictionary keys are gone')
  assert.doesNotMatch(text, /bw-gn-/, 'the dialog styles are gone')
  // Its successors: REVEAL (locate the current session: expand every ancestor
  // and scroll it into view) and COLLAPSE-ALL (fold the whole tree in one
  // dispatch). Both live where the old button sat, before the search field.
  assert.match(text, /'aria-label': t\('action\.reveal'\)/, 'reveal button is labelled')
  assert.match(text, /'aria-label': t\('action\.collapseAll'\)/, 'collapse-all button is labelled')
  assert.match(text, /onClick: revealCurrent,/, 'reveal wiring')
  assert.match(text, /onClick: collapseEntireTree,/, 'collapse-all wiring')
  assert.match(text, /disabled: currentId === undefined \|\| currentId === null/, 'reveal needs a current session')
  assert.match(text, /icon\('IconGoalOutline16', 16\)/, 'reveal uses the goal/target glyph from the shipped set')
  // v0.38.2: the collapse-all glyph is a stacked DOUBLE chevron (user sample):
  // the upper outline points down and the lower one points UP (tips facing
  // each other) — the host set has no such artwork, so two official chevron
  // outlines ride a tight column; the header pair hides while the search
  // input is open.
  assert.match(text, /bw-collapse-glyph/, 'collapse-all stacks the double-chevron glyph')
  assert.match(text, /icon\('IconChevronDownOutline14', 14\)/, 'upper chevron points down')
  assert.match(text, /icon\('IconChevronUpOutline14', 14\)/, 'lower chevron points up')
  assert.match(text, /\.bw-collapse-glyph svg\+svg\{margin-top:-6px\}/, 'the column overlap is styled')
  assert.match(text, /\.\.\(\(searchOpen \|\| query !== ''\) \? \[\] : \[/, 'the header pair hides while search is open')
  // Reveal expands each ancestor class: disk chain, project-group bins, name
  // folders (with the disk-level idPrefix), session sub-groups, Ungrouped.
  assert.match(text, /const revealCurrent = \(\) => \{/)
  assert.match(text, /while \(ancestor !== undefined\) \{ chain\.unshift\(ancestor\); ancestor = diskParentMap\.get\(ancestor\) \}/)
  assert.match(text, /actions\.setExpanded\('pg\/\/' \+ key, true\)/)
  assert.match(text, /actions\.setExpanded\(idPrefix === '' \? key : idPrefix \+ '\/\/' \+ key, true\)/)
  assert.match(text, /actions\.setSessionGroupExpanded\(holder\.workspaceId \+ '\|' \+ key, true\)/)
  assert.match(text, /querySelector\('\[data-row-key="/, 'reveal scrolls via the row key')
  assert.match(text, /scrollIntoView\(\{ block: 'center' \}\)/)
  // Collapse-all walks the rendered tree (compressed chains and disk-sub
  // levels included) and dispatches ONE store action.
  assert.match(text, /const collapseEntireTree = \(\) => \{/)
  assert.match(text, /actions\.collapseAllTree\(\{ expanded, sessionsExpanded, sessionGroups, ungroupedOpen: false, projectRootOpen: false \}\)/)
  assert.match(text, /if \(f\.kind === 'ws'\) \{ foldWorkspace\(f\.workspace\); continue \}/)
})

test('row hover / selection: hairline border on hover, fill only on the selected row', () => {
  const text = read('src/client.js')
  // v0.38.5 (user: 「鼠标滑过的时候还没点击的情况下改成一个灰色的边框就行了,不用
  // 背景整体变化」/「上面一层目录就不用变灰了,就当前选中的变灰就行」): hover
  // paints a 1px INSET hairline (box-shadow, so the fixed row height is
  // untouched) instead of a fill, and only the selected row fills.
  assert.match(
    text,
    /@media \(hover:hover\)\{\.bw-row:hover\{box-shadow:inset 0 0 0 1px var\(--dsw-alias-border-l4,rgba\(127,127,127,\.4\)\)\}\}/,
    'row hover = inset gray hairline inside the hover media query',
  )
  assert.doesNotMatch(text, /@media \(hover:hover\)\{\.bw-row:hover\{background/, 'hover must NOT fill the row')
  assert.match(
    text,
    /\.bw-row\.menu-open,\.bw-row-current\{background-color:var\(--dsw-alias-interactive-bg-hover,rgba\(127,127,127,\.15\)\)\}/,
    'the open-menu row keeps the fill without hovering; the selected row fills (official selected token)',
  )
  // Only the SELECTED row fills: a workspace row that merely contains the
  // current session must not carry `bw-row-current` (its glyph stays brand blue
  // via `bw-folder-active`, which is not a background).
  assert.doesNotMatch(text, /'bw-container-row', currentInside && 'bw-row-current'/, 'the containing ancestor row never fills')
  assert.match(text, /'bw-session-row', current && 'bw-row-current'/, 'the selected session row still fills')
  // The retired scheme tinted WHITE into light surfaces (invisible on a white
  // sidebar) and BLACK into dark ones — neither may come back for rows.
  assert.doesNotMatch(text, /\.bw-row:hover,\.bw-row\.menu-open\{background:color-mix/)
  assert.doesNotMatch(text, /body:not\(\[data-ds-dark-theme\]\) \.bw-row/)
  assert.doesNotMatch(text, /\.bw-row-current\{background:color-mix\(in srgb,#/)
  assert.doesNotMatch(text, /\.bw-rail-btn:hover\{background:color-mix/)
  // The hero-picker rows are menu rows — they keep the official fill.
  assert.match(text, /\.bw-pick-row:hover\{background:var\(--dsw-alias-interactive-bg-hover/)
  assert.match(text, /\.bw-rail-btn:hover\{background:var\(--dsw-alias-interactive-bg-hover/)
  // A grouping drop onto the selected row must still show the brand wash, so
  // the wash carries the extra `.bw-row` class and comes after the fills.
  assert.ok(
    text.indexOf('.bw-row.bw-drop-into-strong{') > text.indexOf('.bw-row.menu-open,.bw-row-current{'),
    'the grouping drop wash is declared after the row fills',
  )
})

test('group move: user renames ride renameByUser, host reorder stays optional', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const submitGroupMove = (target, rawGroup) =>')
  const end = text.indexOf('/* ------------------------- drag & drop --------------------------')
  assert.ok(start !== -1 && end > start, 'submitGroupMove sits before the drag section')
  const body = text.slice(start, end)
  assert.match(body, /renameWorkspace\(target\.id, next\)/, 'workspace move is a plain rename')
  assert.match(body, /typeof insertWorkspaceBefore === 'function'/, 'host reorder action stays optional (0.1.6-alpha.1 contract)')
  assert.match(body, /renameByUser\(target\.id, next\)/, 'single session move is pinned against the auto-quote effect')
  assert.match(body, /await renameByUser\(row\.id, next \+ row\.title\.slice\(target\.path\.length\)\)/, 'session-group batch move is pinned too')
  assert.match(body, /for \(const w of affected\)[\s\S]*renameWorkspace\(w\.workspaceId, next \+ String\(w\.title\)\.slice\(target\.path\.length\)\)/, 'workspace-group batch move rewrites every member')
})

/**
 * Host-era compat: 0.1.6-alpha.2 replaced ISessions.binding with the
 * retention-contract using(); 0.1.5-rc.x hosts still ship binding only, where
 * the unconditional using() call threw "sessions.using is not a function" and
 * took every rename path down with it (row dialog, session-group batch, move
 * to group). Both contracts must stay wired.
 */
test('session rename: using() preferred, binding() fallback for 0.1.5-rc.x hosts', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const renameSession = async (sessionId, title) =>')
  const end = text.indexOf('const forkSession = (sessionId)')
  assert.ok(start !== -1 && end > start, 'renameSession sits before forkSession')
  const body = text.slice(start, end)
  assert.match(body, /if \(typeof sessions\.using === 'function'\)/, 'the new contract is probed, never assumed')
  assert.match(body, /source: 'workspaceOperation'/, 'new contract keeps the explicit retention source')
  assert.match(body, /typeof sessions\.binding === 'function' \? sessions\.binding\(sessionId\) : undefined/, 'old binding fallback is probed too')
  assert.match(body, /face\.rename\(title\)/, 'old contract renames through the session face')
  assert.match(body, /throw new Error\('session rename is unavailable on this host'\)/, 'fails loud when neither contract exists')
})

/**
 * Host-era compat, second contract: the "open" session. 0.1.6-alpha.2 replaced
 * the SessionListState.current wire field with the mainView retention source,
 * and 0.1.5-rc.x never carried retainedBy at all — so reading either one alone
 * breaks on the other generation: no current highlight, and every blank row
 * (a brand-new session before its first message) filtered out by
 * sessionVisible. Retention wins, the wire field backs it up.
 */
test('current session: mainView retention preferred, wire current as the 0.1.5-rc.x fallback', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const mainSessionIdOf = (list) => {')
  const end = text.indexOf('const hasActiveScheduleOf')
  assert.ok(start !== -1 && end > start, 'mainSessionIdOf sits before hasActiveScheduleOf')
  const { mainSessionIdOf } = new Function(text.slice(start, end) + '\nreturn { mainSessionIdOf }')()

  // 0.1.6-alpha.2 shape: no \`current\` field, retention decides.
  assert.equal(mainSessionIdOf({ byId: { a: { id: 'a' }, b: { id: 'b', retainedBy: { mainView: 1 } } } }), 'b')
  // 0.1.5-rc.x shape: no retainedBy anywhere, the wire field decides.
  assert.equal(mainSessionIdOf({ byId: { a: { id: 'a' }, b: { id: 'b' } }, current: 'a' }), 'a')
  // Retention wins when both are present, so an alpha.2 host is never second-guessed.
  assert.equal(mainSessionIdOf({ byId: { a: { id: 'a', retainedBy: { mainView: 1 } } }, current: 'z' }), 'a')
  // Nothing open (or no list at all): undefined, never a throw.
  assert.equal(mainSessionIdOf({ byId: { a: { id: 'a' } } }), undefined)
  assert.equal(mainSessionIdOf({ byId: {} }), undefined)
  assert.equal(mainSessionIdOf(null), undefined)

  // The consumer memo must also watch \`current\`: 0.1.5-rc.x switches it without
  // necessarily handing back a new byId.
  assert.match(text, /\[list \? list\.byId : null, list \? list\.current : null\]/, 'currentId memo depends on current')
})

/**
 * v0.15: the workspace NAME layer became opt-in. Fresh installs render the
 * official disk folders only; a browser that already ran the 0.13 view options
 * keeps whichever value it stored; a pre-0.13 snapshot — which grouped by "/"
 * by default with no switch to turn it off — stays ON, so upgrading never
 * silently reorganizes a tree someone already lives in. Hydration replaces the
 * whole state and only runs when a snapshot exists, which is exactly what
 * makes those three cases separable from one read (no migration pass).
 */
test('workspace "/" grouping: opt-in default, pre-0.13 snapshots stay on', () => {
  const text = read('src/client.js')
  assert.match(text, /workspaceGroupMode: 'disk', sessionTitleSlash: true, workspaceTitleSlash: false, ungroupedOpen: true/, 'init ships the disk-only default plus the declared-group bags')
  assert.match(text, /const workspaceSlashOf = \(value\) => value === undefined \? true : value === true/, 'tri-state read')
  const start = text.indexOf('const workspaceSlashOf = (value) =>')
  const end = text.indexOf('\n', start)
  const { workspaceSlashOf } = new Function(text.slice(start, end) + '\nreturn { workspaceSlashOf }')()
  assert.equal(workspaceSlashOf(undefined), true, 'a pre-0.13 snapshot keeps grouping (upgrade must not reorganize)')
  assert.equal(workspaceSlashOf(true), true, 'explicit on')
  assert.equal(workspaceSlashOf(false), false, 'explicit off')

  // v0.21.0 (issue #7): the strategy is TRI-STATE and lives in BOTH faces —
  // the view menu section and the settings card segmented control write the
  // one store key, so they can never disagree.
  const modeStart = text.indexOf('const workspaceGroupModeOf = (mode, legacySlash) =>')
  const modeEnd = text.indexOf('const limitSessionsForRender', modeStart)
  const { workspaceGroupModeOf } = new Function('workspaceSlashOf', text.slice(modeStart, modeEnd) + ' return { workspaceGroupModeOf }')(workspaceSlashOf)
  assert.equal(workspaceGroupModeOf('slash', false), 'slash', 'a persisted mode always wins')
  assert.equal(workspaceGroupModeOf(undefined, true), 'disk-slash', 'legacy on migrates to disk+slash')
  assert.equal(workspaceGroupModeOf(undefined, false), 'disk', 'legacy off migrates to disk-only')
  assert.equal(workspaceGroupModeOf(undefined, undefined), 'disk-slash', 'a pre-0.13 snapshot keeps grouping')
  assert.doesNotMatch(text, /id: 'workspace-slash'/, 'still gone from the view menu')
  assert.doesNotMatch(text, /t\('settings\.workspaceSlash'\)/, 'the retired switch copy is gone')
  assert.match(text, /id: 'ws-disk-slash'/, 'the menu carries the tri-state section')
  assert.match(text, /t\('settings\.workspaceGroup'\)/, 'carried by the settings card')
  assert.match(text, /setWorkspaceGroupMode\('disk-slash'\)/, 'the card writes the store key')
  // Same strategy read on both surfaces: a mismatch would show the switch in
  // one state and render the tree in the other.
  assert.equal((text.match(/workspaceGroupModeOf\(useStore\(s => s\.workspaceGroupMode\), useStore\(s => s\.workspaceTitleSlash\)\)/g) || []).length, 2, 'tree + card agree')
})

/**
 * Disk-only safety: with the workspace name layer OFF the tree renders no name
 * groups, so a workspace drop must be PURE REORDERING. The drag source still
 * derives its leaf from the raw title (it must — a compressed row lies about
 * it), which means a stale folderPath would make every drop read as a
 * cross-group move and silently rewrite the title ("web/前端" -> "前端") with
 * no group visible to explain it. The arming site and the commit site must
 * agree that there is no folder to cross.
 */
test('workspace drag: disk-only mode reorders, never rewrites titles', () => {
  const text = read('src/client.js')
  assert.match(text, /const sourceFolder = workspaceSlash && segs\.length > 1 \? segs\.slice\(0, -1\)\.join\('\/'\) : ''/, 'drag source drops the folder while the layer is off')
  assert.match(text, /const sameFolder = !workspaceSlash \|\| targetFolder === source\.folderPath/, 'commit forces the reorder path')
  assert.match(text, /hint: workspaceSlash \? t\('ws\.rename\.hint'\) : null/, 'the rename dialog stops advertising "/"')
})

/**
 * Dropdowns are MenuPicker, never native. The OS draws a native select's popup
 * and a datalist's suggestion list itself, so over this plugin's translucent
 * panel both came back as light system surfaces that ignore the theme —
 * reported by the user on the "move to group" dialog. dsh-ide-git carries the
 * same lesson twice (see its RepoSelect / FilterSelect notes); it had to lay
 * the replacement menu out inside its own panel, because dsh-better-sidebar
 * declares contain:layout and strands a portal off-screen. This plugin sits in
 * a native DSH slot, so it can use the real primitives Menu: official look and
 * keyboard model, portalled above the modal (z-index 1100 vs 1000), and its
 * own scrolling list.
 */
test('group dialog dropdowns: primitives Menu, native control only as the Menu-less fallback', () => {
  const text = read('src/client.js')
  assert.match(text, /function MenuPicker\(\{ options, value, onPick, placeholder, chevronOnly, title, t \}\)/, 'one shared picker')
  assert.match(text, /const menuReady = typeof ui\.Menu === 'function'/, 'the primitives are probed')
  assert.match(text, /selectedId: current === null \? undefined : String\(current\.value\)/, 'the current row is checked')
  assert.match(text, /className: cls\('bw-menu-block', chevronOnly && 'bw-menu-inline'\)/, 'the wrapper width follows the shape')
  // The group dialog routes BOTH dropdowns through it.
  assert.match(text, /menuReady\s*\?\s*E\(MenuPicker, \{/, 'the target list uses the picker')
  assert.match(text, /\(menuReady && hintList\.length > 0\)\s*\?\s*E\(MenuPicker, \{/, 'the group-path suggestions use the picker')
  // Native controls survive ONLY as the fallback: one select per dialog that
  // hosts a picker (group-move since v0.16, workspace-preset since v0.32),
  // and the datalist is gone for good (its popup could not be styled at all).
  assert.equal((text.match(/E\('select', \{/g) || []).length, 2, 'native selects left, as the fallbacks only')
  assert.doesNotMatch(text, /E\('datalist'/, 'the datalist is gone')
  assert.doesNotMatch(text, /list: 'bw-group-paths'/, 'no field is wired to a native suggestion list')
})

/**
 * The official "workspace" grouping mode (v0.13) rendered every row WITHOUT A
 * NAME: it handed the raw WorkspaceView to renderWorkspaceEntry, and a raw item
 * carries no leaf field — the exact field WorkspaceRow renders as its label
 * (the title it also passes is only the tooltip). The tree path fills leaf
 * while building, so only this flat path lost it. Reported 2026-09-19.
 */
test('official "workspace" grouping: flat rows carry a label', () => {
  const text = read('src/client.js')
  assert.match(text, /renderWorkspaceEntry\(\{ workspace: flatWorkspaceEntry\(workspace\) \}, 0, wsPulseOf\(workspace\)\)/, 'the flat mode builds a labelled entry')
  // The bare { workspace } form stays CORRECT on the tree path — those entries
  // carry a leaf by construction. What must never come back is the raw form
  // over `items`, which has none.
  assert.doesNotMatch(text, /for \(const workspace of items \|\| \[\]\) bodyRows\.push\(\.\.\.renderWorkspaceEntry\(\{ workspace \}/, 'the flat branch never hands over a raw item again')
  // Drive the real helper: the two slices supply basename, its one dependency.
  const baseStart = text.indexOf('const basename = ')
  const baseEnd = text.indexOf('\n    }\n', baseStart) + 6
  const flatStart = text.indexOf('const flatWorkspaceEntry = ')
  const flatEnd = text.indexOf('function buildTree')
  assert.ok(baseStart !== -1 && baseEnd > baseStart && flatStart !== -1 && flatEnd > flatStart, 'both helpers located')
  const { flatWorkspaceEntry } = new Function(
    text.slice(baseStart, baseEnd) + '\n' + text.slice(flatStart, flatEnd) + '\nreturn { flatWorkspaceEntry }')()
  // The FULL title is the label: this mode renders no name groups, so a slash
  // has nothing to group into and must stay in the text.
  assert.equal(flatWorkspaceEntry({ workspaceId: 'w', title: 'web/前端', path: '/a/b' }).leaf, 'web/前端')
  // Same fallback chain the tree path uses when the title is empty.
  assert.equal(flatWorkspaceEntry({ workspaceId: 'w', title: '', path: '/a/b' }).leaf, 'b')
  assert.equal(flatWorkspaceEntry({ workspaceId: 'w', path: '' }).leaf, 'w')
  assert.equal(flatWorkspaceEntry({ workspaceId: 'w', title: 'x' }).folderPath, '')
})




/**
 * Declared-empty groups (v0.17.0). A group used to be a pure projection of "/"
 * in member titles, so a member-less one could not be represented at all and
 * "create a group" had nothing to write. The store gained a `folders` bag for
 * the declaration; these tests drive the real reducer and the real tree walk.
 */
test('declared groups: the store writes and prunes them, descendants included (v0.17.0)', () => {
  const text = read('src/client.js')
  const start = text.indexOf('        addFolder: (d, kind, scope, path) => {')
  const end = text.indexOf('\n      },', start)
  assert.ok(start !== -1 && end > start, 'the two folder actions sit in the store')
  // The path helper is a module-scope sibling of the store, so inject it
  // separately: the slice between it and the actions crosses the store's head.
  const helperFrom = text.indexOf('    const declaredPathOf = (raw) =>')
  const helperTo = text.indexOf('\n\n', helperFrom)
  const helper = text.slice(helperFrom, helperTo)
  const { addFolder, removeFolder } = new Function(helper + '\nreturn {' + text.slice(start, end).replace(/,\s*$/, '') + '}')()
  const d = {}
  addFolder(d, 'workspace', '', 'design')
  addFolder(d, 'workspace', '', 'design/sub')
  addFolder(d, 'workspace', 'ws-1', 'inner')
  addFolder(d, 'session', 'ws-9', '前端')
  assert.deepEqual(d.folders.ws[''], ['design', 'design/sub'], 'workspace declarations accumulate per scope')
  assert.deepEqual(d.folders.ws['ws-1'], ['inner'], 'a disk level has its own bag')
  assert.deepEqual(d.folders.sess['ws-9'], ['前端'], 'session declarations key on the workspace')
  addFolder(d, 'workspace', '', 'design')
  assert.deepEqual(d.folders.ws[''], ['design', 'design/sub'], 're-declaring is a no-op')
  addFolder(d, 'workspace', '', '  ')
  assert.deepEqual(d.folders.ws[''], ['design', 'design/sub'], 'a blank name never lands')
  removeFolder(d, 'workspace', '', 'design')
  assert.equal(d.folders.ws[''], undefined, 'deleting a branch takes its descendants and drops the empty bag')
  assert.deepEqual(d.folders.ws['ws-1'], ['inner'], 'other scopes are untouched')
})

test('declared groups: they render even with no members to project from (v0.17.0)', () => {
  const text = read('src/client.js')
  const start = text.indexOf('    const EMPTY_FOLDERS = Object.freeze({})')
  const end = text.indexOf('    function buildTree(')
  assert.ok(start !== -1 && end > start, 'the resolvers sit above buildTree')
  const { hasDeclared, explicitSegsOf, EMPTY_FOLDERS } =
    new Function(text.slice(start, end) + '\nreturn { hasDeclared, explicitSegsOf, EMPTY_FOLDERS }')()
  assert.equal(hasDeclared(EMPTY_FOLDERS, ''), false, 'a pre-0.17 snapshot declares nothing')
  assert.equal(hasDeclared({ '': [] }, ''), false, 'an empty list is not a declaration')
  assert.equal(hasDeclared({ '': ['a'] }, ''), true)
  assert.deepEqual(explicitSegsOf({ '': ['a/b'] }, ''), [['a', 'b']], 'a declared path splits into levels')
  assert.deepEqual(explicitSegsOf(EMPTY_FOLDERS, ''), [], 'missing keys resolve to nothing')

  // The tree walk must ingest them, or an empty group is invisible.
  assert.match(text, /for \(const segs of explicitSegsOf\(explicitWs, idPrefix\)\) ensure\(segs\)/,
    'workspace levels declare their empty groups before the members')
  assert.match(text, /for \(const segs of explicitSegsOf\(explicitSess, groupScope\)\) ensure\(segs\)/,
    'session trees do the same')
  // A workspace whose sessions are all gone still shows its declared groups.
  assert.match(text, /if \(full\.length === 0 && !hasDeclared\(sessFolders, workspace\.workspaceId\)\) return \[\]/,
    'empty session rows no longer short-circuit a declared group away')
  // Every caller threads the bag through.
  assert.match(text, /buildTree\(items, workspaceGroupMode, wsFolders\)/, 'the main tree passes the workspace bag')
  assert.equal((text.match(/buildSessionTree\(sessionsOf\(workspace\), sessionSlash, sessFolders, workspace\.workspaceId\)/g) || []).length, 4,
    'every session-tree caller passes the session bag and its workspace scope')
})

/**
 * v0.17.0's new-group dialog RETIRED in v0.36.2 (user decision): declared
 * empty groups lose their creation UI — name groups are title projections
 * again, and the folders bag keeps rendering declarations written by older
 * versions (plus the delete action on an empty declared group). The header
 * seat now hosts the reveal / collapse-all pair (assertions live with the
 * group-move tests above).
 */
test('new group: the v0.17.0 dialog cluster stays retired (v0.36.2)', () => {
  const text = read('src/client.js')
  assert.doesNotMatch(text, /function GroupNewDialog/, 'the dialog component is gone')
  assert.doesNotMatch(text, /bw-gn-|bw-newgroup-btn/, 'the dialog + button styles are gone')
  assert.doesNotMatch(text, /'group\.new(\.|')/, 'every dictionary key is gone')
  // What SURVIVES the retirement: the declaration bag still renders (old
  // snapshots and the session layer both rely on it) and an empty declared
  // group can still be deleted from its row menu.
  assert.match(text, /addFolder: \(d, kind, scope, path\)/, 'the declaration action stays (compat rendering)')
  assert.match(text, /removeFolder: \(d, kind, scope, path\)/, 'the delete action stays reachable')
  assert.match(text, /ctx\.payload\.empty \? \[deleteFolderEntry\] : \[\]/, 'delete is offered for empty groups only')
  assert.match(text, /explicitSegsOf\(explicitWs, idPrefix\)/, 'declarations still resolve into the tree')
  assert.match(text, /hasDeclared\(sessFolders, workspace\.workspaceId\)/, 'declared session groups still render')
  // Menu hygiene (user report) still holds: plugin entries after the separator,
  // and the move glyph must exist on this host.
  assert.match(text, /icon\('IconFolderOpenOutline16', 16\) \}/, 'move-to-group uses a glyph this host ships')
  assert.doesNotMatch(text, /icon\('IconFolderOutline16'/, 'the retired glyph must not come back')
})

/**
 * Group-leaving drags (v0.18.0). The visible order of session rows is decided
 * by the name groups, so the old cross-group drop — which only reordered the
 * flat list — left the row exactly where it was and read as "the drag did
 * nothing" (user report: dragging a session out of 测试1 kept it inside).
 */
test('session drag out of a group: cross-group drops move the row, the workspace row takes it out (v0.18.0)', () => {
  const text = read('src/client.js')
  // A drop on a row of another group rewrites the prefix (the move), and only
  // then applies the order.
  assert.match(text, /const titleMovedToGroup = \(title, anchorTitle\) => \{/)
  assert.match(text, /const nextTitle = sessionSlash && target \? titleMovedToGroup\(source\.title, target\.title\) : null/)
  assert.match(text, /chain\.then\(reorder\)\.catch\(fail\)/)
  // The workspace row is the root of the session tree: the one drop target
  // that always exists OUTSIDE every group.
  assert.match(text, /const commitSessionMoveOut = \(workspaceId\) => \{/)
  assert.match(text, /const wsRootDropActive = \(workspaceId\) => dragMatches\('session'\)/)
  assert.match(text, /over: \{ kind: 'ws-root', target: workspace\.workspaceId \}/)
  assert.match(text, /dropInto: wsRootDropActive\(workspace\.workspaceId\)/)
  assert.match(text, /dropInto && 'bw-drop-into'/)
  // ...and the same move is reachable from the context menu, for users who
  // would rather not drag at all.
  assert.match(text, /\{ id: 'move-out', label: t\('menu\.moveOutGroup'\)/)
  // v0.34.0: every session verb routes through the shared dispatcher;
  // the context-menu branch just hands off (an unknown id falls through).
  assert.match(text, /else if \(kind === 'session'\) \{/)
  assert.match(text, /if \(!pickSessionAction\(payload, id\)\) return/)
  // Outside every group is still a way out: the tree container itself accepts
  // the drop (row handlers stopPropagation, so only unclaimed drops reach it)
  // and marks itself while such a drag is in flight.
  assert.match(text, /const sessionCouldLeaveGroup = dragMatches\('session'\) && sessionSlash/)
  // v0.36.0/v0.36.1: the same "bare root is a way out" promise covers a
  // grouped WORKSPACE drag (drop on unclaimed root space unbins it) and a
  // NESTED project-group drag (climbs to the top level) — any of the three
  // drags marks the container.
  assert.match(text, /\(sessionCouldLeaveGroup \|\| workspaceCouldLeaveGroup \|\| pgroupCouldRelocate\) && 'bw-root-drop-out'/)

  // Pure helper: the leaf's own text survives, the group comes from the anchor
  // row ('' = the root level, i.e. out of every group).
  const segsSrc = text.slice(text.indexOf('const splitPlainSegs ='), text.indexOf('const normPath ='))
  const helpersSrc = text.slice(text.indexOf('const groupPrefixOf ='), text.indexOf('const collectGroupPaths ='))
  assert.ok(segsSrc.length > 0 && helpersSrc.length > 0, 'the title helpers are missing')
  const { titleMovedToGroup } = new Function(segsSrc + helpersSrc + '\nreturn { titleMovedToGroup }')()
  assert.equal(titleMovedToGroup('组/A', 'B/x'), 'B/A', 'the anchor row decides the group')
  assert.equal(titleMovedToGroup('组/A', '裸行'), 'A', 'an anchor at the root pulls the row out')
  assert.equal(titleMovedToGroup('A', 'B/x'), 'B/A', 'a root row can be moved in')
  assert.equal(titleMovedToGroup('组/A', ''), 'A', 'an empty anchor keeps the leaf as it is')
})

/**
 * Collapse-everything (v0.36.2): one store action folds the whole tree. The
 * caller walks the RENDERED tree and hands over ready-made maps; the action
 * only merges — hydration discipline as everywhere else.
 */
test('collapse-all: the bulk store action merges caller-built maps', () => {
  const text = read('src/client.js')
  const storeStart = text.indexOf('const declaredPathOf =')
  const storeEnd = text.indexOf('/* ========================= title cache store')
  const def = new Function('storeKit', text.slice(storeStart, storeEnd) + '\nreturn createViewStore()')({ defineStore: (d) => d })
  const collapseAllTree = def.actions.collapseAllTree

  // Every map folds at once, alongside both Ungrouped blocks.
  let d = { expanded: { 'web': true }, sessionsExpanded: { 'w1': true }, sessionGroups: { 'w1|g': true }, ungroupedOpen: true, projectRootOpen: true }
  collapseAllTree(d, {
    expanded: { 'web': false, 'pg//x': false },
    sessionsExpanded: { 'w1': false, 'w2': false },
    sessionGroups: { 'w1|g': false },
    ungroupedOpen: false,
    projectRootOpen: false,
  })
  assert.deepEqual(d.expanded, { 'web': false, 'pg//x': false }, 'existing keys fold, new keys merge')
  assert.deepEqual(d.sessionsExpanded, { 'w1': false, 'w2': false })
  assert.deepEqual(d.sessionGroups, { 'w1|g': false })
  assert.equal(d.ungroupedOpen, false)
  assert.equal(d.projectRootOpen, false)

  // Stale snapshots: no maps at all — the action re-creates them on write.
  d = {}
  collapseAllTree(d, { sessionsExpanded: { 'w9': false }, ungroupedOpen: false })
  assert.deepEqual(d.sessionsExpanded, { 'w9': false }, 'the missing map is created')
  assert.equal(d.projectRootOpen, undefined, 'absent patch fields stay untouched')

  // Guard rails: a non-object patch is a no-op; partial patches never invent
  // the other maps.
  d = { expanded: {} }
  collapseAllTree(d, null)
  collapseAllTree(d, 'nope')
  assert.deepEqual(d.expanded, {})
  collapseAllTree(d, { expanded: { 'a': false } })
  assert.equal('sessionsExpanded' in d, false, 'a partial patch does not create unrelated maps')
})

/**
 * dsh 0.1.7-rc.2 alignment (v0.23.0). The sidebar/session-tree surface changed
 * most in this release, and two of the changes BROKE this plugin silently:
 * the active-Schedule list projection was deleted (official moved the mark
 * into a seat the shadowed entry declares) and the shortcut layer routes
 * session.search / workspace.add into the shadowed browser's private request
 * store. Both are consumed through the ledger instead, and both degrade to
 * "nothing" when the shipped side is not there.
 */
test('rc.2 archived filter: three explicit picks, legacy two-toggle fallback (v0.23.0)', () => {
  const text = read('src/client.js')
  const start = text.indexOf('function ViewOptionsMenu(')
  const end = text.indexOf('function CustomizeDialog(', start)
  const menu = text.slice(start, end)
  assert.ok(menu.length > 0, 'ViewOptionsMenu not found')
  // The era probe is the new default item's own label: pre-rc.2 hosts have no
  // viewOptions.hideArchived key, and official() returns null for a missing one.
  assert.match(menu, /const hideLabel = official\('viewOptions\.hideArchived'\)/)
  assert.match(menu, /const threeState = hideLabel !== null/)
  assert.match(menu, /\{ id: 'hide-archived', label: hideLabel, icon: icon\('IconArchiveOffOutlineRegular', 16\) \}/)
  assert.match(menu, /icon\(threeState \? 'IconQueueOutlineRegular' : 'IconArchiveOutline20', 16\)/)
  assert.match(menu, /\{ id: 'only-archived', label: onlyLabel, icon: icon\('IconArchiveCheckOutlineRegular', 16\) \}/)
  // rc.2 picks a state directly instead of toggling back to the default...
  assert.match(menu, /if \(id === 'hide-archived'\) \{ onFilterPick\('default'\)/)
  assert.match(menu, /onFilterPick\(threeState \? 'show' : \(filter === 'show' \? 'default' : 'show'\)\)/)
  assert.match(menu, /onFilterPick\(threeState \? 'only' : \(filter === 'only' \? 'default' : 'only'\)\)/)
  // ...and keeps exactly one of the three selected.
  assert.match(menu, /filter === 'only' \? \['only-archived'\] : \(threeState \? \['hide-archived'\] : \[\]\)/)
})

test('rc.2 archived-only view drops Workspaces without archived Sessions (v0.23.0)', () => {
  const text = read('src/client.js')
  // Official tree.ts groupByWorkspace: `if (archivedFilter === 'only' &&
  // members.length === 0) continue` — the inventory is not the archive list.
  assert.match(text, /const archivedOnly = archivedFilter === 'only'/)
  assert.match(text, /const workspaceVisible = \(workspace\) => !archivedOnly/)
  assert.match(text, /if \(!workspaceVisible\(workspace\)\) return \[\]/)
  // A name group emptied by the filter goes with its members, disk sub-levels
  // included (official re-parents a survivor onto the nearest rendered one).
  assert.match(text, /if \(archivedOnly && countVisibleAt\(node\) === 0\) return \[\]/)
  assert.match(text, /const countVisibleAt = \(level\) => \{/)
  // The empty body names the mode and offers the way back (official
  // EmptySessions: empty.noneArchived + empty.viewOthers).
  assert.match(text, /shippedText\('empty\.noneArchived', t\('empty\.noneArchived'\)\)/)
  assert.match(text, /shippedText\('empty\.viewOthers', t\('empty\.viewOthers'\)\)/)
  assert.match(text, /className: 'bw-empty-action'/)
  assert.match(text, /actions\.setArchivedFilter\('default'\)/)
})

test('rc.2 first-use Workspace name: display-only substitution, both surfaces (v0.23.0)', () => {
  const text = read('src/client.js')
  // Official api/workspace-controller/default-workspace.ts: the registry's
  // automatic first-use title is the on-disk leaf, and consumers label exactly
  // that title with the localized name.
  assert.match(text, /const DEFAULT_WORKSPACE_TITLE = 'default-workspace'/)
  assert.match(text, /const withDisplayTitles = \(items, localizedDefault\) => \{/)
  assert.match(text, /Object\.assign\(\{\}, workspace, \{ title: String\(localizedDefault\) \}\)/)
  // Sidebar AND hero picker build their trees from the resolved list, so both
  // surfaces (and the rename prefill fed from them) agree.
  assert.match(text, /const storedItems = useWorkspaces\(s => s\.items\)/)
  assert.match(text, /withDisplayTitles\(storedItems, defaultWorkspaceName\)/)
  assert.match(text, /const defaultWorkspaceName = t\('workspace\.defaultName'\)/)
  const hero = text.slice(text.indexOf('function HeroWorkspacePicker('), text.indexOf('function BetterBrowser('))
  assert.match(hero, /withDisplayTitles\(/, 'the hero picker resolves the same name')
  // Display only: nothing writes the localized name back to the registry.
  assert.doesNotMatch(text, /renameWorkspace\([^)]*defaultWorkspaceName/)
})

test('rc.2 schedule mark: the shipped seat occupant, legacy projection only as fallback (v0.23.0)', () => {
  const text = read('src/client.js')
  // rc.2 deleted packages/schedule/schedule/src/projection.ts, so
  // projectionValues.schedule never exists there: the new source is the seat
  // the SHIPPED browser declares, read off the ledger like the hero occupant.
  assert.match(text, /const scheduleSeatOf = \(slots\) => \{/)
  assert.match(text, /slots\.entries\('sidebar\.session\.row\.leading'\)/)
  assert.match(text, /scheduleSeatReader: \(\) => \{/)
  // A host without the seat (older dsh, or the Schedule overlay switched off)
  // renders NOTHING — no probing, no self-drawn substitute.
  assert.match(text, /const seat = scheduleSeatOf\(slots\)\s*\n\s*if \(!seat\) return null/)
  // The occupant's hooks compartment is bound to the `use<Name>` props the
  // slot renderer would synthesize (its use-sync-external-store shim is not on
  // the client baseline whitelist).
  assert.match(text, /const bindOccupantFace = \(face\) => \{/)
  assert.match(text, /\['use' \+ key\.charAt\(0\)\.toUpperCase\(\) \+ key\.slice\(1\)\] = bindSelectorHook\(observable\)/)
  assert.match(text, /return React\.useSyncExternalStore\(subscribe, getSelection\)/)
  // Shipped row rule: the leading cell belongs to the mark only while the
  // row's own primary state is idle, and never on an archived/blank row.
  assert.match(text, /const markNode = scheduleSeat && !status && !node\.archived && !node\.blank/)
  // Exactly one mark per row: the legacy projection badge is gated on the seat
  // being absent, so a host that has both can never render two.
  assert.match(text, /node\.hasActiveSchedule && !markNode/)
  assert.match(text, /: \(markNode \|\| E\('span', \{ className: 'bw-dot' \}\)\)/)
  // The foreign component renders behind the render-crash boundary.
  assert.match(text, /E\(QuietBoundary, \{ key: 'schedule-seat' \}, E\(ShippedSeatOccupant/)
})

test('rc.2 shortcuts: the shadowed browser\'s request channel is consumed here (v0.23.0)', () => {
  const text = read('src/client.js')
  // session.search / workspace.add resolve into the SHIPPED browser's private
  // store, whose only consumer is that component's effect. The seat is
  // shadowed at priority -1, so the channel is read off the ledger...
  assert.match(text, /const shippedBrowserFaceOf = \(slots, ownComponent\) => \{/)
  assert.match(text, /slots\.entries\('sidebar\.workspaces'\)/)
  assert.match(text, /entry\.component === ownComponent/)
  // ...and version-gated on the face's own shape: an older host has no
  // requestSearch, so there is no channel AND nothing is consumed.
  assert.match(text, /typeof face\.requestSearch === 'function'\) return face/)
  assert.match(text, /shippedBrowserFace: \(\) => shippedBrowserFaceOf\(slots, BetterBrowser\)/)
  // Consumption mirrors the shipped effect: search opens + focuses the field,
  // add runs the same flow as the header button, and both clear the request.
  assert.match(text, /if \(searchRequest === 0\) return/)
  assert.match(text, /if \(typeof closeAddWorkspace === 'function'\) closeAddWorkspace\(\)/)
  assert.match(text, /if \(!addRequested\) return/)
  assert.match(text, /const flow = startAddFlowRef\.current/)
  // The in-flight directory interaction is reported back so a second
  // Cmd/Ctrl+O is answered with the host's own reason instead of stacking.
  assert.match(text, /if \(typeof reportDirectoryBusy === 'function'\) reportDirectoryBusy\(true\)/)
  assert.match(text, /const settle = \(\) => \{ if \(typeof reportDirectoryBusy === 'function'\) reportDirectoryBusy\(false\) \}/)
  // The shipped fork notice rides the shadowed overlay: it is re-rendered here
  // and its dismissal delegates to the shipped channel.
  assert.match(text, /forkError\.reason === 'unavailable'/)
  assert.match(text, /typeof dismissForkError === 'function'\) dismissForkError\(\)/)
  // Sidebar shows the CURRENT binding next to the command it belongs to.
  assert.match(text, /const shortcutLabel = \(label, id\) => \{/)
  assert.match(text, /'aria-keyshortcuts': shortcutAria\('session\.search'\)/)
  assert.match(text, /'aria-keyshortcuts': shortcutAria\('workspace\.add'\)/)
  assert.match(text, /newSessionLabel: shortcutLabel\(t\('session\.new'\), 'session\.new'\)/)
  // The catalog is a bare observable: subscribed without a selector.
  assert.match(text, /const useObservableSnapshot = \(observable\) => \{/)
})

test('rc.2 design tokens: radii and focus rings follow the host scale (v0.23.0)', () => {
  const text = read('src/client.js')
  // rc.2 published --dsw-radius-* and --dsw-focus-ring-*; every adopted value
  // keeps its pre-rc.2 pixel value as the fallback so older hosts only gain
  // the token when the host has it.
  for (const token of ['--dsw-radius-xs', '--dsw-radius-sm', '--dsw-radius-md']) {
    assert.ok(text.includes('var(' + token + ','), 'token without a fallback: ' + token)
  }
  assert.match(text, /outline:var\(--dsw-focus-ring-width,2px\) solid var\(--dsw-focus-ring-color,var\(--dsw-alias-state-business-primary,#5b8def\)\);outline-offset:-2px/)
})

/**
 * Auto appearance for new items (v0.24.0, prefs.autoStyle — OFF by default).
 * The palette is FIXED in code and every entry has to stay readable as the
 * row's text color on the light AND the dark sidebar, so the readability rule
 * is asserted here rather than trusted.
 */
const loadAutoStyle = () => {
  const text = read('src/client.js')
  // Two pure slices: the slot table + resolvers (kept beside colorToRgb, where
  // strokeColorOf can reach them) and the icon pool + shuffle bag.
  const slotsStart = text.indexOf('/* ---------- auto palette slots + theme resolution (v0.25.0, pure) ---------- */')
  const slotsEnd = text.indexOf('/* ---------- end of the auto palette slot block ---------- */')
  const bagStart = text.indexOf('const AUTO_ICON_POOL = [')
  const bagEnd = text.indexOf('/* ------------------ end of the pure auto-style block')
  assert.ok(slotsStart !== -1 && slotsEnd !== -1 && slotsStart < slotsEnd, 'auto palette slot block not found')
  assert.ok(bagStart !== -1 && bagEnd !== -1 && bagStart < bagEnd, 'auto-style block not found')
  const block = text.slice(slotsStart, slotsEnd) + '\n' + text.slice(bagStart, bagEnd)
  return new Function(block + '\nreturn { AUTO_COLOR_SLOTS, AUTO_COLOR_TOKENS, AUTO_TOKEN_RE, isAutoColorToken, resolveAutoColor, resolveColorValue, AUTO_ICON_POOL, AUTO_RECENT_WINDOW, createAutoStyler, autoShuffle }')()
}

const relativeLuminance = (hex) => {
  const value = parseInt(hex.slice(1), 16)
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((raw) => {
    const s = raw / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}
const contrastRatio = (a, b) => {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test('auto style: two theme palettes, each ≥4.5 (normal-text AA) on its own background (v0.25.0)', () => {
  const { AUTO_COLOR_SLOTS, AUTO_COLOR_TOKENS, resolveAutoColor, resolveColorValue, isAutoColorToken, AUTO_ICON_POOL } = loadAutoStyle()
  // "内置定死十几个颜色": a dozen-plus, capped so a shuffled bag still reads as variety.
  assert.ok(AUTO_COLOR_SLOTS.length >= 12 && AUTO_COLOR_SLOTS.length <= 16, 'slot count: ' + AUTO_COLOR_SLOTS.length)
  assert.equal(AUTO_COLOR_TOKENS.length, AUTO_COLOR_SLOTS.length, 'one token per slot')
  assert.equal(new Set(AUTO_COLOR_TOKENS).size, AUTO_COLOR_TOKENS.length, 'tokens must be unique')
  // Measured surfaces (see CHANGELOG v0.25.0): light base #ffffff with a hover /
  // current overlay around #f7f8fa, dark base #151517 with layer tokens up to
  // #2c2c2e. The CONSERVATIVE ends are asserted, so every slot clears normal-text
  // AA even on a hovered/selected row, not merely on the base surface.
  const LIGHT_STRICT = '#ebedf0'
  const LIGHT_BASE = '#ffffff'
  const DARK_STRICT = '#2c2c2e'
  const DARK_BASE = '#151517'
  const seenLight = new Set()
  const seenDark = new Set()
  for (const slot of AUTO_COLOR_SLOTS) {
    assert.match(slot.light, /^#[0-9a-f]{6}$/, 'light slot must be a plain hex: ' + slot.light)
    assert.match(slot.dark, /^#[0-9a-f]{6}$/, 'dark slot must be a plain hex: ' + slot.dark)
    // On the CONSERVATIVE (strictest realistic) surface of its own theme:
    assert.ok(contrastRatio(slot.light, LIGHT_STRICT) >= 4.5,
      slot.name + ' light ' + slot.light + ' below normal-text AA on ' + LIGHT_STRICT + ': ' + contrastRatio(slot.light, LIGHT_STRICT).toFixed(2))
    assert.ok(contrastRatio(slot.dark, DARK_STRICT) >= 4.5,
      slot.name + ' dark ' + slot.dark + ' below normal-text AA on ' + DARK_STRICT + ': ' + contrastRatio(slot.dark, DARK_STRICT).toFixed(2))
    // …and therefore also on the real base surfaces (asserted so a future edit
    // cannot trade the strict surface for the easy one).
    assert.ok(contrastRatio(slot.light, LIGHT_BASE) >= 4.5, slot.name + ' light fails on white')
    assert.ok(contrastRatio(slot.dark, DARK_BASE) >= 4.5, slot.name + ' dark fails on the dark base')
    seenLight.add(slot.light)
    seenDark.add(slot.dark)
  }
  assert.equal(seenLight.size, AUTO_COLOR_SLOTS.length, 'light palette entries must be unique')
  assert.equal(seenDark.size, AUTO_COLOR_SLOTS.length, 'dark palette entries must be unique')
  // Hue continuity: a slot keeps its hue across themes (a flip must not jump
  // from red to blue), and the two palettes are genuinely different colours.
  for (const slot of AUTO_COLOR_SLOTS) assert.notEqual(slot.light, slot.dark, slot.name + ' paints the same colour in both themes')
  // The light pool is the DARKER family and the dark pool the lighter one —
  // that is what makes each side clear AA on its own background.
  for (const slot of AUTO_COLOR_SLOTS) {
    assert.ok(relativeLuminance(slot.light) < relativeLuminance(slot.dark),
      slot.name + ': the light-theme colour must be darker than its dark-theme sibling')
  }
  // The cross-theme numbers are recorded, not required: a light-theme colour on
  // the dark sidebar is not a promise this feature makes (the token resolves to
  // the other pool there). Asserted only so the values stay honest in the docs.
  const cross = AUTO_COLOR_SLOTS.map((slot) => ({
    name: slot.name,
    lightOnDark: +contrastRatio(slot.light, DARK_STRICT).toFixed(2),
    darkOnLight: +contrastRatio(slot.dark, LIGHT_STRICT).toFixed(2),
  }))
  assert.equal(cross.length, AUTO_COLOR_SLOTS.length)
  // Tokens, not hexes, are what gets stored — and they resolve per theme.
  assert.match(AUTO_COLOR_TOKENS[0], /^auto:0$/)
  assert.equal(resolveAutoColor('auto:0', false), AUTO_COLOR_SLOTS[0].light)
  assert.equal(resolveAutoColor('auto:0', true), AUTO_COLOR_SLOTS[0].dark)
  assert.equal(resolveAutoColor('auto:12', true), AUTO_COLOR_SLOTS[12].dark, 'the last slot must resolve')
  assert.equal(resolveAutoColor('#123456', false), '', 'a hex is not a token')
  assert.equal(resolveAutoColor('auto:999', false), AUTO_COLOR_SLOTS[0].light, 'an unknown index clamps to slot 0 (append-only table)')
  assert.equal(resolveColorValue('#123456', true), '#123456', 'manual hex passes through untouched')
  assert.equal(resolveColorValue('auto:3', true), AUTO_COLOR_SLOTS[3].dark, 'a token resolves against the given theme')
  assert.equal(resolveColorValue('', false), '')
  assert.equal(isAutoColorToken('auto:3'), true)
  assert.equal(isAutoColorToken('#c40d00'), false)
  // Icons come from the existing candidate list — never a new icon set.
  // (The theme-subscription guards live in their own tests below, so a mutation
  // in either shape reports independently.)
  const text = read('src/client.js')
  const choices = text.slice(text.indexOf('const ICON_CHOICES = ['), text.indexOf('const ICON_PICKER_CHOICES'))
  assert.ok(AUTO_ICON_POOL.length >= 10, 'icon pool too small: ' + AUTO_ICON_POOL.length)
  for (const name of AUTO_ICON_POOL) {
    assert.ok(choices.includes("'" + name + "'"), 'icon outside the existing candidate list: ' + name)
    assert.notEqual(name, 'none', 'an invisible icon must never be drawn')
  }
})

/**
 * P1 guards, split on purpose (v0.25.0). The verifier mutated the fix and saw
 * only "fail 1" while both assertions lived in one test: the first throw masked
 * the second, so a half-fix ("subscription present but never used") looked the
 * same as "no subscription at all". Two tests report independently.
 */
test('auto style: the row renderer subscribes to the theme flip (v0.25.0 P1 guard 1/2)', () => {
  const text = read('src/client.js')
  const browserStart = text.indexOf('function BetterBrowser(props) {')
  assert.ok(browserStart !== -1, 'BetterBrowser not found')
  const rowStyleStart = text.indexOf('const rowStyleOf = (key, inheritedPulse) => {', browserStart)
  assert.ok(rowStyleStart > browserStart, 'rowStyleOf not found inside BetterBrowser')
  assert.match(text.slice(browserStart, rowStyleStart), /const autoDarkTheme = useAutoThemeDark\(\)/,
    'BetterBrowser must subscribe to the theme flip (useAutoThemeDark), or a switch never repaints the rows')
})

test('auto style: the row colour resolves with the SUBSCRIBED theme (v0.25.0 P1 guard 2/2)', () => {
  const text = read('src/client.js')
  // "Subscription present but unused" is the half-fix this catches: reading the
  // theme without passing it keeps the old implicit DOM read, and a switch then
  // repaints only after some unrelated re-render.
  assert.match(text, /const color = resolveColorValue\(appearance\.color \|\| '', autoDarkTheme\)/,
    'the row colour must be resolved with the SUBSCRIBED theme, not a DOM read')
})

test('auto style: shuffle bag + recent-dedup drawer, colors and icons independent (v0.24.0)', () => {
  const { createAutoStyler, autoShuffle } = loadAutoStyle()
  const colors = ['c1', 'c2', 'c3', 'c4', 'c5']
  const icons = ['i1', 'i2', 'i3']
  let seed = 42
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
  const styler = createAutoStyler(colors, icons, random)
  // One bag cycle draws every entry exactly once — no repeat while the bag lasts.
  const cycle = []
  for (let i = 0; i < colors.length; i += 1) cycle.push(styler.nextColor())
  assert.deepEqual(cycle.slice().sort(), colors.slice().sort(), 'a bag cycle must cover the pool exactly once')
  // Across a refill the recent window is skipped: with the real 13-slot pool
  // (drawn as `auto:N` TOKENS since v0.25.0 — the draw must not depend on the
  // theme) the next pool-window draws are exactly the entries the refill left in.
  const { AUTO_COLOR_TOKENS, AUTO_RECENT_WINDOW } = loadAutoStyle()
  const big = createAutoStyler(AUTO_COLOR_TOKENS, icons, random)
  const first = []
  for (let i = 0; i < AUTO_COLOR_TOKENS.length; i += 1) first.push(big.nextColor())
  assert.deepEqual(first.slice().sort(), AUTO_COLOR_TOKENS.slice().sort(), 'a bag cycle must cover the pool exactly once')
  const blocked = first.slice(-AUTO_RECENT_WINDOW)
  const refilled = []
  for (let i = 0; i < AUTO_COLOR_TOKENS.length - AUTO_RECENT_WINDOW; i += 1) refilled.push(big.nextColor())
  for (const value of refilled) assert.ok(!blocked.includes(value), 'repeat inside the recent window: ' + value)
  assert.equal(new Set(refilled).size, refilled.length, 'a refilled bag must not repeat either')
  // Over a long run no two CONSECUTIVE draws are ever equal — the property the
  // user actually sees when adding several items in a row.
  let previous = null
  for (let i = 0; i < 120; i += 1) {
    const value = big.nextColor()
    assert.notEqual(value, previous, 'two consecutive items drew the same color')
    previous = value
  }
  // The icon bag is independent of the color bag.
  assert.ok(icons.includes(styler.nextIcon()))
  assert.ok(colors.includes(styler.nextColor()))
  // Shuffle is a permutation, and an injectable random keeps it reproducible.
  assert.deepEqual(autoShuffle(colors, () => 0).slice().sort(), colors.slice().sort())
  assert.deepEqual(autoShuffle(colors, () => 0), autoShuffle(colors, () => 0))
  // Degenerate pools degrade to "nothing to assign", never a crash.
  const empty = createAutoStyler([], [], random)
  assert.equal(empty.nextColor(), null)
  assert.equal(empty.nextIcon(), null)
})

test('auto style: opt-in switch, blank-only sessions, settled-inventory workspaces (v0.24.0)', () => {
  const text = read('src/client.js')
  // Default OFF: the store never seeds the key, and the reader demands `true`
  // (an absent key on every persisted snapshot therefore means off).
  assert.match(text, /const autoStyle = prefsMap\.autoStyle === true/)
  assert.match(text, /const autoStyle = prefs\.autoStyle === true/)
  assert.doesNotMatch(text, /init: \(\) => \(\{[\s\S]{0,400}autoStyle/)
  // The settings card exposes it as a real switch (same shape as the others).
  assert.match(text, /'aria-checked': autoStyle,/)
  assert.match(text, /onClick: \(\) => \{ setPref\('autoStyle', !autoStyle\) \}/)
  // Sessions are recognized as new ONLY while blank (a pre-existing row is
  // never blank), AND only after the first authoritative session snapshot was
  // seeded: a blank row that already existed at that point is recorded without
  // being styled, so "only items created after you turn it on" holds exactly
  // (an independent reviewer caught the missing seed as a slight deviation).
  assert.match(text, /summary\.blank !== true \|\| seen\.sessions\.has\(id\)/)
  assert.match(text, /if \(list && list\.byId && list\.phase !== 'pending'\) \{/)
  assert.match(text, /if \(!seen\.sessionsSeeded\) \{ seen\.sessions\.add\(id\); continue \}/)
  // The seed flag must NOT be consumed by an incomplete intermediate snapshot:
  // a cold-started Host can answer `ready` with an empty list while the real
  // rows are still arriving, and a flag set there styles every pre-existing row
  // that shows up next (one cold start in eight, caught by an independent
  // acceptance run). Both sides therefore set the flag only when the snapshot
  // actually registered rows.
  assert.match(text, /if \(sessionRowsSeen\) seen\.sessionsSeeded = true/)
  assert.match(text, /if \(workspaceRowsSeen\) seen\.seeded = true/)
  assert.doesNotMatch(text, /^\s*seen\.sessionsSeeded = true\s*$/m, 'the session seed flag must not be set unconditionally')
  assert.doesNotMatch(text, /^\s*seen\.seeded = true\s*$/m, 'the workspace seed flag must not be set unconditionally')
  assert.match(text, /sessionsSeeded: false, seeded: false,/)
  // Workspaces only after the first authoritative inventory is recorded.
  assert.match(text, /if \(phase === 'ready' && workspaceStreamState !== 'loading'\) \{/)
  assert.match(text, /if \(!seen\.seeded\) \{ seen\.workspaces\.add\(id\); continue \}/)
  assert.match(text, /if \(seen\.workspaces\.has\(id\)\) continue/)
  // Never overwrite: an existing entry (hand-set or pulled from the host copy)
  // makes the item skip — for both kinds.
  assert.match(text, /if \(!autoStyle \|\| stylingMap\['session:' \+ id\]\) continue/)
  assert.match(text, /if \(!autoStyle \|\| stylingMap\['workspace:' \+ id\]\) continue/)
  // Turning the toggle off stops assignment but keeps what was assigned: the
  // effect only writes, and the ledger/sets are never cleared.
  assert.doesNotMatch(text, /actions\.setStyling\([^)]*, null\)[\s\S]{0,80}autoStyle/)
  assert.doesNotMatch(text, /seen\.sessions\.clear\(|seen\.workspaces\.clear\(/)
  // Colors and icons draw from independent bags, and the batch write keeps the
  // host copy from holding only the last assignment.
  assert.match(text, /const color = autoStyler\.nextColor\(\)[\s\S]{0,200}const icon = autoStyler\.nextIcon\(\)/)
  assert.match(text, /if \(pending\.length > 0\) shared\.setStylingMany\(pending\)/)
  assert.match(text, /setStylingMany: \(entries\) => \{/)
  // Copy keys exist for every shipped language (the key-set test covers the
  // rest); both are actually rendered by the card.
  const zhBlock = text.slice(text.indexOf('const zh = {'), text.indexOf('const en = {'))
  assert.ok(zhBlock.includes("'settings.autoStyle':"), 'zh label missing')
  assert.ok(zhBlock.includes("'settings.autoStyle.hint':"), 'zh hint missing')
  assert.match(text, /t\('settings\.autoStyle'\)/)
  assert.match(text, /t\('settings\.autoStyle\.hint'\)/)
})

/**
 * The honest-copy guard covers ALL 21 shipped languages: the previous wording
 * ("都保证可读" / "stays readable") over-promised, because 3.0 is the WCAG
 * graphics / large-text threshold while the 13px regular row label is normal
 * text (AA = 4.5). Matching stays language-agnostic on purpose: word order and
 * decimal separator differ (ja 「コントラスト 3.0 以上」, ko 「대비 3.0 이상」,
 * de/fr use 3,0), and a strict pattern once mis-flagged correct translations.
 */
test('auto style: all 21 hints promise ≥4.5 (normal-text AA) per theme, no stale "not AA" copy (v0.25.0)', () => {
  const text = read('src/client.js')
  const hints = [...text.matchAll(/'settings\.autoStyle\.hint':\s*(?:'([^']*)'|"([^"]*)")/g)]
    .map((match) => match[1] !== undefined ? match[1] : match[2])
  const locales = [...text.matchAll(/\/\* locale: ([\w-]+) \*\//g)].map((match) => match[1])
  assert.equal(locales.length, 19, 'the LOCALES table must still carry 19 marked languages')
  assert.equal(hints.length, 21, 'expected exactly one hint per shipped language (zh + en + 19)')
  hints.forEach((hint, index) => {
    const tag = index === 0 ? 'zh' : index === 1 ? 'en' : locales[index - 2]
    assert.ok(hint.length > 60, tag + ': hint looks truncated')
    // The claim is now the AA one: 4.5 with the AA token, in whatever order and
    // with whichever decimal separator the language uses (ja 「コントラスト 4.5
    // 以上(本文の AA)」, ko 「대비 4.5 이상(본문 AA)」, de/fr 「4,5」).
    assert.match(hint, /4[.,]5/, tag + ': the ≥4.5 (AA) threshold must be stated')
    assert.match(hint, /AA/, tag + ': the AA token must be stated')
    // …and the OLD threshold/caveat must be gone: 3.0 is no longer the promise,
    // so stale copy saying "≥3.0" or "AA not reached" must fail here.
    assert.doesNotMatch(hint, /3[.,]0/, tag + ': stale ≥3.0 wording must be gone')
  })
  assert.doesNotMatch(hints[0], /未达/, 'the zh copy must not claim AA is unreached')
  assert.doesNotMatch(hints[0], /保证可读/, 'the zh over-promising wording must not come back')
  assert.doesNotMatch(hints[1], /does not reach/, 'the EN copy must not claim AA is unreached')
  assert.doesNotMatch(hints[1], /stays readable/, 'the old EN over-promising wording must not come back')
})

test('customize dialog honors the Modal height contract (v0.27.1, issue #10)', () => {
  const text = read('src/client.js')
  // The Modal .dialog frame is overflow:hidden; a card that grows past the
  // window gets clipped on BOTH ends (title unreachable on top, footer's
  // reset/done unreachable below ~1074px). The official contract caps growth
  // against the Modal padding box (max-height:100%) and scrolls the content
  // region (contentClassName), exactly like the in-tree RiskConfirmation.
  assert.ok(text.includes("'.bw-custom-dialog{max-height:100%;width:min(560px,100%)}'"),
    'the card needs the max-height cap AND the dialog-level width override (the official Modal frame ships width:min(380px,100%) — v0.37.8 proved a body-level override does nothing)')
  assert.ok(text.includes("'.bw-custom-scroll{min-height:0;overflow-y:auto;overscroll-behavior:contain}'"),
    'the content region needs its own scroll + overscroll containment')
  assert.ok(text.includes("@supports (height:100dvh){.bw-custom-dialog{max-height:calc(100dvh - 48px)}}"),
    'the 100dvh fallback must stay for hosts sizing against viewport units')
  // The CustomizeDialog call must actually wire both classes into ui.Modal —
  // CSS alone is inert if the call site never passes it.
  const head = text.slice(text.indexOf('function CustomizeDialog'))
  const seg = head.slice(0, head.indexOf('StyleNode()'))
  assert.ok(seg.includes("className: 'bw-custom-dialog'"),
    'CustomizeDialog must pass className to ui.Modal')
  assert.ok(seg.includes("contentClassName: 'bw-custom-scroll'"),
    'CustomizeDialog must pass contentClassName to ui.Modal')
  // No accidental spread: exactly the CSS declarations + the one call site.
  // v0.37.8 adds a third css occurrence (the 480px body-width override).
  assert.equal((text.match(/bw-custom-dialog/g) || []).length, 4,
    'bw-custom-dialog must appear exactly 4 times (css ×3 + className ×1)')
  assert.equal((text.match(/bw-custom-scroll/g) || []).length, 2,
    'bw-custom-scroll must appear exactly 2 times (css ×1 + contentClassName ×1)')
})


test('v0.30.2: rowTitleOf grafts the remembered display while the wire stays group-less', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const remembered = (titleCacheRef')
  const end = text.indexOf('// Learn real titles from every snapshot')
  assert.ok(start !== -1 && end !== -1 && start < end, 'rowTitleOf block not found')
  const { rowTitleOf } = new Function('sessionTitleOf', 'titleCacheRef', 't',
    text.slice(start, end) + '\nreturn { rowTitleOf }')(
    (summary, t, remembered) => 'fallback:' + (summary && summary.title),
    { getSnapshot: () => ({ byId: { s1: { title: 'A/prev', display: 'A/prev' } }, rememberAllTitles() {} }) },
    (k) => k)
  assert.equal(rowTitleOf('s1', { title: 'bare' }, true), 'A/prev',
    'group-less wire + remembered display: the grafted title wins')
  assert.equal(rowTitleOf('s1', { title: 'A/kept' }, true), 'fallback:A/kept',
    'a grouped wire title always stands (the display is not consulted)')
  assert.equal(rowTitleOf('s1', { title: 'X/newgroup/leaf' }, true), 'fallback:X/newgroup/leaf',
    'a deliberately regrouped wire title stands verbatim')
  assert.equal(rowTitleOf('s1', { title: 'bare' }, false), 'fallback:bare',
    'grafting off: plain fallback even with a display present')
  assert.equal(rowTitleOf('s1', undefined, true), 'fallback:undefined',
    'a blank summary never consults the display')
})

test('issue #12: the in-row "..." menu is retired, row.action seat renders in a boundary', () => {
  const text = read('src/client.js')
  // The menu.item seat must never even be READ again: its occupants need
  // slot-level inject hooks (useShortcuts on 0.2.1-rc.2) that an in-row
  // reproduction cannot supply — one missing hook blanked the whole sidebar.
  assert.ok(!text.includes("seatEntriesOf('sidebar.workspaces.session.menu.item')"),
    'menu.item seat must not be read anymore')
  assert.ok(!text.includes('sessionActions.menuItems'), 'menuItems field must be gone')
  assert.ok(!text.includes('menuSeatChildren'), 'the in-row menu children must be gone')
  // The retired surface must not come back through the trigger path either.
  assert.ok(!text.includes('inlineMenu'), 'no inlineMenu reproduction may remain')
  // row.action seat: the official pin/archive buttons RENDER (the v0.34.0
  // regression was a step-aside with no render point), each inside a
  // QuietBoundary so one broken seat degrades to a missing button.
  assert.ok(text.includes('E(QuietBoundary, { key: \'row-action-seat-\' + index }'),
    'row.action occupants must render inside a QuietBoundary')
  assert.ok(text.includes('ownerProps: { sessionId: node.id, displayTitle: node.leaf || node.title },'),
    'row.action occupants need the slot owner props')
  // The fallback buttons step aside ONLY where the seat has entries.
  assert.ok(text.includes('const quickSeatUsed = Array.isArray(sessionActions.rowActionSeat) && sessionActions.rowActionSeat.length > 0'),
    'the seat/fallback switch must stay')
})

test('issue #13: local reads and writes ride the PRIVATE store instance', () => {
  const text = read('src/client.js')
  // The bundle creates its own instance once (defineStore returns a HANDLE;
  // only .create() yields actions + a live snapshot source).
  assert.ok(text.includes('const viewInstance = viewStore.create()'),
    'the private instance must be created in apply')
  assert.ok(text.includes('const useViewStore = typeof React.useSyncExternalStore === \'function\''),
    'the private selector hook must exist')
  // Both seats switch to it through the inject face, keeping the ORIGINAL
  // prop names so a shadowing occupant cannot reach local state anymore.
  // Both seats (BetterBrowser + BetterWorkspacePluginCard) switch the same
  // way — rename the injected props, rebind to the private face.
  assert.equal((text.match(/useStore: injectedUseStore, actions: injectedActions,/g) || []).length, 2,
    'both seats must rename the injected props')
  assert.equal((text.match(/const actions = localStoreFace && localStoreFace.actions \? localStoreFace\.actions : injectedActions/g) || []).length, 2,
    'both seats must rebind actions to the private face')
  // The face travels through BOTH inject faces as a stable getter.
  assert.equal((text.match(/localStore: \(\) => \(\{ useStore: useViewStore, actions: viewInstance.actions \}\)/g) || []).length, 2,
    'both inject faces must carry the private store getter')
})

/**
 * Project groups (v0.36.0): the store-driven bins ABOVE the workspace tree.
 * Membership is a view-store bag ({ 'a/b': [workspaceId...] }) — assignment
 * NEVER rewrites workspace titles (that is what separates this layer from
 * the name-projection groups). Deleting a bin unbins its members; renaming
 * re-keys the bucket and its descendants.
 */
test('project groups: the store bag semantics (v0.36.0)', () => {
  const text = read('src/client.js')
  // Slice from declaredPathOf: the pg actions normalize through it and the
  // pg order helpers live between it and the store.
  const storeStart = text.indexOf('const declaredPathOf =')
  const storeEnd = text.indexOf('/* ========================= title cache store')
  assert.ok(storeStart !== -1 && storeEnd !== -1 && storeStart < storeEnd, 'view store not found')
  const def = new Function('storeKit', text.slice(storeStart, storeEnd) + '\nreturn createViewStore()')({ defineStore: (d) => d })

  assert.deepEqual(def.init().projectGroups, {}, 'init carries the empty bag')
  assert.equal(def.init().projectRootOpen, true, 'the Ungrouped root block defaults open')

  const { assignProjectGroup, declareProjectGroup, removeProjectGroup, renameProjectGroup } = def.actions

  // Assignment creates the bucket; moving re-files (single membership);
  // unassigning removes the id and prunes the emptied bucket.
  let d = {}
  assignProjectGroup(d, 'ws1', '客户端')
  assert.deepEqual(d.projectGroups, { '客户端': ['ws1'] })
  assignProjectGroup(d, 'ws1', '基础设施')
  assert.deepEqual(d.projectGroups, { '基础设施': ['ws1'] }, 'a move is a re-file, never two memberships')
  assignProjectGroup(d, 'ws1', '')
  assert.deepEqual(d.projectGroups, {}, 'the emptied bucket prunes itself')
  assignProjectGroup(d, '', 'x')
  assert.deepEqual(d.projectGroups, {}, 'an empty id is a no-op')

  // Pruning keeps an emptied intermediate when a declared descendant needs it.
  d = { projectGroups: { 'a': ['ws1'], 'a/b': [] } }
  assignProjectGroup(d, 'ws1', '')
  assert.deepEqual(d.projectGroups, { 'a': [], 'a/b': [] }, 'an emptied parent of a declared child survives')

  // Re-assigning to the CURRENT group is a no-op (no churn, no prune).
  d = { projectGroups: { 'g': ['ws1'] } }
  assignProjectGroup(d, 'ws1', 'g')
  assert.deepEqual(d.projectGroups, { 'g': ['ws1'] })

  // Paths normalize like declared folders: junk segments are dropped.
  d = {}
  assignProjectGroup(d, 'ws1', '  a//b  ')
  assert.deepEqual(d.projectGroups, { 'a/b': ['ws1'] })

  // Explicit empty declaration.
  d = {}
  declareProjectGroup(d, '空组')
  declareProjectGroup(d, '空组')
  assert.deepEqual(d.projectGroups, { '空组': [] }, 'declaring twice is idempotent')

  // Delete takes the declared descendants AND unbins the members.
  d = { projectGroups: { 'a': ['ws1'], 'a/b': ['ws2'], 'c': ['ws3'] } }
  removeProjectGroup(d, 'a')
  assert.deepEqual(d.projectGroups, { 'c': ['ws3'] }, 'members ride the deleted bucket back to Ungrouped')

  // Rename re-keys the bucket and its descendants; members untouched.
  d = { projectGroups: { 'a': ['ws1'], 'a/b': ['ws2'], 'c': ['ws3'] } }
  renameProjectGroup(d, 'a', 'x')
  assert.deepEqual(d.projectGroups, { 'x': ['ws1'], 'x/b': ['ws2'], 'c': ['ws3'] })
  // Renaming onto an existing group merges (union, no duplicates).
  d = { projectGroups: { 'a': ['w1'], 'b': ['w2'] } }
  renameProjectGroup(d, 'a', 'b')
  assert.deepEqual(d.projectGroups, { 'b': ['w2', 'w1'] })

  // Stale snapshots (pre-v0.36) carry no bag at all — writes must still land.
  d = { folders: { ws: {}, sess: {} } }
  assignProjectGroup(d, 'ws9', 'g')
  assert.deepEqual(d.projectGroups, { 'g': ['ws9'] })
  d = { projectGroups: null }
  assignProjectGroup(d, 'ws9', 'g')
  assert.deepEqual(d.projectGroups, { 'g': ['ws9'] })
})

/**
 * Manual group order (v0.36.1): a flat `projectGroupOrder` list beside the
 * bag; a level's display order = the relative order of its same-parent
 * entries (unlisted paths fall back to alphabetical). Drag reorder writes
 * through reorderProjectGroup; the other actions keep the list in sync.
 */
test('project groups: the manual order list (v0.36.1)', () => {
  const text = read('src/client.js')
  const storeStart = text.indexOf('const declaredPathOf =')
  const storeEnd = text.indexOf('/* ========================= title cache store')
  const def = new Function('storeKit', text.slice(storeStart, storeEnd) + '\nreturn createViewStore()')({ defineStore: (d) => d })
  const { assignProjectGroup, declareProjectGroup, removeProjectGroup, renameProjectGroup, reorderProjectGroup } = def.actions

  assert.deepEqual(def.init().projectGroupOrder, [], 'init carries the empty order list')

  // Assignment/declaration append NEW groups at the end, never duplicate.
  let d = {}
  assignProjectGroup(d, 'w1', 'b')
  assignProjectGroup(d, 'w2', 'a')
  assignProjectGroup(d, 'w3', 'a')
  assert.deepEqual(d.projectGroupOrder, ['b', 'a'])
  declareProjectGroup(d, 'c')
  declareProjectGroup(d, 'c')
  assert.deepEqual(d.projectGroupOrder, ['b', 'a', 'c'])

  // Delete strips the group and its descendants' entries.
  d = { projectGroups: { 'a': ['w1'], 'a/b': [], 'c': ['w2'] }, projectGroupOrder: ['a', 'a/b', 'c'] }
  removeProjectGroup(d, 'a')
  assert.deepEqual(d.projectGroupOrder, ['c'])

  // Rename rewrites the group's entry AND its descendants' entries.
  d = { projectGroups: { 'a': ['w1'], 'a/b': [], 'c': ['w2'] }, projectGroupOrder: ['a', 'a/b', 'c'] }
  renameProjectGroup(d, 'a', 'x')
  assert.deepEqual(d.projectGroupOrder, ['x', 'x/b', 'c'])

  // Reorder: before/after among siblings.
  d = { projectGroups: { 'a': ['w1'], 'b': ['w2'], 'c': ['w3'] }, projectGroupOrder: ['a', 'b', 'c'] }
  reorderProjectGroup(d, 'c', 'a', 'before')
  assert.deepEqual(d.projectGroupOrder, ['c', 'a', 'b'], 'drop BEFORE places the group ahead of the anchor')
  reorderProjectGroup(d, 'a', 'c', 'after')
  assert.deepEqual(d.projectGroupOrder, ['c', 'a', 'b'], 'moving right AFTER the very next sibling is identity-ish')
  reorderProjectGroup(d, 'a', 'b', 'after')
  assert.deepEqual(d.projectGroupOrder, ['c', 'b', 'a'], 'drop AFTER places the group behind the anchor')

  // Unlisted bag keys join the sequence alphabetically (deterministic
  // fallback) instead of vanishing from the level.
  d = { projectGroups: { 'a': ['w1'], 'b': ['w2'], 'c': [], 'd': [] }, projectGroupOrder: ['b', 'a'] }
  reorderProjectGroup(d, 'd', 'a', 'before')
  assert.deepEqual(d.projectGroupOrder, ['b', 'd', 'a', 'c'], 'the unlisted sibling keeps its place in the level')

  // Anchor '' appends at the end of the (top) level.
  d = { projectGroups: { 'a': ['w1'], 'b': ['w2'] }, projectGroupOrder: ['a', 'b'] }
  reorderProjectGroup(d, 'a', '', 'after')
  assert.deepEqual(d.projectGroupOrder, ['b', 'a'])

  // Cross-parent anchors are a no-op (the UI reparents first, re-anchors after).
  d = { projectGroups: { 'a': ['w1'], 'a/b': [], 'c': ['w3'] }, projectGroupOrder: ['a', 'a/b', 'c'] }
  reorderProjectGroup(d, 'a/b', 'c', 'before')
  assert.deepEqual(d.projectGroupOrder, ['a', 'a/b', 'c'])

  // Nested reorder only rewrites its own level's entries (the flat list's
  // cross-level positions are meaningless — only same-parent relatives count).
  d = { projectGroups: { 'p': [], 'p/x': [], 'p/y': [], 'q': [] }, projectGroupOrder: ['p', 'p/x', 'q', 'p/y'] }
  reorderProjectGroup(d, 'p/y', 'p/x', 'before')
  assert.ok(d.projectGroupOrder.indexOf('p/y') < d.projectGroupOrder.indexOf('p/x'), 'the nested level re-sorts in place')
  assert.ok(d.projectGroupOrder.indexOf('q') !== -1, 'other levels keep their entries')
})

/**
 * applyProjectGroups: wraps the FINISHED (optionally compressed) root — pg
 * nodes keep their flag/idPath and never pass through compressTree. Only
 * root-level workspaces are redistributed; unassigned ones stay in
 * level.workspaces for the Ungrouped block; pg bins prepend the name
 * folders.
 */
test('project groups: applyProjectGroups wraps the finished root (v0.36.0)', () => {
  const text = read('src/client.js')
  const src = text.slice(
    text.indexOf('const basename ='),
    text.indexOf('const splitPlainSegs ='),
  ) + text.slice(
    text.indexOf('const splitPlainSegs ='),
    text.indexOf('const normPath ='),
  ) + text.slice(
    text.indexOf('const DISK_SEP ='),
    text.indexOf('const countWorkspaces ='),
  )
  const { applyProjectGroups, pgGroupOfIn } = new Function(src + '\nreturn { applyProjectGroups, pgGroupOfIn }')()

  const ws = (id) => ({ workspaceId: id, title: id, leaf: id })
  const root = {
    path: '', name: '', folders: [
      { path: 'web', name: 'web', kind: 'folder', folders: [], workspaces: [ws('n1')], idPath: 'web' },
    ], workspaces: [ws('a'), ws('b'), ws('c')],
  }
  const grouped = applyProjectGroups(root, { '客户端': ['a'], '客户端/招标': ['b'], '空组': [] })

  // Bins prepend the name folders, sorted among themselves by name.
  assert.deepEqual(grouped.folders.map((f) => f.name), ['客户端', '空组', 'web'])
  const bin = grouped.folders[0]
  assert.equal(bin.pg, true)
  assert.equal(bin.idPath, 'pg//客户端')
  assert.deepEqual(bin.workspaces.map((w) => w.workspaceId), ['a'])
  // Nesting: "客户端/招标" is a child bin of 客户端.
  assert.equal(bin.folders.length, 1)
  assert.equal(bin.folders[0].name, '招标')
  assert.equal(bin.folders[0].pg, true)
  assert.deepEqual(bin.folders[0].workspaces.map((w) => w.workspaceId), ['b'])
  // The declared empty bin renders with no members.
  assert.deepEqual(grouped.folders[1].workspaces, [])
  // Unassigned workspaces stay at the root for the Ungrouped block.
  assert.deepEqual(grouped.workspaces.map((w) => w.workspaceId), ['c'])
  // A same-named NAME folder ("web") is untouched and still resolvable.
  assert.equal(grouped.folders[2].pg, undefined)

  // Membership lookup feeds the move dialog and the drag payload.
  assert.equal(pgGroupOfIn({ 'x': ['w1'] }, 'w1'), 'x')
  assert.equal(pgGroupOfIn({ 'x': ['w1'] }, 'w9'), '')
  assert.equal(pgGroupOfIn(null, 'w1'), '')

  // No groups at all: the level comes back untouched (identity).
  assert.equal(applyProjectGroups(root, {}), root)
  assert.equal(applyProjectGroups(root, undefined), root)

  // Manual order (v0.36.1): the flat order list decides each level's
  // sequence; unlisted bins fall back to alphabetical.
  const orderedRoot = {
    path: '', name: '', folders: [], workspaces: [ws('a'), ws('b'), ws('c')],
  }
  const byOrder = applyProjectGroups(orderedRoot, { '甲': ['a'], '乙': ['b'], '丙': ['c'] }, ['乙', '甲'])
  assert.deepEqual(byOrder.folders.map((f) => f.name), ['乙', '甲', '丙'], 'listed groups follow the manual order')
  const fallback = applyProjectGroups(orderedRoot, { '甲': ['a'], '乙': ['b'], '丙': ['c'] })
  assert.deepEqual(fallback.folders.map((f) => f.name), ['丙', '甲', '乙'], 'unlisted groups stay alphabetical')
})

test('project groups: sidebar/picker wiring, menus, drag, dialogs (v0.36.0)', () => {
  const text = read('src/client.js')

  // Both tree builders wrap the finished root with the bins (sidebar + hero).
  assert.equal((text.match(/return applyProjectGroups\(base, projectGroupsMap, projectGroupOrderList\)/g) || []).length, 2,
    'sidebar and hero picker must both apply the project-group layer')

  // Rendering: the pg branch of renderPlainFolder and its 'pgroup:' identity
  // namespace (styling/expansion live apart from a same-named name folder).
  assert.match(text, /if \(node\.pg\) \{/, 'renderPlainFolder branches on the pg flag')
  assert.match(text, /key: 'pg-' \+ idPath/, 'pg rows carry their own React key')
  assert.match(text, /rowStyleOf\('pgroup:' \+ node\.path, inheritedPulse\)/, 'pg styling rides the pgroup namespace')
  assert.match(text, /openCtx\('pgroup', \{ path: node\.path/, 'pg rows open the pgroup ctx menu')
  assert.match(text, /const renderWorkspaceEntry = \(entry, depth, pulse, allowPg = true, inheritedPulse, inheritedSort\)/,
    'row rendering threads the root-level flag')
  assert.match(text, /\{ \.\.\.workspace, __bwNoPg: true \}/,
    'disk-nested rows must not offer project-group entries')

  // Membership helpers + move dialog sources.
  assert.match(text, /const pgGroupOf = \(workspaceId\) => pgGroupOfIn\(projectGroupsMap, workspaceId\)/)
  assert.match(text, /const collectPgPaths = \(\) =>/)

  // Menus: the workspace entries (always on for root rows) + the pgroup row
  // (rename / NEW CHILD bin / REPARENT under another-or-new parent / delete).
  assert.match(text, /\{ id: 'move-pgroup', label: t\('menu\.moveToPgroup'\)/)
  assert.match(text, /\{ id: 'move-out-pgroup', label: t\('menu\.moveOutPgroup'\)/)
  assert.match(text, /if \(ctx\.kind === 'pgroup'\) return \[/)
  assert.match(text, /\{ id: 'rename-pgroup', label: t\('menu\.renamePgroup'\)/)
  assert.match(text, /\{ id: 'delete-pgroup', label: t\('menu\.deletePgroup'\)/)
  assert.match(text, /\{ id: 'new-child-pgroup', label: t\('menu\.newChildPgroup'\)/)
  assert.match(text, /\{ id: 'reparent-pgroup', label: t\('menu\.reparentPgroup'\)/)
  assert.match(text, /if \(kind === 'pgroup'\) return 'pgroup:' \+ payload\.path/, 'appearance keys cover pgroup')

  // Drag: the source carries its membership; a row drop re-bins across
  // groups; a drop ONTO a bin row is a pure store write (over.kind pgfolder).
  assert.match(text, /pg: sourcePg \}, over: null \}\)/, 'the workspace drag source carries pg')
  assert.match(text, /const samePg = \(source\.pg \|\| ''\) === targetPg/)
  assert.match(text, /if \(!samePg\) actions\.assignProjectGroup\(source\.workspaceId, targetPg\)/)
  assert.match(text, /const pgFolderDropEvents = \(idPath, path\) => \(\{/)
  assert.match(text, /over: \{ kind: 'pgfolder', target: idPath \}/)
  assert.match(text, /actions\.assignProjectGroup\(source\.workspaceId, path\)/,
    'dropping onto a bin re-bins without any host call')

  // Group ROW drags (v0.36.1): the row is its own drag source; dropping on a
  // sibling's halves reorders, a cross-parent drop reparents first and
  // re-anchors second, and dropping into the group's own subtree is refused.
  assert.match(text, /setDrag\(\{ kind: 'pgroup', source: \{ path \}, over: null \}\)/, 'pg rows are drag sources')
  assert.match(text, /const commitPgGroupDrop = \(targetPath, half\) => \{/)
  assert.match(text, /if \(targetPath\.indexOf\(source\.path \+ '\/'\) === 0\) return/, 'own subtree refuses the drop')
  assert.match(text, /actions\.renameProjectGroup\(source\.path, newPath\)/, 'cross-parent drops re-key the bucket')
  assert.match(text, /actions\.reorderProjectGroup\(newPath, targetPath, half\)/, 'every group drop re-anchors')
  assert.match(text, /dropHalf: pgDropHalf\(idPath\)/, 'pg rows render the half indicators')
  assert.match(text, /function FolderRow\(\{ node, depth, expanded, onToggle, onContextMenu, dropHalf, dropInto/,
    'FolderRow paints the half drop classes')

  // Bare-root drops: a grouped workspace unbins; a NESTED group climbs to
  // the top level (re-key + append-at-end).
  assert.match(text, /workspaceCouldLeaveGroup = dragMatches\('workspace'\) && drag\.source/)
  assert.match(text, /if \(workspaceCouldLeaveGroup\) actions\.assignProjectGroup\(drag\.source\.workspaceId, ''\)/)
  assert.match(text, /pgroupCouldRelocate = dragMatches\('pgroup'\) && drag\.source && pgParentPathOf/)
  assert.match(text, /actions\.renameProjectGroup\(p, name\)\r?\n?\s*actions\.reorderProjectGroup\(name, '', 'after'\)/,
    'root drop climbs a nested group to the top level')

  // Name-path lookups must never resolve into a bin (same-path collision).
  assert.match(text, /if \(folder\.pg\) continue/, 'findTreeNode skips pg subtrees')

  // Dialogs: move (store write), rename (re-key), delete (confirm w/ count),
  // new child bin, reparent-under (with the own-subtree refusal).
  assert.match(text, /if \(dialog\.kind === 'pgroup-move'\) return E\(GroupDialog, \{/)
  assert.match(text, /onConfirm: \(tv, gv\) => \{ actions\.assignProjectGroup\(dialog\.workspaceId, gv\); setDialog\(null\) \}/)
  assert.match(text, /if \(dialog\.kind === 'pgroup-rename'\) return E\(TextDialog, \{/)
  assert.match(text, /if \(dialog\.kind === 'pgroup-delete'\) return E\(ConfirmDialog, \{/)
  assert.match(text, /t\('pgroup\.delete\.full', \{ name: dialog\.name, n: dialog\.count \}\)/)
  assert.match(text, /if \(dialog\.kind === 'pgroup-new-child'\) return E\(TextDialog, \{/)
  assert.match(text, /actions\.declareProjectGroup\(dialog\.path \+ '\/' \+ clean\)/, 'the child dialog declares under the group')
  assert.match(text, /if \(dialog\.kind === 'pgroup-reparent'\) return E\(GroupDialog, \{/)
  assert.match(text, /setErrorText\(t\('pgroup\.reparent\.self'\)\)/, 'reparenting into the own subtree is refused')

  // Appearance dialog offers the icon grid for pgroup rows too.
  assert.match(text, /kind === 'folder' \|\| kind === 'workspace' \|\| kind === 'pgroup'/)

  // The store subscription + the Ungrouped root block.
  assert.match(text, /useStore\(s => s\.projectGroups\) \|\| EMPTY_FOLDERS/)
  assert.match(text, /const renderProjectRoot = \(workspaces\) => \{/)
  assert.match(text, /typeof actions\.setProjectRootOpen === 'function'/, 'the Ungrouped block toggles via the store')
})

/**
 * Explorer "Open as workspace" (v0.37.0): the host half registers an HKCU
 * folder context-menu entry whose command appends the picked directory to a
 * DSH_HOME inbox file and opens dsh://open; a watcher adopts every line
 * through the SAME two services the GUI adopt flow rides. No client code.
 */
test('host half: explorer "open as workspace" wiring (v0.37.0)', () => {
  const text = read('src/index.js')
  // Windows-only gating, HKCU only (never HKLM, never elevation).
  assert.match(text, /process\.platform === 'win32'/, 'everything stays gated to Windows')
  assert.match(text, /HKEY_CURRENT_USER\\\\Software\\\\Classes\\\\Directory\\\\shell\\\\' \+ EXPLORER_MENU_KEY/)
  assert.match(text, /DSH\.BetterWorkspace\.Open/)
  assert.doesNotMatch(text, /HKEY_LOCAL_MACHINE|HKEY_CLASSES_ROOT/, 'HKCU only')
  // The .reg file is written UTF-16LE with BOM so non-ASCII menu text imports
  // cleanly; reg.exe import overwrites values (idempotent re-registration).
  assert.match(text, /\\uFEFF' \+ reg, 'utf16le'/)
  assert.match(text, /\['import', temp\]/, 'reg.exe import')
  // Icon only from a real desktop process (electron execPath), never node.exe.
  assert.match(text, /process\.versions\.electron \? process\.execPath : undefined/)
  // Adoption rides the same pair the GUI uses: registry create-or-reuse +
  // sessionController.create({ workspaceId }).
  assert.match(text, /registry\.resolveByPath\(path\)/)
  assert.match(text, /existing \|\| await registry\.create\(path\)/)
  assert.match(text, /controller\.create\(\{ workspaceId: workspace\.id \}\)/)
  // Exactly-once claim: rename the inbox away before reading; a rename that
  // fails (writer holds the file) just retries on the next event.
  assert.match(text, /fsp\.rename\(inboxPath, claim\)/)
  assert.match(text, /EXPLORER_INBOX_NAME/)
  assert.match(text, /process\.env\.DSH_HOME \|\| join\(homedir\(\), '\.dsh'\)/, 'DSH_HOME resolution')
  // The shipped bridge script: one path line into the inbox + dsh:// focus.
  const ps1 = read('scripts/open-in-dsh.ps1')
  assert.match(ps1, /param\(/)
  assert.match(ps1, /\[string\]\$Path/)
  assert.match(ps1, /\[string\]\$Inbox/)
  assert.match(ps1, /Add-Content -LiteralPath \$Inbox -Value \$line/)
  assert.match(ps1, /dsh:\/\/open/)
  const unreg = read('scripts/unregister-explorer-menu.ps1')
  assert.match(unreg, /reg\.exe delete \$key \/f/)
  // The plugin ships the scripts (npm files allowlist).
  const pkg = read('package.json')
  assert.match(pkg, /"files": \[[^\]]*"scripts"/s)
})

test('host half: explorer menu .reg builder escapes and shapes (v0.37.0)', async () => {
  const plugin = await import('../src/index.js')
  assert.equal(typeof plugin.buildExplorerMenuReg, 'function')
  const reg = plugin.buildExplorerMenuReg({
    menuText: 'Open in "DSH" \\ test',
    iconPath: 'C:\\App\\DeepSeek Harness.exe',
    command: 'powershell.exe -File "G:\\plug dir\\open.ps1" -Path "%1"',
  })
  assert.match(reg, /^Windows Registry Editor Version 5\.00/)
  assert.match(reg, /\[HKEY_CURRENT_USER\\Software\\Classes\\Directory\\shell\\DSH\.BetterWorkspace\.Open\]/)
  assert.match(reg, /\[HKEY_CURRENT_USER\\Software\\Classes\\Directory\\shell\\DSH\.BetterWorkspace\.Open\\command\]/)
  // .reg escaping: backslashes double, embedded quotes escape.
  assert.match(reg, /"Icon"="C:\\\\App\\\\DeepSeek Harness\.exe"/)
  assert.match(reg, /Open in \\"DSH\\" \\\\ test/)
  assert.match(reg, /-File \\"G:\\\\plug dir\\\\open\.ps1\\" -Path \\"%1\\"/)
  const bare = plugin.buildExplorerMenuReg({ menuText: 'M', command: 'C' })
  assert.doesNotMatch(bare, /"Icon"/, 'no Icon line is emitted without an icon path')
})

/**
 * v0.37.1 field report: the v0.37.0 verb WORKED (registry + inbox + adoption
 * all landed) but (a) a PowerShell console window flashed visibly, and (b)
 * nothing visibly happened in the GUI — the new blank session is hidden by
 * the official blank-rule and the host cannot switch the client's current
 * session. Fixes: wscript hidden launcher + a settings-namespace token the
 * client watches to expand the workspace and open the new session.
 */
test('host half: explorer verb routes through the hidden wscript launcher (v0.37.1)', () => {
  const text = read('src/index.js')
  // The registered command invokes the vbs wrapper, not powershell directly.
  assert.match(text, /'wscript\.exe "' \+ launcherPath \+ '" "%1" "' \+ inboxPath \+ '"'/)
  assert.match(text, /open-in-dsh\.vbs/, 'the vbs launcher path is resolved from the package')
  assert.doesNotMatch(text, /const command = 'powershell\.exe -NoProfile/, 'no direct powershell verb remains')
  const vbs = read('scripts/open-in-dsh.vbs')
  assert.match(vbs, /WScript\.Arguments\(0\)/, 'picked directory forwards as arg 0')
  assert.match(vbs, /WScript\.Arguments\(1\)/, 'inbox path forwards as arg 1')
  assert.match(vbs, /, 0, False/, 'window style 0 = fully hidden, no console flash')
  assert.match(vbs, /open-in-dsh\.ps1|\.ps1/, 'the ps1 stays the worker behind the vbs')
  const ps1 = read('scripts/open-in-dsh.ps1')
  assert.match(ps1, /Add-Content -LiteralPath \$Inbox -Value \$line/)
})

test('host half: adoption publishes the explorerOpen token for the client (v0.37.1)', () => {
  const text = read('src/index.js')
  // The token rides the settings namespace: settingsController.update merges
  // ONE field into the stored user section, the configForms mirror re-derives,
  // and the client form subscription fires. Volatile schema field, both eras.
  assert.match(text, /ctx\.inject\(\['settingsController'\], \(sctx\)/)
  assert.match(text, /controller\.update\('better-workspace', \{ explorerOpen: token \}\)/)
  assert.match(text, /token: randomUUID\(\)/)
  assert.match(text, /publishExplorerOpen\(workspace\.id, created && created\.sessionId\)/)
  const configBlock = text.slice(text.indexOf('export const Config'), text.indexOf('export function valueOf'))
  assert.match(configBlock, /explorerOpen: live\(Schema\.dict\(Schema\.any\(\)\)\.default\(\{\}\)\)/,
    'row Config schema carries the transient field')
  const legacyBlock = text.slice(text.indexOf("settings.register('better-workspace'"), text.indexOf('settings namespace registered'))
  assert.match(legacyBlock, /explorerOpen: Schema\.dict\(Schema\.any\(\)\)\.default\(\{\}\)/,
    'legacy register schema keeps the field too')
})

test('client half: explorerOpen token reveals the adopted session (v0.37.1)', () => {
  const text = read('src/client.js')
  // Module-level signal staged by the configForms subscription...
  assert.match(text, /const explorerOpenSignal = \{ handled: null, pending: null \}/)
  assert.match(text, /form\.subscribe\(watchExplorerOpen\)/)
  assert.match(text, /typeof box\.get === 'function' \? box\.get\(\) : box/, 'Volatile-ref unwrapping')
  assert.match(text, /explorerOpenSignal\.pending = \{\r?\n?\s*sessionId: token\.sessionId,/)
  // ...consumed in BetterBrowser: force-expand the workspace, open the session.
  assert.match(text, /if \(!list \|\| !list\.byId \|\| !list\.byId\[pendingOpen\.sessionId\]\) return/)
  assert.match(text, /actions\.setSessionsExpanded\(String\(pendingOpen\.workspaceId\), true\)/)
  assert.match(text, /if \(typeof open === 'function'\) open\(pendingOpen\.sessionId\)/)
  assert.match(text, /Date\.now\(\) - pendingOpen\.at > 15000/, 'stale tokens expire')
})

/**
 * v0.37.2 field report: fork a session twice, message one fork — the source
 * AND the sibling fork both showed the "ongoing" spinner. Cause: forked
 * sessions carry parentId (their fork source) on the wire, and
 * subagentRunningCounts linked EVERY parentId into the lineage without the
 * official origin === 'subagent' gate — a running fork lit its whole
 * ancestor chain. Fix: only subagent-origin rows join the walk.
 */
test('client half: fork lineage never relays the running ring (v0.37.2)', () => {
  const text = read('src/client.js')
  const start = text.indexOf('const subagentRunningCounts = (byId) => {')
  assert.ok(start !== -1, 'subagentRunningCounts not found')
  const end = text.indexOf('/**', start)
  assert.ok(end !== -1 && end > start, 'end marker not found')
  const fn = new Function(text.slice(start, end) + '\nreturn subagentRunningCounts')()

  // A running subagent lights its parent (official relay, unchanged).
  let counts = fn({
    parent: { id: 'parent' },
    child: { id: 'child', origin: 'subagent', parentId: 'parent', running: true },
  })
  assert.equal(counts.get('parent'), 1, 'a running subagent relays to its parent')
  assert.equal(counts.get('child'), 0)

  // A running FORK (origin 'seeded' — parentId points at the fork source)
  // must NOT light anything: not the source, not a sibling fork.
  counts = fn({
    source: { id: 'source' },
    forkA: { id: 'forkA', origin: 'seeded', parentId: 'source' },
    forkB: { id: 'forkB', origin: 'seeded', parentId: 'source', running: true },
  })
  assert.equal(counts.get('source'), 0, 'a running fork does not relay to its source')
  assert.equal(counts.get('forkA'), 0, 'a running fork does not relay to a sibling fork')
  assert.equal(counts.get('forkB'), 0)

  // Origin-less summaries (pre-origin hosts) keep the legacy behavior only
  // when they actually are subagents via the old spelling fallback... they
  // are NOT linked anymore either — the origin gate is mandatory, and real
  // subagents on those hosts are filtered client-side elsewhere.
  counts = fn({
    parent: { id: 'parent' },
    child: { id: 'child', parentSessionId: 'parent', running: true },
  })
  assert.equal(counts.get('parent'), 0, 'origin-less rows never join the lineage')

  // Structural guard: the origin gate must be the first filter.
  assert.match(text.slice(start, end), /if \(!summary \|\| summary\.origin !== 'subagent'\) continue/)
})

/**
 * v0.37.4: the workspace row menu gains "Show in Explorer". It must ride the
 * OFFICIAL channel — no shell strings, no path guessing — and must be hidden
 * where the host does not serve that namespace.
 *
 * v0.38.7: DSH 0.3.0-rc.2 retired `remote.session.openWorkspacePath` (0 hits
 * in the shipped asar) and moved the native handoff to the `desktopFiles`
 * Remote namespace: `open({ path, action: 'reveal' })`. The face carries BOTH
 * contracts — desktopFiles first, the retired method as the legacy arm.
 */
test('client half: workspace "Show in Explorer" rides the official reveal channel (v0.37.4 / v0.38.7)', () => {
  const text = read('src/client.js')
  // The face probes the Remote namespace and forwards EXACTLY the reveal verb.
  assert.match(text, /const desktopFiles = remote && remote\.desktopFiles/)
  assert.match(text, /typeof desktopFiles\.open === 'function'\) return \{ kind: 'desktopFiles', ns: desktopFiles \}/)
  assert.match(text, /await target\.ns\.open\(\{ path: targetPath, action: 'reveal' \}\)/)
  assert.match(text, /ctx\.inject\(\['remote', 'remote\.desktopFiles'\]/, 'late arrival waits on a soft inject (0.3.0+)')
  // Legacy arm: pre-0.3 hosts still serve the retired session method.
  assert.match(text, /const session = remote && remote\.session/)
  assert.match(text, /typeof session\.openWorkspacePath === 'function'\) return \{ kind: 'session', ns: session \}/)
  assert.match(text, /await target\.ns\.openWorkspacePath\(\{ path: targetPath, action: 'reveal' \}\)/)
  assert.match(text, /ctx\.inject\(\['remote', 'remote\.session'\]/, 'legacy late arrival stays wired')
  assert.match(text, /revealFaceOf: \(\) => revealFace/, 'stable getter (renderer caches inject results)')
  // Menu entry: gated on the face, placed between rename and delete (the
  // official order), labelled through the plugin dictionary.
  assert.match(text, /\.\.\.\(revealFace \? \[\{ id: 'reveal', label: t\('menu\.revealInExplorer'\)/)
  const menuBlock = text.slice(text.indexOf("if (ctx.kind === 'workspace') {"), text.indexOf("if (ctx.kind === 'pgroup')"))
  assert.ok(menuBlock.indexOf("id: 'rename'") < menuBlock.indexOf("id: 'reveal'"), 'reveal follows rename')
  assert.ok(menuBlock.indexOf("id: 'reveal'") < menuBlock.indexOf("id: 'delete'"), 'reveal precedes delete')
  // Handler forwards payload.path (the workspace directory) and never throws.
  assert.match(text, /payload && payload\.path \? String\(payload\.path\) : ''/)
  assert.match(text, /if \(revealFace && targetPath !== ''\)/)
  // No self-rolled shell: the plugin must never spawn explorer itself.
  assert.doesNotMatch(text, /explorer\.exe|child_process|execFile/)
  // Dictionary key exists in every locale (the aligned-key test also covers
  // it; this pins the exact label so a bad merge cannot silently ship '??').
  assert.match(text, /'menu\.revealInExplorer': '在资源管理器中打开'/)
  assert.match(text, /'menu\.revealInExplorer': 'Show in Explorer'/)
  assert.equal((text.match(/'menu\.revealInExplorer':/g) || []).length, 21, 'all 21 dictionaries carry the key')
})

