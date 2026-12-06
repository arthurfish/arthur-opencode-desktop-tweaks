# Arthur’s OpenCode Desktop Tweaks

A GUI plugin for OpenCode Desktop V2 with bilingual typography, a dimming chat composer, a collapsible session header, and VS Code integration.

- **Typography:** Uses Consolas for Latin text and LXGW WenKai Mono (霞鹜文楷等宽) for Chinese text and full-width punctuation when the fonts are installed. Sets the base text size to 16px without changing app zoom. Components with their own sizes keep them.
- **Composer dimming:** The composer and its plugin buttons fade in as you scroll toward the bottom of the transcript. Outside that fade range, scrolling hides them immediately; stopping there keeps them hidden until you hover again or refocus the composer. This applies to existing sessions on devices with a mouse or similar pointer.
- **Collapsible session header:** The project and conversation header above the transcript starts collapsed. Use the chevron in the window title bar to show or hide it. Searching within a conversation temporarily reveals the header.
- **Open chat file links in VS Code:** Clicking a link to an identifiable local workspace file opens it in VS Code when installed. Links with line selections, ambiguous paths, and remote files use OpenCode's normal handling.

## Install from a local copy

Add the plugin directory to the existing `plugins` array in `~/.config/opencode/opencode.json`. On Windows, use a file URL such as:

```json
"file:///C:/path/to/arthur-opencode-desktop-tweaks"
```

Replace the example path with the location of your copy. The plugin uses the GUI SDK provided by OpenCode Desktop and needs no build step. No font files are included; install the fonts locally if you want the intended pairing.

To disable the tweaks, turn off `arthur-opencode-desktop-tweaks` under **Settings → Extensions → Plugins**. The composer and session header tweaks rely on OpenCode Desktop’s markup and may need an update after a Desktop release.

## Development

- `src/composer.js`: composer fade, scroll handling, and transcript mask.
- `src/typography.js`: font choices and base text size.
- `src/session-header.js`: collapsible header and its titlebar toggle.
- `src/vscode-links.js`: workspace file links and VS Code integration.
- `src/gui.js`: plugin entry that assembles the features.

Run `npm ci` once, then `npm run build` after editing the source. Use `npm run build -- --watch` to rebuild on save. The generated `gui-experimental.cjs` is checked in so installing from a local copy still needs no build step.
