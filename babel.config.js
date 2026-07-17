module.exports = function (api) {
  api.cache(true);
  return {
    // babel-preset-expo applies the react-native-worklets plugin (required by
    // react-native-reanimated v4). Without this, worklets aren't compiled and
    // Reanimated crashes natively on device.
    presets: ['babel-preset-expo'],
  };
};
