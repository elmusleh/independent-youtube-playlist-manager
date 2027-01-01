export function isYouTubePlaylistId(id: string | undefined): boolean {
  return (
    typeof id === "string" &&
    (id.startsWith("PL") || id === "WL" || id === "LIKED" || id === "UPLOADS")
  );
}
