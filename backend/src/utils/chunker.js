/**
 * Simple recursive character text splitter for RAG
 */
function chunkText(text, chunkSize = 800, overlap = 150) {
  if (!text || typeof text !== 'string') return [];

  // Normalize whitespace
  const cleaned = text
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/ +/g, ' ')
    .trim();

  if (cleaned.length <= chunkSize) {
    return cleaned ? [cleaned] : [];
  }

  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = start + chunkSize;

    // Try to break at sentence or paragraph boundary
    if (end < cleaned.length) {
      const slice = cleaned.slice(start, end);
      const lastPeriod = Math.max(
        slice.lastIndexOf('. '),
        slice.lastIndexOf('.\n'),
        slice.lastIndexOf('?\n'),
        slice.lastIndexOf('!\n'),
        slice.lastIndexOf('\n\n')
      );

      if (lastPeriod > chunkSize * 0.4) {
        end = start + lastPeriod + 1;
      }
    }

    const chunk = cleaned.slice(start, end).trim();
    if (chunk.length > 20) {
      chunks.push(chunk);
    }

    start = end - overlap;
    if (start < 0) start = 0;
    if (end >= cleaned.length) break;
  }

  return chunks;
}

module.exports = { chunkText };
