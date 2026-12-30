import {
  Check,
  Crosshair,
  EyeOff,
  MapPin,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import { useStudio } from '../context/studioStore'
import type { CanonEntity, ContinuityFinding, EntityType } from '../types/studio'
import { findChapterForScene } from '../utils/chapters'

export type RightTab = 'canon' | 'guardian'

interface RightDrawerProps {
  rightTab: RightTab
  setRightTab: (tab: RightTab) => void
}

const GROUP_META: { type: EntityType; label: string; icon: typeof User; color: string }[] = [
  { type: 'character', label: 'Characters', icon: User, color: 'text-[var(--accent)]' },
  {
    type: 'location',
    label: 'Locations',
    icon: MapPin,
    color: 'text-emerald-600 dark:text-emerald-400',
  },
  { type: 'rule', label: 'World Rules', icon: Scale, color: 'text-[var(--warn)]' },
]

const RESOLUTION_BADGE: Record<Exclude<ContinuityFinding['status'], 'open'>, string> = {
  accepted: 'Accepted · Applied to draft',
  intentional: 'Marked Intentional · Twist / Unreliable Narrator',
  dismissed: 'Dismissed',
}

export function RightDrawer({ rightTab, setRightTab }: RightDrawerProps) {
  const { state, dispatch } = useStudio()

  const activeChapter = findChapterForScene(state.universe, state.activeSceneId)
  const activeScene = activeChapter?.scenes.find((sc) => sc.id === state.activeSceneId)

  const sceneEntities: CanonEntity[] = activeScene
    ? state.universe.entities.filter((e) => activeScene.linkedEntityIds.includes(e.id))
    : []

  const sceneFindings = state.universe.findings.filter(
    (f) => f.sceneId === state.activeSceneId,
  )
  const openFindings = sceneFindings.filter((f) => f.status === 'open')
  const resolvedFindings = sceneFindings.filter((f) => f.status !== 'open')

  return (
    <aside className="flex w-96 shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-chrome)]">
      {/* Drawer Tabs */}
      <div className="flex border-b border-[var(--border-subtle)] px-2 pt-2">
        <button
          type="button"
          onClick={() => setRightTab('canon')}
          className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
            rightTab === 'canon'
              ? 'border-[var(--accent)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Scene Canon ({sceneEntities.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setRightTab('guardian')}
          className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
            rightTab === 'guardian'
              ? 'border-[var(--warn)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Guardian ({openFindings.length})</span>
        </button>
      </div>

      {/* Drawer Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {rightTab === 'canon' ? (
          sceneEntities.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
              No canon entities linked to this scene yet. Highlight any phrase in the editor to
              capture one.
            </div>
          ) : (
            GROUP_META.map((group) => {
              const items = sceneEntities.filter((e) => e.type === group.type)
              if (items.length === 0) return null
              const Icon = group.icon

              return (
                <section key={group.type} className="space-y-2">
                  <div className="flex items-center gap-1.5 px-1">
                    <Icon className={`h-3.5 w-3.5 ${group.color}`} />
                    <h3 className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                      {group.label}
                    </h3>
                  </div>

                  <div className="space-y-2">
                    {items.map((entity) => {
                      const isSelected = state.selectedEntityId === entity.id
                      return (
                        <div
                          key={entity.id}
                          onClick={() =>
                            dispatch({
                              type: 'SELECT_ENTITY',
                              entityId: isSelected ? null : entity.id,
                            })
                          }
                          className={`cursor-pointer rounded-xl border bg-[var(--bg-elevated)] p-3 transition-all ${
                            isSelected
                              ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                              : 'border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {entity.name}
                            </span>
                            {entity.statusBadge && (
                              <span className="shrink-0 rounded bg-[var(--bg-chrome)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                                {entity.statusBadge}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {entity.summary}
                          </p>
                          {entity.establishedIn && (
                            <p className="mt-2 text-[10px] text-[var(--text-muted)]">
                              Established in {entity.establishedIn}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })
          )
        ) : (
          <div className="space-y-3">
            {openFindings.length === 0 && resolvedFindings.length === 0 && (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center">
                <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  No continuity issues in this scene
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  All character states, timelines, and world rules align with established canon.
                </p>
              </div>
            )}

            {/* Open Warnings */}
            {openFindings.map((finding) => (
              <div
                key={finding.id}
                className="rounded-xl border border-[var(--warn)]/30 bg-[var(--bg-elevated)] p-3.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--warn)]">
                    <ShieldAlert className="h-3 w-3" />
                    {finding.category}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({ type: 'LOCATE_SNIPPET', snippet: finding.targetSnippet })
                    }
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    title="Locate passage in editor"
                  >
                    <Crosshair className="h-3 w-3" />
                    <span>Locate</span>
                  </button>
                </div>

                <h4 className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                  {finding.title}
                </h4>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {finding.description}
                </p>

                {/* Citations */}
                <div className="mt-2 flex flex-wrap gap-1">
                  {finding.citations.map((cite) => (
                    <span
                      key={cite}
                      className="rounded bg-[var(--bg-chrome)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
                    >
                      {cite}
                    </span>
                  ))}
                </div>

                {/* Side-by-Side Diff Preview */}
                <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-chrome)] p-2">
                  <div className="rounded bg-rose-500/10 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-rose-700 uppercase dark:text-rose-400">
                      Current
                    </span>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--text-primary)]">
                      {finding.targetSnippet}
                    </p>
                  </div>
                  <div className="rounded bg-emerald-500/10 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                      Proposed Fix
                    </span>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--text-primary)]">
                      {finding.proposedReplacement}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'RESOLVE_FINDING',
                        findingId: finding.id,
                        resolution: 'accepted',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1 text-[11px] font-medium text-white transition-opacity hover:opacity-90"
                  >
                    <Check className="h-3 w-3" />
                    <span>Accept Fix</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'RESOLVE_FINDING',
                        findingId: finding.id,
                        resolution: 'intentional',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                    <span>Mark Intentional</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'RESOLVE_FINDING',
                        findingId: finding.id,
                        resolution: 'dismissed',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <EyeOff className="h-3 w-3" />
                    <span>Dismiss</span>
                  </button>
                </div>
              </div>
            ))}

            {/* Resolved Findings */}
            {resolvedFindings.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="px-1 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Resolved ({resolvedFindings.length})
                </p>
                {resolvedFindings.map((finding) => (
                  <div
                    key={finding.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5 opacity-80"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                        {finding.title}
                      </span>
                    </div>
                    <span className="mt-1 inline-block rounded bg-[var(--bg-chrome)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                      {RESOLUTION_BADGE[finding.status as Exclude<ContinuityFinding['status'], 'open'>]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
