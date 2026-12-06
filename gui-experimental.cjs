const { LinkHandler, Plugin, Style, TitlebarItem } = require("@opencode/plugin/gui")
const { createSignal } = require("solid-js")

const typography = `
@font-face {
  font-family: "OCD WenKai CJK";
  src: local("LXGW WenKai Mono"), local("LXGWWenKaiMono-Regular");
  unicode-range: U+2E80-2FFF, U+3000-303F, U+3100-312F, U+31A0-31BF,
    U+31C0-31EF, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF,
    U+FE10-FE1F, U+FE30-FE4F, U+FF01-FF60, U+FFE0-FFE6, U+20000-323AF;
}

:root {
  --arthur-font-pair: "OCD WenKai CJK", Consolas;
  --font-family-sans: var(--arthur-font-pair), Inter, system-ui, sans-serif !important;
  --font-family-mono: var(--arthur-font-pair), "OpenMono", ui-monospace, monospace !important;
  --font-size-base: 16px !important;
}
`

const composerForm = 'form[data-component="composer"]'
const pluginPills = '[data-component="session-plugin-pills"]'
const dockColumn = '[data-component="session-composer-dock"][data-focus-scope] > div'
const composerColumn = `${dockColumn}:has(${composerForm})`
const composerSurface = `[data-slot="composer-morph"]:has(${composerForm}):not(:has([data-component="dock-prompt"]))`
const openControl = ':is([aria-expanded="true"], [data-state="open"])'
const chatPanel = '[data-slot="session-chat-panel"]'
const idleComposer = `${chatPanel} ${composerColumn}:not(:hover, :focus-within, :has(${openControl}))`
const timelineScroll = '[data-slot="session-timeline-scroll"]'
const timelineViewport = `${timelineScroll} > .scroll-view__viewport`
const scrollingAttribute = "data-arthur-transcript-scrolling"
const scrollingChat = `${chatPanel}[${scrollingAttribute}]:not(:has(${dockColumn}:focus-within, ${dockColumn} :is(${openControl}, [data-component="dock-prompt"])))`
// The native jump control is a centered sibling immediately before the timeline or its header.
const jumpControl = 'div.absolute.left-1\\/2:has(> button[aria-label])'
const chatWithIdleComposer = [
  chatPanel,
  `:has(${dockColumn} [data-slot="composer-morph"] ${composerForm})`,
  `:not(:has(${dockColumn}:is(:hover, :focus-within), ${dockColumn} :is(${openControl}, [data-component="dock-prompt"])))`,
].join("")

const composerFade = `
@media (hover: hover) and (pointer: fine) {
  /* Native gap is 32px; the pill lane needs 32px + 10px, plus an 8px gap. */
  ${chatPanel}:has(${dockColumn} ${composerForm})
    ${jumpControl}:has(+ ${timelineScroll}, + div.absolute.top-0 + ${timelineScroll}) {
    margin-bottom: 18px;
  }

  ${scrollingChat} ${composerColumn} :is(${composerSurface}, ${pluginPills}) {
    visibility: hidden;
  }

  ${scrollingChat}:has(${dockColumn} ${composerForm}) ${timelineViewport} {
    --session-timeline-fade-start: 0px !important;
  }
}

@supports (timeline-scope: --arthur-transcript) and (scroll-timeline: --arthur-transcript block) and (animation-range: 0px max(0px, 100% - 2px)) {
  @media (hover: hover) and (pointer: fine) {
    /* The composer and the scroll viewport live in different branches of the chat panel. */
    ${chatPanel} {
      timeline-scope: --arthur-transcript;
    }

    ${chatPanel} ${timelineViewport} {
      scroll-timeline: --arthur-transcript block;
    }

    ${idleComposer} :is(${composerSurface}, ${pluginPills}) {
      animation: arthur-composer-opacity auto step-end both;
    }

    /* Reveal the transcript behind the idle composer without changing its scroll inset. */
    ${chatWithIdleComposer} ${timelineViewport} {
      animation: arthur-transcript-mask auto step-end both;
    }

    /* At the last 2px, switch to the native appearance. With no scroll range,
       the timeline is inactive and the native appearance applies throughout. */
    ${idleComposer} :is(${composerSurface}, ${pluginPills}),
    ${chatWithIdleComposer} ${timelineViewport} {
      animation-timeline: --arthur-transcript;
      animation-range: 0px max(0px, 100% - 2px);
    }
  }

  @keyframes arthur-composer-opacity {
    from { opacity: 0.1; }
    to { opacity: 1; }
  }

  @keyframes arthur-transcript-mask {
    from { --session-timeline-fade-start: 0px; }
    to { --session-timeline-fade-start: var(--session-timeline-inset, 0px); }
  }
}
`

function trackTranscriptScrolling() {
  const timers = new Map()

  // Scroll events do not bubble. Capture only those from a session transcript viewport.
  const onScroll = (event) => {
    const viewport = event.target
    if (!(viewport instanceof Element) || !viewport.matches(timelineViewport)) return
    const panel = viewport.closest(chatPanel)
    if (!panel) return

    if (!timers.has(panel)) panel.setAttribute(scrollingAttribute, "")
    clearTimeout(timers.get(panel))
    timers.set(panel, setTimeout(() => {
      panel.removeAttribute(scrollingAttribute)
      timers.delete(panel)
    }, 150))
  }

  document.addEventListener("scroll", onScroll, { capture: true, passive: true })
  return () => {
    document.removeEventListener("scroll", onScroll, true)
    for (const [panel, timer] of timers) {
      clearTimeout(timer)
      panel.removeAttribute(scrollingAttribute)
    }
    timers.clear()
  }
}

const expandedHeader = "data-arthur-session-header-expanded"
// Match only a timeline with both the native header and its reserved space.
// Keep the header available while transcript search is open.
const headerInset = '[data-slot="session-header-inset"]'
const collapsedTimeline = [
  `:root:not([${expandedHeader}]) div`,
  ':has(> div > [data-session-title])',
  `:has(> ${timelineViewport} > ${headerInset})`,
  ':not(:has(> div > [data-session-title] [data-component="timeline-search-bar"]))',
].join("")

const sessionHeader = `
${collapsedTimeline} > div > [data-session-title],
${collapsedTimeline} > ${timelineViewport} > :is(${headerInset}, .session-header-fade) {
  display: none;
}

${collapsedTimeline} > ${timelineScroll} {
  --sticky-accordion-top: 0px !important;
}

${collapsedTimeline} > ${timelineViewport} {
  scroll-padding-block-start: 0;
}
`

const i18n = {
  en: { showHeader: "Show session header", hideHeader: "Hide session header" },
  zh: { showHeader: "展开会话标题栏", hideHeader: "收起会话标题栏" },
  zht: { showHeader: "展開工作階段標題列", hideHeader: "收合工作階段標題列" },
}
// TitlebarItem's id is not exposed in the host markup. Match our own accessible labels.
const headerToggleButton = `button:is(${Object.values(i18n)
  .flatMap((labels) => Object.values(labels))
  .map((label) => `[aria-label=${JSON.stringify(label)}]`)
  .join(", ")})`
const headerToggle = `[data-slot="titlebar-update"]:has(> ${headerToggleButton})`
const titlebarStyle = `
${headerToggle},
${headerToggle} > ${headerToggleButton} {
  background-color: transparent;
  color: var(--v2-icon-icon-base);
}

${headerToggle} > button [data-slot="titlebar-update-label"] {
  color: var(--v2-text-text-base);
}

${headerToggle} > ${headerToggleButton}:is(:hover, :focus-visible) {
  background-color: var(--v2-overlay-simple-overlay-hover);
}
`

function workspaceFile(files, href, windows) {
  const path = href.trim().replaceAll("\\", "/")
  // Keep line selections and other fragments with OpenCode's native viewer.
  if (!path || /[?#]/.test(path)) return
  if (/^file:\/\//i.test(path) && !/^file:\/\/(?:localhost)?\/(?!\/)/i.test(path)) return

  const local = path.replace(/^file:\/\/(?:localhost)?/i, "").replace(/^\/([a-z]:\/)/i, "$1")
  const withoutDrive = local.replace(/^[a-z]:\//i, "")
  if (withoutDrive.startsWith("//") || /[:\u0000-\u001f]/.test(withoutDrive)) return

  const relative = files.resolve(local).replaceAll("\\", "/")
  if (!relative || files.absolute(relative) || relative.startsWith("~")) return
  if (/[:?#\u0000-\u001f]/.test(relative)) return
  if (relative.split("/").some((part) => !part || part === "." || part === "..")) return
  // Win32 can strip trailing dots/spaces and interpret reserved names as devices.
  if (windows && relative.split("/").some((part) => /[. ]$/.test(part) || /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part))) return
  return relative
}

function registerVSCodeLinks(ctx) {
  const desktop = ctx.desktop
  if (!desktop) return

  const windows = desktop.os === "windows"
  const app = desktop.os === "macos" ? "Visual Studio Code" : "code"
  const target = (link) => {
    // Chat links carry a session without the metadata used by picker and preview actions.
    if (!link.session || link.origin || link.exact || link.background || link.base !== undefined) return
    const session = ctx.sessions.current()
    const files = ctx.screen.current()?.file
    if (!session?.server.local || session.key !== link.session.key || !files) return

    const root = files.root.replaceAll("\\", "/")
    const localRoot = windows ? /^[a-z]:\//i.test(root) : /^\/(?!\/)/.test(root)
    if (!localRoot) return

    const relative = workspaceFile(files, link.href, windows)
    if (relative) return { files, root, relative }
  }

  const fallback = (link) => ctx.list(LinkHandler).reduce((best, candidate) => {
    if (candidate.open === handler.open || !candidate.match(link)) return best
    return !best || (candidate.priority ?? 0) > (best.priority ?? 0) ? candidate : best
  }, undefined)

  const handler = {
    // File Editor (opencode-file-editor) claims chat links at priority 1000.
    priority: 1001,
    match: (link) => Boolean(target(link)),
    exists: (link) => fallback(link)?.exists?.(link) ?? false,
    async open(link) {
      const file = target(link)
      const next = fallback(link)
      if (!file) return next?.open(link)

      const { files, root, relative } = file
      const stillCurrent = () => {
        const current = target(link)
        return !ctx.signal.aborted && current?.files === files && current.root === root
      }

      try {
        if (await desktop.installed(app)) {
          let path = await files.exists(relative) ? relative : undefined
          if (!path && stillCurrent() && !/^(?:file:\/\/|[a-z]:[/\\]|[/\\])/i.test(link.href.trim())) {
            const results = await files.search(relative, { limit: 200, signal: ctx.signal })
            const matches = [...new Set(results)].filter((result) => result.endsWith(`/${relative}`))
            if (matches.length === 1 && results.length < 200) {
              const candidate = workspaceFile(files, matches[0], windows)
              if (candidate && stillCurrent() && await files.exists(candidate)) path = candidate
            }
          }

          if (path && stillCurrent()) {
            await desktop.launch(`${root.replace(/\/+$/, "")}/${path}`, app)
            return
          }
        }
      } catch {
        // Keep OpenCode's normal link behavior if detection or launch fails.
      }

      if (stillCurrent()) next?.open(link)
    },
  }

  ctx.add(LinkHandler, handler)
}

module.exports = Plugin.define({
  i18n,
  setup(ctx) {
    const [expanded, setExpanded] = createSignal(false)
    const root = document.documentElement

    ctx.add(Style, typography + composerFade + sessionHeader + titlebarStyle)
    const stopTrackingScroll = trackTranscriptScrolling()
    registerVSCodeLinks(ctx)
    ctx.add(TitlebarItem, () => ctx.screen.current() ? {
      id: "session-header",
      label: ctx.t(expanded() ? "hideHeader" : "showHeader"),
      icon: expanded() ? "chevron-up" : "chevron-down",
      pressed: expanded(),
      run() {
        setExpanded(root.toggleAttribute(expandedHeader, !expanded()))
      },
    } : undefined)

    return () => {
      stopTrackingScroll()
      root.removeAttribute(expandedHeader)
    }
  },
})
