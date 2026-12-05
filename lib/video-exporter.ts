import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4Target } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmTarget } from 'webm-muxer';
import { renderFrame, RenderConfig } from './canvas-renderer';
import { CANVAS_W, ComparisonScene } from './geo-slicer';

export type ExportResolutionId = '720p' | '1080p' | '4k';

export interface ExportResolutionSpec {
  id: ExportResolutionId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  bitrate: number;
  description: string;
}

export const EXPORT_RESOLUTIONS: ExportResolutionSpec[] = [
  {
    id: '720p',
    label: '720p HD',
    shortLabel: '720×1280',
    width: 720,
    height: 1280,
    bitrate: 4_000_000,
    description: 'Fast render & compact file',
  },
  {
    id: '1080p',
    label: '1080p Full HD',
    shortLabel: '1080×1920',
    width: 1080,
    height: 1920,
    bitrate: 7_500_000,
    description: 'Standard Reels & Shorts quality',
  },
  {
    id: '4k',
    label: '4K Ultra HD',
    shortLabel: '2160×3840',
    width: 2160,
    height: 3840,
    bitrate: 22_000_000,
    description: 'Ultra-crisp 4K & larger file',
  },
];

export function getExportResolution(id: ExportResolutionId | string | undefined): ExportResolutionSpec {
  return EXPORT_RESOLUTIONS.find((r) => r.id === id) ?? EXPORT_RESOLUTIONS[1];
}

export interface ExportResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
  encoderUsed: string;
  width: number;
  height: number;
  resolutionId: ExportResolutionId;
}

export async function exportComparisonVideo(
  scene: ComparisonScene,
  renderConfig: RenderConfig,
  audioBuffer: AudioBuffer | null,
  options?: {
    fps?: number;
    resolution?: ExportResolutionId;
    onProgress?: (pct: number, statusText: string) => void;
    signal?: AbortSignal;
  }
): Promise<ExportResult> {
  const fps = options?.fps ?? 30;
  const resSpec = getExportResolution(options?.resolution);
  const outW = resSpec.width;
  const outH = resSpec.height;
  const scale = outW / CANVAS_W;
  const totalFrames = Math.ceil(scene.timeline.totalDuration * fps);
  const onProgress = options?.onProgress ?? (() => {});

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for video export.');
  }

  const drawScaledFrame = (timeSec: number) => {
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    renderFrame(ctx, scene, timeSec, renderConfig);
    ctx.restore();
  };

  // Try fast deterministic WebCodecs MP4 (H.264 + AAC) first
  if (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
    // 4K (2160x3840) requires H.264 Level 5.1/5.2; 720p/1080p work on Level 4.2+
    const h264Candidates =
      outW > 1080
        ? ['avc1.640033', 'avc1.4d0033', 'avc1.640034', 'avc1.420033', 'avc1.4d002a', 'avc1.64002a']
        : ['avc1.4d002a', 'avc1.42002a', 'avc1.64002a', 'avc1.42E01F'];
    let supportedH264: string | null = null;

    for (const codec of h264Candidates) {
      try {
        const res = await VideoEncoder.isConfigSupported({
          codec,
          width: outW,
          height: outH,
          bitrate: resSpec.bitrate,
          framerate: fps,
        });
        if (res.supported) {
          supportedH264 = codec;
          break;
        }
      } catch {
        // continue
      }
    }

    let canEncodeAac = false;
    if (audioBuffer && typeof AudioEncoder !== 'undefined') {
      try {
        const aacRes = await AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2',
          numberOfChannels: audioBuffer.numberOfChannels,
          sampleRate: audioBuffer.sampleRate,
          bitrate: 128_000,
        });
        canEncodeAac = !!aacRes.supported;
      } catch {
        canEncodeAac = false;
      }
    }

    if (supportedH264) {
      onProgress(2, `Initializing ${resSpec.label} MP4 H.264 encoder...`);
      const muxer = new Mp4Muxer({
        target: new Mp4Target(),
        video: {
          codec: 'avc',
          width: outW,
          height: outH,
        },
        audio:
          canEncodeAac && audioBuffer
            ? {
                codec: 'aac',
                numberOfChannels: audioBuffer.numberOfChannels,
                sampleRate: audioBuffer.sampleRate,
              }
            : undefined,
        fastStart: 'in-memory',
      });

      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (err) => {
          throw err;
        },
      });

      videoEncoder.configure({
        codec: supportedH264,
        width: outW,
        height: outH,
        bitrate: resSpec.bitrate,
        framerate: fps,
      });

      let audioEncoder: AudioEncoder | null = null;
      if (canEncodeAac && audioBuffer) {
        audioEncoder = new AudioEncoder({
          output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
          error: (err) => {
            throw err;
          },
        });
        audioEncoder.configure({
          codec: 'mp4a.40.2',
          numberOfChannels: audioBuffer.numberOfChannels,
          sampleRate: audioBuffer.sampleRate,
          bitrate: 128_000,
        });
      }

      // Encode audio in 4096-sample planar chunks
      if (audioEncoder && audioBuffer) {
        onProgress(5, 'Encoding synchronized audio track...');
        const chunkSamples = 4096;
        const channels = audioBuffer.numberOfChannels;
        const sr = audioBuffer.sampleRate;
        const totalSamples = audioBuffer.length;

        for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
          const count = Math.min(chunkSamples, totalSamples - offset);
          const planar = new Float32Array(count * channels);
          for (let ch = 0; ch < channels; ch++) {
            const chData = audioBuffer.getChannelData(ch);
            planar.set(chData.subarray(offset, offset + count), ch * count);
          }

          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate: sr,
            numberOfFrames: count,
            numberOfChannels: channels,
            timestamp: Math.round((offset / sr) * 1_000_000),
            data: planar,
          });
          audioEncoder.encode(audioData);
          audioData.close();
        }
        await audioEncoder.flush();
      }

      // Render & encode all video frames deterministically
      for (let f = 0; f < totalFrames; f++) {
        if (options?.signal?.aborted) {
          videoEncoder.close();
          throw new Error('Export cancelled');
        }

        const timeSec = f / fps;
        drawScaledFrame(timeSec);

        const frame = new VideoFrame(canvas, {
          timestamp: Math.round((f / fps) * 1_000_000),
          duration: Math.round((1 / fps) * 1_000_000),
        });
        videoEncoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
        frame.close();

        if (f % 15 === 0) {
          const pct = Math.min(95, 10 + Math.round((f / totalFrames) * 85));
          onProgress(pct, `Rendering frame ${f + 1} of ${totalFrames} (${outW}×${outH})...`);
          // Yield to keep UI responsive
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      onProgress(97, 'Finalizing MP4 container...');
      await videoEncoder.flush();
      muxer.finalize();

      const { buffer } = muxer.target as Mp4Target;
      onProgress(100, 'MP4 ready!');
      return {
        blob: new Blob([buffer], { type: 'video/mp4' }),
        mimeType: 'video/mp4',
        extension: 'mp4',
        encoderUsed: `WebCodecs MP4 (${supportedH264})`,
        width: outW,
        height: outH,
        resolutionId: resSpec.id,
      };
    }

    // Fallback 1: WebM via WebCodecs VP9/VP8 + webm-muxer
    const vpCandidates = ['vp09.00.10.08', 'vp8'];
    let supportedVp: { codec: string; muxerCodec: 'V_VP9' | 'V_VP8' } | null = null;
    for (const c of vpCandidates) {
      try {
        const res = await VideoEncoder.isConfigSupported({
          codec: c,
          width: outW,
          height: outH,
          bitrate: resSpec.bitrate,
          framerate: fps,
        });
        if (res.supported) {
          supportedVp = { codec: c, muxerCodec: c.startsWith('vp09') ? 'V_VP9' : 'V_VP8' };
          break;
        }
      } catch {
        // continue
      }
    }

    if (supportedVp) {
      onProgress(4, `Initializing ${resSpec.label} WebM VP9/VP8 encoder...`);
      const muxer = new WebmMuxer({
        target: new WebmTarget(),
        video: {
          codec: supportedVp.muxerCodec,
          width: outW,
          height: outH,
        },
      });

      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (err) => {
          throw err;
        },
      });
      videoEncoder.configure({
        codec: supportedVp.codec,
        width: outW,
        height: outH,
        bitrate: resSpec.bitrate,
        framerate: fps,
      });

      for (let f = 0; f < totalFrames; f++) {
        if (options?.signal?.aborted) {
          videoEncoder.close();
          throw new Error('Export cancelled');
        }
        drawScaledFrame(f / fps);
        const frame = new VideoFrame(canvas, {
          timestamp: Math.round((f / fps) * 1_000_000),
          duration: Math.round((1 / fps) * 1_000_000),
        });
        videoEncoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
        frame.close();

        if (f % 15 === 0) {
          onProgress(10 + Math.round((f / totalFrames) * 85), `Rendering frame ${f + 1}/${totalFrames} (${outW}×${outH})...`);
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      await videoEncoder.flush();
      muxer.finalize();
      const { buffer } = muxer.target as WebmTarget;
      return {
        blob: new Blob([buffer], { type: 'video/webm' }),
        mimeType: 'video/webm',
        extension: 'webm',
        encoderUsed: `WebCodecs WebM (${supportedVp.codec})`,
        width: outW,
        height: outH,
        resolutionId: resSpec.id,
      };
    }
  }

  // Fallback 2: Real-time MediaRecorder captureStream
  onProgress(5, `Recording ${outW}×${outH} via MediaRecorder...`);
  const stream = canvas.captureStream(fps);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: resSpec.bitrate });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<ExportResult>((resolve) => {
    recorder.onstop = () => {
      resolve({
        blob: new Blob(chunks, { type: mime }),
        mimeType: mime,
        extension: 'webm',
        encoderUsed: 'MediaRecorder WebM',
        width: outW,
        height: outH,
        resolutionId: resSpec.id,
      });
    };
  });

  recorder.start(200);
  const startMs = performance.now();
  const totalMs = scene.timeline.totalDuration * 1000;

  while (true) {
    if (options?.signal?.aborted) {
      recorder.stop();
      throw new Error('Export cancelled');
    }
    const elapsed = performance.now() - startMs;
    const t = Math.min(scene.timeline.totalDuration, elapsed / 1000);
    drawScaledFrame(t);
    onProgress(Math.min(99, Math.round((elapsed / totalMs) * 100)), `Capturing ${outW}×${outH} stream...`);
    if (elapsed >= totalMs) break;
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  return donePromise;
}
