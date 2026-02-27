module.exports = function (api) {
  api.cache(true);

  const plugins = [
    // `react-native-reanimated/plugin` must be last.
    'react-native-reanimated/plugin',
  ];

  if (process.env.NODE_ENV === 'production') {
    // Keep reanimated last.
    plugins.unshift('transform-remove-console');
  }

  return {
    presets: ['babel-preset-expo', 'nativewind/babel'],
    plugins,
  };
};

