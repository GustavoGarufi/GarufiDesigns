export type ResponsiveImage = {
  full: string;
  fallback: string;
  jpegSrcset: string;
  webpSrcset: string;
};

export function responsiveImage(src: string): ResponsiveImage {
  const stem = src.replace(/\.jpg$/i, "");
  const widths = src.includes("/portrait/") ? [270, 400, 580] : [480, 800, 1200];
  const fallbackWidth = widths[1] ?? widths[0];
  return {
    full: src,
    fallback: `${stem}-${fallbackWidth}.jpg`,
    jpegSrcset: widths.map((width) => `${stem}-${width}.jpg ${width}w`).join(", "),
    webpSrcset: widths.map((width) => `${stem}-${width}.webp ${width}w`).join(", "),
  };
}
