







// const ffmpeg = require('fluent-ffmpeg');
// const fs = require('fs');
// const crypto = require('crypto');
// const path = require('path');

// const INPUT_FILE = './back.mp4';
// const OUTPUT_DIR = './public/stream';
// const SEGMENT_DURATION = 5;

// if (fs.existsSync(OUTPUT_DIR)) fs.rmSync(OUTPUT_DIR, { recursive: true, force: true });
// fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ffmpeg(INPUT_FILE)
//   .outputOptions(['-c copy', '-f segment', `-segment_time ${SEGMENT_DURATION}`, '-reset_timestamps 1'])
//   .output(path.join(OUTPUT_DIR, 'segment_%03d.ts'))
//   .on('end', () => {
//     createManifest_SegmentBased();
//   })
//   .run();

// function createManifest_SegmentBased() {
//   const files = fs.readdirSync(OUTPUT_DIR).filter(f => f.endsWith('.ts'));
//   let m3u8 = setupManifestHeader();
//   let keyCount = 0;

//   files.forEach((file) => {
//     const keyInfo = generateNewKey(keyCount++);
//     m3u8 += `#EXT-X-KEY:METHOD=AES-128,URI="${keyInfo.uri}",IV=${keyInfo.ivHex}\n`;
//     encryptFile(file, keyInfo.key, keyInfo.iv);
//     m3u8 += `#EXTINF:${SEGMENT_DURATION}.0,\n${file}\n`;
//   });

//   finalizeManifest(m3u8);
// }

// function createManifest_TimeBased() {
//   const files = fs.readdirSync(OUTPUT_DIR).filter(f => f.endsWith('.ts'));
//   let m3u8 = setupManifestHeader();
  
//   let keyCount = 0;
//   let currentKeyInfo = null;
//   const ROTATION_INTERVAL = 15;

//   files.forEach((file, index) => {
//     const videoTime = index * SEGMENT_DURATION;
//     if (videoTime % ROTATION_INTERVAL === 0) {
//       currentKeyInfo = generateNewKey(keyCount++);
//       m3u8 += `#EXT-X-KEY:METHOD=AES-128,URI="${currentKeyInfo.uri}",IV=${currentKeyInfo.ivHex}\n`;
//     }
//     encryptFile(file, currentKeyInfo.key, currentKeyInfo.iv);
//     m3u8 += `#EXTINF:${SEGMENT_DURATION}.0,\n${file}\n`;
//   });

//   finalizeManifest(m3u8);
// }

// function generateNewKey(id) {
//   const key = crypto.randomBytes(16);
//   const iv = crypto.randomBytes(16);
//   fs.writeFileSync(path.join(OUTPUT_DIR, `key_${id}.bin`), key);
//   return {
//     key: key,
//     iv: iv,
//     ivHex: '0x' + iv.toString('hex'),
//     uri: `http://localhost:8000/keys/${id}`
//   };
// }

// function encryptFile(filename, key, iv) {
//   const filePath = path.join(OUTPUT_DIR, filename);
//   const data = fs.readFileSync(filePath);
//   const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
//   const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
//   fs.writeFileSync(filePath, encrypted);
// }

// function setupManifestHeader() {
//   return '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:10\n#EXT-X-MEDIA-SEQUENCE:0\n';
// }

// function finalizeManifest(content) {
//   content += '#EXT-X-ENDLIST';
//   fs.writeFileSync(path.join(OUTPUT_DIR, 'playlist.m3u8'), content);
// }





const ffmpeg = require('fluent-ffmpeg')
const fs = require('fs')
const crypto = require('crypto')
const path = require('path')

const INPUT_FILE = './back.mp4'
const OUTPUT_DIR = './public/stream'
const PLAYLIST_DIR = './public/output'
const SEGMENT_DURATION = 5

if (fs.existsSync(OUTPUT_DIR)) fs.rmSync(OUTPUT_DIR, { recursive: true, force: true })
fs.mkdirSync(OUTPUT_DIR, { recursive: true })
if (!fs.existsSync(PLAYLIST_DIR)) fs.mkdirSync(PLAYLIST_DIR, { recursive: true })

ffmpeg(INPUT_FILE)
  .outputOptions(['-c copy', '-f segment', `-segment_time ${SEGMENT_DURATION}`, '-reset_timestamps 1'])
  .output(path.join(OUTPUT_DIR, 'segment_%03d.ts'))
  .on('end', () => {
    createManifest_SegmentBased()
  })
  .run()

function createManifest_SegmentBased() {
  const files = fs.readdirSync(OUTPUT_DIR).filter(f => f.endsWith('.ts'))
  let m3u8 = setupManifestHeader()
  let keyCount = 0

  files.forEach((file) => {
    const keyInfo = generateNewKey(keyCount++)
    m3u8 += `#EXT-X-KEY:METHOD=AES-128,URI="${keyInfo.uri}",IV=${keyInfo.ivHex}\n`
    encryptFile(file, keyInfo.key, keyInfo.iv)
    m3u8 += `#EXTINF:${SEGMENT_DURATION}.0,\n${file}\n`
  })

  finalizeManifest(m3u8)
}

function createManifest_TimeBased() {
  const files = fs.readdirSync(OUTPUT_DIR).filter(f => f.endsWith('.ts'))
  let m3u8 = setupManifestHeader()
  let keyCount = 0
  let currentKeyInfo = null
  const ROTATION_INTERVAL = 15

  files.forEach((file, index) => {
    const videoTime = index * SEGMENT_DURATION
    if (videoTime % ROTATION_INTERVAL === 0) {
      currentKeyInfo = generateNewKey(keyCount++)
      m3u8 += `#EXT-X-KEY:METHOD=AES-128,URI="${currentKeyInfo.uri}",IV=${currentKeyInfo.ivHex}\n`
    }
    encryptFile(file, currentKeyInfo.key, currentKeyInfo.iv)
    m3u8 += `#EXTINF:${SEGMENT_DURATION}.0,\n${file}\n`
  })

  finalizeManifest(m3u8)
}

function generateNewKey(id) {
  const key = crypto.randomBytes(16)
  const iv = crypto.randomBytes(16)
  fs.writeFileSync(path.join(OUTPUT_DIR, `key_${id}.bin`), key)
  return {
    key,
    iv,
    ivHex: '0x' + iv.toString('hex'),
    uri: `http://localhost:8000/keys/${id}`
  }
}

function encryptFile(filename, key, iv) {
  const filePath = path.join(OUTPUT_DIR, filename)
  const data = fs.readFileSync(filePath)
  const cipher = crypto.createCipheriv('aes-128-cbc', key, iv)
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()])
  fs.writeFileSync(filePath, encrypted)
}

function setupManifestHeader() {
  return '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:10\n#EXT-X-MEDIA-SEQUENCE:0\n'
}

function finalizeManifest(content) {
  content += '#EXT-X-ENDLIST'
  fs.writeFileSync(path.join(PLAYLIST_DIR, 'playlist.m3u8'), content)
}
