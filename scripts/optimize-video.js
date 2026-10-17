// Compresses the brand reels into web-friendly H.264 mp4s + poster jpgs. (The three VIDEO-2026-* clips are phone screen-recordings of a reference site, so they are intentionally not used.)
// Usage: node scripts/optimize-video.js [sourceDir]   (default: ~/Downloads)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ffmpeg = require('ffmpeg-static');

const src = process.argv[2] || path.join(os.homedir(), 'Downloads');
const root = path.join(__dirname, '..', 'public', 'assets');
const files = [
  '2.mp4', '3.mp4', '4.mp4', '5.2.mp4', '6.mp4', 'IMG_2468.mp4',

];

fs.mkdirSync(path.join(root, 'video'), { recursive: true });
fs.mkdirSync(path.join(root, 'poster'), { recursive: true });

const media = [];
files.forEach((f, i) => {
  const input = path.join(src, f);
  if (!fs.existsSync(input)) return console.warn('missing', input);
  const id = 'clip-' + String(i + 1).padStart(2, '0');
  const out = path.join(root, 'video', id + '.mp4');
  const poster = path.join(root, 'poster', id + '.jpg');

  // probe size from ffmpeg's stderr banner
  const probe = spawnSync(ffmpeg, ['-i', input], { encoding: 'utf8' });
  const m = /Stream #.*Video:.*?, (\d{2,5})x(\d{2,5})/.exec(probe.stderr || '');
  let w = m ? +m[1] : 1080, h = m ? +m[2] : 1920;
  const rot = /rotate\s*:\s*(-?\d+)/.exec(probe.stderr || '') || /displaymatrix: rotation of (-?[\d.]+)/.exec(probe.stderr || '');
  if (rot && Math.abs(Math.round(+rot[1])) % 180 === 90) [w, h] = [h, w];
  const portrait = h > w;
  const scale = portrait ? "scale='min(720,iw)':-2" : "scale='min(1280,iw)':-2";

  console.log('encoding', f, '->', id, `${w}x${h}`);
  const enc = spawnSync(ffmpeg, [
    '-y', '-i', input, '-an', '-vf', scale, '-c:v', 'libx264', '-preset', 'veryfast',
    '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out,
  ], { encoding: 'utf8' });
  if (enc.status !== 0) { console.error(enc.stderr.slice(-600)); return; }
  spawnSync(ffmpeg, ['-y', '-ss', '0.6', '-i', out, '-frames:v', '1', '-q:v', '4', poster], { encoding: 'utf8' });
  media.push({ id, src: `/assets/video/${id}.mp4`, poster: `/assets/poster/${id}.jpg`, orientation: portrait ? 'portrait' : 'landscape', original: f });
});

console.log('done', media.length, 'clips');
