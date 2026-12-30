import { useEffect, useReducer, type ReactNode } from 'react'
import { SEED_UNIVERSE } from '../data/seedUniverse'
import type { CharacterStatus, ContinuityFinding, SceneStatus } from '../types/studio'
import { StudioContext, type StudioAction, type StudioState } from './studioStore'

const STORAGE_KEY = 'talevow_studio_demo_v1'

const STATUS_LABELS: Record<CharacterStatus, string> = {
  alive: 'Alive',
  deceased: 'Deceased',
  missing: 'Missing',
}

function extractSentenceForName(html: string, name: string): string {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  const sentences = plain.split(/(?<=[.!?])\s+/)
  const match = sentences.find((s) => s.toLowerCase().includes(name.toLowerCase()))
  return match ?? sentences[0] ?? plain.slice(0, 120)
}

function getInitialState(): StudioState {
  const defaultState: StudioState = {
    universe: SEED_UNIVERSE,
    activeModule: 'story',
    activeSceneId: 'sc-12-1',
    codexEntityId: 'ent-marek',
    selectedEntityId: null,
    highlightedSnippet: null,
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState
    const parsed = JSON.parse(raw) as Partial<StudioState>
    if (parsed.universe && parsed.activeSceneId && Array.isArray(parsed.universe.relationships)) {
      return {
        universe: parsed.universe,
        activeModule: parsed.activeModule ?? 'story',
        activeSceneId: parsed.activeSceneId,
        codexEntityId: parsed.codexEntityId ?? 'ent-marek',
        selectedEntityId: null,
        highlightedSnippet: null,
      }
    }
  } catch {
    // Ignore corrupt localStorage and fall back to seed
  }

  return defaultState
}

function studioReducer(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'SET_MODULE':
      return { ...state, activeModule: action.module }

    case 'OPEN_IN_CODEX':
      return {
        ...state,
        activeModule: 'codex',
        codexEntityId: action.entityId,
      }

    case 'OPEN_SCENE_IN_STORY':
      return {
        ...state,
        activeModule: 'story',
        activeSceneId: action.sceneId,
        selectedEntityId: null,
        highlightedSnippet: null,
      }

    case 'SELECT_SCENE':
      return {
        ...state,
        activeSceneId: action.sceneId,
        selectedEntityId: null,
        highlightedSnippet: null,
      }

    case 'UPDATE_SCENE_CONTENT': {
      const chapters = state.universe.chapters.map((ch) => ({
        ...ch,
        scenes: ch.scenes.map((sc) =>
          sc.id === action.sceneId ? { ...sc, contentHtml: action.contentHtml } : sc,
        ),
      }))
      return {
        ...state,
        universe: { ...state.universe, chapters },
      }
    }

    case 'LINK_ENTITY_TO_SCENE': {
      const chapters = state.universe.chapters.map((ch) => ({
        ...ch,
        scenes: ch.scenes.map((sc) => {
          if (sc.id !== action.sceneId) return sc
          if (sc.linkedEntityIds.includes(action.entityId)) return sc
          return {
            ...sc,
            linkedEntityIds: [...sc.linkedEntityIds, action.entityId],
          }
        }),
      }))
      return {
        ...state,
        universe: { ...state.universe, chapters },
      }
    }

    case 'CREATE_AND_LINK_ENTITY': {
      const entities = [...state.universe.entities, action.entity]
      const chapters = state.universe.chapters.map((ch) => ({
        ...ch,
        scenes: ch.scenes.map((sc) =>
          sc.id === action.sceneId
            ? {
                ...sc,
                linkedEntityIds: [...sc.linkedEntityIds, action.entity.id],
              }
            : sc,
        ),
      }))
      return {
        ...state,
        universe: { ...state.universe, entities, chapters },
        selectedEntityId: action.entity.id,
      }
    }

    case 'CREATE_CHARACTER':
      return {
        ...state,
        universe: {
          ...state.universe,
          entities: [...state.universe.entities, action.entity],
        },
        codexEntityId: action.entity.id,
      }

    case 'CREATE_RELATIONSHIP':
      return {
        ...state,
        universe: {
          ...state.universe,
          relationships: [...state.universe.relationships, action.relationship],
        },
      }

    case 'UPDATE_RELATIONSHIP':
      return {
        ...state,
        universe: {
          ...state.universe,
          relationships: state.universe.relationships.map((r) =>
            r.id === action.id
              ? {
                  ...r,
                  label: action.label,
                  visibility: action.visibility,
                  notes: action.notes,
                }
              : r,
          ),
        },
      }

    case 'DELETE_RELATIONSHIP':
      return {
        ...state,
        universe: {
          ...state.universe,
          relationships: state.universe.relationships.filter((r) => r.id !== action.id),
        },
      }

    case 'RESOLVE_FINDING': {
      const target = state.universe.findings.find((f) => f.id === action.findingId)
      if (!target) return state

      const findings = state.universe.findings.map((f) =>
        f.id === action.findingId ? { ...f, status: action.resolution } : f,
      )

      let chapters = state.universe.chapters
      if (action.resolution === 'accepted') {
        chapters = chapters.map((ch) => ({
          ...ch,
          scenes: ch.scenes.map((sc) => {
            if (sc.id !== target.sceneId) return sc
            const updatedHtml = sc.contentHtml.replace(
              target.targetSnippet,
              target.proposedReplacement,
            )
            const hasRemainingOpen = findings.some(
              (f) => f.sceneId === sc.id && f.status === 'open',
            )
            return {
              ...sc,
              contentHtml: updatedHtml,
              status: hasRemainingOpen ? 'flagged' : 'revised',
            }
          }),
        }))
      } else {
        chapters = chapters.map((ch) => ({
          ...ch,
          scenes: ch.scenes.map((sc) => {
            if (sc.id !== target.sceneId) return sc
            const hasRemainingOpen = findings.some(
              (f) => f.sceneId === sc.id && f.status === 'open',
            )
            return {
              ...sc,
              status: hasRemainingOpen ? 'flagged' : 'revised',
            }
          }),
        }))
      }

      return {
        ...state,
        universe: { ...state.universe, findings, chapters },
        highlightedSnippet: null,
      }
    }

    case 'UPDATE_CHARACTER_STATUS': {
      const targetEntity = state.universe.entities.find((e) => e.id === action.entityId)
      if (!targetEntity) return state

      const entities = state.universe.entities.map((e) =>
        e.id === action.entityId
          ? {
              ...e,
              characterStatus: action.status,
              statusBadge: STATUS_LABELS[action.status],
            }
          : e,
      )

      const prefix = `dyn-deceased-${action.entityId}-`
      let findings = state.universe.findings.filter((f) => !f.id.startsWith(prefix))

      if (action.status === 'deceased') {
        const addedFindings: ContinuityFinding[] = []
        for (const ch of state.universe.chapters) {
          for (const sc of ch.scenes) {
            const isLinked = sc.linkedEntityIds.includes(action.entityId)
            if (!isLinked) continue

            const alreadyFlaggedForEntity = findings.some(
              (f) =>
                f.sceneId === sc.id &&
                f.status === 'open' &&
                f.title.toLowerCase().includes(targetEntity.name.toLowerCase()),
            )
            if (alreadyFlaggedForEntity) continue

            const snippet = extractSentenceForName(sc.contentHtml, targetEntity.name)
            addedFindings.push({
              id: `${prefix}${sc.id}`,
              sceneId: sc.id,
              category: 'Character Continuity',
              severity: 'high',
              title: `${targetEntity.name} is marked Deceased, but appears in Chapter ${ch.number}`,
              description: `Codex status for ${targetEntity.name} was updated to Deceased, yet they are still active in "${sc.title}".`,
              citations: [`Codex · ${targetEntity.name}`, `Ch. ${ch.number} · Sc. 1`],
              targetSnippet: snippet,
              proposedReplacement: `[Revise ${targetEntity.name}'s appearance in Chapter ${ch.number} to reflect their death.]`,
              status: 'open',
            })
          }
        }
        findings = [...addedFindings, ...findings]
      }

      const chapters = state.universe.chapters.map((ch) => ({
        ...ch,
        scenes: ch.scenes.map((sc) => {
          const hasOpen = findings.some((f) => f.sceneId === sc.id && f.status === 'open')
          const nextStatus: SceneStatus = hasOpen ? 'flagged' : 'revised'
          return {
            ...sc,
            status: nextStatus,
          }
        }),
      }))

      return {
        ...state,
        universe: { ...state.universe, entities, findings, chapters },
      }
    }

    case 'SELECT_ENTITY':
      return { ...state, selectedEntityId: action.entityId }

    case 'LOCATE_SNIPPET':
      return { ...state, highlightedSnippet: action.snippet }

    case 'RESET_DEMO':
      localStorage.removeItem(STORAGE_KEY)
      return {
        universe: SEED_UNIVERSE,
        activeModule: 'story',
        activeSceneId: 'sc-12-1',
        codexEntityId: 'ent-marek',
        selectedEntityId: null,
        highlightedSnippet: null,
      }
  }
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(studioReducer, undefined, getInitialState)

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          universe: state.universe,
          activeSceneId: state.activeSceneId,
        }),
      )
    } catch {
      // Ignore storage quota errors
    }
  }, [state.universe, state.activeSceneId])

  return <StudioContext.Provider value={{ state, dispatch }}>{children}</StudioContext.Provider>
}
