import encode from "@jsquash/webp/encode.js";

self.onmessage = async ({ data: { pixels, quality } }) => {
  try {
    const image = await encode(pixels, { quality, method: 6 });
    self.postMessage(image, [image]);
  } catch {
    self.postMessage(null);
  }
};
