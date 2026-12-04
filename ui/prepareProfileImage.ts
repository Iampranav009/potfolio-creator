import { imageFormat, imageUploadLimit } from '../lib/profile-image';

export async function prepareProfileImage(file: File) {
  if (!file.size) throw new Error('Choose a non-empty image.');
  const format = imageFormat(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (format && file.size <= imageUploadLimit) {
    return file.type === format.contentType ? file : new File([file], file.name, { type: format.contentType });
  }

  if (file.size > 25 * 1024 * 1024) throw new Error('Choose an image smaller than 25 MB.');
  if (!format && !/\.(avif|gif)$/i.test(file.name) && !['image/avif', 'image/gif'].includes(file.type)) {
    throw new Error('Choose a PNG, JPEG, WebP, AVIF, or GIF image.');
  }

  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    .catch(() => { throw new Error('This image could not be opened. Try exporting it as PNG, JPEG, or WebP.'); });

  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not resize the image. Try a file under 2 MB.');
    const maxSide = Math.max(bitmap.width, bitmap.height);
    for (const side of [1920, 1440, 1080, 800]) {
      const scale = Math.min(1, side / maxSide);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', .86));
      if (blob && blob.size <= imageUploadLimit) {
        const extension = blob.type === 'image/webp' ? 'webp' : 'png';
        return new File([blob], 'profile-image.' + extension, { type: blob.type });
      }
    }
    throw new Error('This image could not be reduced to 2 MB. Try a smaller image.');
  } finally {
    bitmap.close();
  }
}
