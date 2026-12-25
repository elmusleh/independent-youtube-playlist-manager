<script lang="ts">
  import Fa from "svelte-fa";
  import { faCheck } from "@fortawesome/free-solid-svg-icons";
  import type { PlaylistWatchProgressInfo, WatchProgressInfo } from "../../utils/watch-progress";

  let {
    progress = null,
    mode = "badge",
    showPlaytime = true,
    labelOverride = undefined,
  }: {
    progress?: WatchProgressInfo | PlaylistWatchProgressInfo | null;
    mode?: "badge" | "bar";
    showPlaytime?: boolean;
    labelOverride?: string;
  } = $props();

  const compactPlaytime = $derived(
    progress && "compactPlaytime" in progress ? progress.compactPlaytime : ""
  );
  const badgeText = $derived(labelOverride ?? progress?.label ?? "");
</script>

{#if progress}
  {#if mode === "bar" && progress.percent > 0}
    <span class="watch-bar-track" aria-hidden="true">
      <span
        class={["watch-bar-fill", progress.isCompleted && "completed"]}
        style={`width:${progress.percent}%`}
      ></span>
    </span>
  {:else if mode === "badge"}
    <span class={["watch-pill", progress.isCompleted && "completed"]} title={progress.tooltip}>
      {#if progress.isCompleted}<Fa icon={faCheck} fw />{/if}
      <span>
        {badgeText}{#if showPlaytime && !progress.isCompleted && compactPlaytime}
          · {compactPlaytime}
        {/if}
      </span>
    </span>
  {/if}
{/if}

<style>
  .watch-pill {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 1px 6px;
    border-radius: 999px;
    font-size: 0.72rem;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    flex-shrink: 0;
    background: var(--color-bg-tertiary);
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border-primary);
  }
  .watch-pill.completed {
    background: rgba(16, 185, 129, 0.14);
    color: #059669;
    border-color: rgba(16, 185, 129, 0.35);
  }
  :global([data-theme="dark"]) .watch-pill.completed {
    color: #34d399;
  }
  .watch-bar-track {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 3px;
    z-index: 2;
    background: rgba(0, 0, 0, 0.38);
    pointer-events: none;
  }
  .watch-bar-fill {
    display: block;
    height: 100%;
    background: #ef4444;
  }
  .watch-bar-fill.completed {
    background: #10b981;
  }
</style>
