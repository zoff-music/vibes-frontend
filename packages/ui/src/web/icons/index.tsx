import { classNames } from '@vibes/shared';
import type { SVGProps } from 'preact/compat';
import {
  addReactionIcon,
  alertIcon,
  arrowLeftIcon,
  arrowRightIcon,
  autoThemeIcon,
  caretIcon,
  castIcon,
  checkCircleIcon,
  checkIcon,
  chevronLeftIcon,
  chevronRightIcon,
  closeIcon,
  copyIcon,
  crownIcon,
  diceIcon,
  externalLinkIcon,
  type IconDefinition,
  infoIcon,
  moonIcon,
  pauseIcon,
  playIcon,
  plusIcon,
  queueIcon,
  remoteIcon,
  resetIcon,
  searchIcon,
  settingsIcon,
  shareIcon,
  skipIcon,
  sparklesIcon,
  spinnerIcon,
  sunIcon,
  trashIcon,
  volumeIcon,
  volumeMutedIcon,
  voteIcon,
  youTubeOfficialIconPath,
  youTubeOfficialIconViewBox,
} from '../../shared';

import soundCloudDark from '../assets/providers/soundcloud-symbol-dark.webp?no-inline';
import soundCloudLight from '../assets/providers/soundcloud-symbol-light.webp?no-inline';

export type ProviderMarkAppearance = 'auto' | 'light' | 'dark';

export type IconProps = SVGProps<SVGSVGElement>;

export interface ProviderSvgIconProps extends IconProps {
  appearance?: ProviderMarkAppearance;
}

interface DefinitionIconProps extends IconProps {
  definition: IconDefinition;
}

const DefinitionIcon = ({ definition, ...props }: DefinitionIconProps) => (
  <svg viewBox={definition.viewBox} fill="currentColor" {...props}>
    {definition.paths.map((path) => (
      <path d={path} key={path} />
    ))}
  </svg>
);

export const AddReactionIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={addReactionIcon} {...props} />
);
export const ArrowLeftIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={arrowLeftIcon} {...props} />
);
export const ArrowRightIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={arrowRightIcon} {...props} />
);
export const ChevronDownIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={caretIcon} {...props} />
);
export const ChevronLeftIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={chevronLeftIcon} {...props} />
);
export const ChevronRightIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={chevronRightIcon} {...props} />
);
export const SunIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={sunIcon} {...props} />
);
export const MoonIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={moonIcon} {...props} />
);
export const ShareIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={shareIcon} {...props} />
);
export const SettingsIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={settingsIcon} {...props} />
);
export const CloseIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={closeIcon} {...props} />
);
export const SearchIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={searchIcon} {...props} />
);
export const SparklesIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={sparklesIcon} {...props} />
);
export const InfoIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={infoIcon} {...props} />
);
export const AlertCircleIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={alertIcon} {...props} />
);
export const CopyIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={copyIcon} {...props} />
);
export const CheckIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={checkIcon} {...props} />
);
export const CheckCircleIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={checkCircleIcon} {...props} />
);
export const TrashIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={trashIcon} {...props} />
);
export const VoteIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={voteIcon} {...props} />
);
export const QueueEmptyIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={queueIcon} {...props} />
);
export const PlayIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={playIcon} {...props} />
);
export const PauseIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={pauseIcon} {...props} />
);
export const SkipIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={skipIcon} {...props} />
);
export const ResetIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={resetIcon} {...props} />
);
export const VolumeIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={volumeIcon} {...props} />
);
export const VolumeMutedIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={volumeMutedIcon} {...props} />
);
export const SpinnerIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={spinnerIcon} {...props} />
);
export const ExternalLinkIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={externalLinkIcon} {...props} />
);

interface CastIconProps extends IconProps {
  showDot?: boolean;
}

export const CastIcon = ({ showDot, ...props }: CastIconProps) => (
  <svg viewBox={castIcon.viewBox} fill="currentColor" {...props}>
    {castIcon.paths.map((path) => (
      <path d={path} key={path} />
    ))}
    {showDot && <rect x="2" y="19" width="3" height="3" />}
  </svg>
);

export const RemoteIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={remoteIcon} aria-hidden="true" {...props} />
);

/**
 * Official YouTube icon in its monochrome variants: Almost Black (#212121)
 * or White, with a transparent triangle in both themes. The geometry is
 * unchanged; attribution layouts reserve at least 24px visible height and
 * triangle-height clear space on every side.
 */
export const YouTubeIcon = ({
  appearance = 'auto',
  className,
  ...props
}: ProviderSvgIconProps) => (
  <svg
    aria-hidden="true"
    {...props}
    viewBox={youTubeOfficialIconViewBox}
    className={classNames(
      'min-h-6 min-w-[34px] shrink-0',
      String(className ?? ''),
    )}
    data-provider-mark="youtube"
  >
    <path
      className={classNames(
        appearance === 'auto' && 'fill-[#212121] dark:fill-white',
        appearance === 'light' && 'fill-[#212121]',
        appearance === 'dark' && 'fill-white',
      )}
      fillRule="evenodd"
      d={youTubeOfficialIconPath}
    />
  </svg>
);

/**
 * Official SoundCloud compact symbol cropped to its glyph so it balances
 * optically alongside the YouTube icon in mixed-source lists while meeting
 * SoundCloud's 24px minimum width.
 */
export const SoundCloudIcon = ({
  appearance = 'auto',
  className,
  ...props
}: ProviderSvgIconProps) => (
  <svg
    aria-hidden="true"
    {...props}
    viewBox="20 45 102 46"
    fill="currentColor"
    className={classNames('min-h-5 min-w-11 shrink-0', String(className ?? ''))}
    data-provider-mark="soundcloud"
  >
    {appearance !== 'dark' && (
      <image
        href={soundCloudLight}
        width="140"
        height="136"
        className={classNames(appearance === 'auto' && 'provider-mark-light')}
      />
    )}
    {appearance !== 'light' && (
      <image
        href={soundCloudDark}
        x="-4"
        y="-4"
        width="148"
        height="142"
        className={classNames(appearance === 'auto' && 'provider-mark-dark')}
      />
    )}
  </svg>
);

export const PlusIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={plusIcon} {...props} />
);

export const CircleHalfIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={autoThemeIcon} {...props} />
);

export const DiceIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={diceIcon} {...props} />
);

export const CrownIcon = ({ ...props }: IconProps) => (
  <DefinitionIcon definition={crownIcon} {...props} />
);
