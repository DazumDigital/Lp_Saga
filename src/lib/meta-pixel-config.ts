export const META_PIXEL_HOST = "www.sagaeloquencia.com";

export function isMetaPixelHost(hostname: string) {
  return hostname.toLowerCase() === META_PIXEL_HOST;
}
