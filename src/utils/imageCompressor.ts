/**
 * Utility to compress and resize image files before converting to Data URL/Base64.
 * Prevents Firestore document size limit errors (1MB max limit per document).
 */
export function compressImage(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    // SVG or very small images (<40KB) don't need canvas compression
    if (file.type === 'image/svg+xml' || file.size < 40 * 1024) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Export as WebP for PNG/WebP to retain transparency while minimizing payload size, or JPEG for other formats
        const isTransparent = file.type === 'image/png' || file.type === 'image/webp';
        let compressedDataUrl = '';
        if (isTransparent) {
          try {
            compressedDataUrl = canvas.toDataURL('image/webp', quality);
          } catch {
            compressedDataUrl = canvas.toDataURL('image/png');
          }
          // If browser does not support webp export, fall back to png
          if (!compressedDataUrl || !compressedDataUrl.startsWith('data:image/webp')) {
            compressedDataUrl = canvas.toDataURL('image/png');
          }
        } else {
          compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(compressedDataUrl);
      };
      img.onerror = (err) => reject(err);
      img.src = event.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
