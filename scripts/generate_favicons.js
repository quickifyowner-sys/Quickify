import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

async function generateFavicons() {
  const svgBuffer = fs.readFileSync('public/quickify_logo.svg');

  // 1. quickify_logo.png (500x500 high-res PNG)
  await sharp(svgBuffer)
    .resize(500, 500)
    .png()
    .toFile('public/quickify_logo.png');

  // 2. og-image.png (1200x630 standard OpenGraph card)
  // Create a 1200x630 banner with deep purple background (#4C0099) and logo centered
  const resizedLogoForOg = await sharp(svgBuffer)
    .resize(400, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: {
      width: 1200,
      height: 630,
      channels: 4,
      background: { r: 76, g: 0, b: 153, alpha: 1 } // #4C0099
    }
  })
    .composite([
      {
        input: resizedLogoForOg,
        gravity: 'center'
      }
    ])
    .png()
    .toFile('public/og-image.png');

  // 3. favicon-32x32.png
  await sharp(svgBuffer)
    .resize(32, 32)
    .png()
    .toFile('public/favicon-32x32.png');

  // 4. favicon-16x16.png
  await sharp(svgBuffer)
    .resize(16, 16)
    .png()
    .toFile('public/favicon-16x16.png');

  // 5. favicon.png & favicon.ico
  await sharp(svgBuffer)
    .resize(32, 32)
    .png()
    .toFile('public/favicon.png');

  fs.copyFileSync('public/favicon.png', 'public/favicon.ico');

  // 6. apple-touch-icon.png
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile('public/apple-touch-icon.png');

  // 7. android-chrome-192x192.png & 512x512.png
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile('public/android-chrome-192x192.png');

  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile('public/android-chrome-512x512.png');

  console.log('Successfully generated all PNG favicons, og-image.png, and favicon.ico!');
}

generateFavicons().catch(err => {
  console.error('Error generating favicons:', err);
  process.exit(1);
});
