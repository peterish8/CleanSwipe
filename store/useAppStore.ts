import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '../storage/mmkv';

export type ThemePreference = 'system' | 'light' | 'dark';

type AppState = {
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      themePreference: 'system',
      setThemePreference: (pref) => set({ themePreference: pref }),
      toggleTheme: () => {
        const current = get().themePreference;
        set({
          themePreference:
            current === 'dark' ? 'light' : current === 'light' ? 'dark' : 'dark',
        });
      },
    }),
    {
      name: 'cleanswipe.app',
      storage: createJSONStorage(() => zustandStorage),
      version: 1,
    }
  )
);

