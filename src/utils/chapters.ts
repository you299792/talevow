import type { Chapter, Universe } from '../types/studio'

/** Flatten all chapters across every volume in reading order. */
export function getAllChapters(universe: Universe): Chapter[] {
  return universe.volumes.flatMap((vol) => vol.chapters)
}

/** Find the chapter that contains the given scene id, if any. */
export function findChapterForScene(universe: Universe, sceneId: string): Chapter | undefined {
  for (const vol of universe.volumes) {
    for (const ch of vol.chapters) {
      if (ch.scenes.some((sc) => sc.id === sceneId)) return ch
    }
  }
  return undefined
}

/** Totals scenes + words across the whole manuscript. */
export function countChapters(universe: Universe): number {
  return getAllChapters(universe).length
}
