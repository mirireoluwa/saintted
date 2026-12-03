/** Cloudinary delivery variants for the hero video: other URLs are returned untouched. */
const CLOUDINARY_VIDEO = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(v\d+\/.+?)(\.[a-z0-9]+)?$/i;

/** 720p H.264 without audio: plays everywhere and is a fraction of a phone or camera upload. */
export function optimizedVideoUrl(url: string): string {
  return url.replace(CLOUDINARY_VIDEO, "$1c_limit,w_1280/q_auto:eco/vc_h264/ac_none/$2.mp4");
}

/** The video's first frame as a still, or "" when we can't derive one. */
export function videoPosterUrl(url: string): string {
  return CLOUDINARY_VIDEO.test(url) ? url.replace(CLOUDINARY_VIDEO, "$1so_0,c_limit,w_1280/q_auto/$2.jpg") : "";
}
