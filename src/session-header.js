import { TitlebarItem } from "@opencode/plugin/gui"
import { createSignal } from "solid-js"
import { timelineScroll, timelineViewport } from "./timeline-selectors.js"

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

export const sessionHeader = `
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

export const i18n = {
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
export const titlebarStyle = `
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

export function registerSessionHeader(ctx) {
  const [expanded, setExpanded] = createSignal(false)
  const root = document.documentElement

  ctx.add(TitlebarItem, () => ctx.screen.current() ? {
    id: "session-header",
    label: ctx.t(expanded() ? "hideHeader" : "showHeader"),
    icon: expanded() ? "chevron-up" : "chevron-down",
    pressed: expanded(),
    run() {
      setExpanded(root.toggleAttribute(expandedHeader, !expanded()))
    },
  } : undefined)

  return () => root.removeAttribute(expandedHeader)
}
