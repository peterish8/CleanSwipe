# CleanSwipe — Master Info (React Native Expo)
### Developer Reference · Architecture · Workflows · Context
*Read this before touching any code. This is the RN Expo refactor of the original Android-native build.*

---

## What Is This App

CleanSwipe is a cross-platform mobile app (iOS + Android) that cleans up your screenshot folder using on-device AI and a swipe-to-decide interaction. Every screenshot gets analyzed locally, categorized, and presented as a swipeable card. Right to keep, left to delete, up to archive.

**Three pillars:**
1. **On-device AI** — TensorFlow.js (WASM/WebGL delegate) + ML Kit OCR via native module. No cloud. No API.
2. **Swipe UX** — Reanimated v3 worklets. Runs entirely on the UI thread. 60fps is non-negotiable.
3. **Privacy + Security by default** — Nothing leaves the phone. SQLite encrypted via SQLCipher. MMKV store encrypted at rest.

**Monetization: Free. No ads. No IAP. No analytics.**

**Platforms: Android (primary), iOS (secondary — same codebase).**

---

## Tech Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| Runtime | React Native (New Architecture) | 0.74+ (Fabric + JSI enabled) |
| Framework | Expo SDK | 51+ (bare workflow) |
| Language | TypeScript | 5.x strict mode |
| UI | Expo Router + NativeWind | File-based routing, Tailwind styling |
| Animations | React Native Reanimated v3 | Worklets run on UI thread (no JS bridge) |
| Gestures | React Native Gesture Handler v2 | Required by Reanimated |
| Database | expo-sqlite (SQLCipher build) | Encrypted SQLite via `expo-sqlite/next` |
| Secure Storage | expo-secure-store | AES-256 for keys/tokens |
| Fast KV Store | react-native-mmkv | Encrypted (AES-256), replaces AsyncStorage |
| State Management | Zustand + immer | Lightweight, no Redux boilerplate |
| Lists | FlashList (Shopify) | 10× faster than FlatList for large galleries |
| Image Loading | expo-image | Faster than react-native-fast-image, Expo-managed |
| ML — Classifier | TensorFlow.js + RNFS backend | MobileNet V3 INT8 .tflite via tfjs-react-native |
| ML — OCR | @react-native-ml-kit/text-recognition | Bridged ML Kit (on-device, no network) |
| Blur Detection | react-native-vision-camera + Frame Processor | Laplacian variance in JS worklet |
| Background Tasks | expo-background-fetch + expo-task-manager | Daily scan + purge tasks |
| File System | expo-media-library + expo-file-system | All photo/file ops go through this |
| Permissions | expo-permissions (unified API) | Single cross-platform API |
| Haptics | expo-haptics | Cross-platform haptic feedback |
| Notifications | expo-notifications | Local only, no push |
| Crash/Debug | Sentry (self-hosted or disabled) | Optional; disabled in privacy build |
| Build | EAS Build | Managed native builds via Expo |
| Testing | Jest + React Native Testing Library | Unit + component tests |
| E2E | Maestro | Mobile-native E2E flows |

---

## Project Structure

```
cleanswipe/
├── app/                        ← Expo Router file-based routes
│   ├── (tabs)/
│   │   ├── index.tsx           ← Home Dashboard
│   │   ├── categories.tsx      ← Category Browser
│   │   ├── recycle.tsx         ← Recycle Bin
│   │   └── settings.tsx        ← Settings
│   ├── swipe.tsx               ← Swipe Session (modal/stack)
│   ├── suggestions.tsx         ← Smart Bulk Suggestions
│   ├── preview/[id].tsx        ← Full-screen preview
│   └── onboarding/
│       └── [step].tsx          ← Onboarding screens
│
├── src/
│   ├── domain/                 ← Pure TypeScript. Zero RN imports.
│   │   ├── models/             ← Screenshot.ts, Category.ts, SwipeAction.ts
│   │   ├── repositories/       ← IScreenshotRepository.ts (interface)
│   │   └── usecases/           ← One file per use case
│   │
│   ├── data/
│   │   ├── db/
│   │   │   ├── database.ts     ← SQLite init + SQLCipher key bootstrap
│   │   │   ├── migrations/     ← Versioned SQL migrations
│   │   │   └── queries/        ← Typed query helpers (no ORM overhead)
│   │   ├── repositories/       ← ScreenshotRepositoryImpl.ts
│   │   └── scanner/            ← MediaLibraryScanner.ts
│   │
│   ├── ml/
│   │   ├── classifier/         ← TFJSImageClassifier.ts
│   │   ├── ocr/                ← MLKitOCREngine.ts
│   │   └── engine/             ← CategoryRuleEngine.ts, Pipeline.ts
│   │
│   ├── store/                  ← Zustand slices
│   │   ├── swipeStore.ts       ← Swipe session state + undo stack
│   │   ├── statsStore.ts       ← Dashboard stats (cached in MMKV)
│   │   └── settingsStore.ts    ← User preferences (persisted in MMKV)
│   │
│   ├── components/
│   │   ├── swipe/
│   │   │   ├── SwipeCard.tsx   ← Reanimated v3 draggable card
│   │   │   ├── CardStack.tsx   ← Stack of 3 visible cards
│   │   │   └── SwipeOverlay.tsx← Directional color overlays
│   │   ├── home/
│   │   ├── category/
│   │   └── shared/
│   │
│   ├── hooks/
│   │   ├── useSwipeGesture.ts  ← Gesture + animation logic (Reanimated worklets)
│   │   ├── useScreenshots.ts   ← Reactive data hook
│   │   └── useClassifier.ts    ← ML pipeline hook
│   │
│   ├── tasks/                  ← expo-task-manager registered tasks
│   │   ├── DailyScanTask.ts
│   │   └── RecyclePurgeTask.ts
│   │
│   ├── security/
│   │   ├── dbKeyManager.ts     ← SQLCipher key derivation + rotation
│   │   ├── integrityCheck.ts   ← DB integrity verification on launch
│   │   └── fileValidator.ts    ← URI + content validation before use
│   │
│   └── theme/
│       ├── colors.ts
│       ├── typography.ts
│       └── spacing.ts
│
├── assets/
│   └── models/
│       └── screenshot_classifier.tflite
│
├── app.json                    ← Expo config
├── eas.json                    ← EAS Build profiles
└── tailwind.config.js          ← NativeWind config
```

**Rule:** `src/domain/` has ZERO React Native imports. It's pure TypeScript. Only `data/` and `components/` import RN/Expo APIs.

---

## Security Architecture

This section does not exist in the original Android build. It is new and critical.

### SQLCipher Encrypted Database

`expo-sqlite/next` supports a `passphrase` option that enables SQLCipher at the native layer. The key is never hardcoded.

```typescript
// src/security/dbKeyManager.ts

import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const DB_KEY_STORE_KEY = 'cleanswipe_db_key_v1';

export async function getOrCreateDBKey(): Promise<string> {
  let key = await SecureStore.getItemAsync(DB_KEY_STORE_KEY);
  if (!key) {
    // Generate 32-byte random key, store in Secure Enclave (iOS) / Android Keystore
    key = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      await Crypto.getRandomBytesAsync(32).then(b => Buffer.from(b).toString('hex'))
    );
    await SecureStore.setItemAsync(DB_KEY_STORE_KEY, key, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    });
  }
  return key;
}

// src/data/db/database.ts
import * as SQLite from 'expo-sqlite/next';
import { getOrCreateDBKey } from '../../security/dbKeyManager';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  const passphrase = await getOrCreateDBKey();
  db = await SQLite.openDatabaseAsync('cleanswipe.db', { passphrase });
  await runMigrations(db);
  return db;
}
```

**Key properties:**
- Key stored in iOS Secure Enclave / Android Keystore via `expo-secure-store`
- Never stored in AsyncStorage, MMKV unencrypted, or app bundle
- SQLCipher AES-256-CBC encryption on all pages
- `AFTER_FIRST_UNLOCK` accessibility: encrypted at rest, unlocked after first device unlock

### MMKV Encrypted Settings

```typescript
// src/store/settingsStore.ts
import { MMKV } from 'react-native-mmkv';
import * as SecureStore from 'expo-secure-store';

// Encryption key for MMKV fetched from secure storage same as above
const storage = new MMKV({
  id: 'cleanswipe-settings',
  encryptionKey: await SecureStore.getItemAsync('cleanswipe_mmkv_key'),
});
```

### File Access Validation

Every content URI is validated before use — URIs from prior sessions may be stale or point to deleted files.

```typescript
// src/security/fileValidator.ts
export async function validateURI(uri: string): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists && (info.size ?? 0) > 0;
  } catch {
    return false;
  }
}
```

### What We Never Do

- Never log URIs, file paths, or extracted text (even in dev builds)
- Never request internet permissions
- Never call any external API
- Never embed keys in source code or app bundle

---

## Performance Architecture

### Reanimated v3 — UI Thread Swipe

All drag, rotation, and opacity interpolation runs as a **worklet** on the UI thread. Zero JS bridge involvement during a swipe gesture.

```typescript
// src/hooks/useSwipeGesture.ts
import { useSharedValue, useAnimatedStyle, withSpring, runOnJS } from 'react-native-reanimated';
import { Gesture } from 'react-native-gesture-handler';

export function useSwipeGesture(onSwipe: (dir: SwipeDirection) => void) {
  const offsetX = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const THRESHOLD = 0.4; // 40% of screen width

  const gesture = Gesture.Pan()
    .onUpdate((e) => {
      'worklet';
      offsetX.value = e.translationX;
      offsetY.value = e.translationY;
    })
    .onEnd((e) => {
      'worklet';
      const screenW = 390; // use useWindowDimensions
      if (Math.abs(e.translationX) > screenW * THRESHOLD) {
        const dir = e.translationX > 0 ? 'RIGHT' : 'LEFT';
        runOnJS(onSwipe)(dir);
      } else if (e.translationY < -(screenW * THRESHOLD)) {
        runOnJS(onSwipe)('UP');
      } else if (e.translationY > screenW * THRESHOLD) {
        runOnJS(onSwipe)('DOWN');
      } else {
        // Snap back with spring
        offsetX.value = withSpring(0, { stiffness: 200, damping: 20 });
        offsetY.value = withSpring(0, { stiffness: 200, damping: 20 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      transform: [
        { translateX: offsetX.value },
        { translateY: offsetY.value },
        { rotate: `${(offsetX.value / 30).toFixed(2)}deg` },
      ],
    };
  });

  return { gesture, animatedStyle, offsetX, offsetY };
}
```

### FlashList for Category Grid

Use FlashList instead of FlatList. It avoids re-mounting cells on scroll and uses a recycling pool.

```typescript
import { FlashList } from '@shopify/flash-list';

<FlashList
  data={screenshots}
  renderItem={({ item }) => <ScreenshotCell item={item} />}
  estimatedItemSize={120}
  numColumns={3}
  keyExtractor={(item) => item.id}
/>
```

### MMKV over AsyncStorage

MMKV is 30× faster than AsyncStorage for synchronous reads/writes. All settings, session cache, and stats are stored here — NOT in AsyncStorage.

### SQLite Query Discipline

- Never `SELECT *` from screenshots table
- Always paginate: `LIMIT 50 OFFSET ?`
- Use prepared statements for hot queries
- Index on `(status, date_added)` and `(category, status)`

### ML Inference Threading

TensorFlow.js inference runs on a separate JS thread using `react-native-worker-threads` (or Expo's upcoming background JS support). Never block the main/UI thread with model inference.

```typescript
// Inference is kicked off post-swipe, not pre-swipe
// Pre-classify next 5 cards during idle time using requestIdleCallback equivalent
```

### New Architecture (Fabric + JSI)

Enabled via `app.json`:
```json
{
  "expo": {
    "jsEngine": "hermes",
    "experiments": {
      "newArchEnabled": true
    }
  }
}
```

JSI-based modules (MMKV, Reanimated, SQLite) communicate with native code synchronously, bypassing the async bridge entirely.

---

## Core Workflows

### Workflow 1 — First Launch

```
User installs app
    ↓
App.tsx: check MMKV key 'onboarding_complete'
    → false → navigate to /onboarding/0
    ↓
OnboardingScreen (3 steps via Expo Router /onboarding/[step])
    → Step 0: Concept + privacy message
    → Step 1: Interactive swipe demo (mock card)
    → Step 2: Permission request
    ↓
User taps "Grant Access"
    ↓
expo-media-library requestPermissionsAsync()
    ↓
GRANTED:
    → MMKV.set('onboarding_complete', true)
    → getOrCreateDBKey() → SQLCipher DB initialized
    → ScanMediaLibraryUseCase runs (coroutine via async/await)
        → MediaLibrary.getAssetsAsync({ mediaType: 'photo', album: 'Screenshots' })
        → Diff against SQLite DB
        → Insert new rows with status = UNREVIEWED
        → Classification pipeline starts (background async queue)
    → navigate to /(tabs)/index
```

### Workflow 2 — Daily Background Scan

```
expo-background-fetch fires DailyScanTask (every 24h)
    ↓
MediaLibrary.getAssetsAsync({ createdAfter: last_scan_timestamp })
    ↓
Diff against SQLite (SELECT id FROM screenshots WHERE id IN (...))
    ↓
Insert new screenshots as UNREVIEWED
    ↓
Run classification pipeline on new items
    ↓
Schedule local notification if unreviewed_count > 10 and reminder enabled
```

### Workflow 3 — Swipe Session

```
User taps "Start Cleaning" on Home
    ↓
navigate to /swipe
SwipeStore.loadQueue() → SQLite: SELECT ... WHERE status='UNREVIEWED' LIMIT 50
    ↓
CardStack renders top card + 2 peeking cards (memoized)
    ↓
Reanimated v3 Pan Gesture (UI thread):

    SWIPE RIGHT (Keep):
        → worklet fires threshold → runOnJS(handleSwipe)('RIGHT')
        → SwipeStore: push to undoStack, set status = 'KEPT'
        → SQLite UPDATE (background, non-blocking)
        → expo-haptics.notificationAsync(SUCCESS)
        → Card flies off-screen (spring animation)
        → Load next card from preloaded queue

    SWIPE LEFT (Delete):
        → status = 'RECYCLE_BIN', deleted_at = Date.now()
        → File NOT deleted yet
        → expo-haptics.impactAsync(MEDIUM)

    SWIPE UP (Archive):
        → status = 'ARCHIVED'
        → Smart folder assignment from category
        → expo-haptics.impactAsync(LIGHT)

    SWIPE DOWN (Important):
        → status = 'IMPORTANT'
        → expo-haptics.impactAsync(HEAVY)

    SHAKE / UNDO:
        → expo-sensors accelerometer shake detection
        → SwipeStore.undo() → pop undoStack → SQLite REVERT
        → Animate previous card back in with spring

    ↓
Queue empty:
    → Session complete screen
    → Display stats: X kept · Y binned · Z MB staged
    → "Review Bin" or "Done"
    ↓
Session saved to swipe_sessions table
Stats updated and synced to MMKV cache (instant UI read)
```

### Workflow 4 — Recycle Bin Purge

```
expo-task-manager fires RecyclePurgeTask (daily)
    ↓
SQLite: SELECT uri, id FROM screenshots
        WHERE status = 'RECYCLE_BIN'
        AND deleted_at < (Date.now() - 30 * 24 * 60 * 60 * 1000)
    ↓
For each result:
    → validateURI(uri) → skip if already gone
    → MediaLibrary.deleteAssetsAsync([asset_id])
    ↓
SQLite DELETE rows
    ↓
Update cumulative stats in app_stats table + MMKV cache
```

### Workflow 5 — Classification Pipeline

```
Input: ScreenshotEntity (uri, filename, date)
    ↓
Step 1 — Heuristics (<5ms):
    Check filename patterns: Screenshot_, OTP_, screen_
    Check asset creation date vs now (< 24h → likely OTP)
    Confidence > 0.90 → DONE

Step 2 — OCR (50–200ms):
    MLKitOCREngine.recognizeText(uri)
    Returns full text string

Step 3 — Rule Engine (<10ms):
    OTP_REGEX    = /\b\d{4,8}\b/
    UPI_REGEX    = /(UPI|paid|₹\d+|NEFT|RTGS)/i
    PNR_REGEX    = /(PNR|boarding|gate\s*\d+|seat)/i
    BANK_REGEX   = /(IFSC|account\s*no|balance)/i
    CODE_REGEX   = /[\{\}\[\];].*\n.*[\{\}\[\]]/s
    Confidence > 0.75 → DONE

Step 4 — TFLite Classifier (80–200ms):
    expo-file-system.readAsBase64Async(uri)
    Resize to 224×224 via tfjs tensor ops
    tfjs.loadLayersModel('file://assets/models/screenshot_classifier.tflite')
    Run inference → category + confidence

Step 5 — Ensemble:
    Pick max(ruleResult.confidence, mlResult.confidence)
    Store result in SQLite

Output: ClassificationResult { category, confidence, extractedText }
```

---

## Data Flow Diagram

```
expo-media-library (OS)
      │
      │ Asset objects (id, uri, filename)
      ▼
MediaLibraryScanner ───────────────────────────────────┐
      │                                                 │
      │ new ScreenshotEntity                            │
      ▼                                                 │
SQLite (SQLCipher) ◄────────────────────────────────────┤
  screenshots table                                     │
      │                                                 │
      │ query UNREVIEWED                                │
      ▼                                                 │
ClassificationPipeline (async queue, bg thread)         │
  ├── MLKitOCREngine                                    │
  ├── CategoryRuleEngine                                │
  └── TFJSImageClassifier                               │
      │                                                 │
      │ UPDATE category, confidence, extracted_text     │
      ▼                                                 │
SQLite + MMKV stats cache                               │
      │                                                 │
      │ useScreenshots() reactive hook                  │
      ▼                                                 │
SwipeStore (Zustand)                                    │
  └── undoStack (in-memory, max 10)                    │
      │                                                 │
      │ Reactive state                                  │
      ▼                                                 │
SwipeCard / CardStack (Reanimated v3 worklets)          │
      │                                                 │
      │ SwipeAction dispatched                          │
      ▼                                                 │
SwipeActionUseCase ─────────────────────────────────────┘
      │
      │ UPDATE status in SQLite
      ▼
SQLite (soft-delete)
      │
      │ RecyclePurgeTask (daily background)
      ▼
MediaLibrary.deleteAssetsAsync() → file removed
```

---

## Key Technical Decisions

### Why Expo bare workflow (not managed)?

Managed workflow restricts native module access. We need `expo-sqlite/next` with SQLCipher passphrase, MMKV, and ML Kit native bridging. Bare workflow gives full native access while keeping EAS Build / OTA updates.

### Why NativeWind over StyleSheet?

NativeWind (Tailwind-in-RN) gives us design-system-consistent styling without maintaining a separate theme object. Combined with the TypeScript theme constants in `src/theme/`, this eliminates magic numbers in component files.

### Why Zustand over Redux Toolkit?

Redux is overkill here. Zustand gives us typed stores, immer-based mutations, and MMKV persistence in ~50 lines. The swipe session state is the most complex store and it's still manageable.

### Why SQLite over WatermelonDB?

WatermelonDB uses SQLite underneath but adds a model layer and observability system. For our schema (3 tables, simple queries, typed query helpers), raw SQLite with prepared statements is faster and more transparent. SQLCipher integration is also simpler without an ORM abstraction.

### Why not expo-sqlite's built-in reactive hooks?

expo-sqlite/next's `useSQLiteQuery` reactive hooks are convenient but don't paginate well for large datasets. We implement our own reactive layer with Zustand + explicit re-fetches after mutations, giving us full control over pagination and prefetching.

### Why TFLite via TensorFlow.js instead of native TFLite?

`@tensorflow/tfjs-react-native` with the native TFLite delegate gives us cross-platform inference (iOS Core ML + Android NNAPI delegates automatically used) with a single JS API. A pure native bridge would require separate Android/iOS implementations.

### Why soft-delete?

Same rationale as original Android build: user trust. The 30-day recycle bin removes anxiety from the swipe interaction. Immediate hard delete would cause users to swipe more cautiously, reducing engagement.

---

## State Definitions

### ScreenshotStatus

```typescript
// src/domain/models/Screenshot.ts
export type ScreenshotStatus =
  | 'UNREVIEWED'   // Not yet swiped
  | 'KEPT'         // Swiped right
  | 'RECYCLE_BIN'  // Swiped left (soft-deleted, file intact)
  | 'ARCHIVED'     // Swiped up (moved to smart folder)
  | 'IMPORTANT'    // Swiped down (starred)
  | 'CORRUPTED';   // File unreadable or 0-byte
```

### ScreenshotCategory

```typescript
export type ScreenshotCategory =
  | 'OTP_CODE'
  | 'PAYMENT_RECEIPT'
  | 'CHAT_SCREENSHOT'
  | 'SOCIAL_MEDIA'
  | 'MEME'
  | 'TRAVEL_TICKET'
  | 'BANKING'
  | 'CODE_SNIPPET'
  | 'NOTES_TEXT'
  | 'OTHER';
```

### SwipeStore Shape

```typescript
interface SwipeState {
  queue: Screenshot[];           // Active swipe queue (in memory)
  currentIndex: number;
  undoStack: SwipeAction[];      // Max 10, in-memory only
  sessionId: string | null;
  isLoading: boolean;

  loadQueue: () => Promise<void>;
  handleSwipe: (direction: SwipeDirection) => Promise<void>;
  undo: () => Promise<void>;
  endSession: () => Promise<void>;
}
```

---

## SQLite Schema

```sql
-- Run on every launch; migrations versioned in src/data/db/migrations/

CREATE TABLE IF NOT EXISTS screenshots (
  id              TEXT PRIMARY KEY,        -- MediaLibrary asset ID
  uri             TEXT NOT NULL,
  filename        TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  width           INTEGER,
  height          INTEGER,
  date_added      INTEGER NOT NULL,        -- Unix ms timestamp
  date_modified   INTEGER NOT NULL,
  category        TEXT NOT NULL DEFAULT 'OTHER',
  confidence      REAL NOT NULL DEFAULT 0,
  extracted_text  TEXT,
  status          TEXT NOT NULL DEFAULT 'UNREVIEWED',
  deleted_at      INTEGER,
  is_blurry       INTEGER NOT NULL DEFAULT 0,
  phash           TEXT,
  created_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_screenshots_status_date
  ON screenshots (status, date_added DESC);

CREATE INDEX IF NOT EXISTS idx_screenshots_category_status
  ON screenshots (category, status);

CREATE TABLE IF NOT EXISTS swipe_sessions (
  id              TEXT PRIMARY KEY,
  started_at      INTEGER NOT NULL,
  ended_at        INTEGER,
  total_swiped    INTEGER NOT NULL DEFAULT 0,
  kept_count      INTEGER NOT NULL DEFAULT 0,
  deleted_count   INTEGER NOT NULL DEFAULT 0,
  archived_count  INTEGER NOT NULL DEFAULT 0,
  storage_freed   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_stats (
  id              INTEGER PRIMARY KEY DEFAULT 1,
  total_freed     INTEGER NOT NULL DEFAULT 0,
  total_deleted   INTEGER NOT NULL DEFAULT 0,
  current_streak  INTEGER NOT NULL DEFAULT 0,
  last_session_date TEXT
);
```

---

## Permissions Reference

| Permission | Platform | Why |
|---|---|---|
| `MEDIA_LIBRARY` | Both | Read screenshots from photo library |
| `MEDIA_LIBRARY_WRITE_ONLY` | iOS | Delete assets from library |
| `READ_MEDIA_IMAGES` | Android 13+ | Read screenshot images |
| `READ_EXTERNAL_STORAGE` | Android ≤ 12 | Fallback |
| `NOTIFICATIONS` | Both | Daily cleanup reminder (optional) |
| `BACKGROUND_FETCH` | Both | Daily background scan task |

**Never request:** Camera, Microphone, Location, Contacts, Network.

---

## UI/UX Principles (Non-Negotiable)

1. **60fps always.** Reanimated worklets ensure this. Never put swipe animation logic in JS thread.
2. **Swipe commit is instant.** Fire the animation on threshold cross. DB write is async, non-blocking.
3. **Undo is always available.** Shake gesture (expo-sensors) or FAB. Works for last 10 swipes.
4. **Dark only.** No light mode. Background `#000000`. Cards `#111520`. This is not configurable.
5. **No spinners on swipe screen.** Preload 5 cards ahead. Show skeleton if not ready — never a spinner.
6. **Haptics matter.** Different haptic pattern per swipe direction. Part of the dopamine loop.
7. **Card content is minimal.** Category chip · 2 lines of OCR text · date · size. Nothing else.

---

## Files That Will Definitely Exist

| File | Purpose |
|---|---|
| `src/data/db/database.ts` | SQLite init + SQLCipher bootstrap |
| `src/domain/models/Screenshot.ts` | Core domain model |
| `src/domain/repositories/IScreenshotRepository.ts` | Repository interface |
| `src/data/repositories/ScreenshotRepositoryImpl.ts` | SQLite implementation |
| `src/ml/engine/Pipeline.ts` | AI categorization orchestrator |
| `src/store/swipeStore.ts` | All swipe session state |
| `src/components/swipe/SwipeCard.tsx` | Reanimated draggable card |
| `src/components/swipe/CardStack.tsx` | 3-card stack renderer |
| `src/security/dbKeyManager.ts` | SQLCipher key manager |
| `src/security/fileValidator.ts` | URI safety checks |
| `src/tasks/DailyScanTask.ts` | Background scan (expo-task-manager) |
| `src/tasks/RecyclePurgeTask.ts` | Background purge job |
| `app/(tabs)/index.tsx` | Home Dashboard screen |
| `app/swipe.tsx` | Swipe Session screen |
| `src/theme/colors.ts` | Design token colors |

---

## Common Gotchas

**expo-media-library album naming:** Album names differ by device/ROM. Query by `mediaType: 'photo'` and filter filenames containing `Screenshot` or `screen_` rather than relying on album name alone. Samsung, Xiaomi, and stock Android name albums differently.

**SQLCipher passphrase timing:** The passphrase must be set at `openDatabaseAsync` time, before any queries. If you initialize the database without a passphrase, SQLCipher will treat it as unencrypted and a later passphrase will fail. Always use `getOrCreateDBKey()` before opening.

**Reanimated worklet imports:** Any function called inside `'worklet'` context must either be a worklet itself or called via `runOnJS()`. Importing a non-worklet function into a worklet silently fails on production builds. Use `runOnJS` for all side-effectful JS-thread calls.

**TensorFlow.js model loading:** Load the model once on app init and cache the reference. `loadLayersModel()` is expensive (~500ms). Store the loaded model in a module-level variable or Zustand store.

**FlashList estimatedItemSize:** This must be accurate (within 10–15%) or FlashList's scroll performance degrades. Measure a real cell and hardcode the value.

**expo-background-fetch limitations:** iOS limits background fetch to system-controlled intervals (~15 min minimum, often longer). For the daily scan, this is acceptable. Don't promise "exactly 24h" to users on iOS.

**MMKV encryption key initialization:** MMKV requires the encryption key at instantiation time. The key must be retrieved from SecureStore (async) before MMKV is instantiated. Use a `ready` flag in your store — don't let any component read from MMKV before initialization completes.

**MediaLibrary deleteAssetsAsync iOS:** On iOS, `deleteAssetsAsync` shows a system confirmation dialog. This cannot be suppressed. Design the Recycle Bin purge UX to batch deletes and inform the user the system dialog will appear.

**New Architecture compatibility:** Not all libraries support New Architecture (Fabric) as of Expo 51. Always check `react-native.directory` for the compatibility flag before adding a new dependency. If a critical library doesn't support it, disable New Architecture only for that module using `RCT_NEW_ARCH_DISABLED` flag.

---

## Dev Environment Setup Checklist

- [ ] Node.js 20+ (LTS)
- [ ] Expo CLI: `npm install -g expo-cli`
- [ ] EAS CLI: `npm install -g eas-cli`
- [ ] Xcode 15+ (for iOS builds)
- [ ] Android Studio Iguana+ (for Android builds)
- [ ] JDK 17
- [ ] Ruby 3.x + Bundler (for iOS CocoaPods)
- [ ] Physical device or: Pixel 8 API 34 emulator / iPhone 15 simulator
- [ ] TFLite model placed at `assets/models/screenshot_classifier.tflite`
- [ ] Run `npx expo prebuild` after adding native modules
- [ ] `eas build --profile development --platform android` for dev client

---

## Coding Standards

- **Async:** All I/O is `async/await`. No callbacks. No `.then()` chains in component files.
- **Worklets:** All animation + gesture logic lives in Reanimated worklets, never in component render.
- **Naming:** Stores end in `Store`, use cases end in `UseCase`, repositories end in `Repository`.
- **No hardcoded strings:** User-visible strings in `src/i18n/en.json` (even pre-i18n, use the file).
- **No magic numbers:** All spacing/size constants in `src/theme/spacing.ts`.
- **Error handling:** Use `Result<T, E>` pattern in use cases. Never throw across the use case boundary.
- **Logging:** Use `src/utils/logger.ts` wrapper. Logs stripped in production via Babel plugin.
- **Types:** `strict: true` in `tsconfig.json`. No `any`. No `!` non-null assertions without a comment.

---

*Master Info v2.0 — CleanSwipe React Native Expo Refactor*
*Update this document whenever architecture decisions change.*