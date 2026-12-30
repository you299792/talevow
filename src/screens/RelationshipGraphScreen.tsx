import { useMemo, useState } from 'react'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ArrowUpRight, Eye, EyeOff, MapPin, Scale, User, X } from 'lucide-react'
import { useStudio } from '../context/studioStore'
import type { CanonEntity, EntityType } from '../types/studio'

type VisibilityFilter = 'all' | 'public' | 'secret'

interface CanonNodeData extends Record<string, unknown> {
  entity: CanonEntity
  dimmed: boolean
  selected: boolean
}

type CanonFlowNode = Node<CanonNodeData, 'canon'>

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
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

function CanonNode({ data }: NodeProps<CanonFlowNode>) {
  const { entity, dimmed, selected } = data
  const Icon = TYPE_ICON[entity.type]
  const isDeceased = entity.characterStatus === 'deceased'

  return (
    <div
      className={`w-48 rounded-xl border bg-[var(--bg-elevated)] px-3 py-2.5 shadow-sm transition-all ${
        selected
          ? 'border-[var(--accent)] ring-2 ring-[var(--accent-soft)]'
          : 'border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
      } ${dimmed ? 'opacity-40' : 'opacity-100'}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-[var(--text-muted)]" />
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
      <Handle type="source" position={Position.Bottom} className="!bg-[var(--text-muted)]" />
    </div>
  )
}

const nodeTypes = { canon: CanonNode }

export function RelationshipGraphScreen() {
  const { state, dispatch } = useStudio()
  const [filter, setFilter] = useState<VisibilityFilter>('all')
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null)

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

  const nodes: CanonFlowNode[] = useMemo(
    () =>
      state.universe.entities.map((entity, idx) => {
        const fallbackPos = { x: 120 + (idx % 3) * 240, y: 80 + Math.floor(idx / 3) * 160 }
        return {
          id: entity.id,
          type: 'canon',
          position: NODE_POSITIONS[entity.id] ?? fallbackPos,
          data: {
            entity,
            dimmed: filter !== 'all' && !activeNodeIds.has(entity.id),
            selected: selectedEntityId === entity.id,
          },
        }
      }),
    [state.universe.entities, filter, activeNodeIds, selectedEntityId],
  )

  const edges: Edge[] = useMemo(
    () =>
      filteredRelationships.map((rel) => {
        const isSecret = rel.visibility === 'secret'
        return {
          id: rel.id,
          source: rel.sourceId,
          target: rel.targetId,
          label: isSecret ? `Secret · ${rel.label}` : rel.label,
          animated: isSecret,
          style: {
            stroke: isSecret ? 'var(--warn)' : 'var(--accent)',
            strokeWidth: 1.75,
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
    [filteredRelationships],
  )

  const selectedEntity = state.universe.entities.find((e) => e.id === selectedEntityId) ?? null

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
      {/* Top Filter Bar */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-4 py-2.5">
        <div>
          <h1 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            Relationship Intelligence Graph
          </h1>
          <p className="text-[11px] text-[var(--text-muted)]">
            Showing {filteredRelationships.length} of {state.universe.relationships.length}{' '}
            relationships · Click any node to inspect
          </p>
        </div>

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

      {/* React Flow Canvas */}
      <div className="relative flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={(_event, node) => setSelectedEntityId(node.id)}
          onPaneClick={() => setSelectedEntityId(null)}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background gap={20} size={1} color="var(--border-subtle)" />
          <Controls />
        </ReactFlow>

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
