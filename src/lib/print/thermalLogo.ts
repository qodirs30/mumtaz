// Render at roughly 203 dpi before thresholding so scaling preserves thin strokes.
export async function thermalLogo(url: string): Promise<string> {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = url;
  await image.decode();
  const scale = Math.min(272 / image.naturalWidth, 112 / image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas tidak tersedia');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const rgba = pixels.data;
  for (let i = 0; i < rgba.length; i += 4) {
    // Decide ink from the unblended colour. A gold edge with partial alpha
    // must not fade to grey; transparent padding and near-white holes stay white.
    const value = rgba[i+3] >= 24 && Math.min(rgba[i], rgba[i+1], rgba[i+2]) < 224 ? 0 : 255;
    rgba[i] = rgba[i+1] = rgba[i+2] = value;
    rgba[i+3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/png');
}
