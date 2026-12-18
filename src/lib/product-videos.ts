import type { ProductVideo } from "./taxonomia";

interface ShopifyVideoSource {
  url: string;
  mimeType: string;
  width: number;
  height: number;
}

export interface ShopifyMediaNode {
  mediaContentType: string;
  sources?: ShopifyVideoSource[];
  previewImage?: { url: string } | null;
}

/** Alto máximo que se pide: la galería nunca pinta el video más grande. */
const VIDEO_MAX_HEIGHT = 720;

/**
 * Shopify entrega cada video en HLS y en varios MP4. Se toma el MP4 más
 * grande que no pase de 720 de alto (o el más chico, si todos pasan): el de
 * 1080 pesa el doble y en la ficha no se nota.
 */
export function videosDeLaGaleria(media: ShopifyMediaNode[]): ProductVideo[] {
  return media.flatMap((node) => {
    if (node.mediaContentType !== "VIDEO") return [];
    const mp4 = (node.sources ?? [])
      .filter((source) => source.mimeType === "video/mp4")
      .sort((a, b) => a.height - b.height);
    const source =
      mp4.filter((candidate) => candidate.height <= VIDEO_MAX_HEIGHT).at(-1) ?? mp4[0];
    if (source === undefined) return [];
    return [
      {
        url: source.url,
        poster: node.previewImage?.url ?? null,
        width: source.width,
        height: source.height,
      },
    ];
  });
}
