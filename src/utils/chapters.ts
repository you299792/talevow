import type { Chapter, Universe } from '../types/studio'

/** Flatten all chapters across every volume in reading order. */
export function getAllChapters(universe: Universe): Chapter[] {
  return universe.volumes.flatMap((vol) => vol.chapters)
}

/** Find a chapter by id across all volumes. */
export function findChapter(universe: Universe, chapterId: string): Chapter | undefined {
  for (const vol of universe.volumes) {
    const ch = vol.chapters.find((c) => c.id === chapterId)
    if (ch) return ch
  }
  return undefined
}

/** Return the id of the first chapter in the manuscript, or null if empty. */
export function firstChapterId(universe: Universe): string | null {
  for (const vol of universe.volumes) {
    if (vol.chapters.length > 0) return vol.chapters[0].id
  }
  return null
}

/** Total number of chapters across every volume. */
export function countChapters(universe: Universe): number {
  return getAllChapters(universe).length
}
