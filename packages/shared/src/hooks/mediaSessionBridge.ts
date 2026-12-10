// The browser routes hardware media actions to a document with active media.
const SAMPLE_RATE = 8000;
const BLOCK_SAMPLES = SAMPLE_RATE * 8;
// Even the two Gecko elements mixed together peak below -160 dBFS. Exact
// silence (or element volume <= 1e-7) is ineligible for Gecko media control.
const BRIDGE_VOLUME = 0.0000005;

interface MediaSessionBridgeOptions {
  duration?: number;
  gecko?: boolean;
}

function bridgeWave(samples: number, gecko: boolean) {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const bytes = new Uint8Array(header);
  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++)
      bytes[offset + i] = text.charCodeAt(i);
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  writeText(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeText(36, 'data');
  view.setUint32(40, samples, true);

  // Reuse the same immutable block for the entire track. A long video
  // should not require allocating or synthesizing hours of PCM samples.
  const pcm = new Uint8Array(Math.min(samples, BLOCK_SAMPLES)).fill(128);
  if (gecko) {
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] = 128 + Math.round(Math.sin((i * Math.PI) / 4));
    }
  }
  const block = new Blob([pcm]);
  const parts: BlobPart[] = [header];
  for (let remaining = samples; remaining > 0; remaining -= block.size) {
    parts.push(remaining >= block.size ? block : block.slice(0, remaining));
  }
  return new Blob(parts, { type: 'audio/wav' });
}

export class MediaSessionBridge {
  private readonly url: string;
  private readonly anchor: HTMLAudioElement;
  private readonly refresher?: HTMLAudioElement;
  private readonly mirrorsTrack: boolean;

  constructor({ duration, gecko = false }: MediaSessionBridgeOptions = {}) {
    // Keep 8-bit PCM word-aligned for the RIFF data chunk.
    const samples = Math.round(((duration ?? 0) * SAMPLE_RATE) / 2) * 2;
    // RIFF encodes its byte length in an unsigned 32-bit field.
    this.mirrorsTrack = samples > 0 && samples <= 0xffffffff - 36;
    this.url = URL.createObjectURL(
      bridgeWave(this.mirrorsTrack ? samples : BLOCK_SAMPLES, gecko),
    );
    this.anchor = this.createAudio();
    if (gecko) {
      this.anchor.volume = BRIDGE_VOLUME;
      this.refresher = this.createAudio();
      this.refresher.volume = BRIDGE_VOLUME;
      this.refresher.addEventListener('timeupdate', this.refreshOwnership);
    }
  }

  private createAudio() {
    const audio = new Audio(this.url);
    audio.loop = true;
    audio.preload = 'auto';
    return audio;
  }

  private refreshOwnership = () => {
    // Gecko gives control to a newly audible iframe, even mid-track. Keep
    // the anchor continuously eligible while refreshing the second element:
    // dropping the document's last audible element briefly routes Next to
    // YouTube and makes Zen rebuild its controls on every update.
    if (!this.refresher || this.refresher.paused || this.anchor.paused) return;
    this.refresher.volume = 0;
    this.refresher.volume = BRIDGE_VOLUME;
  };

  get paused() {
    return this.anchor.paused || this.refresher?.paused === true;
  }

  async play() {
    await Promise.all([this.anchor.play(), this.refresher?.play()]);
  }

  pause() {
    this.anchor.pause();
    this.refresher?.pause();
  }

  syncPosition(position: number) {
    // Zen and macOS Touch Bar publish the element's native timeline, even
    // when the document has explicitly supplied a Media Session position.
    if (!this.mirrorsTrack) return;
    for (const audio of [this.anchor, this.refresher]) {
      if (audio && Math.abs(audio.currentTime - position) > 0.75) {
        audio.currentTime = position;
      }
    }
  }

  dispose() {
    this.refresher?.removeEventListener('timeupdate', this.refreshOwnership);
    for (const audio of [this.anchor, this.refresher]) {
      if (!audio) continue;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    URL.revokeObjectURL(this.url);
  }
}
