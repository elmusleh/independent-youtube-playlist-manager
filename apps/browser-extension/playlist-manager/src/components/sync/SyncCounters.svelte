<script lang="ts">
  import Fa from "svelte-fa";
  import { faClock, faLink, faLayerGroup } from "@fortawesome/free-solid-svg-icons";
  import SyncDevicesModal from "./SyncDevicesModal.svelte";
  import {
    removeSyncedDeviceLocally,
    type ParsedDeviceInfo,
  } from "../../services/sync/device-info.js";
  import type { DeviceRecord } from "../../services/sync/adapters/devices.js";
  import type { LocalSyncInventory } from "../../services/sync/sync-report.js";
  import type { SyncContentSelection } from "../../services/sync/sync-config.js";
  import { toast } from "../../stores/toast.js";

  let {
    syncIsOn,
    isSyncing,
    lastSyncedAt,
    knownDevices,
    formatWhen,
    inventory = null,
    content = null,
    devices = [],
    localDeviceId = null,
    onAfterRemoveDevice,
    onRotateKey,
    onLog,
  }: {
    syncIsOn: boolean;
    isSyncing: boolean;
    lastSyncedAt: number | null;
    knownDevices: number;
    formatWhen: (ts: number | null) => string;
    inventory?: LocalSyncInventory | null;
    content?: SyncContentSelection | null;
    devices?: DeviceRecord[];
    localDeviceId?: string | null;
    onAfterRemoveDevice?: () => Promise<void> | void;
    onRotateKey?: () => void;
    onLog?: (message: string, type?: "info" | "success" | "error" | "warning") => void;
  } = $props();

  let devicesModalOpen = $state(false);

  async function handleRemoveDevice(device: ParsedDeviceInfo) {
    try {
      await removeSyncedDeviceLocally(device.deviceId, localDeviceId);
      const msg = `Removed "${device.label}" (${device.shortId}) — syncing removal to other devices…`;
      onLog?.(msg, "info");
      toast.show(msg, "success");
      await onAfterRemoveDevice?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      onLog?.(`Failed to remove device: ${msg}`, "error");
      toast.show(`Failed to remove device: ${msg}`, "error");
    }
  }

  const scopeSummary = $derived.by(() => {
    if (!content) return "";
    const parts: string[] = [];
    if (content.playlists !== false) {
      parts.push(inventory ? `Playlists (${inventory.playlistsCount})` : "Playlists");
    }
    if (content.history === true) {
      parts.push(inventory ? `History (${inventory.historyCount})` : "History");
    }
    if (content.settings === true) {
      parts.push("Settings & Pinned");
    }
    return parts.length > 0 ? parts.join(" · ") : "Device presence only";
  });
</script>

{#if syncIsOn && !isSyncing}
  <section class="last-sync-summary">
    <span class="summary-item">
      <Fa icon={faClock} />
      <span>
        Last full sync:
        <strong>{lastSyncedAt ? formatWhen(lastSyncedAt) : "Never (ready for first sync)"}</strong>
      </span>
    </span>
    {#if knownDevices > 0 || lastSyncedAt}
      <button
        type="button"
        class="devices-note devices-trigger"
        aria-haspopup="dialog"
        title="View and manage connected devices"
        onclick={() => (devicesModalOpen = true)}
      >
        <Fa icon={faLink} />
        <span>
          {knownDevices > 1 ? `${knownDevices} devices connected` : "1 device connected"}
        </span>
      </button>
    {:else}
      <span class="devices-note">
        <Fa icon={faLink} />
        Awaiting first sync
      </span>
    {/if}
    {#if scopeSummary}
      <span class="scope-note">
        <Fa icon={faLayerGroup} /> Will sync: <strong>{scopeSummary}</strong>
      </span>
    {/if}
  </section>
{/if}

<SyncDevicesModal
  bind:display={devicesModalOpen}
  {devices}
  {localDeviceId}
  {lastSyncedAt}
  {formatWhen}
  onRemoveDevice={handleRemoveDevice}
  {onRotateKey}
/>

<style>
  .last-sync-summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem 1.25rem;
    padding: 0.75rem 1rem;
    background: var(--muted, #f9fafb);
    border: 1px solid var(--border, #e5e7eb);
    border-radius: 8px;
    margin-bottom: 1rem;
    font-size: 0.875rem;
    color: var(--muted-foreground, #6b7280);
  }
  .summary-item,
  .devices-note,
  .scope-note {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .last-sync-summary strong {
    color: var(--foreground, #111);
  }
  .devices-note {
    color: var(--accent, #3b82f6);
  }
  .devices-trigger {
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
    text-decoration-color: transparent;
    transition: text-decoration-color 0.15s ease;
  }
  .devices-trigger:hover,
  .devices-trigger:focus-visible {
    text-decoration-color: currentColor;
  }
</style>
