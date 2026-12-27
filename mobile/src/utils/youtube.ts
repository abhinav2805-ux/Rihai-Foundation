/** The 11-character id from a YouTube link. The server checks it again (backend/src/rules/training.ts). */
export function youtubeId(text: string): string | null {
  const value = text.trim();
  const found = value.match(
    /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:shorts\/|embed\/|live\/|watch\?(?:[^#]*&)?v=))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/
  );
  return found?.[1] ?? null;
}
