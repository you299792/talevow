export type NavModule = 'story' | 'graph' | 'codex'

export type EntityType = 'character' | 'location' | 'rule'

export type CharacterStatus = 'alive' | 'deceased' | 'missing'

export type RelationshipVisibility = 'public' | 'secret'

export type SceneStatus = 'draft' | 'revised' | 'flagged'

export type FindingStatus = 'open' | 'accepted' | 'dismissed' | 'intentional'

export interface CanonEntity {
  id: string
  name: string
  type: EntityType
  summary: string
  statusBadge?: string
  characterStatus?: CharacterStatus
  traits?: string[]
  establishedIn?: string
}

export interface CanonRelationship {
  id: string
  sourceId: string
  targetId: string
  label: string
  visibility: RelationshipVisibility
  notes?: string
}

export interface ContinuityFinding {
  id: string
  sceneId: string
  category: string
  severity: 'high' | 'medium'
  title: string
  description: string
  citations: string[]
  targetSnippet: string
  proposedReplacement: string
  status: FindingStatus
}

export interface Scene {
  id: string
  chapterId: string
  title: string
  summary: string
  status: SceneStatus
  contentHtml: string
  linkedEntityIds: string[]
}

export interface Chapter {
  id: string
  number: number
  title: string
  scenes: Scene[]
}

export interface Volume {
  id: string
  number: number
  title: string
  chapters: Chapter[]
}

export interface Universe {
  id: string
  title: string
  genre: string
  volumes: Volume[]
  entities: CanonEntity[]
  relationships: CanonRelationship[]
  findings: ContinuityFinding[]
}
