import { useEffect, useState } from 'react'
import {
  BookOpen,
  FileText,
  Maximize2,
  Minimize2,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react'

type RightTab = 'canon' | 'guardian'
type NavModule = 'story' | 'graph' | 'codex'

export function App() {
  const [dark, setDark] = useState(false)
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const [activeModule, setActiveModule] = useState<NavModule>('story')
  const [rightTab, setRightTab] = useState<RightTab>('guardian')

  const isFocusMode = !leftOpen && !rightOpen

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  const toggleFocusMode = () => {
    if (isFocusMode) {
      setLeftOpen(true)
      setRightOpen(true)
    } else {
      setLeftOpen(false)
      setRightOpen(false)
    }
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Editorial Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            className="rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title={leftOpen ? 'Collapse left sidebar' : 'Expand left sidebar'}
          >
            {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>

          <div className="flex items-center gap-2 pl-1">
            <span className="text-sm font-semibold tracking-tight">Talevow</span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Story Studio
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleFocusMode}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title="Toggle Focus Mode"
          >
            {isFocusMode ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit Focus</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Focus</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDark((v) => !v)}
            className="rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            className="rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title={rightOpen ? 'Collapse contextual drawer' : 'Expand contextual drawer'}
          >
            {rightOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1">
        {/* Left Sidebar */}
        {leftOpen && (
          <aside className="flex w-68 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)]">
            {/* Minimal Module Rail */}
            <nav className="flex w-12 shrink-0 flex-col items-center gap-2 border-r border-[var(--border-subtle)] py-3">
              <button
                type="button"
                onClick={() => setActiveModule('story')}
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
                onClick={() => setActiveModule('graph')}
                className={`rounded-lg p-2 transition-colors ${
                  activeModule === 'graph'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
                title="Relationship Graph (Next Phase)"
              >
                <Network className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('codex')}
                className={`rounded-lg p-2 transition-colors ${
                  activeModule === 'codex'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
                title="Character & Lore Codex (Next Phase)"
              >
                <BookOpen className="h-4 w-4" />
              </button>
            </nav>

            {/* Chapter & Scene Tree Placeholder (Step 2 & 3) */}
            <div className="flex flex-1 flex-col overflow-y-auto p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Manuscript
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">Step 2/3</span>
              </div>
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                Chapter &amp; scene tree will load here from the pre-seeded universe.
              </div>
            </div>
          </aside>
        )}

        {/* Center Canvas */}
        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--bg-canvas)]">
          <div className="mx-auto flex w-full max-w-[68ch] flex-1 flex-col px-8 py-12">
            <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
              <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
                Editorial Canvas
              </p>
              <h1 className="font-prose mt-1 text-3xl font-medium tracking-tight text-[var(--text-primary)]">
                Story Studio Shell Ready
              </h1>
            </div>

            <div className="font-prose space-y-4 text-lg leading-relaxed text-[var(--text-secondary)]">
              <p>
                This distraction-free prose column is configured for Step 1. In Step 4, the
                Tiptap editor, subtle canon mention underlines, entity preview popovers, and
                highlight-to-capture will live right here.
              </p>
            </div>
          </div>
        </main>

        {/* Right Contextual Drawer */}
        {rightOpen && (
          <aside className="flex w-90 shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-chrome)]">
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
                <span>Scene Canon</span>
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
                <span>Continuity Guardian</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                {rightTab === 'canon'
                  ? 'Linked characters, locations, and world rules for the active scene will appear here (Step 5).'
                  : 'Continuity Guardian warning cards with side-by-side diffs and Accept / Dismiss / Mark Intentional actions will appear here (Step 5).'}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

export default App
