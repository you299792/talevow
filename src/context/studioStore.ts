import { createContext, useContext, type Dispatch } from 'react'
import type {
  CanonEntity,
  CharacterStatus,
  FindingStatus,
  Universe,
} from '../types/studio'

export interface StudioState {
  universe: Universe
  activeSceneId: string
  selectedEntityId: string | null
  highlightedSnippet: string | null
}

export type StudioAction =
  | { type: 'SELECT_SCENE'; sceneId: string }
  | { type: 'UPDATE_SCENE_CONTENT'; sceneId: string; contentHtml: string }
  | { type: 'LINK_ENTITY_TO_SCENE'; sceneId: string; entityId: string }
  | { type: 'CREATE_AND_LINK_ENTITY'; sceneId: string; entity: CanonEntity }
  | {
      type: 'UPDATE_CHARACTER_STATUS'
      entityId: string
      status: CharacterStatus
    }
  | {
      type: 'RESOLVE_FINDING'
      findingId: string
      resolution: Exclude<FindingStatus, 'open'>
    }
  | { type: 'SELECT_ENTITY'; entityId: string | null }
  | { type: 'LOCATE_SNIPPET'; snippet: string | null }
  | { type: 'RESET_DEMO' }

export interface StudioContextValue {
  state: StudioState
  dispatch: Dispatch<StudioAction>
}

export const StudioContext = createContext<StudioContextValue | null>(null)

export function useStudio() {
  const ctx = useContext(StudioContext)
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider')
  return ctx
}
