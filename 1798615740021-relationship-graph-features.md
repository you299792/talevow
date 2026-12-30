# Relationship Graph Expansion

## Context

- `TALEVOW.docx` §4.2 calls the Relationship Intelligence Graph a Core feature (typed relationships, filters, node inspection, natural-language queries); Character Life Tracker and Family Tree Generator are Growth.
- Current app is a Vite/React 19/TypeScript/Tailwind/React Flow 13 SPA. State lives in `src/context/StudioContext.tsx` and is persisted to `localStorage` key `talevow_studio_demo_v1`. The doc's Next.js/Supabase target is not implemented yet.
- `src/screens/RelationshipGraphScreen.tsx:137` already renders the canvas, public/secret filter, create/edit/delete, and a node inspector. `src/types/studio.ts:24` defines `CanonRelationship` with only `id`, `sourceId`, `targetId`, `label`, `visibility`, and `notes`.
- Missing: relationship `kind`, Life Tracker data/UI, natural-language query, family tree view.
- `src/extensions/CanonMention.ts` is editor highlighting and is not on this plan's critical path.

## Goals

1. Make relationships typed using the doc's relationship kinds, with kind-aware filtering and rendering.
2. Add deterministic natural-language graph queries over entity names, visibility, kinds, neighbors, and paths.
3. Add a character Life Tracker tied to existing scenes.
4. Add a Family Tree view derived from family relationships.

## Out of scope

- LLM/semantic query interpretation. The doc's "secretly working for the antagonist" example needs role metadata; `CanonEntity` has no role and the seed has no antagonist, so role/antagonist queries are deferred until canon defines roles.
- Relationship history/evolution timelines. This increment adds the current relationship kind, not per-stage versions.
- AI continuity/RAG, Next.js/Supabase migration, real-time collaboration, story branching, and new UI libraries.
- Invented family canon. The family tree starts empty until the author adds family links; this is verified with temporary test links and a demo reset.

## Data model

- Add `RelationshipKind`: `'family' | 'parent-child' | 'adoption' | 'marriage' | 'sibling' | 'friendship' | 'romance' | 'rivalry' | 'enmity' | 'mentorship' | 'professional' | 'political' | 'secret-affiliation' | 'betrayal' | 'other'`.
- Add required `kind: RelationshipKind` to `CanonRelationship`. Keep `label` as the display text and `notes` as the description. Add explicit kinds to all seven seed relationships.
- Add:
  ```ts
  export interface LifeEvent {
    id: string
    entityId: string
    sceneId: string
    title: string
    description: string
    eventKind: 'milestone' | 'decision' | 'shift' | 'achievement' | 'trauma' | 'emotional'
    createdAt: string
  }
  ```
- Add `lifeEvents: LifeEvent[]` to `Universe`.
- Migrate in `getInitialState` (`src/context/StudioContext.tsx:21`): missing `lifeEvents` becomes `[]`; missing relationship `kind` becomes `'other'`. `RESET_DEMO` returns the seeded universe. Old saved data must load without crashing.
- Seed four life events tied to existing scenes: Sera's Compact oath (`sc-1-1`), Vaelen's death (`sc-8-1`), Marek's survival (`sc-8-1`), and Sera entering the Ember Vault (`sc-10-1`). Use neutral wording for the vault event; the seed already flags a knowledge inconsistency there.

## Modules and files

- `src/types/studio.ts` — add the kind union, `LifeEvent`, and `lifeEvents`.
- `src/data/seedUniverse.ts` — add relationship kinds and four life events.
- `src/context/StudioContext.tsx` — add `CREATE_LIFE_EVENT`, `UPDATE_LIFE_EVENT`, `DELETE_LIFE_EVENT`; add normalization; persistence already serializes the whole universe.
- `src/utils/relationships.ts` — kind labels, family-kind set, `relationshipsForEntity`, `neighbors`, and undirected `shortestPath`.
- `src/utils/graphQuery.ts` — pure query parser/executor with no React dependency.
- `src/utils/familyTree.ts` — pure family graph builder and layered layout (generation from parent-child/adoption, cycle-safe, deterministic ordering).
- `src/utils/lifeEvents.ts` — sort/group helpers, or keep logic in the screen if it stays tiny; prefer a util for testing.
- `src/screens/RelationshipGraphScreen.tsx` — integrate UI. If the file grows beyond ~1,100 lines, extract `src/components/graph/QueryPanel.tsx`, `LifeTrackerPanel.tsx`, and `FamilyTreeView.tsx`.
- Tests: `src/utils/relationships.test.ts`, `graphQuery.test.ts`, and `familyTree.test.ts` using Vitest (dev-only dependency).

## Behavior

### Typed relationships

- Add Link form: source and target selects start empty with placeholders (do not default to the first two entities), plus a kind select, label (default humanized kind), visibility, and notes. Disable create until two distinct valid IDs and a non-empty label are present.
- Edit preserves `kind`; delete behavior is unchanged.
- Edge rendering: public accent solid, secret warn dashed, selected/neighbor emphasis thicker. Tooltip/label includes the kind; no new colors.
- Filters: keep the All/Public/Secret segmented control and add a kind select (All kinds plus each kind). Visibility and kind combine.

### Natural-language query

- Toolbar input; Enter runs. A result banner shows a plain-English answer and match counts; "Show on graph" dims non-matches using the existing node/edge dimming; Clear resets.
- Supported intents:
  - Path: "path between A and B" or "how is A connected to B" → undirected BFS shortest path; answer lists entities and edges; no path gives an explicit message.
  - Neighbors: "connections to/of A", "who is connected to A", "allies of A", "enemies of A" → one-hop nodes and edges, with direction shown. Allies map to friendship/political; enemies map to enmity/rivalry.
  - Filter: "secret relationships", "family relationships", "rivalries", "mentorships", "romance" → edges matching visibility/kind plus their endpoints.
  - Search: free text over entity names/summaries and relationship labels/notes/kinds.
- Resolution is case-insensitive and prefers longest/multiword name matches; unresolved tokens are reported. Deterministic and testable. Document the limitation: no synonym or role semantics.
- Valid demo examples: "Show all secret relationships", "Show all mentorship relationships", "Path between Marek and The Glass Choir", "Connections to Sera Thorne".

### Life Tracker

- In the character node inspector, add "Life Tracker (n)": events sorted by chapter number, scene order, then `createdAt`; rows link to the scene. Add/Edit/Delete controls.
- One form handles add/edit: scene select limited to that entity's appearances (scenes that already link the entity), title, event kind, and description. Reject a scene that does not link the entity. Reuse form state for edit.
- No automatic generation from prose; Life Event is separate from `ContinuityFinding`. A future continuity engine can consume events.

### Family Tree

- Toolbar toggle: Graph / Family Tree. Family view includes only family kinds (`parent-child`, `adoption`, `marriage`, `sibling`, `family`); parent-child/adoption are directed, the others undirected.
- Pure builder: nodes are entities with family edges; edges are those family edges. Layout computes generations from parent-child/adoption (roots at 0, children at max parent + 1), keeps orphans/cycles at 0 via visited fallback, and places nodes by stable generation index. Marriage/sibling edges connect nodes at their computed generations. Use `fitView`; do not persist family-view drag positions. Toggling back to Graph restores manual graph positions.
- Empty state explains that no family links exist and offers "Add family Link" with a family kind preset. Seed has no family links by design.

## Implementation order

1. Add types, seed kinds/events, and normalization; run build.
2. Add pure utils and Vitest tests; run tests and build.
3. Add store actions/reducer for life events; verify persistence and reset; run build.
4. Extend the graph form, edges, filters, and fix the Add Link default; run build.
5. Add the query panel and graph highlighting; run build; exercise query scenarios.
6. Add the Life Tracker panel; run build; exercise add/edit/delete and invalid-scene cases.
7. Add the family tree view, layout, and empty state; run build; exercise test links and toggling.
8. Final: build, lint, and regression-test Codex, Story Studio entity inspection, themes, and focus mode.

## Validation

- `npm run build` and `npm run lint`.
- Unit tests: missing `kind`/`lifeEvents` migration; path found and not found; secret/kind filters; neighbor direction; free-text search; family layering, cycle safety, and empty graph; life-event sorting and scene validation.
- Manual checklist:
  - Create/edit/delete every family kind; confirm secret styling and filter combinations; confirm Codex still shows relationships; confirm legacy localStorage loads.
  - Run path, neighbor, filter, search, clear, no-result, and unknown-intent queries.
  - Add/edit/delete a Life Event for a character in an existing scene; reload persists; invalid scene is blocked; non-character nodes show no tracker.
  - Add parent-child/marriage/sibling links; check generations and edge visibility; check the empty state; toggle back and confirm graph positions are preserved.
  - Regression: existing graph create/edit/delete, Codex, Story Studio entity inspection, dark/focus mode.

## Risks and notes

- Legacy localStorage: normalize missing fields rather than wiping user data.
- Path traversal is undirected while edges remain directed; neighbor results show direction. Document this.
- The localStorage demo is not a security/RLS boundary; "secret" is author visibility styling, not access control.
- The family layout is intentionally simple; perfect partner/sibling adjacency may need a later layout pass.
- Vitest is a dev-only dependency. If the project forbids new dependencies, use a temporary script and rely on build/lint/manual checks, but add tests for the pure query/layout logic.
