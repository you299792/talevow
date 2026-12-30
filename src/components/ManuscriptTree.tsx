import { useState } from 'react'
import { ChevronDown, ChevronRight, ShieldAlert } from 'lucide-react'
import { useStudio } from '../context/studioStore'
import type { SceneStatus } from '../types/studio'
import { countWordsFromHtml } from '../utils/text'

const STATUS_BADGE: Record<SceneStatus, { label: string; className: string }> = {
  revised: {
    label: 'Revised',
    className: 'bg-[var(--bg-hover)] text-[var(--text-secondary)]',
  },
  draft: {
    label: 'Draft',
    className: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  },
  flagged: {
    label: 'Flagged',
    className: 'bg-[var(--warn-soft)] text-[var(--warn)]',
  },
}

export function ManuscriptTree() {
  const { state, dispatch } = useStudio()
  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({})

  const toggleChapter = (chapterId: string) => {
    setCollapsedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }))
  }

  const totalWords = state.universe.chapters.reduce(
    (sum, ch) =>
      sum + ch.scenes.reduce((sSum, sc) => sSum + countWordsFromHtml(sc.contentHtml), 0),
    0,
  )

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)]">
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Manuscript
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">
          {state.universe.chapters.length} chapters
        </span>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {state.universe.chapters.map((chapter) => {
          const isCollapsed = !!collapsedChapters[chapter.id]
          return (
            <div key={chapter.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleChapter(chapter.id)}
                className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                {isCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                )}
                <span className="truncate">
                  Ch. {chapter.number}: {chapter.title}
                </span>
              </button>

              {!isCollapsed && (
                <div className="space-y-0.5 pl-4">
                  {chapter.scenes.map((scene) => {
                    const isActive = scene.id === state.activeSceneId
                    const words = countWordsFromHtml(scene.contentHtml)
                    const openWarnings = state.universe.findings.filter(
                      (f) => f.sceneId === scene.id && f.status === 'open',
                    ).length
                    const badge = STATUS_BADGE[scene.status]

                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => dispatch({ type: 'SELECT_SCENE', sceneId: scene.id })}
                        className={`group flex w-full flex-col gap-1 rounded-md px-2.5 py-2 text-left transition-colors ${
                          isActive
                            ? 'bg-[var(--bg-elevated)] shadow-xs ring-1 ring-[var(--border-subtle)]'
                            : 'hover:bg-[var(--bg-hover)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`truncate text-xs font-medium ${
                              isActive
                                ? 'text-[var(--text-primary)]'
                                : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {scene.title}
                          </span>
                          {openWarnings > 0 && (
                            <span
                              className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium text-[var(--warn)]"
                              title={`${openWarnings} open continuity warning(s)`}
                            >
                              <ShieldAlert className="h-3 w-3" />
                              {openWarnings}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {words} words
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="border-t border-[var(--border-subtle)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
        Total draft: {totalWords.toLocaleString()} words
      </div>
    </aside>
  )
}
