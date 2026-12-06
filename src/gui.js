import { Plugin, Style } from "@opencode/plugin/gui"
import { composerFade, trackTranscriptScrolling } from "./composer.js"
import { i18n, registerSessionHeader, sessionHeader, titlebarStyle } from "./session-header.js"
import { typography } from "./typography.js"
import { registerVSCodeLinks } from "./vscode-links.js"

export default Plugin.define({
  i18n,
  setup(ctx) {
    ctx.add(Style, typography + composerFade + sessionHeader + titlebarStyle)
    const stopTrackingScroll = trackTranscriptScrolling()
    registerVSCodeLinks(ctx)
    const resetSessionHeader = registerSessionHeader(ctx)

    return () => {
      stopTrackingScroll()
      resetSessionHeader()
    }
  },
})
