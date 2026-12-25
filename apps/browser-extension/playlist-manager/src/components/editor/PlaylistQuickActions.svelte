<script lang="ts">
  import Fa from "svelte-fa";
  import { faBoxArchive } from "@fortawesome/free-solid-svg-icons";
  import SimpleButton from "../SimpleButton.svelte";
  import type { Playlist } from "../../types/model";

  let {
    playlist,
    isPlaylistBuilder = false,
  }: {
    playlist?: Playlist;
    isPlaylistBuilder?: boolean;
  } = $props();

  const canManage = $derived(
    Boolean(playlist?.id && playlist.id !== "new" && playlist.id !== "WL" && !isPlaylistBuilder)
  );

  function openInManage() {
    if (!playlist?.id) return;
    location.hash = `#/manage?select=${encodeURIComponent(playlist.id)}`;
  }
</script>

{#if canManage}
  <SimpleButton secondary onclick={openInManage} title="Open in Manage Playlists (pre-selected)">
    <Fa icon={faBoxArchive} fw />
    <span style="white-space: nowrap;">Manage</span>
  </SimpleButton>
{/if}
