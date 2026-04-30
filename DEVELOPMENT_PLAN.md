# Development Plan

This plan translates `plug-plan.md` into an executable roadmap and file-level scope for the initial build.

## Phase 1 - Project Scaffolding (now)
- Initialize Node + TypeScript project for a VS Code extension.
- Add React + Vite for the Webview UI build.
- Create baseline folder layout:
  - `src/extension` for extension host code.
  - `src/webview` for React UI code.
  - `resources` for icons.
- Add build scripts:
  - `npm run compile` for extension TS.
  - `npm run build:webview` for webview assets.
  - `npm run package` to build both.

## Phase 2 - Webview Shell (now)
- Implement `WebviewViewProvider` and HTML loader with CSP.
- Create React shell: TopBar + Drawer layout.
- Add sections: Quick Actions, Prompt Library, Plan Dashboard, Translator, Services.
- Provide CSS tokens mapped to VS Code theme variables.

## Phase 3 - Message Plumbing (next)
- Add `postMessage` / `onDidReceiveMessage` handlers.
- Define message types for actions and state updates.
- Wire sample actions (insert/copy placeholders) to extension log.

## Phase 4 - Data Stores (next)
- Add JSON store utilities for prompts, plans, profiles.
- Add SecretStorage wrapper for API keys.
- Connect UI sections to real data and commands.

## Phase 5 - Feature Build-out (next)
- Prompt CRUD, search, favorites, recent.
- Plan templates and generation.
- Translator (offline + API profiles).
- Services & MCP management.
- Polish rules (offline) and optional online provider.

## Phase 6 - UX Polish (later)
- Empty/loading/error states and toast feedback.
- Keyboard and accessibility passes.
- Preference panel and view modes.
- Drag-and-drop list behavior.
