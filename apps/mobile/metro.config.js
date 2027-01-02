const { emojiCatalogue } = require('@vibes/ui/scripts/emoji-catalogue');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
const emoji = emojiCatalogue();

// Shared UI and app components must use the same styling runtime.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === emoji.source)
    return { type: 'sourceFile', filePath: emoji.file };
  const isStylingRuntime =
    moduleName === 'react-native-css' ||
    moduleName.startsWith('react-native-css/');
  const origin = isStylingRuntime
    ? { ...context, originModulePath: __filename }
    : context;

  return context.resolveRequest(origin, moduleName, platform);
};

const nativewindConfig = withNativewind(config);
const resolveNativewind = nativewindConfig.resolver.resolveRequest;

nativewindConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  // Expo needs React Native's complete native-view and asset registry exports.
  if (
    moduleName === 'react-native' &&
    /\/node_modules\/(?:expo|expo-[^/]+|@expo\/[^/]+)\//.test(
      context.originModulePath,
    )
  ) {
    return context.resolveRequest(context, moduleName, platform);
  }

  return resolveNativewind(context, moduleName, platform);
};

module.exports = nativewindConfig;
