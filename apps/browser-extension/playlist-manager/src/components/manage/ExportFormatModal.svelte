<script lang="ts">
  import Fa from "svelte-fa";
  import { faFileCode, faFileCsv, faListUl } from "@fortawesome/free-solid-svg-icons";
  import Modal from "../Modal.svelte";
  import type { PlaylistExportFormat } from "../../services/playlist-export";

  let {
    display = $bindable(false),
    playlistCount = 0,
    onSelectFormat,
  }: {
    display: boolean;
    playlistCount: number;
    onSelectFormat: (format: PlaylistExportFormat) => void;
  } = $props();

  const formats: Array<{
    id: PlaylistExportFormat;
    label: string;
    ext: string;
    desc: string;
    icon: any;
  }> = [
    {
      id: "json",
      label: "JSON",
      ext: ".json",
      desc: "Lossless backup with full cached metadata (best for re-importing into IYPM).",
      icon: faFileCode,
    },
    {
      id: "csv",
      label: "CSV Spreadsheet",
      ext: ".csv",
      desc: "Table of titles, channels, durations, views, and URLs for Excel or Sheets.",
      icon: faFileCsv,
    },
    {
      id: "m3u",
      label: "M3U Playlist",
      ext: ".m3u",
      desc: "Standard #EXTM3U playlist playable in VLC, mpv, Kodi, and yt-dlp.",
      icon: faListUl,
    },
  ];

  function pick(format: PlaylistExportFormat) {
    display = false;
    onSelectFormat(format);
  }
</script>

<Modal bind:display title="Choose Export Format" size="small" onclose={() => (display = false)}>
  <p class="export-intro">
    Exporting {playlistCount} playlist{playlistCount !== 1 ? "s" : ""}. Choose a file format:
  </p>
  <div class="export-format-list">
    {#each formats as fmt (fmt.id)}
      <button type="button" class="export-format-card" onclick={() => pick(fmt.id)}>
        <span class="export-format-icon"><Fa icon={fmt.icon} fw /></span>
        <span class="export-format-body">
          <span class="export-format-title">
            {fmt.label} <span class="export-format-ext">{fmt.ext}</span>
          </span>
          <span class="export-format-desc">{fmt.desc}</span>
        </span>
      </button>
    {/each}
  </div>
</Modal>

<style>
  .export-intro {
    margin: 0 0 12px;
    font-size: 0.9rem;
    color: var(--color-text-secondary);
  }
  .export-format-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .export-format-card {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
    text-align: left;
    padding: 12px;
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-md);
    background: var(--color-bg-secondary);
    color: var(--color-text-primary);
    cursor: pointer;
    transition:
      border-color 0.15s,
      background-color 0.15s;
  }
  .export-format-card:hover,
  .export-format-card:focus-visible {
    border-color: var(--color-brand-primary);
    background: var(--color-bg-hover);
    outline: none;
  }
  .export-format-icon {
    font-size: 1.2rem;
    color: var(--color-brand-primary);
    padding-top: 2px;
    flex-shrink: 0;
  }
  .export-format-body {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .export-format-title {
    font-weight: 600;
    font-size: 0.95rem;
  }
  .export-format-ext {
    font-weight: 500;
    font-size: 0.8rem;
    color: var(--color-text-secondary);
  }
  .export-format-desc {
    font-size: 0.82rem;
    color: var(--color-text-secondary);
    line-height: 1.35;
  }
</style>
