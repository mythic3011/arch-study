# EIE3343 Study Tool — Repository Instructions

## Build and test commands

- `pnpm run build` — production build (must pass with no warnings)
- `pnpm run check` — TypeScript/Svelte diagnostics (must pass with no errors or warnings)
- `pnpm run dev` — local development server
- `pnpm run preview` — preview production build

## Architecture

This repository uses a DDD-style frontend architecture:

- `src/domain/` contains pure domain services and value objects. These modules have no Svelte, DOM, or framework imports.
- `src/lib/ui/` contains presentational Svelte components. They receive props and dispatch callbacks; they do not import domain logic.
- `src/components/<context>/` contains context-facing feature components. They bind a domain service to the UI.
- `src/lib/registries/` contains the definitions and catalog mappings used by components and tests.
- `src/lib/contracts/` defines shared presentation contracts.
- `src/App.svelte` is only the composition root; pane logic and content live in their bounded contexts.

Domain modules must be deterministic when given injected random sources. Use TypeScript `unknown` plus type guards rather than `any`. Do not add new hardcoded pane-specific data in components; move it into the semantic owner under `src/lib/registries` or `src/domain`.

## Ground rules

- Preserve the existing study-tool behavior unless a task explicitly asks otherwise.
- Keep generated content, instructional content, and domain constants in libraries/registries rather than component markup.
- Prefer dependency injection and explicit contracts over ad-hoc object access.
- Run `rtk npm run build` after changes that affect source files.
