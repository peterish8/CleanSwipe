# PRD — CleanSwipe (React Native Expo)
### Product Requirements Document · v2.0
**Platform:** React Native (iOS + Android) | **Status:** In Development | **Monetization:** Free

---

## 1. Product Overview

### 1.1 Product Summary

CleanSwipe is a fully offline, on-device AI-powered screenshot organizer built in React Native Expo. It solves universal screenshot clutter by combining smart on-device categorization with a Tinder-style swipe interface. All data stays on-device. No internet. No accounts. No cloud. Fully encrypted local storage.

This v2.0 refactors the original Android-native build into a single cross-platform codebase (Android + iOS) with enhanced security (SQLCipher encrypted DB, Keystore/Secure Enclave key management) and enhanced performance (Reanimated v3 UI-thread worklets, FlashList, MMKV, Hermes + New Architecture).

### 1.2 Problem Statement

The average mobile user accumulates hundreds of screenshots — OTPs, payment confirmations, memes, boarding passes — most useless after 24–72 hours. No native tool intelligently sorts and cleans them. Existing solutions use clunky UIs or require cloud access, which is a non-starter for privacy-conscious users.

### 1.3 Solution

- Scans the Screenshots folder on-device
- Categorizes each screenshot using local OCR + a tiny ML classifier
- Presents them one-by-one in a satisfying swipe deck
- Moves unwanted screenshots to a staging Recycle Bin before permanent deletion
- Offers bulk AI suggestions for obvious cleanup (expired OTPs, blurry captures, duplicates)
- All local data is AES-256 encrypted at rest

### 1.4 Target Users

- iOS and Android users aged 18–40 with 200+ screenshots
- People with storage anxiety or "I'll clean it later" behavior
- Privacy-conscious users who refuse cloud photo analyzers
- Productivity-focused users who keep their phone organized

### 1.5 Monetization

**Free. Fully free. No paywalls, no ads, no premium tiers.**

---

## 2. Goals & Success Metrics

### 2.1 Product Goals

| Goal | Description |
|---|---|
| Cross-platform | Single codebase ships to both iOS and Android app stores |
| Engagement | Users complete at least one swipe session per week |
| Retention | 40%+ of users return after Day 7 |
| Performance | Swipe UI at consistent 60fps on mid-range devices |
| Security | All local data AES-256 encrypted; no keys in source code |
| Privacy | Zero network requests, zero telemetry, no analytics SDK |
| Storage Impact | Measurable storage freed shown to user |

### 2.2 Non-Goals (v2.0)

- Cloud backup or sync
- Video file cleanup
- Social sharing of stats
- In-app purchases or subscriptions
- Custom classifier training
- Web version

---

## 3. Feature Specifications

### 3.1 Feature 1 — Screenshot Detection & Scanning

**Description:** The app scans the device for screenshots on launch and on demand.

**Detection Methods (in priority order):**
1. `expo-media-library` album scan for "Screenshots" album (Android) and "Recents" filtered by filename (iOS)
2. Filename pattern matching: `Screenshot_*`, `screen_*` with metadata validation
3. MediaType filter: `image/png` and `image/jpeg` with dimension heuristics (aspect ratio = screen resolution)
4. Asset creation timestamp metadata

**Behavior:**
- Initial scan runs on first launch after permission is granted
- Background re-scan runs via `expo-background-fetch` once per day (when system permits)
- User can trigger manual rescan from Home screen
- New screenshots since last scan are tagged "New" in the swipe queue

**Permissions Required:**
```
MEDIA_LIBRARY          (expo-media-library, both platforms)
READ_MEDIA_IMAGES      (Android 13+, auto-handled by expo)
READ_EXTERNAL_STORAGE  (Android ≤ 12, fallback)
BACKGROUND_FETCH       (both platforms, for daily scan)
```

**Platform Notes:**
- Android: MediaStore-compatible via expo-media-library
- iOS: PhotoKit-compatible via expo-media-library; system confirmation shown for deletes
- Full scoped storage compliance on Android 10+

---

### 3.2 Feature 2 — On-Device AI Categorization

**Description:** Each screenshot is analyzed locally and assigned a category + confidence score. Nothing is sent over the network.

**Categorization Pipeline:**

```
Screenshot Input
      ↓
Step 1: Filename + date heuristics (< 5ms)
      ↓
Step 2: OCR Text Extraction (ML Kit, on-device, no network)
      ↓
Step 3: Rule Engine (regex + keyword matching)
      ↓
Step 4: If confidence < 0.75 → TFLite MobileNet V3 classifier
      ↓
Ensemble → highest confidence result assigned
```

**Categories:**

| Category | Detection Signal |
|---|---|
| OTP / Code | Regex: 4–8 digit codes, "expires", "valid for" |
| Payment Receipt | UPI, paid, ₹ amount, transaction ID keywords |
| Chat Screenshot | Bubble UI pattern, contact name heuristic |
| Social Media | Instagram/Twitter/WhatsApp UI patterns |
| Meme | Low text density, image-dominant layout |
| Travel / Ticket | PNR, boarding, gate, seat keywords |
| Banking | IFSC, account number, balance keywords |
| Code Snippet | Monospace font density, syntax characters |
| Notes / Text | Dense text, minimal UI chrome |
| Other | Default fallback |

**ML Model Specs:**

| Property | Value |
|---|---|
| Base model | MobileNet V3 Small (TensorFlow Lite) |
| Runtime | TensorFlow.js + tfjs-react-native (native delegate) |
| Input | 224×224 resized tensor |
| Model size | ≤ 8MB on-disk |
| Inference time | < 200ms on mid-range device |
| Quantization | INT8 post-training quantization |
| Location | `assets/models/screenshot_classifier.tflite` |
| Delegate | Android NNAPI / iOS Core ML (auto-selected by tfjs) |

**OCR:**

| Property | Value |
|---|---|
| Library | `@react-native-ml-kit/text-recognition` |
| Mode | On-device, no network call ever made |
| Languages | Latin script (English + common Indian text) |
| Usage | Rule engine input + text preview on swipe card |

**Confidence Display Logic:**
- > 0.85 → High confidence, label shown prominently
- 0.60–0.85 → Medium confidence, label shown with "?" indicator
- < 0.60 → Displayed as "Unknown", still fully swipeable

---

### 3.3 Feature 3 — Swipe Interface (Core Feature)

**Description:** The primary interaction loop. Screenshots are stacked cards. The user swipes to decide. Runs entirely on the UI thread via Reanimated v3 worklets.

**Swipe Gestures:**

| Gesture | Action | Visual Feedback |
|---|---|---|
| Swipe Right | Keep (stays in library) | Green glow + ✓ overlay |
| Swipe Left | Send to Recycle Bin | Red glow + 🗑 overlay |
| Swipe Up | Archive to smart folder | Blue glow + 📁 overlay |
| Swipe Down | Mark as Important | Orange glow + ⭐ overlay |
| Tap | Expand full-screen preview | Zoom-in animation |
| Double Tap | Quick keep + advance | Fast skip |

**Card Stack Architecture:**
- 3 cards rendered simultaneously (1 full + 2 peeking behind)
- 5 cards preloaded in memory
- Remaining queue lazy-loaded from SQLite (paginated, LIMIT 50)
- Card gesture handled by `Gesture.Pan()` from react-native-gesture-handler

**Physics & Animation:**

All animation logic lives in Reanimated v3 worklets — no JS bridge.

- Spring physics: stiffness 200, damping 20
- Rotation: `offsetX / 30` degrees (max ±20°)
- Overlay opacity: interpolated from drag offset using `interpolate()`
- Haptic feedback: different pattern per direction
  - Right (Keep): `notificationAsync(SUCCESS)`
  - Left (Delete): `impactAsync(MEDIUM)`
  - Up (Archive): `impactAsync(LIGHT)`
  - Down (Important): `impactAsync(HEAVY)`
- Snap-back: spring to (0, 0) if released before 40% threshold
- Commit: fly off-screen in swipe direction via `withDecay()`

**Card Content Layout:**
```
┌────────────────────────────────┐
│                                │
│    [Full Screenshot Preview]   │
│         (expo-image)           │
│                                │
│  ┌──────────────────────────┐  │
│  │  📁 OTP Code · 87%       │  │ ← Category chip
│  │  "Your OTP is 847291"    │  │ ← OCR text preview (2 lines max)
│  │  Jan 12 · 1.2 MB         │  │ ← Metadata row
│  └──────────────────────────┘  │
└────────────────────────────────┘
```

**Undo Support:**
- Last 10 actions stored in `swipeStore.undoStack` (in-memory Zustand array)
- Undo triggered by: shake gesture (expo-sensors accelerometer) or FAB tap
- Undo reverts SQLite status and animates the previous card back in
- Stack clears when session ends

**Session End State:**
- "All done!" empty state
- Storage freed stat: "1.4 GB freed today"
- Options: "Review Recycle Bin" or "Done"

---

### 3.4 Feature 4 — Recycle Bin

**Description:** Staging area before permanent deletion. Users stay in control.

**Behavior:**
- Screenshots moved to Recycle Bin are **not deleted immediately**
- Row in SQLite: `status = 'RECYCLE_BIN'`, `deleted_at = timestamp`
- File physically stays in the photo library
- Auto-purge after 30 days (configurable in Settings, via `expo-task-manager`)
- User can restore any item (tap + hold → "Restore")
- User can manually trigger "Delete All" or delete individual items

**Recycle Bin Screen:**
- Grid layout via FlashList (3-column)
- Each card: preview, category tag, "X days until auto-delete"
- Bulk "Delete All" and "Restore All" actions
- iOS: system confirmation dialog appears on actual delete (unavoidable, inform user)
- Swipe-to-restore interaction within the bin list

---

### 3.5 Feature 5 — Home Dashboard

**Description:** Landing screen. At-a-glance status + entry point to cleaning.

**Sections:**

**Stats Card:**
- Storage freed this week ("1.2 GB freed")
- Total screenshots in library
- Screenshots pending review (unreviewed count)
- Stats cached in MMKV for instant load, refreshed from SQLite on focus

**Category Summary Row:**
- Horizontal scroll chips: All · OTP · Receipts · Chats · Memes · Travel
- Count per category shown on chip
- Tap chip → launches swipe session filtered to that category

**Primary CTA:**
- "Start Cleaning" button → `/swipe` (full unreviewed queue)
- "Smart Suggestions" shortcut → `/suggestions`

**Cleaning Streak:**
- "🔥 3-day streak" shown if sessions on 3+ consecutive days
- Stored and read from MMKV `stats.currentStreak`

---

### 3.6 Feature 6 — Smart Bulk Suggestions

**Description:** AI surfaces grouped cleanup opportunities confirmable with one tap.

**Suggestion Types:**

| Suggestion | Trigger Condition |
|---|---|
| "48 OTP screenshots found" | category = OTP, age > 1 day |
| "12 blurry screenshots" | Laplacian variance below threshold |
| "23 near-duplicate screenshots" | perceptual hash similarity > 0.92 |
| "Screenshots older than 90 days" | date_added < (now - 90d) |
| "Low-resolution accidental captures" | width × height below screen area threshold |

**UX:**
- Each suggestion is a card: title, count, 3 preview thumbnails
- "Delete All" → moves group to Recycle Bin with undo toast
- "Review Each" → launches filtered swipe session for that group

---

### 3.7 Feature 7 — Category View

**Description:** Browse all screenshots by AI-assigned category.

**Layout:**
- Segmented tabs (All | OTP | Receipts | Chats | Memes | Travel | Other)
- 3-column FlashList grid with `estimatedItemSize` tuned per device
- Long-press → multi-select mode → bulk actions
- Tap → full-screen preview at `/preview/[id]`
- FAB: "Swipe This Category" → launches filtered swipe session

---

### 3.8 Feature 8 — Settings

| Setting | Type | Default | Storage |
|---|---|---|---|
| Daily cleanup reminder | Toggle | OFF | MMKV |
| Reminder time | Time picker | 9:00 PM | MMKV |
| Auto-purge Recycle Bin | Toggle | ON | MMKV |
| Auto-purge after X days | Slider (7–90) | 30 days | MMKV |
| Smart suggestions | Toggle | ON | MMKV |
| Background scan | Toggle | ON | MMKV |
| Haptic feedback | Toggle | ON | MMKV |
| Accent color | Selector (Blue / Purple / Orange) | Blue | MMKV |
| Biometric app lock | Toggle | OFF | MMKV + SecureStore |
| About / Version | Info | — | — |
| Export stats (CSV) | Action | — | FileSystem |
| Clear all app data | Destructive | — | Wipe SQLite + MMKV |

**Biometric Lock (new in v2.0):**

When enabled, `expo-local-authentication` prompts Face ID / fingerprint on app foreground. The SQLCipher DB key is only accessible after successful biometric auth. The DB remains encrypted and inaccessible until biometrics pass.

---

## 4. Technical Architecture

### 4.1 Architecture Pattern

**Clean Architecture + Zustand (MVVM-adjacent)**

```
app/                      ← Expo Router routes (view layer)
src/
├── domain/               ← Pure TypeScript, no RN imports
│   ├── models/
│   ├── repositories/     ← Interfaces only
│   └── usecases/
├── data/
│   ├── db/               ← SQLite + SQLCipher
│   ├── repositories/     ← Implementations
│   └── scanner/
├── ml/
│   ├── classifier/
│   ├── ocr/
│   └── engine/
├── store/                ← Zustand slices (replaces ViewModel layer)
├── components/           ← Reusable composables
├── hooks/                ← Custom hooks (useSwipeGesture, etc.)
├── tasks/                ← Background tasks
├── security/             ← Key management + validation
└── theme/                ← Colors, typography, spacing
```

### 4.2 Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Language | TypeScript | 5.x (strict) |
| Framework | React Native + Expo | RN 0.74+, Expo SDK 51+ |
| JS Engine | Hermes | Enabled via Expo |
| RN Architecture | New Architecture (Fabric + JSI) | Enabled in app.json |
| Build | EAS Build | Latest |
| Routing | Expo Router | v3 |
| Styling | NativeWind (Tailwind) | v4 |
| Animations | Reanimated v3 | 3.x |
| Gestures | Gesture Handler | v2 |
| State | Zustand + immer | 4.x |
| Database | expo-sqlite/next (SQLCipher) | Expo SDK 51+ |
| Secure Storage | expo-secure-store | 13.x |
| Fast KV | react-native-mmkv | 2.x |
| Lists | FlashList | 1.x |
| Images | expo-image | 1.x |
| ML OCR | @react-native-ml-kit/text-recognition | 7.x |
| ML Classifier | TensorFlow.js + tfjs-react-native | 4.x |
| Background | expo-background-fetch + expo-task-manager | SDK 51 |
| Media | expo-media-library | SDK 51 |
| File System | expo-file-system | SDK 51 |
| Haptics | expo-haptics | SDK 51 |
| Notifications | expo-notifications | SDK 51 |
| Sensors | expo-sensors | SDK 51 |
| Auth | expo-local-authentication | SDK 51 |
| Permissions | expo-permissions (unified) | SDK 51 |
| Crypto | expo-crypto | SDK 51 |
| Min SDK | Android API 26 / iOS 16 | — |
| Target SDK | Android API 34 / iOS 17 | — |

### 4.3 Security Architecture

#### SQLCipher Encrypted Database

```typescript
// Key derivation + storage — never hardcoded, never in MMKV unencrypted
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite/next';

async function bootstrapDatabase() {
  let key = await SecureStore.getItemAsync('cs_db_key_v1');
  if (!key) {
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    key = Buffer.from(randomBytes).toString('hex');
    await SecureStore.setItemAsync('cs_db_key_v1', key, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    });
  }
  return SQLite.openDatabaseAsync('cleanswipe.db', { passphrase: key });
}
```

#### Key Security Properties

| Property | Implementation |
|---|---|
| DB encryption | SQLCipher AES-256-CBC on all pages |
| Key storage | iOS Secure Enclave / Android Keystore |
| Key access policy | AFTER_FIRST_UNLOCK (encrypted at rest) |
| Settings encryption | MMKV with AES-256 key from SecureStore |
| Biometric gate | expo-local-authentication; DB key only released post-auth |
| No network policy | No `INTERNET` permission in AndroidManifest |
| Log sanitization | logger.ts strips URIs/text in production builds |

### 4.4 SQLite Schema

```sql
CREATE TABLE screenshots (
  id              TEXT PRIMARY KEY,
  uri             TEXT NOT NULL,
  filename        TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  width           INTEGER,
  height          INTEGER,
  date_added      INTEGER NOT NULL,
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

CREATE INDEX idx_screenshots_status_date   ON screenshots (status, date_added DESC);
CREATE INDEX idx_screenshots_category_status ON screenshots (category, status);

CREATE TABLE swipe_sessions (
  id              TEXT PRIMARY KEY,
  started_at      INTEGER NOT NULL,
  ended_at        INTEGER,
  total_swiped    INTEGER NOT NULL DEFAULT 0,
  kept_count      INTEGER NOT NULL DEFAULT 0,
  deleted_count   INTEGER NOT NULL DEFAULT 0,
  archived_count  INTEGER NOT NULL DEFAULT 0,
  storage_freed   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE app_stats (
  id              INTEGER PRIMARY KEY DEFAULT 1,
  total_freed     INTEGER NOT NULL DEFAULT 0,
  total_deleted   INTEGER NOT NULL DEFAULT 0,
  current_streak  INTEGER NOT NULL DEFAULT 0,
  last_session_date TEXT
);
```

### 4.5 Domain Use Cases

```typescript
// src/domain/usecases/
GetScreenshotsUseCase         // Paginated from SQLite, filtered by status/category
ScanMediaLibraryUseCase       // expo-media-library → diff → insert new rows
ClassifyScreenshotUseCase     // OCR → rules → TFLite → update DB
SwipeActionUseCase            // Update screenshot status
UndoLastSwipeUseCase          // Pop undo stack, revert status
GetSmartSuggestionsUseCase    // Query DB for suggestion groups
EmptyRecycleBinUseCase        // MediaLibrary.delete + SQLite DELETE
GetDashboardStatsUseCase      // Aggregate stats (cached in MMKV)
ExportStatsUseCase            // Write CSV to expo-file-system for share
```

### 4.6 Swipe Gesture Implementation

```typescript
// src/hooks/useSwipeGesture.ts
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring,
  withDecay, interpolate, runOnJS
} from 'react-native-reanimated';
import { Gesture } from 'react-native-gesture-handler';

export function useSwipeGesture(onCommit: (dir: SwipeDirection) => void) {
  const offsetX = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const THRESHOLD = 156; // ~40% of 390pt screen width

  const gesture = Gesture.Pan()
    .onUpdate((e) => {
      'worklet';
      offsetX.value = e.translationX;
      offsetY.value = e.translationY;
    })
    .onEnd((e) => {
      'worklet';
      if (e.translationX > THRESHOLD)       runOnJS(onCommit)('RIGHT');
      else if (e.translationX < -THRESHOLD)  runOnJS(onCommit)('LEFT');
      else if (e.translationY < -THRESHOLD)  runOnJS(onCommit)('UP');
      else if (e.translationY > THRESHOLD)   runOnJS(onCommit)('DOWN');
      else {
        offsetX.value = withSpring(0, { stiffness: 200, damping: 20 });
        offsetY.value = withSpring(0, { stiffness: 200, damping: 20 });
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.value },
      { translateY: offsetY.value },
      { rotate: `${(offsetX.value / 30).toFixed(2)}deg` },
    ],
  }));

  const overlayOpacity = (direction: SwipeDirection) =>
    useAnimatedStyle(() => {
      'worklet';
      const relevant = direction === 'RIGHT' || direction === 'LEFT'
        ? offsetX.value
        : offsetY.value;
      const sign = direction === 'RIGHT' || direction === 'UP' ? 1 : -1;
      return {
        opacity: interpolate(relevant * sign, [0, THRESHOLD], [0, 0.8]),
      };
    });

  return { gesture, cardStyle, overlayOpacity, offsetX, offsetY };
}
```

### 4.7 Classification Pipeline

```typescript
// src/ml/engine/Pipeline.ts
export class ScreenshotClassificationPipeline {
  constructor(
    private ocr: MLKitOCREngine,
    private rules: CategoryRuleEngine,
    private classifier: TFJSImageClassifier
  ) {}

  async classify(screenshot: ScreenshotEntity): Promise<ClassificationResult> {
    // Step 1: Heuristics (<5ms)
    const heuristic = this.applyHeuristics(screenshot);
    if (heuristic.confidence > 0.90) return heuristic;

    // Step 2: OCR (50–200ms)
    const text = await this.ocr.recognizeText(screenshot.uri);

    // Step 3: Rules (<10ms)
    const rule = this.rules.classify(text);
    if (rule.confidence > 0.75) return { ...rule, extractedText: text };

    // Step 4: TFLite (<200ms)
    const ml = await this.classifier.classify(screenshot.uri);

    // Step 5: Ensemble
    const best = [rule, ml].sort((a, b) => b.confidence - a.confidence)[0];
    return { ...best, extractedText: text };
  }
}
```

### 4.8 Background Tasks

```typescript
// src/tasks/DailyScanTask.ts
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

TaskManager.defineTask('DAILY_SCAN_TASK', async () => {
  try {
    const db = await getDatabase();
    await ScanMediaLibraryUseCase.execute(db);
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// Registration in App.tsx
await BackgroundFetch.registerTaskAsync('DAILY_SCAN_TASK', {
  minimumInterval: 86400, // 24 hours
  stopOnTerminate: false,
  startOnBoot: true,
});
```

---

## 5. Design System

### 5.1 Color Tokens

```typescript
// src/theme/colors.ts
export const Colors = {
  // Backgrounds
  bg:         '#000000',
  bgGradientA:'#0C1022',
  bgGradientB:'#0A0F1C',

  // Surfaces
  surface1:   '#111520',
  surface2:   '#141A30',
  surface3:   '#181F38',

  // Accents
  blue:       '#4A8DFF',
  blueDark:   '#2F5BFF',
  orange:     '#FF7A3D',
  green:      '#30D158',
  red:        '#FF453A',

  // Text
  textPrimary:   '#F5F7FA',
  textSecondary: '#9AA4C3',
  textTertiary:  '#6E7899',

  // Swipe overlays (with alpha)
  keepOverlay:      'rgba(48,209,88,0.27)',
  deleteOverlay:    'rgba(255,69,58,0.27)',
  archiveOverlay:   'rgba(74,141,255,0.27)',
  importantOverlay: 'rgba(255,122,61,0.27)',
} as const;
```

### 5.2 Typography

```typescript
// src/theme/typography.ts
export const Typography = {
  displayLarge: { fontSize: 36, fontWeight: '700' as const, letterSpacing: -0.5 },
  titleLarge:   { fontSize: 22, fontWeight: '600' as const },
  bodyMedium:   { fontSize: 15, fontWeight: '400' as const, color: Colors.textSecondary },
  labelSmall:   { fontSize: 12, fontWeight: '500' as const, color: Colors.textTertiary },
};
```

### 5.3 Spacing Scale

```typescript
// src/theme/spacing.ts
export const Spacing = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48
} as const;
```

### 5.4 Radius Scale

```typescript
export const Radius = {
  sm: 8, md: 16, lg: 24, xl: 32
} as const;
```

---

## 6. Permissions Strategy

### 6.1 Permission Flow

```
App Launch
    ↓
Check MMKV 'onboarding_complete'
    ↓
NOT COMPLETE → Onboarding flow (/onboarding/0 → 1 → 2)
    → Screen 2: "CleanSwipe needs access to your screenshots."
    → "Your photos never leave your device. Everything is encrypted."
    → [Grant Access] → expo-media-library.requestPermissionsAsync()
    ↓
GRANTED → SQLite bootstrap → MediaLibrary scan → HomeScreen
```

**Philosophy:** Ask for the minimum. Explain WHY in plain language. Never ask early; never ask for permissions not required.

### 6.2 Permission Matrix

| Permission | Required For | When Asked |
|---|---|---|
| MEDIA_LIBRARY | Read screenshots | Onboarding |
| MEDIA_LIBRARY write | Delete assets | Before first Recycle Bin purge |
| BACKGROUND_FETCH | Daily scan task | On first Settings enable |
| NOTIFICATIONS | Daily reminder | Settings, only if reminder toggled ON |
| LOCAL_AUTHENTICATION | Biometric lock | Settings, only if biometric toggled ON |

---

## 7. Performance Requirements

| Metric | Target |
|---|---|
| App cold start | < 1.5s (Hermes + New Architecture) |
| Initial scan (500 screenshots) | < 10s |
| Classification per screenshot | < 300ms average |
| Swipe animation frame rate | Consistent 60fps (Reanimated worklet) |
| Memory usage (idle) | < 80MB |
| Memory usage (active swipe) | < 150MB |
| MMKV read (settings/stats) | < 1ms (synchronous) |
| SQLite paginated query (50 rows) | < 20ms |
| JavaScript bundle size | < 3MB (Hermes bytecode) |
| APK / IPA size | < 40MB |
| TFLite model size | < 10MB |

---

## 8. Privacy & Security

| Requirement | Implementation |
|---|---|
| Zero network requests | No INTERNET permission in manifest |
| All data local | SQLite in app-private storage, encrypted |
| Database encryption | SQLCipher AES-256-CBC |
| Key storage | iOS Secure Enclave / Android Keystore via expo-secure-store |
| Settings encryption | MMKV with AES-256 key from Keystore |
| No accounts | No login, no email, no profile |
| Optional biometric lock | expo-local-authentication, DB only decrypts after auth |
| Soft-delete only | Files not permanently deleted until 30-day timer or manual confirm |
| No analytics SDK | Zero crash reporting, zero telemetry SDK imported |
| Log sanitization | All `console.log` calls stripped in production via Babel plugin |

---

## 9. Edge Cases & Error Handling

| Scenario | Handling |
|---|---|
| Asset URI invalid (externally deleted) | `fileValidator.validateURI()` → skip card, mark `CORRUPTED` in SQLite |
| Biometric auth failure | Retry 3× then show passcode fallback; never expose DB unencrypted |
| SQLCipher DB key lost (device wipe) | New key generated; DB starts fresh — warn user during onboarding |
| MediaLibrary permission revoked mid-session | Error state, prompt re-permission gracefully |
| TFLite model load failure | Fallback to rule-engine only; log error locally |
| OCR returns empty string | Skip OCR, send directly to TFLite classifier |
| Screenshot is 0 bytes / corrupted | Mark `CORRUPTED` in SQLite, skip swipe card |
| iOS delete confirmation dialog | Batch deletions, inform user dialog will appear |
| > 5000 screenshots | Batch scan in 200-item chunks; progress indicator on home |
| Duplicate assets | Deduplicate by MediaLibrary asset ID before insert |
| Background task killed by OS | Re-register in `App.tsx` on next foreground; use `KEEP` existing policy |
| MMKV key not yet initialized | Gate all store reads behind `isReady` flag; show skeleton |

---

## 10. Screens Summary

| Screen | Route | Component |
|---|---|---|
| Onboarding | `/onboarding/[step]` | `OnboardingScreen` |
| Home Dashboard | `/(tabs)/index` | `HomeScreen` |
| Swipe Cleaner | `/swipe?category=[filter]` | `SwipeScreen` |
| Category Browser | `/(tabs)/categories` | `CategoryScreen` |
| Recycle Bin | `/(tabs)/recycle` | `RecycleBinScreen` |
| Smart Suggestions | `/suggestions` | `SuggestionsScreen` |
| Settings | `/(tabs)/settings` | `SettingsScreen` |
| Full Preview | `/preview/[id]` | `PreviewScreen` |

---

## 11. Release Scope

### v2.0 (This Build — MVP)
- Screenshot scanning + categorization (Android + iOS)
- Swipe interface (Right/Left/Up/Down) via Reanimated v3 worklets
- SQLCipher encrypted local database
- Biometric app lock option
- Recycle Bin with 30-day auto-purge
- Home dashboard with MMKV-cached stats
- Category browser with FlashList
- Settings (reminders, haptics, accent color, biometrics, purge timer)

### v2.1 (Post-launch Polish)
- Smart bulk suggestions (OTPs, blurry shots, duplicates)
- Duplicate perceptual hash detection
- Blurry screenshot detection (Laplacian via VisionCamera frame processor)
- Swipe session history
- Cleaning streak gamification

### v2.2 (Power Features)
- Custom category rules (user-defined regex)
- Export stats as CSV
- Home screen widget (expo-widgets)
- Deep link shortcut to swipe session
- SQLCipher key rotation (security maintenance)

---

*PRD Version 2.0 — CleanSwipe React Native Expo Refactor*