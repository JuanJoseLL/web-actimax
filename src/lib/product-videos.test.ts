import { describe, expect, it } from "vitest";
import { videosDeLaGaleria } from "./product-videos";

const fuente = (height: number, mimeType = "video/mp4") => ({
  url: `https://cdn.shopify.com/videos/${height}.${mimeType === "video/mp4" ? "mp4" : "m3u8"}`,
  mimeType,
  width: Math.round((height * 9) / 16),
  height,
});

describe("videosDeLaGaleria", () => {
  it("ignora las fotos y toma el MP4 más grande que no pase de 720", () => {
    const videos = videosDeLaGaleria([
      { mediaContentType: "IMAGE" },
      {
        mediaContentType: "VIDEO",
        sources: [
          fuente(1080, "application/x-mpegURL"),
          fuente(1080),
          fuente(720),
          fuente(480),
        ],
        previewImage: { url: "https://cdn.shopify.com/preview.jpg" },
      },
    ]);
    expect(videos).toEqual([
      {
        url: "https://cdn.shopify.com/videos/720.mp4",
        poster: "https://cdn.shopify.com/preview.jpg",
        width: 405,
        height: 720,
      },
    ]);
  });

  it("usa el MP4 más chico si todos pasan de 720", () => {
    const [video] = videosDeLaGaleria([
      { mediaContentType: "VIDEO", sources: [fuente(2160), fuente(1080)] },
    ]);
    expect(video?.height).toBe(1080);
    expect(video?.poster).toBeNull();
  });

  it("descarta un video sin MP4 y los videos externos", () => {
    expect(
      videosDeLaGaleria([
        { mediaContentType: "VIDEO", sources: [fuente(1080, "application/x-mpegURL")] },
        { mediaContentType: "EXTERNAL_VIDEO" },
      ]),
    ).toEqual([]);
  });
});
