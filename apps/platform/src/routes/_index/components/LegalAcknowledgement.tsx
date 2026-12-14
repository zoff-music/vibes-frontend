import { Link } from '@kasperrt/smolter/preact';

export function LegalAcknowledgement() {
  return (
    <p className="max-w-sm text-[clamp(0.6875rem,3vw,0.8125rem)] leading-snug text-balance text-[#4b2858] sm:max-w-[min(42vw,24rem)] dark:text-[#f3e6ff]">
      By continuing, you agree to the{' '}
      <Link
        className="hover:text-theme focus-visible:ring-secondary cursor-pointer font-medium underline decoration-current underline-offset-4 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        to="/terms-of-service"
      >
        Terms
      </Link>{' '}
      and{' '}
      <Link
        className="hover:text-theme focus-visible:ring-secondary cursor-pointer font-medium underline decoration-current underline-offset-4 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        to="/privacy-policy"
      >
        Privacy Policy
      </Link>
      .
    </p>
  );
}
