import { useEffect, useState } from 'preact/compat';
import QRCode from 'qrcode';
import logoUrl from '../../assets/icon.png';

interface QrCodeProps {
  value: string;
}

export function QrCode({ value }: QrCodeProps) {
  const [source, setSource] = useState('');
  useEffect(() => {
    const loadQrCode = async () => {
      const dataUrl = await QRCode.toDataURL(value, {
        color: { dark: '#ffffff', light: '#000000' },
        errorCorrectionLevel: 'H',
        margin: 4,
        width: 176,
      });
      setSource(dataUrl);
    };
    void loadQrCode();
  }, [value]);

  if (!source)
    return <div className="size-28 rounded-2xl bg-black 2xl:size-40" />;

  return (
    <div className="relative size-28 overflow-hidden rounded-2xl bg-black 2xl:size-40">
      <img
        alt="Scan to join this Zoff room"
        className="size-28 2xl:size-40"
        src={source}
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
