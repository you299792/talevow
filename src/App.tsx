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
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react'
import { countWordsFromHtml, StudioProvider, useStudio } from './context/StudioContext'

type RightTab = 'canon' | 'guardian'
type NavModule = 'story' | 'graph' | 'codex'

function StudioWorkspace() {
  const { state, dispatch } = useStudio()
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

  const activeChapter = state.universe.chapters.find((ch) =>
    ch.scenes.some((sc) => sc.id === state.activeSceneId),
  )
  const activeScene = activeChapter?.scenes.find((sc) => sc.id === state.activeSceneId)
  const openFindingsCount = state.universe.findings.filter(
    (f) => f.sceneId === state.activeSceneId && f.status === 'open',
  ).length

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
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {state.universe.title}
            </span>
            <span className="hidden rounded bg-[var(--bg-hover)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] sm:inline-block">
              {state.universe.genre}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => dispatch({ type: 'RESET_DEMO' })}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title="Reset sample universe to original seeded state"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset Demo</span>
          </button>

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

            {/* Chapter & Scene Tree Placeholder (Step 3) */}
            <div className="flex flex-1 flex-col overflow-y-auto p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Manuscript
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {state.universe.chapters.length} ch
                </span>
              </div>
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                Seeded {state.universe.chapters.length} chapters &amp;{' '}
                {state.universe.entities.length} canon entities. Step 3 will render the interactive
                chapter/scene tree here.
              </div>
            </div>
          </aside>
        )}

        {/* Center Canvas */}
        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--bg-canvas)]">
          <div className="mx-auto flex w-full max-w-[68ch] flex-1 flex-col px-8 py-12">
            <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
                  Chapter {activeChapter?.number} · {activeChapter?.title}
                </p>
                {activeScene && (
                  <span className="text-xs text-[var(--text-muted)]">
                    {countWordsFromHtml(activeScene.contentHtml)} words
                  </span>
                )}
              </div>
              <h1 className="font-prose mt-1 text-3xl font-medium tracking-tight text-[var(--text-primary)]">
                {activeScene?.title ?? 'No scene selected'}
              </h1>
            </div>

            <div className="font-prose space-y-4 text-lg leading-relaxed text-[var(--text-secondary)]">
              <p>
                Pre-seeded scene data is loaded ({activeScene?.linkedEntityIds.length ?? 0} linked
                canon entities, {openFindingsCount} open continuity warnings). Step 4 will mount
                the interactive Tiptap editor here.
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
                <span>Scene Canon ({activeScene?.linkedEntityIds.length ?? 0})</span>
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
                <span>Guardian ({openFindingsCount})</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                {rightTab === 'canon'
                  ? `Ready to display ${activeScene?.linkedEntityIds.length ?? 0} linked canon cards for this scene in Step 5.`
                  : `Ready to display ${openFindingsCount} open Continuity Guardian finding(s) for this scene in Step 5.`}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

export function App() {
  return (
    <StudioProvider>
      <StudioWorkspace />
    </StudioProvider>
  )
}

export default App
