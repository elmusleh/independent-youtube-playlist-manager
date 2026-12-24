<script lang="ts">
  import Fa from "svelte-fa";
  import { faBoxArchive, faTrash } from "@fortawesome/free-solid-svg-icons";
  import SimpleButton from "../SimpleButton.svelte";
  import { requestConfirm } from "../../stores/confirmation";
  import type { Playlist } from "../../types/model";

  let {
    playlist,
    videoCount = 0,
    isPlaylistBuilder = false,
  }: {
    playlist?: Playlist;
    videoCount?: number;
    isPlaylistBuilder?: boolean;
  } = $props();

  const canManage = $derived(
    Boolean(playlist?.id && playlist.id !== "new" && playlist.id !== "WL" && !isPlaylistBuilder)
  );

  function openInManage() {
    if (!playlist?.id) return;
    location.hash = `#/manage?select=${encodeURIComponent(playlist.id)}`;
  }

  function confirmDeletePlaylist() {
    if (!playlist?.id) return;
    const target = playlist;
    const title = target.title || "Untitled Playlist";
    requestConfirm({
      title: "Delete Playlist?",
      message: `Permanently delete "${title}" (${videoCount} video${videoCount !== 1 ? "s" : ""})? This cannot be undone.`,
      color: "danger",
      confirmLabel: "Delete",
      onConfirm: async () => {
        try {
          await window.removePlaylist(target);
          window.success(`Deleted "${title}".`);
          location.hash = "#/saved";
        } catch (err) {
          window.error(
            "Failed to delete playlist: " + (err instanceof Error ? err.message : String(err))
          );
        }
      },
    });
  }
</script>

{#if canManage}
  <SimpleButton secondary onclick={openInManage} title="Open in Manage Playlists (pre-selected)">
    <Fa icon={faBoxArchive} fw />
    <span style="white-space: nowrap;">Manage</span>
  </SimpleButton>
  <SimpleButton secondary iconOnly onclick={confirmDeletePlaylist} title="Delete this playlist">
    <Fa icon={faTrash} fw />
  </SimpleButton>
{/if}
