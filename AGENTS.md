<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes: APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project notes

- Read `docs/martine-prototype.md` first (the brief), then `docs/MCP-CONTEXT.md` (what a study and a method are, and what Claude reads of them).
- Same stack and design as the R&R prototype, provided read-only in `reference/rr/` (git-ignored, never modify it). Components are copied from it and adapted, not reinvented. No new UI library.
- Feature-first architecture: each screen lives under `src/features/<feature>/`. `src/app/` route files stay thin and mount the matching view. Shared layout, state and lib live under `src/shared/`.
- All data is mocked (raw JSON in `/data`, read through `src/shared/lib/data.ts`). The methods (`data/methods/*.json`, `data/methods-index.json`) are generated from the method files export by `node scripts/import-methods.mjs <export.md>`, which also removes client, brand and people names: never commit the export itself, and check the output for names each time. Two formats: "tasks" (M&T file) and "steps" (SML file). All AI answers are scripted. State that changes is kept in localStorage (`src/shared/hooks/useMartine.tsx`). This is a clickable prototype, not a technical PoC.
- Studies, phases and tasks are known by stable identifiers (`TR-2611-01`, `TR-2611-01/2.2`, `trend_report@1.2`). Anything that tells Claude about a study goes through `src/shared/lib/martineContext.ts`.
- Interface in English, typographic apostrophes (’). Fictional clients only (Maison Arlette, Lumen Café).
- The whole prototype sits behind an access code: `MARTINE_ACCESS_CODE` (environment variable, never committed), checked in `src/proxy.ts`. With no code set, it stays open in `next dev` and closed everywhere else.
- Every change people will notice gets a line in `data/whats-new.json` (newest first): it feeds What's new in the sidebar.
- What the prototype shows is set in Admin (`src/shared/lib/features.ts`): the MVP (the methods: owners edit, create, delete; analysts request skills and suggest changes) by default, or the vision (studies, corpora and the Explorer, Ask Martine). A page of the vision checks `has` from `useMartine`.
- Martine shows in Claude as an MCP App: `/mcp` (server), `ui://martine/app.html` (the view framing the app), `/embed` (sign-in of the frame). See `docs/MCP-APP.md`.
- The MVP guides the analyst step by step: what each step needs (`src/features/methods/StepResources.tsx`) and the past studies (`data/past-studies.json`, the Drive repository). The conversation happens in Claude. The rules that find resources and similar studies live in `src/shared/lib/guide.ts` (Ask Martine uses them in the vision).
