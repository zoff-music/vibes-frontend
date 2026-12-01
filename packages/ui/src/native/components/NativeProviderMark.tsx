import type { SourceType } from '@vibes/models';
import { Image, type ImageSourcePropType, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  getProviderDisplayName,
  youTubeMonochromeDarkFill,
  youTubeMonochromeLightFill,
  youTubeOfficialIconPath,
  youTubeOfficialIconViewBox,
} from '../../shared';
import soundCloudSymbolDark from '../../shared/assets/providers/soundcloud-symbol-dark.png';
import soundCloudSymbolLight from '../../shared/assets/providers/soundcloud-symbol-light.png';
import soundCloudWordmarkDark from '../../shared/assets/providers/soundcloud-wordmark-dark.png';
import soundCloudWordmarkLight from '../../shared/assets/providers/soundcloud-wordmark-light.png';
import youTubeWordmarkDark from '../../shared/assets/providers/youtube-wordmark-dark.png';
import youTubeWordmarkLight from '../../shared/assets/providers/youtube-wordmark-light.png';

export type NativeProviderScheme = 'light' | 'dark';

export type NativeProviderIconSize = 'default' | 'lg';

interface NativeProviderIconProps {
  provider: SourceType;
  scheme: NativeProviderScheme;
  size?: NativeProviderIconSize;
}

/**
 * Official monochrome YouTube icon (24dp default height, 28dp large/TV)
 * and optically balanced official SoundCloud compact symbol (44x20dp default,
 * 53x24dp large/TV). Neither mark is recolored or stretched.
 */
export function NativeProviderIcon({
  provider,
  scheme,
  size = 'default',
}: NativeProviderIconProps) {
  if (provider === 'soundcloud') {
    const frame =
      size === 'lg' ? soundCloudLargeIconFrame : soundCloudDefaultIconFrame;
    const imageStyle =
      scheme === 'dark' ? frame.darkImageStyle : frame.lightImageStyle;
    const source = toNativeImageSource(
      scheme === 'dark' ? soundCloudSymbolDark : soundCloudSymbolLight,
    );

    return (
      <View
        className="items-center justify-center overflow-hidden"
        style={frame.boxStyle}
      >
        <Image resizeMode="contain" source={source} style={imageStyle} />
      </View>
    );
  }

  const dimensions =
    size === 'lg' ? youTubeLargeIconDimensions : youTubeDefaultIconDimensions;
  const fill =
    scheme === 'dark' ? youTubeMonochromeDarkFill : youTubeMonochromeLightFill;

  return (
    <Svg
      height={dimensions.height}
      viewBox={youTubeOfficialIconViewBox}
      width={dimensions.width}
    >
      <Path d={youTubeOfficialIconPath} fill={fill} fillRule="evenodd" />
    </Svg>
  );
}

interface NativeProviderMarkProps {
  compact?: boolean;
  provider: SourceType;
  scheme: NativeProviderScheme;
}

/**
 * Official monochrome provider wordmarks for feature selectors (create room,
 * room settings, search provider tabs). Uses unmodified official artwork with
 * built-in clear space.
 */
export function NativeProviderMark({
  compact = false,
  provider,
  scheme,
}: NativeProviderMarkProps) {
  const source = toNativeImageSource(
    provider === 'soundcloud'
      ? scheme === 'dark'
        ? soundCloudWordmarkDark
        : soundCloudWordmarkLight
      : scheme === 'dark'
        ? youTubeWordmarkDark
        : youTubeWordmarkLight,
  );
  const style =
    provider === 'soundcloud'
      ? compact
        ? soundCloudCompactWordmarkStyle
        : soundCloudWordmarkStyle
      : compact
        ? youTubeCompactWordmarkStyle
        : youTubeWordmarkStyle;

  return (
    <Image
      accessibilityLabel={getProviderDisplayName(provider)}
      resizeMode="contain"
      source={source}
      style={style}
    />
  );
}

function toNativeImageSource(asset: string | number): ImageSourcePropType {
  if (typeof asset === 'number') return asset;

  return { uri: asset };
}

const youTubeDefaultIconDimensions = {
  height: 24,
  width: 34,
};

const youTubeLargeIconDimensions = {
  height: 28,
  width: 40,
};

const soundCloudDefaultIconFrame = {
  boxStyle: { height: 20, width: 44 },
  darkImageStyle: { height: 62, width: 64 },
  lightImageStyle: { height: 59, width: 61 },
};

const soundCloudLargeIconFrame = {
  boxStyle: { height: 24, width: 53 },
  darkImageStyle: { height: 74, width: 77 },
  lightImageStyle: { height: 71, width: 73 },
};

const youTubeWordmarkStyle = {
  height: 48,
  width: 143,
};

const youTubeCompactWordmarkStyle = {
  height: 44,
  width: 131,
};

const soundCloudWordmarkStyle = {
  height: 40,
  width: 160,
};

const soundCloudCompactWordmarkStyle = {
  height: 36,
  width: 144,
};
