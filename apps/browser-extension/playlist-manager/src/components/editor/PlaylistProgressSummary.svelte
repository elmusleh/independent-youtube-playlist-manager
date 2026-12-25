<script lang="ts">
  import Fa from "svelte-fa";
  import { faClock } from "@fortawesome/free-solid-svg-icons";
  import WatchProgressBadge from "./WatchProgressBadge.svelte";
  import type { PlaylistWatchProgressInfo } from "../../utils/watch-progress";

  let { progress = null }: { progress?: PlaylistWatchProgressInfo | null } = $props();
</script>

{#if progress}
  <div class="playlist-progress-summary" title={progress.tooltip}>
    <div class="summary-meta">
      <WatchProgressBadge
        {progress}
        mode="badge"
        showPlaytime={false}
        labelOverride={progress.summaryLabel}
      />
      {#if progress.playtimeLabel}
        <span class="summary-playtime">
          <Fa icon={faClock} fw />
          <span>{progress.playtimeLabel}</span>
        </span>
      {/if}
    </div>
    <div class="summary-track" aria-hidden="true">
      <span
        class={["summary-fill", progress.isCompleted && "completed"]}
        style={`width:${progress.percent}%`}
      ></span>
    </div>
  </div>
{/if}

<style>
  .playlist-progress-summary {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-4);
    background: var(--color-bg-secondary);
    border-bottom: 1px solid var(--color-border-primary);
    flex-wrap: wrap;
  }
  .summary-meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
    font-size: var(--font-size-xs);
  }
  .summary-playtime {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--color-text-muted);
    font-weight: 500;
  }
  .summary-track {
    flex: 1 1 120px;
    min-width: 80px;
    height: 4px;
    border-radius: 999px;
    background: var(--color-bg-tertiary);
    overflow: hidden;
  }
  .summary-fill {
    display: block;
    height: 100%;
    background: #ef4444;
  }
  .summary-fill.completed {
    background: #10b981;
  }
</style>
