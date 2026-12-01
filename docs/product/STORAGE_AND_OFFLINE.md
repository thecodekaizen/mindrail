# Local Storage and Offline Strategy

## Principle
No accounts and no server-side user profile. Preferences and progress belong to the current browser on the current device.

## Storage allocation
### IndexedDB
Use for structured, potentially growing records:
- preferences
- completed modules
- challenge attempts
- bookmarks
- notes
- game scores
- local learning history
- cached edition metadata if needed

### LocalStorage
Use only for small, non-critical preferences:
- theme
- last selected tab
- compact UI preferences

### Cache Storage
Use for:
- application shell
- fonts and icons
- static assets
- latest edition and explicitly cached older editions

## Offline behavior
- Cache the app shell on successful load.
- Cache the latest edition and its essential assets.
- Provide an offline indicator and cached publication timestamp.
- Make reading and compatible visualizations available offline.
- Mark network-dependent actions clearly.
- Do not imply that every feature works offline if it does not.

## Data portability
Provide:
- Export local data to a versioned JSON file.
- Import and validate a compatible backup.
- Reset all local data with explicit confirmation.
- Handle corrupt or old exports gracefully.

## User-facing disclosure
“Your progress is stored in this browser on this device. It is not synced to an account and may be lost if browser/site data is cleared. Export a backup if you want to keep it.”

Browser storage is best-effort and can be evicted by the browser. Do not describe it as permanent storage.
