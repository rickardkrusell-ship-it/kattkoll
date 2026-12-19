// Normalize mobile browser recordings into 16 kHz mono PCM.
export async function wav(blob: Blob) {
  if (!blob.size || blob.size > 8000000) throw Error();
  const context = new OfflineAudioContext(1, 1, 16000);
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  if (audio.duration > 17) throw Error();
  const renderer = new OfflineAudioContext(1, audio.length, 16000);
  const source = renderer.createBufferSource();
  source.buffer = audio;
  source.connect(renderer.destination);
  source.start();
  const samples = (await renderer.startRendering()).getChannelData(0);
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const tag = (offset: number, s: string) =>
    bytes.set(new TextEncoder().encode(s), offset);
  tag(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, bytes.length - 44, true);
  samples.forEach((v, i) =>
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true),
  );
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(new Blob([bytes], { type: "audio/wav" }));
  });
}
