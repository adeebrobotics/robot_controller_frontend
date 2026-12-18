export interface TranscriptionResult {
  success: true;
  text: string;
}

type Transcriber = (audio: Blob, options?: Record<string, unknown>) => Promise<{ text?: string }>;

// ONNX export of distil-whisper/distil-small.en for browser inference.
// It is larger than Whisper Tiny, but substantially more accurate for short
// English commands and technical wording.
const MODEL_ID = 'onnx-community/distil-small.en';
let transcriberPromise: Promise<Transcriber> | undefined;

async function decodeToWhisperAudio(audio: Blob): Promise<Float32Array> {
  if (typeof AudioContext === 'undefined' || typeof OfflineAudioContext === 'undefined') {
    throw new Error('This browser cannot decode recorded audio for Whisper.');
  }

  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await audio.arrayBuffer());
    const targetRate = 16_000;
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0).slice();
  } finally {
    await context.close();
  }
}

async function loadTranscriber(): Promise<Transcriber> {
  const { env, pipeline } = await import('@huggingface/transformers');
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  try {
    return await pipeline('automatic-speech-recognition', MODEL_ID, {
      device: 'webgpu',
      dtype: 'q8',
    }) as unknown as Transcriber;
  } catch {
    // WebGPU is not available on every browser; WASM is the portable fallback.
    return await pipeline('automatic-speech-recognition', MODEL_ID, {
      device: 'wasm',
      dtype: 'q8',
    }) as unknown as Transcriber;
  }
}

/** Start model loading before recording stops so the first command does not wait for download. */
export async function preloadVoiceTranscriber(): Promise<void> {
  transcriberPromise ??= loadTranscriber();
  await transcriberPromise;
}

/** Transcribes one recorded utterance locally; no audio leaves the browser. */
export async function transcribeVoiceCommand(audio: Blob): Promise<TranscriptionResult> {
  await preloadVoiceTranscriber();
  const transcriber = await transcriberPromise!;
  const samples = await decodeToWhisperAudio(audio);
  const result = await transcriber(samples, {
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: false,
  });
  const text = result.text?.trim() ?? '';
  if (!text) throw new Error('Whisper returned an empty transcription.');
  return { success: true, text };
}
