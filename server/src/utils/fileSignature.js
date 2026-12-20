/**
 * Verifies file magic bytes (signatures) against declared MIME type
 * to block renamed executables or spoofed uploads.
 */
export function verifyFileSignature(buffer, mimeType = '') {
  if (!buffer || !(Buffer.isBuffer(buffer) || buffer instanceof Uint8Array) || buffer.length < 4) {
    return false;
  }
  const mime = mimeType.split(';')[0].trim().toLowerCase();

  const startsWith = (bytes, offset = 0) => {
    if (offset < 0 || offset + bytes.length > buffer.length) return false;
    return bytes.every((b, idx) => buffer[offset + idx] === b);
  };

  // JPEG: FF D8 FF
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return startsWith([0xff, 0xd8, 0xff]);
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (mime === 'image/png') {
    return buffer.length >= 8 && startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  }

  // WEBP: RIFF....WEBP
  if (mime === 'image/webp') {
    return (
      buffer.length >= 12 &&
      startsWith([0x52, 0x49, 0x46, 0x46]) &&
      startsWith([0x57, 0x45, 0x42, 0x50], 8)
    );
  }

  // PDF: %PDF- (allow optional leading header padding up to 1024 bytes)
  if (mime === 'application/pdf') {
    const sig = [0x25, 0x50, 0x44, 0x46, 0x2d];
    const maxOffset = Math.min(buffer.length - sig.length, 1024);
    for (let offset = 0; offset <= maxOffset; offset += 1) {
      if (startsWith(sig, offset)) return true;
    }
    return false;
  }

  // Audio formats
  if (mime === 'audio/webm') {
    return startsWith([0x1a, 0x45, 0xdf, 0xa3]); // EBML header
  }
  if (mime === 'audio/ogg') {
    return startsWith([0x4f, 0x67, 0x67, 0x53]); // OggS
  }
  if (mime === 'audio/mpeg') {
    // ID3 tag or MP3 frame sync
    return startsWith([0x49, 0x44, 0x33]) || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
  }
  if (mime === 'audio/mp4') {
    // ftyp box at offset 4
    return buffer.length >= 8 && startsWith([0x66, 0x74, 0x79, 0x70], 4);
  }
  if (mime === 'audio/wav') {
    return (
      buffer.length >= 12 &&
      startsWith([0x52, 0x49, 0x46, 0x46]) &&
      startsWith([0x57, 0x41, 0x56, 0x45], 8)
    );
  }

  return false;
}