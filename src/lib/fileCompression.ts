const GZIP_MIN_BYTES = 512 * 1024;

const hasGzipSupport = (): boolean =>
  typeof CompressionStream !== "undefined" &&
  typeof Blob !== "undefined";

/**
 * Gzip a file in the browser before upload.
 * Excel workbooks can be large; gzip usually shrinks them and
 * reduces upload time/bandwidth. Falls back to the original file
 * when compression is unavailable or not worthwhile.
 */
export async function gzipFileForUpload(
  file: File
): Promise<{ file: File; compressed: boolean }> {
  if (!hasGzipSupport()) {
    return { file, compressed: false };
  }

  if (file.size < GZIP_MIN_BYTES) {
    return { file, compressed: false };
  }

  try {
    const compressedStream = file
      .stream()
      .pipeThrough(new CompressionStream("gzip"));

    const blob = await new Response(compressedStream).blob();

    // Only use the compressed payload when it is actually smaller.
    if (!blob.size || blob.size >= file.size) {
      return { file, compressed: false };
    }

    const compressedFile = new File([blob], file.name, {
      type:
        file.type ||
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      lastModified: file.lastModified,
    });

    return { file: compressedFile, compressed: true };
  } catch {
    return { file, compressed: false };
  }
}
