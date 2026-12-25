<script lang="ts">
  import Fa from "svelte-fa";
  import { faCodeMerge, faCloudArrowDown } from "@fortawesome/free-solid-svg-icons";
  import Modal from "../Modal.svelte";
  import SimpleButton from "../SimpleButton.svelte";
  import type { InitialSyncMode } from "../../services/sync/sync-config.js";

  let {
    display = $bindable(false),
    localCount = 0,
    onSelectMode,
  }: {
    display: boolean;
    localCount: number;
    onSelectMode: (mode: InitialSyncMode) => void | Promise<void>;
  } = $props();

  function choose(mode: InitialSyncMode) {
    display = false;
    onSelectMode(mode);
  }
</script>

<Modal
  bind:display
  title="Existing Local Playlists Found"
  size="small"
  onclose={() => (display = false)}
>
  <p class="join-intro">
    This device already has <strong>{localCount}</strong> local playlist{localCount === 1
      ? ""
      : "s"}. Choose how to handle them on your first sync:
  </p>

  <div class="join-options">
    <button type="button" class="join-card recommended" onclick={() => choose("merge")}>
      <span class="join-icon"><Fa icon={faCodeMerge} fw /></span>
      <span class="join-body">
        <span class="join-title">
          Merge with cloud <span class="join-badge">Recommended</span>
        </span>
        <span class="join-desc">
          Combines local and cloud playlists while automatically deduplicating matching playlists so
          identical copies are not duplicated.
        </span>
      </span>
    </button>

    <button type="button" class="join-card" onclick={() => choose("replace-local")}>
      <span class="join-icon"><Fa icon={faCloudArrowDown} fw /></span>
      <span class="join-body">
        <span class="join-title">Replace this device with cloud</span>
        <span class="join-desc">
          Saves a local safety backup first, then mirrors the cloud space cleanly. Ideal after
          reinstalling the extension.
        </span>
      </span>
    </button>
  </div>

  {#snippet footer()}
    <div class="dialog-actions">
      <SimpleButton secondary onclick={() => (display = false)}>Cancel</SimpleButton>
    </div>
  {/snippet}
</Modal>

<style>
  .join-intro {
    margin: 0 0 12px;
    font-size: 0.9rem;
    color: var(--color-text-secondary);
    line-height: 1.45;
  }
  .join-options {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .join-card {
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
  .join-card.recommended {
    border-color: var(--color-brand-primary);
  }
  .join-card:hover,
  .join-card:focus-visible {
    border-color: var(--color-brand-primary);
    background: var(--color-bg-hover);
    outline: none;
  }
  .join-icon {
    font-size: 1.15rem;
    color: var(--color-brand-primary);
    padding-top: 2px;
    flex-shrink: 0;
  }
  .join-body {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .join-title {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-weight: 600;
    font-size: 0.95rem;
  }
  .join-badge {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    padding: 2px 6px;
    border-radius: var(--radius-sm);
    background: var(--color-bg-tertiary);
    color: var(--color-brand-info);
  }
  .join-desc {
    font-size: 0.82rem;
    color: var(--color-text-secondary);
    line-height: 1.4;
  }
  .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
</style>
