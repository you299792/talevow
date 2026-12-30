import { createContext, useContext, type Dispatch } from 'react'
import type {
  CanonEntity,
  CanonRelationship,
  CharacterStatus,
  FindingStatus,
  NavModule,
  RelationshipVisibility,
  Universe,
} from '../types/studio'

export interface StudioState {
  universe: Universe
  activeModule: NavModule
  activeChapterId: string
  codexEntityId: string | null
  selectedEntityId: string | null
  highlightedSnippet: string | null
}

export type StudioAction =
  | { type: 'SET_MODULE'; module: NavModule }
  | { type: 'OPEN_IN_CODEX'; entityId: string }
  | { type: 'OPEN_CHAPTER_IN_STORY'; chapterId: string }
  | { type: 'SELECT_CHAPTER'; chapterId: string }
  | { type: 'UPDATE_CHAPTER_CONTENT'; chapterId: string; contentHtml: string }
  | { type: 'LINK_ENTITY_TO_CHAPTER'; chapterId: string; entityId: string }
  | { type: 'CREATE_AND_LINK_ENTITY'; chapterId: string; entity: CanonEntity }
  | { type: 'CREATE_CHARACTER'; entity: CanonEntity }
  | { type: 'CREATE_VOLUME'; title?: string }
  | { type: 'CREATE_CHAPTER'; volumeId: string; title?: string }
  | { type: 'RENAME_VOLUME'; volumeId: string; title: string }
  | { type: 'RENAME_CHAPTER'; chapterId: string; title: string }
  | { type: 'DELETE_VOLUME'; volumeId: string }
  | { type: 'DELETE_CHAPTER'; chapterId: string }
  | { type: 'CREATE_RELATIONSHIP'; relationship: CanonRelationship }
  | {
      type: 'UPDATE_RELATIONSHIP'
      id: string
      label: string
      visibility: RelationshipVisibility
      notes?: string
    }
  | { type: 'DELETE_RELATIONSHIP'; id: string }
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
