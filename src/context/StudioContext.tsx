import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'
import { SEED_UNIVERSE } from '../data/seedUniverse'
import type { CanonEntity, FindingStatus, Universe } from '../types/studio'

const STORAGE_KEY = 'talevow_studio_demo_v1'

interface StudioState {
  universe: Universe
  activeSceneId: string
  selectedEntityId: string | null
  highlightedSnippet: string | null
}

type StudioAction =
  | { type: 'SELECT_SCENE'; sceneId: string }
  | { type: 'UPDATE_SCENE_CONTENT'; sceneId: string; contentHtml: string }
  | { type: 'LINK_ENTITY_TO_SCENE'; sceneId: string; entityId: string }
  | { type: 'CREATE_AND_LINK_ENTITY'; sceneId: string; entity: CanonEntity }
  | {
      type: 'RESOLVE_FINDING'
      findingId: string
      resolution: Exclude<FindingStatus, 'open'>
    }
  | { type: 'SELECT_ENTITY'; entityId: string | null }
  | { type: 'LOCATE_SNIPPET'; snippet: string | null }
  | { type: 'RESET_DEMO' }

function getInitialState(): StudioState {
  const defaultState: StudioState = {
    universe: SEED_UNIVERSE,
    activeSceneId: 'sc-12-1',
    selectedEntityId: null,
    highlightedSnippet: null,
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState
    const parsed = JSON.parse(raw) as Partial<StudioState>
    if (parsed.universe && parsed.activeSceneId) {
      return {
        universe: parsed.universe,
        activeSceneId: parsed.activeSceneId,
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

    case 'SELECT_ENTITY':
      return { ...state, selectedEntityId: action.entityId }

    case 'LOCATE_SNIPPET':
      return { ...state, highlightedSnippet: action.snippet }

    case 'RESET_DEMO':
      localStorage.removeItem(STORAGE_KEY)
      return {
        universe: SEED_UNIVERSE,
        activeSceneId: 'sc-12-1',
        selectedEntityId: null,
        highlightedSnippet: null,
      }
  }
}

interface StudioContextValue {
  state: StudioState
  dispatch: React.Dispatch<StudioAction>
}

const StudioContext = createContext<StudioContextValue | null>(null)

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

export function useStudio() {
  const ctx = useContext(StudioContext)
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider')
  return ctx
}

export function countWordsFromHtml(html: string): number {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  if (!text) return 0
  return text.split(' ').length
}
