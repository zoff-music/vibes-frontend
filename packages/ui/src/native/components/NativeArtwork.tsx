import { Image, type ImageProps } from 'expo-image';
import { styled } from 'nativewind';
import type { ComponentType } from 'react';

interface NativeArtworkProps {
  accessibilityLabel?: string;
  source: string;
  recyclingKey?: string;
}

const ArtworkImage: ComponentType<ImageProps & { className: string }> = styled(
  Image,
  { className: 'style' },
);

export function NativeArtwork({
  accessibilityLabel,
  source,
  recyclingKey,
}: NativeArtworkProps) {
  return (
    <ArtworkImage
      className="size-full"
      source={source}
      contentFit="cover"
      {...(accessibilityLabel && { accessibilityLabel })}
      {...(recyclingKey !== undefined && {
        cachePolicy: 'memory-disk',
        recyclingKey,
      })}
    />
  );
}
