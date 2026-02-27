jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual('react-native-gesture-handler/jestSetup');
  return actual;
});

jest.mock('react-native-mmkv', () => {
  const store = new Map();

  class MMKV {
    getString(key) {
      const v = store.get(key);
      return typeof v === 'string' ? v : undefined;
    }
    set(key, value) {
      store.set(key, String(value));
    }
    delete(key) {
      store.delete(key);
    }
  }

  return { MMKV };
});

