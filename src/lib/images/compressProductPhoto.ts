const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 150 * 1024;

function imageType(header: Uint8Array): string | undefined {
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return 'image/jpeg';
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => header[i] === byte)) return 'image/png';
  const riff = String.fromCharCode(...Array.from(header));
  if (riff.startsWith('RIFF') && riff.slice(8, 12) === 'WEBP') return 'image/webp';
}

/** Converts a local product photo to a size-limited WebP. Call from a browser event handler. */
export async function compressProductPhoto(file: File): Promise<File> {
  if (!(file instanceof File) || !file.size) throw new Error('Pilih file foto yang tidak kosong.');
  if (file.size > MAX_INPUT_BYTES) throw new Error('Ukuran foto maksimal 10 MiB.');
  const type = imageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!type || (file.type && file.type !== type)) throw new Error('Gunakan foto JPG, PNG, atau WebP yang valid.');

  const canvas = document.createElement('canvas');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('Foto tidak dapat dibaca.'); });
  try {
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia.');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.86, 0.72, 0.55, 0.38]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
      if (!blob?.size || blob.type !== 'image/webp') throw new Error('Browser tidak dapat menghasilkan WebP.');
      if (blob.size <= MAX_OUTPUT_BYTES) {
        return new File([blob], `${file.name.replace(/\.[^.]*$/, '') || 'produk'}.webp`, { type: blob.type });
      }
    }
    throw new Error('Foto tidak dapat diperkecil hingga 150 KiB. Pilih foto lain.');
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
