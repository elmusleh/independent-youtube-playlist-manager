<script lang="ts">
  import Fa from "svelte-fa";
  import {
    faDesktop,
    faMobileScreenButton,
    faTrash,
    faShieldHalved,
    faArrowsRotate,
  } from "@fortawesome/free-solid-svg-icons";
  import Modal from "../Modal.svelte";
  import SimpleButton from "../SimpleButton.svelte";
  import {
    buildConnectedDeviceList,
    STALE_DEVICE_DAYS,
    type ParsedDeviceInfo,
  } from "../../services/sync/device-info.js";
  import type { DeviceRecord } from "../../services/sync/adapters/devices.js";

  let {
    display = $bindable(false),
    devices = [],
    localDeviceId = null,
    lastSyncedAt = null,
    formatWhen,
    onRemoveDevice,
    onRotateKey,
  }: {
    display: boolean;
    devices: DeviceRecord[];
    localDeviceId: string | null;
    lastSyncedAt: number | null;
    formatWhen: (ts: number | null) => string;
    onRemoveDevice?: (device: ParsedDeviceInfo) => Promise<void> | void;
    onRotateKey?: () => void;
  } = $props();

  let confirmingId = $state<string | null>(null);
  let removingId = $state<string | null>(null);

  const parsedDevices = $derived(buildConnectedDeviceList(devices, localDeviceId, lastSyncedAt));

  $effect(() => {
    if (!display) confirmingId = null;
  });

  async function confirmRemove(device: ParsedDeviceInfo) {
    if (!onRemoveDevice || removingId) return;
    removingId = device.deviceId;
    try {
      await onRemoveDevice(device);
      confirmingId = null;
    } finally {
      removingId = null;
    }
  }

  function handleRotate() {
    display = false;
    onRotateKey?.();
  }
</script>

<Modal bind:display title="Connected Devices" size="standard" onclose={() => (display = false)}>
  <p class="devices-intro">
    <strong>{parsedDevices.length}</strong> device{parsedDevices.length === 1 ? "" : "s"} registered in
    this sync space.
  </p>

  <ul class="devices-list">
    {#each parsedDevices as dev (dev.deviceId)}
      <li class="device-row">
        <span class="device-icon" aria-hidden="true">
          <Fa icon={dev.kind === "mobile" ? faMobileScreenButton : faDesktop} fw />
        </span>
        <div class="device-meta">
          <div class="device-title">
            <span>{dev.label}</span>
            {#if dev.isCurrent}
              <span class="pill current">This device</span>
            {:else if dev.isStale}
              <span class="pill stale" title={`Not seen in over ${STALE_DEVICE_DAYS} days`}>
                Inactive
              </span>
            {/if}
          </div>
          <span class="device-sub">
            Last seen: {dev.lastSeen ? formatWhen(dev.lastSeen) : "Unknown"} · ID:
            <code>{dev.shortId}</code>
          </span>
        </div>
        {#if !dev.isCurrent && onRemoveDevice}
          <div class="device-actions">
            {#if confirmingId === dev.deviceId}
              <SimpleButton
                secondary
                disabled={removingId === dev.deviceId}
                onclick={() => (confirmingId = null)}
              >
                Cancel
              </SimpleButton>
              <SimpleButton
                danger
                disabled={removingId === dev.deviceId}
                onclick={() => confirmRemove(dev)}
              >
                {removingId === dev.deviceId ? "Removing…" : "Confirm"}
              </SimpleButton>
            {:else}
              <SimpleButton
                secondary
                disabled={!!removingId}
                title="Remove this inactive device from your synced device list"
                onclick={() => (confirmingId = dev.deviceId)}
              >
                <Fa icon={faTrash} fw /> Remove
              </SimpleButton>
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>

  <div class="e2ee-note">
    <div class="e2ee-note-head">
      <Fa icon={faShieldHalved} fw />
      <strong>Removing vs. revoking access</strong>
    </div>
    <p>
      <strong>Remove</strong> clears uninstalled or inactive devices across all synced browsers.
      Because sync is end-to-end encrypted with a shared key, removing a listing does not lock out
      an active or lost device — use <strong>Rotate sync key</strong> to revoke its access permanently.
    </p>
    {#if onRotateKey}
      <SimpleButton secondary onclick={handleRotate}>
        <Fa icon={faArrowsRotate} fw /> Rotate sync key
      </SimpleButton>
    {/if}
  </div>

  {#snippet footer()}
    <div class="dialog-actions">
      <SimpleButton secondary onclick={() => (display = false)}>Close</SimpleButton>
    </div>
  {/snippet}
</Modal>

<style>
  .devices-intro {
    margin: 0 0 12px;
    font-size: 0.88rem;
    color: var(--color-text-secondary);
  }
  .devices-list {
    list-style: none;
    margin: 0 0 14px;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 280px;
    overflow-y: auto;
  }
  .device-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    padding: 10px 12px;
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-md);
    background: var(--color-bg-secondary);
    color: var(--color-text-primary);
  }
  .device-icon {
    font-size: 1.1rem;
    color: var(--color-brand-info);
    flex-shrink: 0;
  }
  .device-meta {
    flex: 1 1 180px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .device-title {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-weight: 600;
    font-size: 0.9rem;
  }
  .device-sub {
    font-size: 0.78rem;
    color: var(--color-text-secondary);
  }
  .device-actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .pill {
    font-size: 0.7rem;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: var(--radius-pill);
    background: var(--color-bg-tertiary);
  }
  .pill.current {
    color: var(--color-brand-success);
  }
  .pill.stale {
    color: var(--color-warning-text);
  }
  .e2ee-note {
    padding: 10px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-primary);
    background: var(--color-bg-secondary);
    font-size: 0.8rem;
    color: var(--color-text-secondary);
  }
  .e2ee-note-head {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--color-text-primary);
    margin-bottom: 4px;
  }
  .e2ee-note p {
    margin: 0 0 8px;
    line-height: 1.4;
  }
  .dialog-actions {
    display: flex;
    justify-content: flex-end;
  }
</style>
