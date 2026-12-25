<script lang="ts">
  import Fa from "svelte-fa";
  import {
    faShieldHalved,
    faCopy,
    faTrash,
    faInfoCircle,
    faArrowsRotate,
    faFingerprint,
    faQrcode,
  } from "@fortawesome/free-solid-svg-icons";
  import SimpleButton from "../SimpleButton.svelte";
  import SyncQrModal from "./SyncQrModal.svelte";
  import SyncKeyOnboarding from "./SyncKeyOnboarding.svelte";
  import SyncKeyAdvanced from "./SyncKeyAdvanced.svelte";
  import SyncJoinModeModal from "./SyncJoinModeModal.svelte";
  import { librarySnapshot } from "../../../../shared/storage-client.js";
  import {
    generateSyncKey,
    isValidSyncKey,
    formatSyncKey,
    SYNC_KEY_SYMBOLS,
  } from "../../services/sync/sync-key.js";
  import { generateKeyFingerprint, type KeyFingerprint } from "../../services/sync/fingerprint.js";
  import {
    isRelayConfigured,
    RELAY_SUPABASE_URL,
    type InitialSyncMode,
    type SyncConfig,
  } from "../../services/sync/sync-config.js";
  import { requestSyncHostPermission } from "../../services/sync/host-permissions.js";
  import {
    clearLocalSyncRuntimeState,
    resetSyncConfigCursors,
  } from "../../services/sync/sync-state-reset.js";
  import {
    captureSyncSafetyBackup,
    downloadSafetyBackupFile,
  } from "../../services/sync/sync-safety-backup.js";
  import { requestConfirm } from "../../stores/confirmation";

  let {
    config,
    onPersist,
    onLog,
    onRotate,
  }: {
    config: SyncConfig;
    onPersist: () => void | Promise<void>;
    onLog: (message: string, type?: "info" | "success" | "error" | "warning") => void;
    onRotate?: () => void | Promise<void>;
  } = $props();

  let keyInput = $state("");
  let keyError = $state<string | null>(null);
  let fingerprint = $state<KeyFingerprint | null>(null);
  let qrModalOpen = $state(false);
  let qrModalMode = $state<"view" | "scan">("view");
  let joinModalOpen = $state(false);
  let pendingJoinKey = $state<string | null>(null);
  let pendingLocalCount = $state(0);

  const hasSyncKey = $derived(!!config.syncKey);

  $effect(() => {
    const activeKey = config.syncKey;
    if (!activeKey) {
      fingerprint = null;
      return;
    }
    let cancelled = false;
    generateKeyFingerprint(activeKey)
      .then((fp) => {
        if (!cancelled) fingerprint = fp;
      })
      .catch(() => {
        if (!cancelled) fingerprint = null;
      });
    return () => {
      cancelled = true;
    };
  });

  function requestRelayAccessIfNeeded(): Promise<boolean> {
    if (!config.backends.includes("relay")) return Promise.resolve(true);
    const permissions =
      (globalThis as any).browser?.permissions || (globalThis as any).chrome?.permissions;
    if (!permissions) return Promise.resolve(true);
    return requestSyncHostPermission(RELAY_SUPABASE_URL, permissions);
  }

  async function commitSyncKey(
    formatted: string,
    mode: InitialSyncMode = "merge",
    logMessage?: string
  ) {
    const changed = config.syncKey !== formatted;
    config.syncKey = formatted;
    config.syncConfigVersion = 2;
    config.syncProtocolVersion = 2;
    config.legacyV2AcknowledgedAt = null;
    config.pendingInitialSyncMode = changed && mode === "replace-local" ? "replace-local" : null;
    if (config.backends.length === 0 && isRelayConfigured()) config.backends = ["relay"];
    const permissionPromise = requestRelayAccessIfNeeded();
    if (changed && mode === "replace-local") {
      await captureSyncSafetyBackup("Before replacing local library with cloud sync", {
        force: true,
      }).catch(() => {});
    }
    if (changed) {
      resetSyncConfigCursors(config, null);
      await clearLocalSyncRuntimeState(null);
    }
    await permissionPromise;
    keyInput = "";
    keyError = null;
    pendingJoinKey = null;
    await onPersist();
    onLog(
      logMessage ??
        (mode === "replace-local"
          ? 'Sync key saved (replace-local mode) — click "Sync now" to mirror cloud playlists'
          : 'Sync key saved — click "Sync now" to sync this device'),
      "success"
    );
  }

  async function applySyncKey(rawKey: string) {
    if (!isValidSyncKey(rawKey)) {
      keyError = `A sync key has ${SYNC_KEY_SYMBOLS} letters/digits, e.g. ABCDE-FGHJK-MNPQR-STVWX.`;
      onLog(keyError, "error");
      return;
    }
    const formatted = formatSyncKey(rawKey);
    if (config.syncKey !== formatted) {
      const snap = await librarySnapshot().catch(() => ({ playlists: [] }));
      if (snap.playlists.length > 0) {
        pendingJoinKey = formatted;
        pendingLocalCount = snap.playlists.length;
        joinModalOpen = true;
        return;
      }
    }
    await commitSyncKey(formatted, "merge");
  }

  function handleGenerateKey() {
    requestConfirm({
      title: "Create a new sync space?",
      message:
        "Only do this on your FIRST device. Every other device must scan or paste this same key to join.",
      color: "primary",
      confirmLabel: "Create key",
      onConfirm: () =>
        commitSyncKey(
          generateSyncKey(),
          "merge",
          "New sync key created — view QR or copy it to other devices"
        ),
    });
  }

  function copyKey() {
    navigator.clipboard.writeText(config.syncKey!).then(
      () => onLog("Sync key copied to clipboard", "success"),
      () => onLog("Could not copy — select manually", "error")
    );
  }

  function handleRemoveKey() {
    requestConfirm({
      title: "Remove sync key from this device?",
      message:
        "This device will stop syncing. A safety snapshot JSON file will be downloaded automatically so you never lose this device's current library state.",
      color: "danger",
      confirmLabel: "Download backup & remove key",
      onConfirm: async () => {
        try {
          const snap = await captureSyncSafetyBackup("Before removing sync key", { force: true });
          if (snap) downloadSafetyBackupFile(snap, "iypm-pre-disconnect-backup");
        } catch {
          // ignore error
        }
        await removeKey();
      },
    });
  }

  async function removeKey() {
    config.syncKey = null;
    config.syncProtocolVersion = null;
    config.legacyV2AcknowledgedAt = null;
    config.pendingInitialSyncMode = null;
    resetSyncConfigCursors(config, null);
    await clearLocalSyncRuntimeState(null);
    await onPersist();
    onLog("Sync key removed from this device", "warning");
  }
</script>

<!-- Sync Key Section -->
<section class="card sync-key-section">
  <h3><Fa icon={faShieldHalved} /> Sync Key</h3>
  <p class="sub-text">
    One encrypted key links all your devices into a shared sync space.
    <span class="warning">Keep it secret — losing it means remote data cannot be recovered.</span>
  </p>

  {#if hasSyncKey}
    <div class="key-display-wrapper">
      <div class="key-display">
        <div class="key-value-container">
          <code class="key-value">{config.syncKey}</code>
          <div class="key-quick-icons">
            <SimpleButton secondary iconOnly onclick={copyKey} title="Copy Sync Key to clipboard">
              <Fa icon={faCopy} />
            </SimpleButton>
            <SimpleButton
              secondary
              iconOnly
              onclick={() => {
                qrModalMode = "view";
                qrModalOpen = true;
              }}
              title="Show QR code for phone scanning"
            >
              <Fa icon={faQrcode} />
            </SimpleButton>
          </div>
        </div>
        {#if fingerprint}
          <div
            class="fingerprint-pill"
            title="Compare this fingerprint across devices to confirm both use the exact same key"
          >
            <Fa icon={faFingerprint} />
            <span>Key check:</span>
            <span class="fp-emoji">{fingerprint.emoji}</span>
            <code>{fingerprint.words}</code>
          </div>
        {/if}
      </div>
      <p class="key-hint">
        <Fa icon={faInfoCircle} /> Key is active. Click the <strong>QR icon</strong> to connect mobile
        devices instantly without typing.
      </p>
      <div class="key-manage-actions">
        <SimpleButton secondary className="danger" onclick={handleRemoveKey}>
          <Fa icon={faTrash} /> Remove key from this device
        </SimpleButton>
        {#if onRotate}
          <SimpleButton
            secondary
            title="Creates a new sync key and space from this device; previous space is kept"
            onclick={() => onRotate?.()}
          >
            <Fa icon={faArrowsRotate} /> Rotate sync key
          </SimpleButton>
        {/if}
      </div>

      <SyncKeyAdvanced {config} onPurged={removeKey} {onLog} />
    </div>
  {:else}
    <SyncKeyOnboarding
      bind:keyInput
      {keyError}
      onCreateSpace={handleGenerateKey}
      onScanQr={() => {
        qrModalMode = "scan";
        qrModalOpen = true;
      }}
      onSaveKey={() => applySyncKey(keyInput)}
    />
  {/if}
</section>

<SyncQrModal
  bind:open={qrModalOpen}
  mode={qrModalMode}
  syncKey={config.syncKey || ""}
  onScannedKey={(scanned) => applySyncKey(scanned)}
/>

<SyncJoinModeModal
  bind:display={joinModalOpen}
  localCount={pendingLocalCount}
  onSelectMode={(mode) => {
    if (pendingJoinKey) void commitSyncKey(pendingJoinKey, mode);
  }}
/>

<style>
  .sync-key-section .key-display {
    margin-top: 1rem;
  }
  .key-value-container {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin-bottom: 0.5rem;
  }
  .key-value {
    flex: 1 1 200px;
    min-width: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.875rem;
    padding: 0.5rem 0.75rem;
    background: var(--muted, #f3f4f6);
    border-radius: 6px;
    border: 1px solid var(--border, #e0e0e0);
    letter-spacing: 0.02em;
  }
  .key-quick-icons {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .key-hint {
    margin: 0.5rem 0 0.75rem;
    font-size: 0.8rem;
    color: var(--muted-foreground, #6b7280);
  }
  .key-manage-actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin-top: 0.5rem;
  }
  .fingerprint-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
    padding: 0.35rem 0.65rem;
    border-radius: 6px;
    background: var(--muted, #f3f4f6);
    font-size: 0.78rem;
    color: var(--muted-foreground, #6b7280);
  }
  .fp-emoji {
    font-size: 0.95rem;
    letter-spacing: 0.08em;
  }
  :global(.danger) {
    color: var(--danger, #ef4444);
    border-color: var(--danger, #ef4444);
  }
</style>
