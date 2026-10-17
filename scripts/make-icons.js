// Builds favicon, apple-touch-icon and OG image from the circular logo
const sharp = require('sharp');
const path = require('path');
const pub = path.join(__dirname, '..', 'public');
const src = path.join(pub, 'assets', 'logo', 'nocturne-circle.webp');
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const paper = { r: 236, g: 234, b: 226, alpha: 1 };
(async () => {
  await sharp(src).resize(256, 256, { fit: 'contain', background: clear }).png().toFile(path.join(pub, 'favicon.png'));
  await sharp(src).resize(180, 180, { fit: 'contain', background: paper }).png().toFile(path.join(pub, 'apple-touch-icon.png'));
  const logo = await sharp(src).resize(480, 480, { fit: 'contain', background: clear }).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 4, background: paper } })
    .composite([{ input: logo, gravity: 'center' }]).jpeg({ quality: 88 }).toFile(path.join(pub, 'og.jpg'));
})();
