# Independent YouTube Playlist Manager Guidelines

This document establishes the architecture, security, and UI standards for the independent YouTube playlist manager.

---

## 1. Architecture & Cloud Sync

- **Stack**: React, TypeScript, Vite, with Supabase backend synchronization.
- **API Optimization**: Cache YouTube API responses locally to minimize quota usage.
- **Offline Resiliency**: Store playlist state in IndexedDB/LocalStorage for uninterrupted offline access.

---

## 2. Security & MCP Integration

- Never commit YouTube API keys or Supabase service role keys to git.
- Adhere to Supabase MCP OAuth protocols defined in `~/.hermes/config.yaml`.

---

## 3. Maintenance Rule

AI agents must update this document whenever sync relays, schema changes, or UI modules are altered.
