import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Network,
  Plus,
  Search,
  ShieldAlert,
  User,
  X,
} from 'lucide-react'
import { useStudio } from '../context/studioStore'
import type { CanonEntity, CharacterStatus } from '../types/studio'
import { getAllChapters } from '../utils/chapters'
import { countWordsFromHtml } from '../utils/text'

const STATUS_STYLE: Record<CharacterStatus, { dot: string; label: string; pill: string }> = {
  alive: {
    dot: 'bg-emerald-500',
    label: 'Alive',
    pill: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  },
  deceased: {
    dot: 'bg-rose-500',
    label: 'Deceased',
    pill: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
  },
  missing: {
    dot: 'bg-amber-500',
    label: 'Missing',
    pill: 'bg-[var(--warn-soft)] text-[var(--warn)]',
  },
}

export function CharacterCodexScreen() {
  const { state, dispatch } = useStudio()
  const [query, setQuery] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newStatus, setNewStatus] = useState<CharacterStatus>('alive')
  const [newEstablishedIn, setNewEstablishedIn] = useState('')
  const [newTraits, setNewTraits] = useState('')
  const [newSummary, setNewSummary] = useState('')

  const characters = useMemo(
    () => state.universe.entities.filter((e) => e.type === 'character'),
    [state.universe.entities],
  )

  const filteredCharacters = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return characters
    return characters.filter(
      (c) => c.name.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q),
    )
  }, [characters, query])

  const activeCharacter =
    characters.find((c) => c.id === state.codexEntityId) ?? characters[0] ?? null

  const relationships = useMemo(() => {
    if (!activeCharacter) return []
    return state.universe.relationships.filter(
      (r) => r.sourceId === activeCharacter.id || r.targetId === activeCharacter.id,
    )
  }, [state.universe.relationships, activeCharacter])

  const appearances = useMemo(() => {
    if (!activeCharacter) return []
    return getAllChapters(state.universe).flatMap((ch) =>
      ch.scenes
        .filter((sc) => sc.linkedEntityIds.includes(activeCharacter.id))
        .map((sc) => ({ chapter: ch, scene: sc })),
    )
  }, [state.universe, activeCharacter])

  const openCharacterFindings = useMemo(() => {
    if (!activeCharacter) return []
    return state.universe.findings.filter(
      (f) =>
        f.status === 'open' &&
        f.title.toLowerCase().includes(activeCharacter.name.toLowerCase()),
    )
  }, [state.universe.findings, activeCharacter])

  const handleCreateCharacter = (e: FormEvent) => {
    e.preventDefault()
    const trimmedName = newName.trim()
    if (!trimmedName) return

    const traits = newTraits
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    const entity: CanonEntity = {
      id: `ent-${Date.now()}`,
      name: trimmedName,
      type: 'character',
      characterStatus: newStatus,
      statusBadge: STATUS_STYLE[newStatus].label,
      establishedIn: newEstablishedIn.trim() || 'Draft',
      traits: traits.length > 0 ? traits : undefined,
      summary: newSummary.trim() || `${trimmedName} — added to the Character Codex.`,
    }

    dispatch({ type: 'CREATE_CHARACTER', entity })
    setNewName('')
    setNewStatus('alive')
    setNewEstablishedIn('')
    setNewTraits('')
    setNewSummary('')
    setIsCreating(false)
  }

  return (
    <div className="flex min-h-0 flex-1 bg-[var(--bg-canvas)]">
      {/* Left Character List */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)]">
        <div className="border-b border-[var(--border-subtle)] p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Character Codex
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">({characters.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2 py-1 text-[11px] font-medium text-white transition-opacity hover:opacity-90"
            >
              <Plus className="h-3 w-3" />
              <span>New</span>
            </button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter characters..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pr-2.5 pl-8 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {filteredCharacters.map((char) => {
            const isSelected = activeCharacter?.id === char.id
            const status = char.characterStatus ?? 'alive'
            const style = STATUS_STYLE[status]

            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  setIsCreating(false)
                  dispatch({ type: 'OPEN_IN_CODEX', entityId: char.id })
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  !isCreating && isSelected
                    ? 'bg-[var(--bg-elevated)] shadow-xs ring-1 ring-[var(--border-subtle)]'
                    : 'hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {char.name}
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-muted)]">
                    {char.establishedIn ?? 'Draft'}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${style.pill}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                  {style.label}
                </span>
              </button>
            )
          })}
        </div>
      </aside>

      {/* Right Detail Sheet / New Character Form */}
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        {isCreating ? (
          <form
            onSubmit={handleCreateCharacter}
            className="mx-auto w-full max-w-2xl space-y-5 px-8 py-10"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
                  Character Codex
                </p>
                <h1 className="font-prose mt-1 text-3xl font-medium tracking-tight text-[var(--text-primary)]">
                  New Character
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                title="Cancel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-char-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Character Name *
                </label>
                <input
                  id="new-char-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Lady Isolde"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-char-status"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Initial Status
                </label>
                <select
                  id="new-char-status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as CharacterStatus)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="alive">Alive</option>
                  <option value="deceased">Deceased</option>
                  <option value="missing">Missing</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-char-est"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Established In
                </label>
                <input
                  id="new-char-est"
                  type="text"
                  value={newEstablishedIn}
                  onChange={(e) => setNewEstablishedIn(e.target.value)}
                  placeholder="e.g., Chapter 13"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-char-traits"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Traits (comma-separated)
                </label>
                <input
                  id="new-char-traits"
                  type="text"
                  value={newTraits}
                  onChange={(e) => setNewTraits(e.target.value)}
                  placeholder="e.g., Ruthless, Diplomat, Oath-breaker"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-char-bio"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Biography &amp; Canon Notes
              </label>
              <textarea
                id="new-char-bio"
                rows={4}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Role, motivations, secrets, or established canon facts..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
              >
                Create Character
              </button>
            </div>
          </form>
        ) : !activeCharacter ? (
          <div className="flex flex-1 items-center justify-center text-sm text-[var(--text-muted)]">
            Select a character to inspect.
          </div>
        ) : (
          <div className="mx-auto w-full max-w-3xl space-y-8 px-8 py-10">
            {/* Profile Header + Live Status Dropdown */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <User className="h-3.5 w-3.5" />
                  <span>Character Profile</span>
                  <span>·</span>
                  <span>Est. {activeCharacter.establishedIn ?? 'Draft'}</span>
                </div>
                <h1 className="font-prose mt-1.5 text-3xl font-medium tracking-tight text-[var(--text-primary)]">
                  {activeCharacter.name}
                </h1>
              </div>

              <div className="flex flex-col items-end gap-1">
                <label
                  htmlFor="codex-status-select"
                  className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase"
                >
                  Canon Status
                </label>
                <select
                  id="codex-status-select"
                  value={activeCharacter.characterStatus ?? 'alive'}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CHARACTER_STATUS',
                      entityId: activeCharacter.id,
                      status: e.target.value as CharacterStatus,
                    })
                  }
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-xs outline-none focus:border-[var(--accent)]"
                >
                  <option value="alive">Alive</option>
                  <option value="deceased">Deceased</option>
                  <option value="missing">Missing</option>
                </select>
              </div>
            </div>

            {/* Reactive Continuity Warning Banner */}
            {openCharacterFindings.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warn)]/35 bg-[var(--warn-soft)] px-4 py-3">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
                  <div>
                    <p className="text-xs font-semibold text-[var(--warn)]">
                      {openCharacterFindings.length} Continuity Guardian warning
                      {openCharacterFindings.length > 1 ? 's' : ''} active for{' '}
                      {activeCharacter.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {openCharacterFindings[0].title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'OPEN_SCENE_IN_STORY',
                      sceneId: openCharacterFindings[0].sceneId,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--warn)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                >
                  <span>Review in Story Studio</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Bio & Traits */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Biography
              </h2>
              <p className="font-prose text-base leading-relaxed text-[var(--text-primary)]">
                {activeCharacter.summary}
              </p>
              {activeCharacter.traits && activeCharacter.traits.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeCharacter.traits.map((trait) => (
                    <span
                      key={trait}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                    >
                      {trait}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Relationships */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Relationships ({relationships.length})
                </h2>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_MODULE', module: 'graph' })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  <Network className="h-3.5 w-3.5" />
                  <span>Open Graph</span>
                </button>
              </div>

              {relationships.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No recorded relationships yet.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {relationships.map((rel) => {
                    const otherId =
                      rel.sourceId === activeCharacter.id ? rel.targetId : rel.sourceId
                    const other = state.universe.entities.find((e) => e.id === otherId)
                    const isChar = other?.type === 'character'

                    return (
                      <div
                        key={rel.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          {isChar && other ? (
                            <button
                              type="button"
                              onClick={() =>
                                dispatch({ type: 'OPEN_IN_CODEX', entityId: other.id })
                              }
                              className="text-xs font-semibold text-[var(--accent)] hover:underline"
                            >
                              {other.name}
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {other?.name ?? otherId}
                            </span>
                          )}
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              rel.visibility === 'secret'
                                ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                                : 'bg-[var(--bg-chrome)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {rel.visibility === 'secret' ? `Secret · ${rel.label}` : rel.label}
                          </span>
                        </div>
                        {rel.notes && (
                          <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                            {rel.notes}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Chapter Appearances */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Chapter Appearances ({appearances.length})
              </h2>
              {appearances.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Not yet linked to any manuscript scenes.
                </p>
              ) : (
                <div className="space-y-2">
                  {appearances.map(({ chapter, scene }) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() =>
                        dispatch({ type: 'OPEN_SCENE_IN_STORY', sceneId: scene.id })
                      }
                      className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--accent)]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            Ch. {chapter.number}: {scene.title}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                          {scene.summary}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 pl-3">
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {countWordsFromHtml(scene.contentHtml)} words
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
