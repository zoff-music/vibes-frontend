import { QRCodeSVG } from 'qrcode.react';
import { remotePairingUrl } from '../../utils/remotePairing';
import { useRemoteControl } from '../remote/RemoteControlProvider';
import { FormRow, FormSection, PushButton, Switch } from './controls';

const platformLogoUrl = `${import.meta.env.BASE_URL}logo.png`;

const expiryFormat = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

/** Settings › Remote Control: pair a phone to control this Mac's playback. */
export function RemoteSettings() {
  const { remote, pairing, busy, enableRemote, disableRemote } =
    useRemoteControl();
  const connected = remote.enabled && remote.paired && !pairing;
  const waiting = remote.enabled && !remote.paired && !pairing;
  const expiresAt = pairing ? new Date(pairing.pairingExpiresAt) : null;
  const expiry =
    expiresAt && !Number.isNaN(expiresAt.getTime())
      ? expiryFormat.format(expiresAt)
      : null;
  const status = !remote.enabled
    ? 'Off. No other device can control Zoff.'
    : remote.paired
      ? 'On. A paired remote controls this Mac.'
      : 'On. Waiting for a device to pair.';

  return (
    <FormSection
      title="Remote Control"
      description="Play, pause, skip, change the volume and switch rooms from your phone. The music keeps playing on this Mac."
      footer="Turning remote control off disconnects every paired device immediately."
    >
      <FormRow
        id="setting-remote-control"
        label="Allow remote control"
        description={status}
      >
        <Switch
          label="Allow remote control"
          checked={remote.enabled}
          disabled={busy}
          onChange={(on) => {
            if (on) enableRemote();
            else disableRemote();
          }}
        />
      </FormRow>

      {connected && (
        <FormRow
          label={
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="desktop-remote-dot bg-secondary size-2 rounded-full"
              />
              Remote connected
            </span>
          }
          description="Pairing a new device replaces the one connected now."
        >
          <PushButton onClick={enableRemote} disabled={busy}>
            Pair New Device
          </PushButton>
        </FormRow>
      )}

      {waiting && (
        <FormRow
          label="No remote paired"
          description="Show a fresh code to pair your phone."
        >
          <PushButton variant="primary" onClick={enableRemote} disabled={busy}>
            Show Pairing Code
          </PushButton>
        </FormRow>
      )}

      {pairing && (
        <div className="flex items-center gap-5 px-4 py-4">
          <div className="shrink-0 rounded-xl bg-white p-2 shadow-sm">
            <QRCodeSVG
              value={remotePairingUrl(pairing)}
              size={148}
              bgColor="#ffffff"
              fgColor="#2a1840"
              level="H"
              marginSize={1}
              title="Pair a Zoff remote"
              imageSettings={{
                src: platformLogoUrl,
                height: 28,
                width: 28,
                excavate: true,
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-theme text-ui font-medium">
              Scan with your phone’s camera
            </p>
            <p className="text-theme-muted text-caption mt-0.5 leading-snug">
              Or open zoff.me/remotes/join and enter:
            </p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1">
              <dt className="text-theme-subtle text-caption">Remote ID</dt>
              <dd className="text-theme min-w-0 font-mono text-xs break-all select-all">
                {pairing.id}
              </dd>
              <dt className="text-theme-subtle text-caption">Code</dt>
              <dd className="dark:text-secondary font-mono text-lg font-semibold tracking-widest text-cyan-800 select-all">
                {pairing.pairingCode}
              </dd>
            </dl>
            <div className="mt-3 flex items-center gap-3">
              <PushButton onClick={enableRemote} disabled={busy}>
                New Code
              </PushButton>
              <span className="text-theme-subtle text-caption">
                {expiry
                  ? `Single use. Expires at ${expiry}.`
                  : 'Single use. Expires shortly.'}
              </span>
            </div>
          </div>
        </div>
      )}
    </FormSection>
  );
}
