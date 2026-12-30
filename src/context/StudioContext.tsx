import { useEffect, useReducer, type ReactNode } from 'react'
import { SEED_UNIVERSE } from '../data/seedUniverse'
import type {
  CharacterStatus,
  ContinuityFinding,
  Scene,
  SceneStatus,
  Universe,
  Volume,
} from '../types/studio'
import { StudioContext, type StudioAction, type StudioState } from './studioStore'
import { getAllChapters } from '../utils/chapters'

const STORAGE_KEY = 'talevow_studio_demo_v1'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

function toRoman(n: number): string {
  return ROMAN[n - 1] ?? String(n)
}

/** Migrate an older persisted universe (flat chapters) into a single volume. */
function migrateUniverse(raw: unknown): Universe {
  const u = raw as Partial<Universe> & { chapters?: unknown[] }
  if (Array.isArray(u.volumes)) return u as Universe
  const legacyChapters = Array.isArray(u.chapters) ? u.chapters : []
  const volume: Volume = {
    id: 'vol-1',
    number: 1,
    title: 'Volume I',
    chapters: legacyChapters as Volume['chapters'],
  }
  return {
    id: u.id ?? 'uni-ashen-crown',
    title: u.title ?? 'Untitled Universe',
    genre: u.genre ?? 'Fantasy',
    volumes: [volume],
    entities: (u.entities as Universe['entities']) ?? [],
    relationships: (u.relationships as Universe['relationships']) ?? [],
    findings: (u.findings as Universe['findings']) ?? [],
  }
}

/**
 * Reassign sequential display numbers to volumes and chapters without
 * touching stable ids. Called after every structural mutation.
 */
function renumber(universe: Universe): Universe {
  let chapterNumber = 0
  const volumes = universe.volumes.map((vol, vIdx) => ({
    ...vol,
    number: vIdx + 1,
    chapters: vol.chapters.map((ch) => {
      chapterNumber += 1
      return { ...ch, number: chapterNumber }
    }),
  }))
  return { ...universe, volumes }
}

let idCounter = 0
function makeId(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`
}

function makeScene(id: string, chapterId: string, title: string): Scene {
  return {
    id,
    chapterId,
    title,
    summary: '',
    status: 'draft',
    contentHtml: '<p></p>',
    linkedEntityIds: [],
  }
}

/** Map every chapter across every volume, preserving volume structure. */
function mapVolumes(volumes: Volume[], fn: (ch: Volume['chapters'][number]) => Volume['chapters'][number]): Volume[] {
  return volumes.map((vol) => ({ ...vol, chapters: vol.chapters.map(fn) }))
}

/** Return the id of the first scene in the manuscript, or null if empty. */
function firstSceneId(universe: Universe): string | null {
  for (const vol of universe.volumes) {
    for (const ch of vol.chapters) {
      if (ch.scenes.length > 0) return ch.scenes[0].id
    }
  }
  return null
}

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
    const universe = parsed.universe ? migrateUniverse(parsed.universe) : undefined
    if (universe && parsed.activeSceneId && Array.isArray(universe.relationships)) {
      return {
        universe,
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
      const volumes = mapVolumes(state.universe.volumes, (ch) => ({
        ...ch,
        scenes: ch.scenes.map((sc) =>
          sc.id === action.sceneId ? { ...sc, contentHtml: action.contentHtml } : sc,
        ),
      }))
      return {
        ...state,
        universe: { ...state.universe, volumes },
      }
    }

    case 'LINK_ENTITY_TO_SCENE': {
      const volumes = mapVolumes(state.universe.volumes, (ch) => ({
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
        universe: { ...state.universe, volumes },
      }
    }

    case 'CREATE_AND_LINK_ENTITY': {
      const entities = [...state.universe.entities, action.entity]
      const volumes = mapVolumes(state.universe.volumes, (ch) => ({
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
        universe: { ...state.universe, entities, volumes },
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

    case 'CREATE_VOLUME': {
      const number = state.universe.volumes.length + 1
      const volume: Volume = {
        id: makeId('vol'),
        number,
        title: action.title?.trim() || `Volume ${toRoman(number)}`,
        chapters: [],
      }
      return {
        ...state,
        universe: renumber({
          ...state.universe,
          volumes: [...state.universe.volumes, volume],
        }),
      }
    }

    case 'CREATE_CHAPTER': {
      const chapterId = makeId('ch')
      const sceneId = makeId('sc')
      const scene = makeScene(sceneId, chapterId, 'Scene 1')
      const globalNumber = getAllChapters(state.universe).length + 1
      const volumes = state.universe.volumes.map((vol) => {
        if (vol.id !== action.volumeId) return vol
        return {
          ...vol,
          chapters: [
            ...vol.chapters,
            {
              id: chapterId,
              number: vol.chapters.length + 1,
              title: action.title?.trim() || `Chapter ${globalNumber}`,
              scenes: [scene],
            },
          ],
        }
      })
      return {
        ...state,
        universe: renumber({ ...state.universe, volumes }),
        activeSceneId: sceneId,
        selectedEntityId: null,
        highlightedSnippet: null,
      }
    }

    case 'CREATE_SCENE': {
      const sceneId = makeId('sc')
      const volumes = state.universe.volumes.map((vol) => ({
        ...vol,
        chapters: vol.chapters.map((ch) => {
          if (ch.id !== action.chapterId) return ch
          const nextNumber = ch.scenes.length + 1
          return {
            ...ch,
            scenes: [
              ...ch.scenes,
              makeScene(sceneId, ch.id, action.title?.trim() || `Scene ${nextNumber}`),
            ],
          }
        }),
      }))
      return {
        ...state,
        universe: renumber({ ...state.universe, volumes }),
        activeSceneId: sceneId,
        selectedEntityId: null,
        highlightedSnippet: null,
      }
    }

    case 'RENAME_VOLUME':
      return {
        ...state,
        universe: {
          ...state.universe,
          volumes: state.universe.volumes.map((vol) =>
            vol.id === action.volumeId ? { ...vol, title: action.title } : vol,
          ),
        },
      }

    case 'RENAME_CHAPTER':
      return {
        ...state,
        universe: {
          ...state.universe,
          volumes: state.universe.volumes.map((vol) => ({
            ...vol,
            chapters: vol.chapters.map((ch) =>
              ch.id === action.chapterId ? { ...ch, title: action.title } : ch,
            ),
          })),
        },
      }

    case 'RENAME_SCENE':
      return {
        ...state,
        universe: {
          ...state.universe,
          volumes: state.universe.volumes.map((vol) => ({
            ...vol,
            chapters: vol.chapters.map((ch) => ({
              ...ch,
              scenes: ch.scenes.map((sc) =>
                sc.id === action.sceneId ? { ...sc, title: action.title } : sc,
              ),
            })),
          })),
        },
      }

    case 'DELETE_VOLUME': {
      const volumes = state.universe.volumes.filter((vol) => vol.id !== action.volumeId)
      if (volumes.length === 0) return state
      const removedSceneIds = state.universe.volumes
        .filter((vol) => vol.id === action.volumeId)
        .flatMap((vol) => vol.chapters.flatMap((ch) => ch.scenes.map((sc) => sc.id)))
      const nextUniverse = renumber({ ...state.universe, volumes })
      const stillActive = !removedSceneIds.includes(state.activeSceneId)
      return {
        ...state,
        universe: nextUniverse,
        activeSceneId: stillActive ? state.activeSceneId : firstSceneId(nextUniverse) ?? state.activeSceneId,
      }
    }

    case 'DELETE_CHAPTER': {
      const removedChapter = state.universe.volumes
        .flatMap((vol) => vol.chapters)
        .find((ch) => ch.id === action.chapterId)
      if (!removedChapter) return state
      const volumes = state.universe.volumes.map((vol) => ({
        ...vol,
        chapters: vol.chapters.filter((ch) => ch.id !== action.chapterId),
      }))
      const removedSceneIds = removedChapter.scenes.map((sc) => sc.id)
      const nextUniverse = renumber({ ...state.universe, volumes })
      const stillActive = !removedSceneIds.includes(state.activeSceneId)
      return {
        ...state,
        universe: nextUniverse,
        activeSceneId: stillActive ? state.activeSceneId : firstSceneId(nextUniverse) ?? state.activeSceneId,
      }
    }

    case 'DELETE_SCENE': {
      const volumes = state.universe.volumes.map((vol) => ({
        ...vol,
        chapters: vol.chapters.map((ch) => ({
          ...ch,
          scenes: ch.scenes.filter((sc) => sc.id !== action.sceneId),
        })),
      }))
      const nextUniverse = renumber({ ...state.universe, volumes })
      const stillActive = state.activeSceneId !== action.sceneId
      return {
        ...state,
        universe: nextUniverse,
        activeSceneId: stillActive ? state.activeSceneId : firstSceneId(nextUniverse) ?? state.activeSceneId,
      }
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

      const volumes = mapVolumes(state.universe.volumes, (ch) => ({
        ...ch,
        scenes: ch.scenes.map((sc) => {
          if (sc.id !== target.sceneId) return sc
          const updatedHtml =
            action.resolution === 'accepted'
              ? sc.contentHtml.replace(target.targetSnippet, target.proposedReplacement)
              : sc.contentHtml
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

      return {
        ...state,
        universe: { ...state.universe, findings, volumes },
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
        for (const vol of state.universe.volumes) {
          for (const ch of vol.chapters) {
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
        }
        findings = [...addedFindings, ...findings]
      }

      const volumes = mapVolumes(state.universe.volumes, (ch) => ({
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
        universe: { ...state.universe, entities, findings, volumes },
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
