/**
 * Cloudinary uploads can be resized on delivery: a 2160px, 3 MB original
 * becomes a sharp ~50 KB image at the size it's shown. Other hosts pass through.
 */
const transformed = (url: string, transform: string): string | undefined =>
  url.includes("res.cloudinary.com") && url.includes("/upload/")
    ? url.replace("/upload/", `/upload/${transform},f_auto,q_auto/`)
    : undefined;

/** A square crop centred on the face. */
export const portrait = (url: string, px: number): string =>
  transformed(url, `c_fill,g_face,w_${px},h_${px}`) ?? url;

/** The whole image, scaled down to `width` (never enlarged). */
export const fitted = (url: string, width: number): string => transformed(url, `c_limit,w_${width}`) ?? url;

/** `srcset` for a screenshot, so phones don't download the desktop size. */
export const fittedSet = (url: string): string | undefined =>
  fitted(url, 1) === url
    ? undefined
    : [480, 800, 1200, 1600].map((w) => `${fitted(url, w)} ${w}w`).join(", ");
