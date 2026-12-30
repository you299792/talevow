import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import { ArrowUpRight, MapPin, Plus, Scale, User, X } from 'lucide-react'
import { useStudio } from '../context/studioStore'
import { CanonMention } from '../extensions/CanonMention'
import type { CanonEntity, EntityType } from '../types/studio'
import { countWordsFromHtml } from '../utils/text'
import { findChapterForScene } from '../utils/chapters'

interface PopoverState {
  entity: CanonEntity
  x: number
  y: number
}

interface StoryEditorCanvasProps {
  onInspectEntity: (entityId: string) => void
}

const TYPE_META: Record<EntityType, { label: string; icon: typeof User; badgeClass: string }> = {
  character: {
    label: 'Character',
    icon: User,
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  },
  location: {
    label: 'Location',
    icon: MapPin,
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  },
  rule: {
    label: 'World Rule',
    icon: Scale,
    badgeClass: 'bg-[var(--warn-soft)] text-[var(--warn)]',
  },
}

export function StoryEditorCanvas({ onInspectEntity }: StoryEditorCanvasProps) {
  const { state, dispatch } = useStudio()
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [captureMode, setCaptureMode] = useState<'new' | 'existing'>('new')
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<EntityType>('character')
  const [newSummary, setNewSummary] = useState('')
  const [existingEntityId, setExistingEntityId] = useState('')
  const [saveLabel, setSaveLabel] = useState('Saved')

  const activeChapter = findChapterForScene(state.universe, state.activeSceneId)
  const activeScene = activeChapter?.scenes.find((sc) => sc.id === state.activeSceneId)

  const activeSceneIdRef = useRef(state.activeSceneId)
  useEffect(() => {
    activeSceneIdRef.current = state.activeSceneId
  }, [state.activeSceneId])

  const editor = useEditor({
    extensions: [StarterKit, CanonMention],
    content: activeScene?.contentHtml ?? '',
    editorProps: {
      attributes: {
        class: 'prose-canvas',
      },
      handleClick: (_view, _pos, event) => {
        const target = event.target as HTMLElement | null
        const mentionEl = target?.closest('[data-canon-mention="true"]') as HTMLElement | null
        if (!mentionEl) {
          setPopover(null)
          return false
        }

        const entityId = mentionEl.getAttribute('data-entity-id')
        const entity = state.universe.entities.find((e) => e.id === entityId)
        if (!entity) return false

        const rect = mentionEl.getBoundingClientRect()
        setPopover({
          entity,
          x: Math.min(rect.left, window.innerWidth - 320),
          y: rect.bottom + 8,
        })
        return true
      },
    },
    onUpdate: ({ editor: ed }) => {
      setSaveLabel('Saving…')
      dispatch({
        type: 'UPDATE_SCENE_CONTENT',
        sceneId: activeSceneIdRef.current,
        contentHtml: ed.getHTML(),
      })
      window.setTimeout(() => setSaveLabel('Saved'), 250)
    },
  })

  // Sync editor when Continuity Guardian applies a diff externally
  useEffect(() => {
    if (!editor || !activeScene) return
    if (editor.getHTML() !== activeScene.contentHtml) {
      editor.commands.setContent(activeScene.contentHtml, { emitUpdate: false })
    }
  }, [editor, activeScene])

  // Locate & select a snippet when triggered from Continuity Guardian
  useEffect(() => {
    if (!editor || !state.highlightedSnippet) return
    const fullText = editor.getText()
    const target = state.highlightedSnippet.slice(0, 48)
    const idx = fullText.indexOf(target)
    if (idx === -1) return

    // Walk text nodes to find ProseMirror position
    let charCount = 0
    let fromPos: number | null = null
    let toPos: number | null = null

    editor.state.doc.descendants((node, pos) => {
      if (fromPos !== null) return false
      if (node.isText && node.text) {
        const start = charCount
        const end = charCount + node.text.length
        if (idx >= start && idx < end) {
          fromPos = pos + (idx - start)
          toPos = Math.min(pos + (idx - start) + target.length, pos + node.text.length)
          return false
        }
        charCount = end
      } else if (node.isBlock && pos > 0) {
        charCount += 1
      }
      return true
    })

    if (fromPos !== null && toPos !== null) {
      editor.chain().focus().setTextSelection({ from: fromPos, to: toPos }).scrollIntoView().run()
    }
  }, [editor, state.highlightedSnippet])

  const openQuickCapture = () => {
    if (!editor) return
    const { from, to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, ' ').trim()
    setNewName(text)
    setNewSummary('')
    setNewType('character')
    setExistingEntityId(state.universe.entities[0]?.id ?? '')
    setCaptureMode('new')
    setCaptureOpen(true)
  }

  const handleApplyCapture = () => {
    if (!editor || !activeScene) return

    if (captureMode === 'existing') {
      const entity = state.universe.entities.find((e) => e.id === existingEntityId)
      if (!entity) return
      editor
        .chain()
        .focus()
        .setMark('canonMention', { entityId: entity.id, entityType: entity.type })
        .run()
      dispatch({ type: 'LINK_ENTITY_TO_SCENE', sceneId: activeScene.id, entityId: entity.id })
    } else {
      const { from, to } = editor.state.selection
      const fallbackText = editor.state.doc.textBetween(from, to, ' ').trim()
      const trimmedName = newName.trim() || fallbackText
      if (!trimmedName) return
      const newEntity: CanonEntity = {
        id: `ent-${Date.now()}`,
        name: trimmedName,
        type: newType,
        summary:
          newSummary.trim() ||
          `Captured inline from ${activeChapter ? `Chapter ${activeChapter.number}` : 'manuscript'}.`,
        statusBadge: 'Captured Inline',
        establishedIn: activeChapter ? `Chapter ${activeChapter.number}` : 'Draft',
      }
      editor
        .chain()
        .focus()
        .setMark('canonMention', { entityId: newEntity.id, entityType: newEntity.type })
        .run()
      dispatch({ type: 'CREATE_AND_LINK_ENTITY', sceneId: activeScene.id, entity: newEntity })
    }

    setCaptureOpen(false)
  }

  if (!activeScene) {
    return (
      <main className="flex flex-1 items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Select a scene from the left sidebar to begin writing.
      </main>
    )
  }

  const wordCount = countWordsFromHtml(activeScene.contentHtml)

  return (
    <main className="relative flex min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--bg-canvas)]">
      <div className="mx-auto flex w-full max-w-[68ch] flex-1 flex-col px-8 py-10">
        {/* Scene Header */}
        <div className="mb-7 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-medium tracking-wide uppercase">
              Chapter {activeChapter?.number} · {activeChapter?.title}
            </span>
            <div className="flex items-center gap-3">
              <span>{wordCount} words</span>
              <span>·</span>
              <span>{saveLabel}</span>
            </div>
          </div>
          <h1 className="font-prose mt-1.5 text-3xl font-medium tracking-tight text-[var(--text-primary)]">
            {activeScene.title}
          </h1>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{activeScene.summary}</p>
        </div>

        {/* Highlight Banner when located from Continuity Guardian */}
        {state.highlightedSnippet && (
          <div className="mb-5 flex items-center justify-between rounded-lg border border-[var(--warn)]/30 bg-[var(--warn-soft)] px-3 py-2 text-xs text-[var(--warn)]">
            <span>Located flagged passage in editor.</span>
            <button
              type="button"
              onClick={() => dispatch({ type: 'LOCATE_SNIPPET', snippet: null })}
              className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Tiptap Prose Editor */}
        <div className="talevow-editor flex-1 pb-24">
          {editor && (
            <BubbleMenu
              editor={editor}
              shouldShow={({ editor: ed, from, to }) =>
                from !== to && !ed.isActive('canonMention')
              }
            >
              {!captureOpen ? (
                <button
                  type="button"
                  onClick={openQuickCapture}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-md transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Link to Canon</span>
                </button>
              ) : (
                <div className="w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Entity Quick-Capture
                    </span>
                    <button
                      type="button"
                      onClick={() => setCaptureOpen(false)}
                      className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mb-2.5 flex gap-1 rounded-md bg-[var(--bg-chrome)] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setCaptureMode('new')}
                      className={`flex-1 rounded py-1 font-medium ${
                        captureMode === 'new'
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      New Entity
                    </button>
                    <button
                      type="button"
                      onClick={() => setCaptureMode('existing')}
                      className={`flex-1 rounded py-1 font-medium ${
                        captureMode === 'existing'
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      Existing
                    </button>
                  </div>

                  {captureMode === 'new' ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Entity name"
                        className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                      <select
                        value={newType}
                        onChange={(e) => setNewType(e.target.value as EntityType)}
                        className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      >
                        <option value="character">Character</option>
                        <option value="location">Location</option>
                        <option value="rule">World Rule</option>
                      </select>
                      <textarea
                        rows={2}
                        value={newSummary}
                        onChange={(e) => setNewSummary(e.target.value)}
                        placeholder="1-line canon summary (optional)"
                        className="w-full resize-none rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  ) : (
                    <select
                      value={existingEntityId}
                      onChange={(e) => setExistingEntityId(e.target.value)}
                      className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    >
                      {state.universe.entities.map((ent) => (
                        <option key={ent.id} value={ent.id}>
                          {ent.name} ({ent.type})
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="mt-3 flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCaptureOpen(false)}
                      className="rounded-md px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyCapture}
                      className="rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                    >
                      Save &amp; Link
                    </button>
                  </div>
                </div>
              )}
            </BubbleMenu>
          )}

          <EditorContent editor={editor} />
        </div>

        <p className="mt-auto border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
          Tip: Click any underlined canon mention to preview it, or highlight any phrase to capture
          a new character, location, or rule inline.
        </p>
      </div>

      {/* Click-to-Preview Entity Popover */}
      {popover && (
        <div
          style={{ left: popover.x, top: popover.y }}
          className="fixed z-50 w-76 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                {(() => {
                  const meta = TYPE_META[popover.entity.type]
                  const Icon = meta.icon
                  return (
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                    >
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                  )
                })()}
                {popover.entity.statusBadge && (
                  <span className="rounded bg-[var(--bg-chrome)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                    {popover.entity.statusBadge}
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                {popover.entity.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPopover(null)}
              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {popover.entity.summary}
          </p>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
            <span className="text-[10px] text-[var(--text-muted)]">
              Est. {popover.entity.establishedIn ?? 'Draft'}
            </span>
            <button
              type="button"
              onClick={() => {
                onInspectEntity(popover.entity.id)
                setPopover(null)
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <span>Inspect in Canon</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
