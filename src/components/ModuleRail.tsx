import { BookOpen, FileText, Network } from 'lucide-react'
import { useStudio } from '../context/studioStore'

export function ModuleRail() {
  const { state, dispatch } = useStudio()
  const activeModule = state.activeModule

  return (
    <nav className="flex w-12 shrink-0 flex-col items-center gap-2 border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)] py-3">
      <button
        type="button"
        onClick={() => dispatch({ type: 'SET_MODULE', module: 'story' })}
        className={`rounded-lg p-2 transition-colors ${
          activeModule === 'story'
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        }`}
        title="Story Studio"
      >
        <FileText className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => dispatch({ type: 'SET_MODULE', module: 'graph' })}
        className={`rounded-lg p-2 transition-colors ${
          activeModule === 'graph'
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        }`}
        title="Relationship Graph"
      >
        <Network className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => dispatch({ type: 'SET_MODULE', module: 'codex' })}
        className={`rounded-lg p-2 transition-colors ${
          activeModule === 'codex'
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        }`}
        title="Character & Lore Codex"
      >
        <BookOpen className="h-4 w-4" />
      </button>
    </nav>
  )
}
