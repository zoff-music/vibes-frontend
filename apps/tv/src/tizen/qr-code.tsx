import { useEffect, useRef } from 'preact/compat';
import QRCode from 'qrcode';
import logoUrl from '../../assets/icon.png';

interface QrCodeProps {
  value: string;
}

export function QrCode({ value }: QrCodeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    // Draw once into the displayed canvas without encoding and decoding a PNG.
    QRCode.toCanvas(
      target,
      value,
      {
        color: { dark: '#ffffff', light: '#000000' },
        errorCorrectionLevel: 'H',
        margin: 4,
        width: 176,
      },
      (error) => {
        // The renderer sets pixel dimensions. The TV layout owns the display size.
        target.removeAttribute('style');
        target.hidden = Boolean(error);
      },
    );
  }, [value]);

  return (
    <div className="relative size-28 overflow-hidden rounded-2xl bg-black 2xl:size-40">
      <canvas
        key={value}
        ref={canvas}
        role="img"
        aria-label="Scan to join this Zoff room"
        className="size-full"
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <img
          alt=""
          className="size-6 rounded-lg bg-black p-1 2xl:size-8"
          src={logoUrl}
        />
      </div>
    </div>
  );
}
