import { LinkHandler } from "@opencode/plugin/gui"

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

export function registerVSCodeLinks(ctx) {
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
