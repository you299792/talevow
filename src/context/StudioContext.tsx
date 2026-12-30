import { useEffect, useReducer, type ReactNode } from 'react'
import { SEED_UNIVERSE } from '../data/seedUniverse'
import type {
  Chapter,
  ChapterStatus,
  CharacterStatus,
  ContinuityFinding,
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

/** Migrate an older persisted universe (scenes or flat chapters) into volumes/chapters. */
function migrateUniverse(raw: unknown): Universe {
  const u = raw as Partial<Universe> & {
    chapters?: unknown[]
    volumes?: Array<Volume & { chapters?: unknown[] }>
  }

  const rawVolumes = Array.isArray(u.volumes)
    ? u.volumes
    : [
        {
          id: 'vol-1',
          number: 1,
          title: 'Volume I',
          chapters: Array.isArray(u.chapters) ? u.chapters : [],
        },
      ]

  const volumes: Volume[] = rawVolumes.map((vol, vIdx) => ({
    id: vol.id ?? `vol-${vIdx + 1}`,
    number: vol.number ?? vIdx + 1,
    title: vol.title ?? `Volume ${toRoman(vIdx + 1)}`,
    chapters: (Array.isArray(vol.chapters) ? vol.chapters : []).map((rawCh, cIdx) => {
      const ch = rawCh as Chapter & { scenes?: unknown[] }
      if (Array.isArray(ch.scenes) && !ch.contentHtml) {
        // Legacy scene-based chapter: merge every scene into one chapter body.
        const scenes = ch.scenes as Array<{
          title?: string
          summary?: string
          status?: ChapterStatus
          contentHtml?: string
          linkedEntityIds?: string[]
        }>
        const hasFlagged = scenes.some((sc) => sc.status === 'flagged')
        return {
          id: ch.id,
          number: ch.number ?? cIdx + 1,
          title: ch.title,
          summary: scenes
            .map((sc) => sc.summary)
            .filter(Boolean)
            .join(' '),
          status: hasFlagged ? 'flagged' : scenes.some((sc) => sc.status === 'revised') ? 'revised' : 'draft',
          contentHtml: scenes.map((sc) => sc.contentHtml ?? '').filter(Boolean).join(''),
          linkedEntityIds: Array.from(
            new Set(scenes.flatMap((sc) => sc.linkedEntityIds ?? [])),
          ),
        }
      }
      return {
        id: ch.id,
        number: ch.number ?? cIdx + 1,
        title: ch.title,
        summary: ch.summary ?? '',
        status: ch.status ?? 'draft',
        contentHtml: ch.contentHtml ?? '<p></p>',
        linkedEntityIds: ch.linkedEntityIds ?? [],
      }
    }),
  }))

  // Remap scene-keyed findings onto their owning chapter.
  const sceneToChapter = new Map<string, string>()
  const rawChapters = Array.isArray(u.volumes)
    ? u.volumes.flatMap((vol) => (Array.isArray(vol.chapters) ? vol.chapters : []))
    : Array.isArray(u.chapters)
      ? u.chapters
      : []
  for (const rawCh of rawChapters) {
    const ch = rawCh as Chapter & { scenes?: Array<{ id: string }> }
    if (Array.isArray(ch.scenes)) {
      for (const sc of ch.scenes) sceneToChapter.set(sc.id, ch.id)
    }
  }

  const rawFindings = ((u.findings as Array<ContinuityFinding & { sceneId?: string }>) ?? [])
  const findings = rawFindings.map((f) => {
    if (f.chapterId) return f
    const chapterId = f.sceneId ? sceneToChapter.get(f.sceneId) : undefined
    const { sceneId: _legacySceneId, ...rest } = f
    return { ...rest, chapterId: chapterId ?? '' } as ContinuityFinding
  })

  return {
    id: u.id ?? 'uni-ashen-crown',
    title: u.title ?? 'Untitled Universe',
    genre: u.genre ?? 'Fantasy',
    volumes,
    entities: (u.entities as Universe['entities']) ?? [],
    relationships: (u.relationships as Universe['relationships']) ?? [],
    findings,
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

function makeChapter(id: string, number: number, title: string): Chapter {
  return {
    id,
    number,
    title,
    summary: '',
    status: 'draft',
    contentHtml: '<p></p>',
    linkedEntityIds: [],
  }
}

/** Map every chapter across every volume, preserving volume structure. */
function mapVolumes(
  volumes: Volume[],
  fn: (ch: Chapter) => Chapter,
): Volume[] {
  return volumes.map((vol) => ({ ...vol, chapters: vol.chapters.map(fn) }))
}

/** Return the id of the first chapter in the manuscript, or null if empty. */
function firstChapterId(universe: Universe): string | null {
  for (const vol of universe.volumes) {
    if (vol.chapters.length > 0) return vol.chapters[0].id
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
    activeChapterId: 'ch-12',
    codexEntityId: 'ent-marek',
    selectedEntityId: null,
    highlightedSnippet: null,
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState
    const parsed = JSON.parse(raw) as Partial<StudioState> & { activeSceneId?: string }
    const universe = parsed.universe ? migrateUniverse(parsed.universe) : undefined
    if (universe && Array.isArray(universe.relationships)) {
      const chapterId =
        (parsed.activeChapterId && getAllChapters(universe).some((c) => c.id === parsed.activeChapterId)
          ? parsed.activeChapterId
          : null) ?? firstChapterId(universe)
      if (!chapterId) return defaultState
      return {
        universe,
        activeModule: parsed.activeModule ?? 'story',
        activeChapterId: chapterId,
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

    case 'OPEN_CHAPTER_IN_STORY':
      return {
        ...state,
        activeModule: 'story',
        activeChapterId: action.chapterId,
        selectedEntityId: null,
        highlightedSnippet: null,
      }

    case 'SELECT_CHAPTER':
      return {
        ...state,
        activeChapterId: action.chapterId,
        selectedEntityId: null,
        highlightedSnippet: null,
      }

    case 'UPDATE_CHAPTER_CONTENT': {
      const volumes = mapVolumes(state.universe.volumes, (ch) =>
        ch.id === action.chapterId ? { ...ch, contentHtml: action.contentHtml } : ch,
      )
      return {
        ...state,
        universe: { ...state.universe, volumes },
      }
    }

    case 'LINK_ENTITY_TO_CHAPTER': {
      const volumes = mapVolumes(state.universe.volumes, (ch) => {
        if (ch.id !== action.chapterId) return ch
        if (ch.linkedEntityIds.includes(action.entityId)) return ch
        return {
          ...ch,
          linkedEntityIds: [...ch.linkedEntityIds, action.entityId],
        }
      })
      return {
        ...state,
        universe: { ...state.universe, volumes },
      }
    }

    case 'CREATE_AND_LINK_ENTITY': {
      const entities = [...state.universe.entities, action.entity]
      const volumes = mapVolumes(state.universe.volumes, (ch) =>
        ch.id === action.chapterId
          ? {
              ...ch,
              linkedEntityIds: [...ch.linkedEntityIds, action.entity.id],
            }
          : ch,
      )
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
      const globalNumber = getAllChapters(state.universe).length + 1
      const volumes = state.universe.volumes.map((vol) => {
        if (vol.id !== action.volumeId) return vol
        return {
          ...vol,
          chapters: [
            ...vol.chapters,
            makeChapter(
              chapterId,
              vol.chapters.length + 1,
              action.title?.trim() || `Chapter ${globalNumber}`,
            ),
          ],
        }
      })
      return {
        ...state,
        universe: renumber({ ...state.universe, volumes }),
        activeChapterId: chapterId,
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

    case 'DELETE_VOLUME': {
      const volumes = state.universe.volumes.filter((vol) => vol.id !== action.volumeId)
      if (volumes.length === 0) return state
      const removedChapterIds = state.universe.volumes
        .filter((vol) => vol.id === action.volumeId)
        .flatMap((vol) => vol.chapters.map((ch) => ch.id))
      const nextUniverse = renumber({ ...state.universe, volumes })
      const stillActive = !removedChapterIds.includes(state.activeChapterId)
      return {
        ...state,
        universe: nextUniverse,
        activeChapterId: stillActive
          ? state.activeChapterId
          : firstChapterId(nextUniverse) ?? state.activeChapterId,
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
      const nextUniverse = renumber({ ...state.universe, volumes })
      const stillActive = state.activeChapterId !== action.chapterId
      return {
        ...state,
        universe: nextUniverse,
        activeChapterId: stillActive
          ? state.activeChapterId
          : firstChapterId(nextUniverse) ?? state.activeChapterId,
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

      const volumes = mapVolumes(state.universe.volumes, (ch) => {
        if (ch.id !== target.chapterId) return ch
        const updatedHtml =
          action.resolution === 'accepted'
            ? ch.contentHtml.replace(target.targetSnippet, target.proposedReplacement)
            : ch.contentHtml
        const hasRemainingOpen = findings.some(
          (f) => f.chapterId === ch.id && f.status === 'open',
        )
        return {
          ...ch,
          contentHtml: updatedHtml,
          status: hasRemainingOpen ? 'flagged' : 'revised',
        }
      })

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
        for (const ch of getAllChapters(state.universe)) {
          const isLinked = ch.linkedEntityIds.includes(action.entityId)
          if (!isLinked) continue

          const alreadyFlaggedForEntity = findings.some(
            (f) =>
              f.chapterId === ch.id &&
              f.status === 'open' &&
              f.title.toLowerCase().includes(targetEntity.name.toLowerCase()),
          )
          if (alreadyFlaggedForEntity) continue

          const snippet = extractSentenceForName(ch.contentHtml, targetEntity.name)
          addedFindings.push({
            id: `${prefix}${ch.id}`,
            chapterId: ch.id,
            category: 'Character Continuity',
            severity: 'high',
            title: `${targetEntity.name} is marked Deceased, but appears in Chapter ${ch.number}`,
            description: `Codex status for ${targetEntity.name} was updated to Deceased, yet they are still active in "${ch.title}".`,
            citations: [`Codex · ${targetEntity.name}`, `Ch. ${ch.number} · ${ch.title}`],
            targetSnippet: snippet,
            proposedReplacement: `[Revise ${targetEntity.name}'s appearance in Chapter ${ch.number} to reflect their death.]`,
            status: 'open',
          })
        }
        findings = [...addedFindings, ...findings]
      }

      const volumes = mapVolumes(state.universe.volumes, (ch) => {
        const hasOpen = findings.some((f) => f.chapterId === ch.id && f.status === 'open')
        const nextStatus: ChapterStatus = hasOpen ? 'flagged' : 'revised'
        return {
          ...ch,
          status: nextStatus,
        }
      })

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
        activeChapterId: 'ch-12',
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
          activeChapterId: state.activeChapterId,
        }),
      )
    } catch {
      // Ignore storage quota errors
    }
  }, [state.universe, state.activeChapterId])

  return <StudioContext.Provider value={{ state, dispatch }}>{children}</StudioContext.Provider>
}
