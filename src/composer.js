import { timelineScroll, timelineViewport } from "./timeline-selectors.js"

const composerForm = 'form[data-component="composer"]'
const pluginPills = '[data-component="session-plugin-pills"]'
const dockColumn = '[data-component="session-composer-dock"][data-focus-scope] > div'
const composerColumn = `${dockColumn}:has(${composerForm})`
const composerSurface = `[data-slot="composer-morph"]:has(${composerForm}):not(:has([data-component="dock-prompt"]))`
const composerParts = `${composerColumn} :is(${composerSurface}, ${pluginPills})`
const chatPanel = '[data-slot="session-chat-panel"]'
const proximityProperty = "--arthur-composer-proximity"
const scrollingAttribute = "data-arthur-transcript-scrolling"
const hoverBlockedAttribute = "data-arthur-composer-hover-blocked"
const focusBlockedAttribute = "data-arthur-composer-focus-blocked"
const scrollingState = `[${scrollingAttribute}]`
const dockFocused = `:not([${focusBlockedAttribute}]):has(${dockColumn}:focus-within)`
const chatWithComposer = `${chatPanel}:has(${dockColumn} ${composerForm}):not(:has(${dockColumn} [data-component="dock-prompt"]))`
const scrollingChat = `${chatWithComposer}${scrollingState}`
const focusedChat = `${chatWithComposer}:not(${scrollingState})${dockFocused}`
const hoverChat = `${chatWithComposer}:not(${scrollingState}, [${hoverBlockedAttribute}], ${dockFocused}):has(${dockColumn}:hover)`
// The native jump control is a centered sibling immediately before the timeline or its header.
const jumpControl = 'div.absolute.left-1\\/2:has(> button[aria-label])'
const revealDistance = 224
const bottomTolerance = 4 // Scroll metrics can round at non-default zoom.

export const composerFade = `
@property --arthur-composer-opacity {
  syntax: "<number>";
  inherits: true;
  initial-value: 1;
}

@media (hover: hover) and (pointer: fine) {
  /* Native gap is 32px; the pill lane needs 32px + 10px, plus an 8px gap. */
  ${chatPanel}:has(${dockColumn} ${composerForm})
    ${jumpControl}:has(+ ${timelineScroll}, + div.absolute.top-0 + ${timelineScroll}) {
    margin-bottom: 18px;
  }

  ${chatWithComposer} {
    --arthur-composer-opacity: var(${proximityProperty}, 1);
  }

  @media (prefers-reduced-motion: no-preference) {
    ${chatWithComposer} {
      /* Ease visibility changes when the transcript is idle. */
      transition: --arthur-composer-opacity 120ms cubic-bezier(.22, .75, .32, 1);
    }

    ${chatWithComposer} ${composerParts} {
      translate: 0 calc(6px * (1 - var(--arthur-composer-opacity)));
    }
  }

  ${hoverChat} {
    --arthur-composer-opacity: 1;
    transition: --arthur-composer-opacity 150ms cubic-bezier(.2, .65, .35, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    ${hoverChat} {
      transition-duration: 100ms;
    }
  }

  ${focusedChat} {
    --arthur-composer-opacity: 1;
    transition: none;
  }

  /* Follow the bottom-distance curve directly while scrolling. */
  ${scrollingChat} {
    transition: none;
  }

  /* Keep keyboard focus and the draft in place while the composer is invisible. */
  ${chatWithComposer} ${composerParts} {
    opacity: var(--arthur-composer-opacity);
  }

  ${scrollingChat} ${composerParts},
  ${scrollingChat} ${composerParts} * {
    pointer-events: none !important;
  }

  ${chatWithComposer} ${timelineViewport} {
    --session-timeline-fade-start: calc(var(--session-timeline-inset, 0px) * var(--arthur-composer-opacity)) !important;
  }
}
`

export function trackTranscriptScrolling() {
  const viewports = new Map()
  const timers = new Map()

  const updateProximity = (viewport, panel) => {
    const remaining = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop
    const progress = Math.min(1, Math.max(0, (revealDistance - remaining) / (revealDistance - bottomTolerance)))
    // Soft entry, quick reveal, then a gentle approach to full opacity.
    const opacity = progress ** 2 * (6 - 8 * progress + 3 * progress ** 2)
    const value = opacity.toFixed(4)
    if (panel.style.getPropertyValue(proximityProperty) !== value) panel.style.setProperty(proximityProperty, value)
  }

  const resizeObserver = new ResizeObserver((entries) => {
    const changed = new Set(entries.map(({ target }) => target.closest(timelineViewport)))
    for (const viewport of changed) {
      const panel = viewports.get(viewport)
      if (panel && viewport.isConnected) updateProximity(viewport, panel)
    }
  })

  const removeViewport = (viewport, panel) => {
    resizeObserver.unobserve(viewport)
    for (const child of viewport.children) resizeObserver.unobserve(child)
    viewports.delete(viewport)
    clearTimeout(timers.get(panel))
    timers.delete(panel)
    panel.style.removeProperty(proximityProperty)
    panel.removeAttribute(scrollingAttribute)
    panel.removeAttribute(hoverBlockedAttribute)
    panel.removeAttribute(focusBlockedAttribute)
  }

  const observeViewport = (viewport) => {
    if (viewports.has(viewport)) return
    const panel = viewport.closest(chatPanel)
    if (!panel) return
    viewports.set(viewport, panel)
    resizeObserver.observe(viewport)
    for (const child of viewport.children) resizeObserver.observe(child)
    updateProximity(viewport, panel)
  }

  // Virtual content and inset can resize without a scroll event. Track their boxes,
  // not the changing rows inside them.
  const mutationObserver = new MutationObserver((records) => {
    for (const [viewport, panel] of viewports) {
      if (!viewport.isConnected || viewport.closest(chatPanel) !== panel) removeViewport(viewport, panel)
    }
    for (const { target, addedNodes, removedNodes } of records) {
      if (viewports.has(target)) {
        for (const node of removedNodes) if (node instanceof Element) resizeObserver.unobserve(node)
        for (const node of addedNodes) if (node instanceof Element && node.parentElement === target) resizeObserver.observe(node)
        updateProximity(target, viewports.get(target))
        continue
      }
      if (target instanceof Element && target.closest(timelineViewport)) continue
      for (const node of addedNodes) {
        if (!(node instanceof Element) || !node.isConnected) continue
        if (node.matches(timelineViewport)) observeViewport(node)
        for (const viewport of node.querySelectorAll(timelineViewport)) observeViewport(viewport)
      }
    }
  })

  // Scroll events do not bubble. Capture only those from a session transcript viewport.
  const onScroll = (event) => {
    const viewport = event.target
    if (!(viewport instanceof Element) || !viewport.matches(timelineViewport)) return
    observeViewport(viewport)
    const panel = viewports.get(viewport)
    if (!panel) return

    if (!timers.has(panel)) {
      panel.setAttribute(scrollingAttribute, "")
      // Neither a parked pointer nor retained focus should reveal the composer after scrolling.
      panel.setAttribute(hoverBlockedAttribute, "")
    }
    if (panel.matches(dockFocused)) panel.setAttribute(focusBlockedAttribute, "")
    updateProximity(viewport, panel)
    clearTimeout(timers.get(panel))
    timers.set(panel, setTimeout(() => {
      timers.delete(panel)
      panel.removeAttribute(scrollingAttribute)
    }, 150))
  }

  const onPointerMove = (event) => {
    if (!(event.target instanceof Element) || event.pointerType === "touch") return
    const panel = event.target.closest(`${chatPanel}[${hoverBlockedAttribute}]:not(${scrollingState})`)
    panel?.removeAttribute(hoverBlockedAttribute)
  }

  const onFocusIn = (event) => {
    if (!(event.target instanceof Element)) return
    const dock = event.target.closest(composerColumn)
    dock?.closest(chatPanel)?.removeAttribute(focusBlockedAttribute)
  }

  mutationObserver.observe(document.documentElement, { childList: true, subtree: true })
  for (const viewport of document.querySelectorAll(timelineViewport)) observeViewport(viewport)
  document.addEventListener("scroll", onScroll, { capture: true, passive: true })
  document.addEventListener("pointermove", onPointerMove, { capture: true, passive: true })
  document.addEventListener("focusin", onFocusIn, true)
  return () => {
    document.removeEventListener("scroll", onScroll, true)
    document.removeEventListener("pointermove", onPointerMove, true)
    document.removeEventListener("focusin", onFocusIn, true)
    mutationObserver.disconnect()
    for (const [viewport, panel] of viewports) removeViewport(viewport, panel)
    resizeObserver.disconnect()
  }
}
