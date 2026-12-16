type Detector = new () => { detect(video: HTMLVideoElement): Promise<{ rawValue: string }[]> };

export type FrameDecoder = (video: HTMLVideoElement) => Promise<string | null>;

/**
 * Creates a frame decoder supporting both 1D retail barcodes (EAN/UPC/Code128/Code39/ITF)
 * and 2D QR codes. Uses native BarcodeDetector when available and falls back to ZXing
 * MultiFormatReader on an explicit canvas (avoiding ZXing's alternating color-invert skips).
 */
export async function createFrameDecoder(): Promise<FrameDecoder> {
  const Reader = (window as Window & { BarcodeDetector?: Detector }).BarcodeDetector;
  if (Reader) {
    const native = new Reader();
    return async (video: HTMLVideoElement) => {
      const hits = await native.detect(video);
      return hits[0]?.rawValue ?? null;
    };
  }

  const zxing = await import('@zxing/library');
  const hints = new Map();
  hints.set(zxing.DecodeHintType.TRY_HARDER, true);
  hints.set(zxing.DecodeHintType.POSSIBLE_FORMATS, [
    zxing.BarcodeFormat.QR_CODE,
    zxing.BarcodeFormat.EAN_13,
    zxing.BarcodeFormat.EAN_8,
    zxing.BarcodeFormat.UPC_A,
    zxing.BarcodeFormat.UPC_E,
    zxing.BarcodeFormat.CODE_128,
    zxing.BarcodeFormat.CODE_39,
    zxing.BarcodeFormat.ITF,
  ]);

  const reader = new zxing.MultiFormatReader();
  reader.setHints(hints);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  return async (video: HTMLVideoElement) => {
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!ctx || w === 0 || h === 0) return null;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.drawImage(video, 0, 0, w, h);
    const source = new zxing.HTMLCanvasElementLuminanceSource(canvas, false);
    const bitmap = new zxing.BinaryBitmap(new zxing.HybridBinarizer(source));
    try {
      return reader.decodeWithState(bitmap).getText();
    } finally {
      reader.reset();
    }
  };
}
