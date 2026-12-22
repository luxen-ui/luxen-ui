// The mouth of each face, from angry to delighted.
const mouths = [
  'M8 17c0-2.2 1.8-3 4-3s4 .8 4 3z',
  'M8.5 16.5c0-1.4 1.6-2 3.5-2s3.5.6 3.5 2z',
  'M8 15h8v1.5H8z',
  'M8 14c0 2.2 1.8 3 4 3s4-.8 4-3z',
  'M7 13c0 3.3 2.2 5 5 5s5-1.7 5-5z',
];
const head =
  'M12 2a10 10 0 110 20 10 10 0 010-20zM9 8.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3z';

/** Draws a face instead of a star, one per value. */
export function useFaces(rating) {
  rating.getIcon = (value) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 2 20 20" fill-rule="evenodd"><path d="${head}${mouths[value - 1]}"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  };
}
