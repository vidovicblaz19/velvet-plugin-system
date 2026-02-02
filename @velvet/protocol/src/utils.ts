// Efficient string encoding/decoding utilities

const hasTextEncoder = typeof TextEncoder !== 'undefined';
const hasTextDecoder = typeof TextDecoder !== 'undefined';
const encoder = hasTextEncoder ? new TextEncoder() : null;
const decoder = hasTextDecoder ? new TextDecoder() : null;

export function encodeString(value: string): Uint8Array {
    if (encoder) {
        return encoder.encode(value);
    }
    
    // Fallback for environments without TextEncoder (e.g. some QuickJS builds)
    // console.warn('[Velvet Protocol] TextEncoder not available, using fallback encoding');
    const utf8 = unescape(encodeURIComponent(value));
    const len = utf8.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = utf8.charCodeAt(i);
    }
    return bytes;
}

export function decodeString(buffer: Uint8Array): string {
    if (decoder) {
        return decoder.decode(buffer);
    }

    // Fallback 
    // console.warn('[Velvet Protocol] TextDecoder not available, using fallback decoding');
    let binary = '';
    const len = buffer.length;
    const chunk = 8192;
    for (let i = 0; i < len; i += chunk) {
      binary += String.fromCharCode.apply(
        null, 
        Array.from(buffer.subarray(i, Math.min(i + chunk, len)))
      );
    }
    try {
      return decodeURIComponent(escape(binary));
    } catch (e) {
      return binary;
    }
}
