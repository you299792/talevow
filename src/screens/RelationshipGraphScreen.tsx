import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
  type OnNodesChange,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  MapPin,
  Plus,
  RotateCcw,
  Scale,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useStudio } from '../context/studioStore'
import type {
  CanonEntity,
  CanonRelationship,
  EntityType,
  RelationshipVisibility,
} from '../types/studio'

type VisibilityFilter = 'all' | 'public' | 'secret'
type PositionMap = Record<string, { x: number; y: number }>

const POSITIONS_STORAGE_KEY = 'talevow_graph_positions_v1'

interface CanonNodeData extends Record<string, unknown> {
  entity: CanonEntity
  dimmed: boolean
  selected: boolean
}

type CanonFlowNode = Node<CanonNodeData, 'canon'>

const DEFAULT_POSITIONS: PositionMap = {
  'ent-vaelen': { x: 320, y: 60 },
  'ent-sera': { x: 100, y: 240 },
  'ent-marek': { x: 540, y: 240 },
  'ent-glass-choir': { x: 320, y: 420 },
  'ent-highgate': { x: 660, y: 60 },
  'ent-ember-vault': { x: 40, y: 420 },
  'ent-ash-tithe': { x: 660, y: 420 },
}

const TYPE_ICON: Record<EntityType, typeof User> = {
  character: User,
  location: MapPin,
  rule: Scale,
}

function loadSavedPositions(): PositionMap {
  try {
    const raw = localStorage.getItem(POSITIONS_STORAGE_KEY)
    if (!raw) return DEFAULT_POSITIONS
    return { ...DEFAULT_POSITIONS, ...(JSON.parse(raw) as PositionMap) }
  } catch {
    return DEFAULT_POSITIONS
  }
}

function CanonNode({ data }: NodeProps<CanonFlowNode>) {
  const { entity, dimmed, selected } = data
  const Icon = TYPE_ICON[entity.type]
  const isDeceased = entity.characterStatus === 'deceased'

  return (
    <div
      className={`group w-48 cursor-grab rounded-xl border bg-[var(--bg-elevated)] px-3 py-2.5 shadow-sm transition-all active:cursor-grabbing ${
        selected
          ? 'border-[var(--accent)] ring-2 ring-[var(--accent-soft)]'
          : 'border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
      } ${dimmed ? 'opacity-40' : 'opacity-100'}`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-2 !border-[var(--bg-elevated)] !bg-[var(--text-muted)] transition-transform group-hover:!scale-125 group-hover:!bg-[var(--accent)]"
      />
      <div className="flex items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1 text-[10px] font-medium tracking-wide text-[var(--text-muted)] uppercase">
          <Icon className="h-3 w-3" />
          {entity.type}
        </span>
        {entity.statusBadge && (
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
              isDeceased
                ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                : 'bg-[var(--bg-chrome)] text-[var(--text-secondary)]'
            }`}
          >
            {entity.statusBadge}
          </span>
        )}
      </div>
      <p className="mt-1.5 truncate text-xs font-semibold text-[var(--text-primary)]">
        {entity.name}
      </p>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-[var(--bg-elevated)] !bg-[var(--text-muted)] transition-transform group-hover:!scale-125 group-hover:!bg-[var(--accent)]"
      />
    </div>
  )
}

const nodeTypes = { canon: CanonNode }

export function RelationshipGraphScreen() {
  const { state, dispatch } = useStudio()
  const [filter, setFilter] = useState<VisibilityFilter>('all')
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null)
  const [selectedRelId, setSelectedRelId] = useState<string | null>(null)

  // Draft relationship form (triggered by drag-to-connect or "+ Add Link")
  const [connectDraft, setConnectDraft] = useState<{
    sourceId: string
    targetId: string
  } | null>(null)
  const [relLabel, setRelLabel] = useState('')
  const [relVisibility, setRelVisibility] = useState<RelationshipVisibility>('public')
  const [relNotes, setRelNotes] = useState('')

  // Edge edit form state
  const [editLabel, setEditLabel] = useState('')
  const [editVisibility, setEditVisibility] = useState<RelationshipVisibility>('public')
  const [editNotes, setEditNotes] = useState('')

  const filteredRelationships = useMemo(() => {
    if (filter === 'all') return state.universe.relationships
    return state.universe.relationships.filter((r) => r.visibility === filter)
  }, [state.universe.relationships, filter])

  const activeNodeIds = useMemo(() => {
    const ids = new Set<string>()
    for (const r of filteredRelationships) {
      ids.add(r.sourceId)
      ids.add(r.targetId)
    }
    return ids
  }, [filteredRelationships])

  const initialNodes: CanonFlowNode[] = useMemo(() => {
    const saved = loadSavedPositions()
    return state.universe.entities.map((entity, idx) => {
      const fallbackPos = { x: 120 + (idx % 3) * 240, y: 80 + Math.floor(idx / 3) * 160 }
      return {
        id: entity.id,
        type: 'canon',
        position: saved[entity.id] ?? fallbackPos,
        data: {
          entity,
          dimmed: false,
          selected: false,
        },
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [nodes, setNodes] = useNodesState<CanonFlowNode>(initialNodes)

  // Sync entity additions, filter dimming, and selection into React Flow nodes while preserving dragged positions
  useEffect(() => {
    const saved = loadSavedPositions()
    setNodes((prev) => {
      const prevMap = new Map(prev.map((n) => [n.id, n]))
      return state.universe.entities.map((entity, idx) => {
        const existing = prevMap.get(entity.id)
        const fallbackPos = { x: 120 + (idx % 3) * 240, y: 80 + Math.floor(idx / 3) * 160 }
        return {
          ...(existing ?? {
            id: entity.id,
            type: 'canon',
            position: saved[entity.id] ?? fallbackPos,
          }),
          data: {
            entity,
            dimmed: filter !== 'all' && !activeNodeIds.has(entity.id),
            selected: selectedEntityId === entity.id,
          },
        }
      })
    })
  }, [state.universe.entities, filter, activeNodeIds, selectedEntityId, setNodes])

  const edges: Edge[] = useMemo(
    () =>
      filteredRelationships.map((rel) => {
        const isSecret = rel.visibility === 'secret'
        const isSelected = selectedRelId === rel.id
        return {
          id: rel.id,
          source: rel.sourceId,
          target: rel.targetId,
          label: isSecret ? `Secret · ${rel.label}` : rel.label,
          animated: isSecret,
          style: {
            stroke: isSecret ? 'var(--warn)' : 'var(--accent)',
            strokeWidth: isSelected ? 3 : 1.75,
            strokeDasharray: isSecret ? '5 4' : undefined,
          },
          labelStyle: {
            fill: 'var(--text-secondary)',
            fontSize: 11,
            fontWeight: 500,
          },
          labelBgStyle: {
            fill: 'var(--bg-elevated)',
            fillOpacity: 0.92,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isSecret ? 'var(--warn)' : 'var(--accent)',
          },
        }
      }),
    [filteredRelationships, selectedRelId],
  )

  const onNodesChange: OnNodesChange<CanonFlowNode> = useCallback(
    (changes) => {
      setNodes((nds) => {
        const updated = changes.applyTo(nds)
        const nextPos: PositionMap = {}
        for (const n of updated) {
          nextPos[n.id] = n.position
        }
        try {
          localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(nextPos))
        } catch {
          // Ignore storage errors
        }
        return updated
      })
    },
    [setNodes],
  )

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) {
      return
    }
    setSelectedEntityId(null)
    setSelectedRelId(null)
    setRelLabel('')
    setRelVisibility('public')
    setRelNotes('')
    setConnectDraft({ sourceId: connection.source, targetId: connection.target })
  }, [])

  const openManualLink = () => {
    const first = state.universe.entities[0]?.id ?? ''
    const second = state.universe.entities[1]?.id ?? first
    setSelectedEntityId(null)
    setSelectedRelId(null)
    setRelLabel('')
    setRelVisibility('public')
    setRelNotes('')
    setConnectDraft({ sourceId: first, targetId: second })
  }

  const handleCreateRelationship = (e: FormEvent) => {
    e.preventDefault()
    if (!connectDraft || connectDraft.sourceId === connectDraft.targetId) return
    const label = relLabel.trim() || 'Connected'

    const relationship: CanonRelationship = {
      id: `rel-${Date.now()}`,
      sourceId: connectDraft.sourceId,
      targetId: connectDraft.targetId,
      label,
      visibility: relVisibility,
      notes: relNotes.trim() || undefined,
    }

    dispatch({ type: 'CREATE_RELATIONSHIP', relationship })
    setConnectDraft(null)
  }

  const handleSelectEdge = (_event: React.MouseEvent, edge: Edge) => {
    const rel = state.universe.relationships.find((r) => r.id === edge.id)
    if (!rel) return
    setSelectedEntityId(null)
    setConnectDraft(null)
    setSelectedRelId(rel.id)
    setEditLabel(rel.label)
    setEditVisibility(rel.visibility)
    setEditNotes(rel.notes ?? '')
  }

  const handleSaveEdgeEdit = (e: FormEvent) => {
    e.preventDefault()
    if (!selectedRelId) return
    dispatch({
      type: 'UPDATE_RELATIONSHIP',
      id: selectedRelId,
      label: editLabel.trim() || 'Connected',
      visibility: editVisibility,
      notes: editNotes.trim() || undefined,
    })
    setSelectedRelId(null)
  }

  const selectedEntity = state.universe.entities.find((e) => e.id === selectedEntityId) ?? null
  const selectedRelationship =
    state.universe.relationships.find((r) => r.id === selectedRelId) ?? null

  const selectedEntityRelationships = useMemo(() => {
    if (!selectedEntity) return []
    return state.universe.relationships.filter(
      (r) => r.sourceId === selectedEntity.id || r.targetId === selectedEntity.id,
    )
  }, [state.universe.relationships, selectedEntity])

  const appearances = useMemo(() => {
    if (!selectedEntity) return []
    return state.universe.chapters.flatMap((ch) =>
      ch.scenes
        .filter((sc) => sc.linkedEntityIds.includes(selectedEntity.id))
        .map((sc) => ({ chapterNumber: ch.number, scene: sc })),
    )
  }, [state.universe.chapters, selectedEntity])

  return (
    <main className="relative flex min-w-0 flex-1 flex-col bg-[var(--bg-canvas)]">
      {/* Top Filter & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-4 py-2.5">
        <div>
          <h1 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            Relationship Intelligence Graph
          </h1>
          <p className="text-[11px] text-[var(--text-muted)]">
            Drag nodes to arrange · Drag between handles to connect · Click a node or edge to
            inspect
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openManualLink}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Link</span>
          </button>

          <button
            type="button"
            onClick={() => {
              localStorage.removeItem(POSITIONS_STORAGE_KEY)
              setNodes((nds) =>
                nds.map((n, idx) => ({
                  ...n,
                  position: DEFAULT_POSITIONS[n.id] ?? {
                    x: 120 + (idx % 3) * 240,
                    y: 80 + Math.floor(idx / 3) * 160,
                  },
                })),
              )
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title="Reset node layout"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Layout</span>
          </button>

          <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All ({state.universe.relationships.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('public')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                filter === 'public'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>Public</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('secret')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                filter === 'secret'
                  ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <EyeOff className="h-3 w-3" />
              <span>Secret Alliances</span>
            </button>
          </div>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="relative flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onConnect={onConnect}
          onNodeClick={(_event, node) => {
            setSelectedRelId(null)
            setConnectDraft(null)
            setSelectedEntityId(node.id)
          }}
          onEdgeClick={handleSelectEdge}
          onPaneClick={() => {
            setSelectedEntityId(null)
            setSelectedRelId(null)
          }}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background gap={20} size={1} color="var(--border-subtle)" />
          <Controls />
        </ReactFlow>

        {/* New Relationship Card (onConnect or Add Link) */}
        {connectDraft && (
          <form
            onSubmit={handleCreateRelationship}
            className="absolute top-4 right-4 z-30 w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 shadow-lg"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                New Relationship
              </h2>
              <button
                type="button"
                onClick={() => setConnectDraft(null)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={connectDraft.sourceId}
                  onChange={(e) =>
                    setConnectDraft((prev) =>
                      prev ? { ...prev, sourceId: e.target.value } : null,
                    )
                  }
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {state.universe.entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name}
                    </option>
                  ))}
                </select>
                <select
                  value={connectDraft.targetId}
                  onChange={(e) =>
                    setConnectDraft((prev) =>
                      prev ? { ...prev, targetId: e.target.value } : null,
                    )
                  }
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {state.universe.entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                required
                value={relLabel}
                onChange={(e) => setRelLabel(e.target.value)}
                placeholder="Label (e.g., Sworn Rivals, Blood Debt)"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />

              <select
                value={relVisibility}
                onChange={(e) => setRelVisibility(e.target.value as RelationshipVisibility)}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              >
                <option value="public">Public Relationship</option>
                <option value="secret">Secret Alliance</option>
              </select>

              <textarea
                rows={2}
                value={relNotes}
                onChange={(e) => setRelNotes(e.target.value)}
                placeholder="Optional canon notes..."
                className="w-full resize-none rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            {connectDraft.sourceId === connectDraft.targetId && (
              <p className="mt-2 text-[11px] text-rose-600 dark:text-rose-400">
                Choose two different entities to connect.
              </p>
            )}

            <div className="mt-3 flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setConnectDraft(null)}
                className="rounded-md px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={connectDraft.sourceId === connectDraft.targetId}
                className="rounded-md bg-[var(--accent)] px-3 py-1 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                Create Link
              </button>
            </div>
          </form>
        )}

        {/* Edit Relationship Card (onEdgeClick) */}
        {selectedRelationship && (
          <form
            onSubmit={handleSaveEdgeEdit}
            className="absolute top-4 right-4 z-30 w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 shadow-lg"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                Edit Relationship
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRelId(null)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                required
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <select
                value={editVisibility}
                onChange={(e) => setEditVisibility(e.target.value as RelationshipVisibility)}
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              >
                <option value="public">Public Relationship</option>
                <option value="secret">Secret Alliance</option>
              </select>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Optional canon notes..."
                className="w-full resize-none rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: 'DELETE_RELATIONSHIP', id: selectedRelationship.id })
                  setSelectedRelId(null)
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="submit"
                className="rounded-md bg-[var(--accent)] px-3 py-1 text-xs font-medium text-white hover:opacity-90"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}

        {/* Node Quick Card */}
        {selectedEntity && (
          <div className="absolute top-4 right-4 z-20 w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  {selectedEntity.type}
                </span>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {selectedEntity.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntityId(null)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {selectedEntity.statusBadge && (
              <span className="mt-1.5 inline-block rounded bg-[var(--bg-chrome)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                {selectedEntity.statusBadge}
              </span>
            )}

            <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {selectedEntity.summary}
            </p>

            {selectedEntityRelationships.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                <p className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Connections
                </p>
                {selectedEntityRelationships.map((rel) => {
                  const otherId =
                    rel.sourceId === selectedEntity.id ? rel.targetId : rel.sourceId
                  const other = state.universe.entities.find((e) => e.id === otherId)
                  return (
                    <div
                      key={rel.id}
                      className="flex items-center justify-between text-[11px]"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {other?.name ?? otherId}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] ${
                          rel.visibility === 'secret'
                            ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                            : 'bg-[var(--bg-chrome)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {rel.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              {selectedEntity.type === 'character' ? (
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'OPEN_IN_CODEX', entityId: selectedEntity.id })}
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                >
                  <span>Open in Codex</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span className="text-[10px] text-[var(--text-muted)]">
                  Est. {selectedEntity.establishedIn ?? 'Draft'}
                </span>
              )}

              {appearances[0] && (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'OPEN_SCENE_IN_STORY', sceneId: appearances[0].scene.id })
                  }
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Jump to Ch. {appearances[0].chapterNumber}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
