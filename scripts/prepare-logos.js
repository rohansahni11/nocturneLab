// Trims empty canvas around the brand logos and writes web-ready webp/png into public/assets/logo
const sharp = require('sharp');
const path = require('path');
const dir = path.join(__dirname, '..', 'public', 'assets', 'logo');
(async () => {
  for (const n of ['nocturne-chrome', 'nocturne-black', 'nocturne-white', 'nocturne-circle']) {
    const input = path.join(dir, n + '.webp');
    const before = await sharp(input).metadata();
    const buf = await sharp(input).ensureAlpha().trim({ threshold: 8 }).toBuffer({ resolveWithObject: true });
    const pad = Math.round(buf.info.width * 0.01);
    const out = sharp(buf.data).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } });
    await out.clone().webp({ quality: 92 }).toFile(path.join(dir, n + '.trim.webp'));
    await out.clone().png().toFile(path.join(dir, n + '.png'));
    console.log(n, `${before.width}x${before.height}`, '->', `${buf.info.width}x${buf.info.height}`);
  }
})();
