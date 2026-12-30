import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useStudio } from "../context/studioStore";
import type { SceneStatus } from "../types/studio";
import { countChapters } from "../utils/chapters";
import { countWordsFromHtml } from "../utils/text";

const STATUS_BADGE: Record<SceneStatus, { label: string; className: string }> =
  {
    revised: {
      label: "Revised",
      className: "bg-[var(--bg-hover)] text-[var(--text-secondary)]",
    },
    draft: {
      label: "Draft",
      className: "bg-[var(--accent-soft)] text-[var(--accent)]",
    },
    flagged: {
      label: "Flagged",
      className: "bg-[var(--warn-soft)] text-[var(--warn)]",
    },
  };

export function ManuscriptTree() {
  const { state, dispatch } = useStudio();
  const [collapsedVolumes, setCollapsedVolumes] = useState<
    Record<string, boolean>
  >({});
  const [collapsedChapters, setCollapsedChapters] = useState<
    Record<string, boolean>
  >({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const toggleVolume = (volumeId: string) => {
    setCollapsedVolumes((prev) => ({ ...prev, [volumeId]: !prev[volumeId] }));
  };

  const toggleChapter = (chapterId: string) => {
    setCollapsedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const totalWords = state.universe.volumes.reduce(
    (volSum, vol) =>
      volSum +
      vol.chapters.reduce(
        (chSum, ch) =>
          chSum +
          ch.scenes.reduce(
            (sSum, sc) => sSum + countWordsFromHtml(sc.contentHtml),
            0,
          ),
        0,
      ),
    0,
  );

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)]">
      <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
        <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Manuscript
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[var(--text-muted)]">
            {countChapters(state.universe)} ch.
          </span>
          <button
            type="button"
            title="Add volume"
            aria-label="Add volume"
            onClick={() => dispatch({ type: "CREATE_VOLUME" })}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto px-2 pb-3">
        {state.universe.volumes.map((volume) => {
          const isVolumeCollapsed = !!collapsedVolumes[volume.id];
          const volumeWords = volume.chapters.reduce(
            (vSum, ch) =>
              vSum +
              ch.scenes.reduce(
                (sSum, sc) => sSum + countWordsFromHtml(sc.contentHtml),
                0,
              ),
            0,
          );

          return (
            <div key={volume.id} className="space-y-0.5">
              <div className="group flex items-center gap-1 rounded-md px-1 py-1 hover:bg-[var(--bg-hover)]">
                <button
                  type="button"
                  onClick={() => toggleVolume(volume.id)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[11px] font-semibold tracking-wide text-[var(--text-primary)] uppercase"
                >
                  {isVolumeCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  )}
                  <span className="truncate">{volume.title}</span>
                </button>
                <button
                  type="button"
                  title={`Add chapter to ${volume.title}`}
                  aria-label="Add chapter"
                  onClick={() => {
                    setCollapsedVolumes((prev) => ({
                      ...prev,
                      [volume.id]: false,
                    }));
                    dispatch({ type: "CREATE_CHAPTER", volumeId: volume.id });
                  }}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
                >
                  <Plus className="h-3 w-3" />
                </button>
                {state.universe.volumes.length > 1 && (
                  <button
                    type="button"
                    title={
                      confirmDeleteId === volume.id
                        ? "Click again to delete volume and its chapters"
                        : "Delete volume"
                    }
                    aria-label="Delete volume"
                    onClick={() => {
                      if (confirmDeleteId === volume.id) {
                        dispatch({
                          type: "DELETE_VOLUME",
                          volumeId: volume.id,
                        });
                        setConfirmDeleteId(null);
                      } else {
                        setConfirmDeleteId(volume.id);
                      }
                    }}
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors ${
                      confirmDeleteId === volume.id
                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                        : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-rose-500"
                    }`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>

              {!isVolumeCollapsed && (
                <div className="space-y-1 border-l border-[var(--border-subtle)] pl-2">
                  {volume.chapters.length === 0 && (
                    <div className="px-2 py-1.5 text-[10px] text-[var(--text-muted)]">
                      No chapters yet
                      <span className="ml-1 text-[var(--text-muted)]">
                        · {volumeWords} words
                      </span>
                    </div>
                  )}

                  {volume.chapters.map((chapter) => {
                    const isChapterCollapsed = !!collapsedChapters[chapter.id];
                    const chapterWords = chapter.scenes.reduce(
                      (sSum, sc) => sSum + countWordsFromHtml(sc.contentHtml),
                      0,
                    );

                    return (
                      <div key={chapter.id} className="space-y-0.5">
                        <div className="group flex items-center gap-1 rounded-md px-1 py-1 hover:bg-[var(--bg-hover)]">
                          <button
                            type="button"
                            onClick={() => toggleChapter(chapter.id)}
                            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                          >
                            {isChapterCollapsed ? (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                            )}
                            <span className="truncate">
                              Ch. {chapter.number}: {chapter.title}
                            </span>
                          </button>
                          <button
                            type="button"
                            title={`Add scene to Chapter ${chapter.number}`}
                            aria-label="Add scene"
                            onClick={() => {
                              setCollapsedChapters((prev) => ({
                                ...prev,
                                [chapter.id]: false,
                              }));
                              dispatch({
                                type: "CREATE_SCENE",
                                chapterId: chapter.id,
                              });
                            }}
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title={
                              confirmDeleteId === chapter.id
                                ? "Click again to delete chapter"
                                : "Delete chapter"
                            }
                            aria-label="Delete chapter"
                            onClick={() => {
                              if (confirmDeleteId === chapter.id) {
                                dispatch({
                                  type: "DELETE_CHAPTER",
                                  chapterId: chapter.id,
                                });
                                setConfirmDeleteId(null);
                              } else {
                                setConfirmDeleteId(chapter.id);
                              }
                            }}
                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors ${
                              confirmDeleteId === chapter.id
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-rose-500"
                            }`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>

                        {!isChapterCollapsed && (
                          <div className="space-y-0.5 pl-3">
                            {chapter.scenes.length === 0 && (
                              <div className="px-2 py-1 text-[10px] text-[var(--text-muted)]">
                                No scenes · {chapterWords} words
                              </div>
                            )}
                            {chapter.scenes.map((scene) => {
                              const isActive = scene.id === state.activeSceneId;
                              const words = countWordsFromHtml(
                                scene.contentHtml,
                              );
                              const openWarnings =
                                state.universe.findings.filter(
                                  (f) =>
                                    f.sceneId === scene.id &&
                                    f.status === "open",
                                ).length;
                              const badge = STATUS_BADGE[scene.status];

                              return (
                                <div key={scene.id} className="group relative">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      dispatch({
                                        type: "SELECT_SCENE",
                                        sceneId: scene.id,
                                      })
                                    }
                                    className={`flex w-full flex-col gap-1 rounded-md px-2.5 py-2 text-left transition-colors ${
                                      isActive
                                        ? "bg-[var(--bg-elevated)] shadow-xs ring-1 ring-[var(--border-subtle)]"
                                        : "hover:bg-[var(--bg-hover)]"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span
                                        className={`truncate text-xs font-medium ${
                                          isActive
                                            ? "text-[var(--text-primary)]"
                                            : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
                                        }`}
                                      >
                                        {scene.title}
                                      </span>
                                      {openWarnings > 0 && (
                                        <span
                                          className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium text-[var(--warn)]"
                                          title={`${openWarnings} open continuity warning(s)`}
                                        >
                                          <ShieldAlert className="h-3 w-3" />
                                          {openWarnings}
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center justify-between">
                                      <span
                                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${badge.className}`}
                                      >
                                        {badge.label}
                                      </span>
                                      <span className="text-[10px] text-[var(--text-muted)]">
                                        {words} words
                                      </span>
                                    </div>
                                  </button>
                                  {confirmDeleteId === scene.id ? (
                                    <button
                                      type="button"
                                      title="Click again to delete scene"
                                      aria-label="Confirm delete scene"
                                      onClick={() => {
                                        dispatch({
                                          type: "DELETE_SCENE",
                                          sceneId: scene.id,
                                        });
                                        setConfirmDeleteId(null);
                                      }}
                                      className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      title="Delete scene"
                                      aria-label="Delete scene"
                                      onClick={() =>
                                        setConfirmDeleteId(scene.id)
                                      }
                                      className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--bg-elevated)] hover:text-rose-500"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-[var(--border-subtle)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
        Total draft: {totalWords.toLocaleString()} words
      </div>
    </aside>
  );
}
