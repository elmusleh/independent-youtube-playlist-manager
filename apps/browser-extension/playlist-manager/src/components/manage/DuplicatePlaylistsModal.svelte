<script lang="ts">
  import Fa from "svelte-fa";
  import { faTrash, faCheckCircle } from "@fortawesome/free-solid-svg-icons";
  import Modal from "../Modal.svelte";
  import SimpleButton from "../SimpleButton.svelte";
  import type { Playlist } from "../../types/model";
  import type { DuplicatePlaylistGroup } from "../../services/playlist-dedup";

  let {
    display = $bindable(false),
    groups = [],
    onClean,
  }: {
    display: boolean;
    groups: DuplicatePlaylistGroup[];
    onClean: (toDelete: Playlist[]) => Promise<void> | void;
  } = $props();

  let selectedKeys = $state(new Set<string>());
  let cleaning = $state(false);

  $effect(() => {
    if (display) {
      selectedKeys = new Set(groups.map((g) => g.key));
    }
  });

  const selectedDuplicates = $derived(
    groups.filter((g) => selectedKeys.has(g.key)).flatMap((g) => g.duplicates)
  );
  const totalDuplicates = $derived(groups.reduce((sum, g) => sum + g.duplicates.length, 0));

  function toggleGroup(key: string) {
    const next = new Set(selectedKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    selectedKeys = next;
  }

  async function handleConfirm() {
    if (selectedDuplicates.length === 0 || cleaning) return;
    cleaning = true;
    try {
      await onClean(selectedDuplicates);
      display = false;
    } finally {
      cleaning = false;
    }
  }
</script>

<Modal
  bind:display
  title="Clean Duplicate Local Playlists"
  size="standard"
  onclose={() => (display = false)}
>
  {#if groups.length === 0}
    <div class="dedup-empty">
      <Fa icon={faCheckCircle} />
      <p>No exact duplicate local playlists found.</p>
    </div>
  {:else}
    <p class="dedup-intro">
      Found <strong>{totalDuplicates}</strong> exact duplicate playlist{totalDuplicates === 1
        ? ""
        : "s"} across <strong>{groups.length}</strong> group{groups.length === 1 ? "" : "s"}. Each
      selected group keeps one canonical copy (preferring pinned/favorite or earliest created) and
      removes the extra identical copies.
    </p>

    <div class="dedup-list">
      {#each groups as group (group.key)}
        <label class="dedup-row">
          <input
            type="checkbox"
            checked={selectedKeys.has(group.key)}
            onchange={() => toggleGroup(group.key)}
          />
          <span class="dedup-info">
            <span class="dedup-title">{group.title}</span>
            <span class="dedup-meta">
              {group.videoCount} video{group.videoCount === 1 ? "" : "s"} · Keeping 1 · Removing
              {group.duplicates.length} duplicate{group.duplicates.length === 1 ? "" : "s"}
            </span>
          </span>
        </label>
      {/each}
    </div>
  {/if}

  {#snippet footer()}
    <div class="dialog-actions">
      <SimpleButton secondary disabled={cleaning} onclick={() => (display = false)}>
        {groups.length === 0 ? "Close" : "Cancel"}
      </SimpleButton>
      {#if groups.length > 0}
        <SimpleButton
          danger
          disabled={selectedDuplicates.length === 0 || cleaning}
          onclick={handleConfirm}
        >
          <Fa icon={faTrash} fw />
          <span>
            {cleaning
              ? "Removing…"
              : `Remove ${selectedDuplicates.length} Duplicate${selectedDuplicates.length === 1 ? "" : "s"}`}
          </span>
        </SimpleButton>
      {/if}
    </div>
  {/snippet}
</Modal>

<style>
  .dedup-intro {
    margin: 0 0 12px;
    font-size: 0.88rem;
    color: var(--color-text-secondary);
    line-height: 1.45;
  }
  .dedup-empty {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 16px;
    border-radius: var(--radius-md);
    background: var(--color-bg-secondary);
    color: var(--color-brand-success);
    font-size: 0.92rem;
  }
  .dedup-empty p {
    margin: 0;
    color: var(--color-text-primary);
  }
  .dedup-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 320px;
    overflow-y: auto;
    padding-right: 4px;
  }
  .dedup-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-md);
    background: var(--color-bg-secondary);
    color: var(--color-text-primary);
    cursor: pointer;
  }
  .dedup-row:hover {
    background: var(--color-bg-hover);
  }
  .dedup-row input {
    margin-top: 3px;
    flex-shrink: 0;
  }
  .dedup-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .dedup-title {
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--color-text-primary);
  }
  .dedup-meta {
    font-size: 0.78rem;
    color: var(--color-text-secondary);
  }
  .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
</style>
