export const imageUploadLimit = 2 * 1024 * 1024;
export const imageAccept = 'image/png,image/jpeg,image/webp,image/avif,image/gif,.png,.jpg,.jpeg,.webp,.avif,.gif';

const formats = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
} as const;

export function imageFormat(bytes: Uint8Array) {
  const header = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const extension = header.startsWith('89504e470d0a1a0a') ? 'png'
    : header.startsWith('ffd8ff') ? 'jpg'
    : header.startsWith('52494646') && header.slice(16, 24) === '57454250' ? 'webp' : null;
  return extension ? { extension, contentType: formats[extension] } : null;
}
