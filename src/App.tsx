import { useEffect, useState } from 'react'
import {
  Maximize2,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Sun,
} from 'lucide-react'
import { ModuleRail } from './components/ModuleRail'
import { type RightTab } from './components/RightDrawer'
import { TalevowLogo } from './components/TalevowLogo'
import { StudioProvider } from './context/StudioContext'
import { useStudio } from './context/studioStore'
import { CharacterCodexScreen } from './screens/CharacterCodexScreen'
import { RelationshipGraphScreen } from './screens/RelationshipGraphScreen'
import { StoryStudioScreen } from './screens/StoryStudioScreen'

function StudioWorkspace() {
  const { state, dispatch } = useStudio()
  const [dark, setDark] = useState(false)
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const [rightTab, setRightTab] = useState<RightTab>('guardian')

  const isFocusMode = !leftOpen && !rightOpen

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        if (!leftOpen && !rightOpen) {
          setLeftOpen(true)
          setRightOpen(true)
        } else {
          setLeftOpen(false)
          setRightOpen(false)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [leftOpen, rightOpen])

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
          {state.activeModule === 'story' && (
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              className="rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              title={leftOpen ? 'Collapse manuscript tree' : 'Expand manuscript tree'}
            >
              {leftOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
          )}

          <div className="flex items-center gap-2 pl-1">
            <TalevowLogo className="h-5 w-5 shrink-0 text-[var(--text-primary)]" />
            <span className="text-sm font-semibold tracking-tight">Talevow</span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {state.universe.title}
            </span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="text-xs text-[var(--text-secondary)]">
              {state.activeModule === 'story'
                ? 'Story Studio'
                : state.activeModule === 'graph'
                  ? 'Relationship Graph'
                  : 'Character Codex'}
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

          {state.activeModule === 'story' && (
            <button
              type="button"
              onClick={toggleFocusMode}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              title="Toggle Focus Mode (Ctrl+\)"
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
          )}

          <button
            type="button"
            onClick={() => setDark((v) => !v)}
            className="rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {state.activeModule === 'story' && (
            <button
              type="button"
              onClick={() => setRightOpen((v) => !v)}
              className="rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              title={rightOpen ? 'Collapse contextual drawer' : 'Expand contextual drawer'}
            >
              {rightOpen ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1">
        <ModuleRail />

        {state.activeModule === 'story' && (
          <StoryStudioScreen
            leftOpen={leftOpen}
            rightOpen={rightOpen}
            rightTab={rightTab}
            setRightTab={setRightTab}
            onOpenRightDrawer={() => setRightOpen(true)}
          />
        )}

        {state.activeModule === 'graph' && <RelationshipGraphScreen />}

        {state.activeModule === 'codex' && <CharacterCodexScreen />}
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
