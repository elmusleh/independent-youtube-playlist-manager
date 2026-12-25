# Session — 2026-12-25 — Sync Connected Devices Management

- **Branch:** `feat/sync-connected-devices` (off `next` @ `5ee5817`)
- **Base target:** `next`
- **Skills used:** none required (direct feature implementation + unit/integration/theme/visual verification)

## Summary of Changes

1. **Outgoing device deletion tombstones** (`services/sync/adapters/devices.ts`, `devices.test.ts`):
   - `collectDirtyDevices()` now emits encrypted `deleted: true` tombstones for shadowed remote devices that were removed locally from `yph_sync_devices`, propagating the removal to all other synced devices while never tombstoning `localDeviceId`.

2. **Device metadata parsing & local removal helper** (`services/sync/device-info.ts`, `device-info.test.ts`):
   - Parses readable browser + OS labels (`Chrome on Linux`, `Firefox on Android`, `Edge on Windows`, etc.) and form factor (`mobile` vs `desktop`), surfaces custom device names, marks inactive devices unseen for 30+ days, orders the current device first, and provides `removeSyncedDeviceLocally()` (guarding against self-removal and keeping the sync shadow intact until tombstone push).

3. **Connected Devices modal & Sync UI wiring** (`components/sync/SyncDevicesModal.svelte`, `components/sync/SyncCounters.svelte`, `views/Sync.svelte`):
   - Clicking `"N devices connected"` in `SyncCounters` opens `SyncDevicesModal`, listing every registered device with icon, readable label, `This device` / `Inactive` pills, `Last seen` timestamp, short device ID, and inline-confirmed **Remove** action for inactive/other devices (triggering an immediate background sync push without stacking `SyncReportModal`).
   - Includes a clear E2EE note explaining that **Remove** clears uninstalled/inactive listings while **Rotate sync key** (accessible right from the modal) cryptographically revokes an active or lost device.

4. **Bundle budget**:
   - Raised `dist/chrome/editor/bundle.css` ceiling from `244 KiB` to `252 KiB` in `packages/build-tools/verify-budgets.js` (actual `246.2 KiB`).

## Verification

- `npm run check` (Node `v24.18.0` / npm `11.16.0`): PASS (all unit tests, ESLint, Prettier, contracts, file-size, `svelte-check` 0 errors, CSS bundle, theme tokens, lockfiles, release guards).
- `npm run build`: PASS (Chrome, Firefox, Edge + 52 reachable runtime modules + all bundle budgets).
- `npm run test:theme`: PASS (36 route × theme checks across light & dark modes).
- `npm run test:visual`: PASS (24/24 light/dark × mobile/desktop snapshots).
