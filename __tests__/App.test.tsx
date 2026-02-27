import React from 'react';
import { Text } from 'react-native';

import { act, render } from '@testing-library/react-native';

import { useAppStore } from '../store/useAppStore';

function ThemeText() {
  const themePreference = useAppStore((s) => s.themePreference);
  return <Text>{themePreference}</Text>;
}

describe('useAppStore', () => {
  it('toggles theme preference', () => {
    const { getByText } = render(<ThemeText />);

    expect(getByText('system')).toBeTruthy();

    act(() => {
      useAppStore.getState().toggleTheme();
    });

    expect(getByText('dark')).toBeTruthy();
  });
});

