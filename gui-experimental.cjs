// Generated from src/gui.js. Run npm run build to update.
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/gui.js
var gui_exports = {};
__export(gui_exports, {
  default: () => gui_default
});
module.exports = __toCommonJS(gui_exports);
var import_gui3 = require("@opencode/plugin/gui");

// src/timeline-selectors.js
var timelineScroll = '[data-slot="session-timeline-scroll"]';
var timelineViewport = `${timelineScroll} > .scroll-view__viewport`;

// src/composer.js
var composerForm = 'form[data-component="composer"]';
var pluginPills = '[data-component="session-plugin-pills"]';
var dockColumn = '[data-component="session-composer-dock"][data-focus-scope] > div';
var composerColumn = `${dockColumn}:has(${composerForm})`;
var composerSurface = `[data-slot="composer-morph"]:has(${composerForm}):not(:has([data-component="dock-prompt"]))`;
var composerParts = `${composerColumn} :is(${composerSurface}, ${pluginPills})`;
var chatPanel = '[data-slot="session-chat-panel"]';
var proximityProperty = "--arthur-composer-proximity";
var scrollingAttribute = "data-arthur-transcript-scrolling";
var hoverBlockedAttribute = "data-arthur-composer-hover-blocked";
var focusBlockedAttribute = "data-arthur-composer-focus-blocked";
var scrollingState = `[${scrollingAttribute}]`;
var dockFocused = `:not([${focusBlockedAttribute}]):has(${dockColumn}:focus-within)`;
var chatWithComposer = `${chatPanel}:has(${dockColumn} ${composerForm}):not(:has(${dockColumn} [data-component="dock-prompt"]))`;
var scrollingChat = `${chatWithComposer}${scrollingState}`;
var focusedChat = `${chatWithComposer}:not(${scrollingState})${dockFocused}`;
var hoverChat = `${chatWithComposer}:not(${scrollingState}, [${hoverBlockedAttribute}], ${dockFocused}):has(${dockColumn}:hover)`;
var jumpControl = "div.absolute.left-1\\/2:has(> button[aria-label])";
var revealDistance = 224;
var bottomTolerance = 4;
var composerFade = `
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
`;
function trackTranscriptScrolling() {
  const viewports = /* @__PURE__ */ new Map();
  const timers = /* @__PURE__ */ new Map();
  const updateProximity = (viewport, panel) => {
    const remaining = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
    const progress = Math.min(1, Math.max(0, (revealDistance - remaining) / (revealDistance - bottomTolerance)));
    const opacity = progress ** 2 * (6 - 8 * progress + 3 * progress ** 2);
    const value = opacity.toFixed(4);
    if (panel.style.getPropertyValue(proximityProperty) !== value) panel.style.setProperty(proximityProperty, value);
  };
  const resizeObserver = new ResizeObserver((entries) => {
    const changed = new Set(entries.map(({ target }) => target.closest(timelineViewport)));
    for (const viewport of changed) {
      const panel = viewports.get(viewport);
      if (panel && viewport.isConnected) updateProximity(viewport, panel);
    }
  });
  const removeViewport = (viewport, panel) => {
    resizeObserver.unobserve(viewport);
    for (const child of viewport.children) resizeObserver.unobserve(child);
    viewports.delete(viewport);
    clearTimeout(timers.get(panel));
    timers.delete(panel);
    panel.style.removeProperty(proximityProperty);
    panel.removeAttribute(scrollingAttribute);
    panel.removeAttribute(hoverBlockedAttribute);
    panel.removeAttribute(focusBlockedAttribute);
  };
  const observeViewport = (viewport) => {
    if (viewports.has(viewport)) return;
    const panel = viewport.closest(chatPanel);
    if (!panel) return;
    viewports.set(viewport, panel);
    resizeObserver.observe(viewport);
    for (const child of viewport.children) resizeObserver.observe(child);
    updateProximity(viewport, panel);
  };
  const mutationObserver = new MutationObserver((records) => {
    for (const [viewport, panel] of viewports) {
      if (!viewport.isConnected || viewport.closest(chatPanel) !== panel) removeViewport(viewport, panel);
    }
    for (const { target, addedNodes, removedNodes } of records) {
      if (viewports.has(target)) {
        for (const node of removedNodes) if (node instanceof Element) resizeObserver.unobserve(node);
        for (const node of addedNodes) if (node instanceof Element && node.parentElement === target) resizeObserver.observe(node);
        updateProximity(target, viewports.get(target));
        continue;
      }
      if (target instanceof Element && target.closest(timelineViewport)) continue;
      for (const node of addedNodes) {
        if (!(node instanceof Element) || !node.isConnected) continue;
        if (node.matches(timelineViewport)) observeViewport(node);
        for (const viewport of node.querySelectorAll(timelineViewport)) observeViewport(viewport);
      }
    }
  });
  const onScroll = (event) => {
    const viewport = event.target;
    if (!(viewport instanceof Element) || !viewport.matches(timelineViewport)) return;
    observeViewport(viewport);
    const panel = viewports.get(viewport);
    if (!panel) return;
    if (!timers.has(panel)) {
      panel.setAttribute(scrollingAttribute, "");
      panel.setAttribute(hoverBlockedAttribute, "");
    }
    if (panel.matches(dockFocused)) panel.setAttribute(focusBlockedAttribute, "");
    updateProximity(viewport, panel);
    clearTimeout(timers.get(panel));
    timers.set(panel, setTimeout(() => {
      timers.delete(panel);
      panel.removeAttribute(scrollingAttribute);
    }, 150));
  };
  const onPointerMove = (event) => {
    if (!(event.target instanceof Element) || event.pointerType === "touch") return;
    const panel = event.target.closest(`${chatPanel}[${hoverBlockedAttribute}]:not(${scrollingState})`);
    panel?.removeAttribute(hoverBlockedAttribute);
  };
  const onFocusIn = (event) => {
    if (!(event.target instanceof Element)) return;
    const dock = event.target.closest(composerColumn);
    dock?.closest(chatPanel)?.removeAttribute(focusBlockedAttribute);
  };
  mutationObserver.observe(document.documentElement, { childList: true, subtree: true });
  for (const viewport of document.querySelectorAll(timelineViewport)) observeViewport(viewport);
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  document.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
  document.addEventListener("focusin", onFocusIn, true);
  return () => {
    document.removeEventListener("scroll", onScroll, true);
    document.removeEventListener("pointermove", onPointerMove, true);
    document.removeEventListener("focusin", onFocusIn, true);
    mutationObserver.disconnect();
    for (const [viewport, panel] of viewports) removeViewport(viewport, panel);
    resizeObserver.disconnect();
  };
}

// src/session-header.js
var import_gui = require("@opencode/plugin/gui");
var import_solid_js = require("solid-js");
var expandedHeader = "data-arthur-session-header-expanded";
var headerInset = '[data-slot="session-header-inset"]';
var collapsedTimeline = [
  `:root:not([${expandedHeader}]) div`,
  ":has(> div > [data-session-title])",
  `:has(> ${timelineViewport} > ${headerInset})`,
  ':not(:has(> div > [data-session-title] [data-component="timeline-search-bar"]))'
].join("");
var sessionHeader = `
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
`;
var i18n = {
  en: { showHeader: "Show session header", hideHeader: "Hide session header" },
  zh: { showHeader: "\u5C55\u5F00\u4F1A\u8BDD\u6807\u9898\u680F", hideHeader: "\u6536\u8D77\u4F1A\u8BDD\u6807\u9898\u680F" },
  zht: { showHeader: "\u5C55\u958B\u5DE5\u4F5C\u968E\u6BB5\u6A19\u984C\u5217", hideHeader: "\u6536\u5408\u5DE5\u4F5C\u968E\u6BB5\u6A19\u984C\u5217" }
};
var headerToggleButton = `button:is(${Object.values(i18n).flatMap((labels) => Object.values(labels)).map((label) => `[aria-label=${JSON.stringify(label)}]`).join(", ")})`;
var headerToggle = `[data-slot="titlebar-update"]:has(> ${headerToggleButton})`;
var titlebarStyle = `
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
`;
function registerSessionHeader(ctx) {
  const [expanded, setExpanded] = (0, import_solid_js.createSignal)(false);
  const root = document.documentElement;
  ctx.add(import_gui.TitlebarItem, () => ctx.screen.current() ? {
    id: "session-header",
    label: ctx.t(expanded() ? "hideHeader" : "showHeader"),
    icon: expanded() ? "chevron-up" : "chevron-down",
    pressed: expanded(),
    run() {
      setExpanded(root.toggleAttribute(expandedHeader, !expanded()));
    }
  } : void 0);
  return () => root.removeAttribute(expandedHeader);
}

// src/typography.js
var typography = `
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
`;

// src/vscode-links.js
var import_gui2 = require("@opencode/plugin/gui");
function workspaceFile(files, href, windows) {
  const path = href.trim().replaceAll("\\", "/");
  if (!path || /[?#]/.test(path)) return;
  if (/^file:\/\//i.test(path) && !/^file:\/\/(?:localhost)?\/(?!\/)/i.test(path)) return;
  const local = path.replace(/^file:\/\/(?:localhost)?/i, "").replace(/^\/([a-z]:\/)/i, "$1");
  const withoutDrive = local.replace(/^[a-z]:\//i, "");
  if (withoutDrive.startsWith("//") || /[:\u0000-\u001f]/.test(withoutDrive)) return;
  const relative = files.resolve(local).replaceAll("\\", "/");
  if (!relative || files.absolute(relative) || relative.startsWith("~")) return;
  if (/[:?#\u0000-\u001f]/.test(relative)) return;
  if (relative.split("/").some((part) => !part || part === "." || part === "..")) return;
  if (windows && relative.split("/").some((part) => /[. ]$/.test(part) || /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part))) return;
  return relative;
}
function registerVSCodeLinks(ctx) {
  const desktop = ctx.desktop;
  if (!desktop) return;
  const windows = desktop.os === "windows";
  const app = desktop.os === "macos" ? "Visual Studio Code" : "code";
  const target = (link) => {
    if (!link.session || link.origin || link.exact || link.background || link.base !== void 0) return;
    const session = ctx.sessions.current();
    const files = ctx.screen.current()?.file;
    if (!session?.server.local || session.key !== link.session.key || !files) return;
    const root = files.root.replaceAll("\\", "/");
    const localRoot = windows ? /^[a-z]:\//i.test(root) : /^\/(?!\/)/.test(root);
    if (!localRoot) return;
    const relative = workspaceFile(files, link.href, windows);
    if (relative) return { files, root, relative };
  };
  const fallback = (link) => ctx.list(import_gui2.LinkHandler).reduce((best, candidate) => {
    if (candidate.open === handler.open || !candidate.match(link)) return best;
    return !best || (candidate.priority ?? 0) > (best.priority ?? 0) ? candidate : best;
  }, void 0);
  const handler = {
    // File Editor (opencode-file-editor) claims chat links at priority 1000.
    priority: 1001,
    match: (link) => Boolean(target(link)),
    exists: (link) => fallback(link)?.exists?.(link) ?? false,
    async open(link) {
      const file = target(link);
      const next = fallback(link);
      if (!file) return next?.open(link);
      const { files, root, relative } = file;
      const stillCurrent = () => {
        const current = target(link);
        return !ctx.signal.aborted && current?.files === files && current.root === root;
      };
      try {
        if (await desktop.installed(app)) {
          let path = await files.exists(relative) ? relative : void 0;
          if (!path && stillCurrent() && !/^(?:file:\/\/|[a-z]:[/\\]|[/\\])/i.test(link.href.trim())) {
            const results = await files.search(relative, { limit: 200, signal: ctx.signal });
            const matches = [...new Set(results)].filter((result) => result.endsWith(`/${relative}`));
            if (matches.length === 1 && results.length < 200) {
              const candidate = workspaceFile(files, matches[0], windows);
              if (candidate && stillCurrent() && await files.exists(candidate)) path = candidate;
            }
          }
          if (path && stillCurrent()) {
            await desktop.launch(`${root.replace(/\/+$/, "")}/${path}`, app);
            return;
          }
        }
      } catch {
      }
      if (stillCurrent()) next?.open(link);
    }
  };
  ctx.add(import_gui2.LinkHandler, handler);
}

// src/gui.js
var gui_default = import_gui3.Plugin.define({
  i18n,
  setup(ctx) {
    ctx.add(import_gui3.Style, typography + composerFade + sessionHeader + titlebarStyle);
    const stopTrackingScroll = trackTranscriptScrolling();
    registerVSCodeLinks(ctx);
    const resetSessionHeader = registerSessionHeader(ctx);
    return () => {
      stopTrackingScroll();
      resetSessionHeader();
    };
  }
});
