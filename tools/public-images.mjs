function exifOrientation(segment) {
  if (segment.length < 14 || segment.toString('binary', 0, 6) !== 'Exif\0\0') return 1;
  const tiff = segment.subarray(6);
  const marker = tiff.toString('ascii', 0, 2);
  if (marker !== 'II' && marker !== 'MM') return 1;
  const little = marker === 'II';
  const u16 = offset => little ? tiff.readUInt16LE(offset) : tiff.readUInt16BE(offset);
  const u32 = offset => little ? tiff.readUInt32LE(offset) : tiff.readUInt32BE(offset);
  if (u16(2) !== 42) return 1;
  const directory = u32(4);
  if (directory > tiff.length - 2) return 1;
  const count = u16(directory);
  for (let i = 0; i < count; i++) {
    const offset = directory + 2 + i * 12;
    if (offset > tiff.length - 12) break;
    if (u16(offset) === 0x112 && u16(offset + 2) === 3 && u32(offset + 4) === 1) {
      const value = u16(offset + 8);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
}

function cleanJpeg(data) {
  if (data.readUInt16BE(0) !== 0xffd8) throw Error('Invalid JPEG');
  const parts = [data.subarray(0, 2)];
  for (let at = 2; at + 4 <= data.length;) {
    if (data[at] !== 0xff) break;
    const marker = data[at + 1];
    if (marker === 0xff) { at++; continue; }
    const end = at + 2 + data.readUInt16BE(at + 2);
    if (end < at + 4 || end > data.length) break;
    if (marker === 0xda) {
      const eoi = data.lastIndexOf(Buffer.from([0xff, 0xd9]));
      if (eoi < end) break;
      return Buffer.concat([...parts, data.subarray(at, eoi + 2)]);
    }
    if (marker === 0xe1) {
      const orientation = exifOrientation(data.subarray(at + 4, end));
      if (orientation !== 1) {
        // Preserve only the display orientation, never the original EXIF.
        const safe = Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000100000000000000', 'hex');
        safe.writeUInt16LE(orientation, 28);
        parts.push(safe);
      }
    } else if (marker !== 0xfe && !(marker >= 0xe3 && marker <= 0xed)
        && marker !== 0xef
        && (marker !== 0xe2 || data.toString('binary', at + 4, at + 16) === 'ICC_PROFILE\0')) {
      parts.push(data.subarray(at, end));
    }
    at = end;
  }
  throw Error('Invalid JPEG segments');
}

function cleanPng(data) {
  if (data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw Error('Invalid PNG');
  const parts = [data.subarray(0, 8)];
  for (let at = 8; at + 12 <= data.length;) {
    const end = at + 12 + data.readUInt32BE(at);
    if (end > data.length) break;
    const type = data.toString('ascii', at + 4, at + 8);
    if (!['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(type)) parts.push(data.subarray(at, end));
    if (type === 'IEND') return Buffer.concat(parts);
    at = end;
  }
  throw Error('Invalid PNG chunks');
}

function cleanWebp(data) {
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') {
    throw Error('Invalid WebP');
  }
  const parts = [Buffer.from(data.subarray(0, 12))];
  const limit = 8 + data.readUInt32LE(4);
  if (limit > data.length) throw Error('Invalid WebP size');
  for (let at = 12; at < limit;) {
    if (at + 8 > limit) throw Error('Invalid WebP chunk');
    const type = data.toString('ascii', at, at + 4);
    const size = data.readUInt32LE(at + 4);
    const end = at + 8 + size + size % 2;
    if (end > limit) throw Error('Invalid WebP chunk size');
    if (!['EXIF', 'XMP '].includes(type)) {
      const chunk = Buffer.from(data.subarray(at, end));
      if (type === 'VP8X' && size >= 10) chunk[8] &= ~0x0c;
      parts.push(chunk);
    }
    at = end;
  }
  parts[0].writeUInt32LE(parts.reduce((sum, part) => sum + part.length, -8), 4);
  return Buffer.concat(parts);
}

export function cleanPublicPhoto(name, data) {
  if (/\.jpe?g$/i.test(name)) return cleanJpeg(data);
  if (/\.png$/i.test(name)) return cleanPng(data);
  if (/\.webp$/i.test(name)) return cleanWebp(data);
  throw Error('Unsupported public photo format');
}
