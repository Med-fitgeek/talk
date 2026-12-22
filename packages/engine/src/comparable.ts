// How typed recall is compared on the device.

// NFD leaves ligatures whole, so they are spelled out after lowercasing.
/** Ignores case, accents, apostrophe shape, ligatures and outer spaces. */
export const comparable = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[‘’ʼ]/g, "'")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .trim();
