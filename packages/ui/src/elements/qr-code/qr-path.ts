/**
 * Pure geometry for `<l-qr-code>`: no DOM, so it runs (and is tested) in Node.
 * Coordinates are in modules — the squares of the QR code.
 */

/** Modules of light margin the QR code standard requires around the symbol. */
export const QUIET_ZONE = 4;

/** Bounds of `logo-size`, the logo's width as a fraction of the code: below, the logo is unreadable; above, the code is. */
export const LOGO_SIZE_MIN = 0.1;
export const LOGO_SIZE_MAX = 0.25;
export const LOGO_SIZE_DEFAULT = 0.2;

/**
 * Widest square cleared for a logo, as a fraction of the code: about 12% of
 * its area, well under the 30% of codewords error correction `H` recovers.
 */
const LOGO_ZONE_MAX = 0.35;

/**
 * Modules kept between the cleared square and each edge of the symbol: a finder
 * pattern (7) and its light separator (1). On the smallest symbol, 21 modules,
 * a wider square would erase the format information along the finder patterns
 * and more data than error correction `H` recovers.
 */
const LOGO_ZONE_CLEARANCE = 8;

/** Narrowest band of light between a logo and the modules around it, in modules. */
const LOGO_MARGIN = 0.5;

/** A centered square cleared of modules. `size: 0` means no zone. */
export interface LogoZone {
  /** First row and column of the zone, counted from the symbol's edge. */
  start: number;
  /** Width and height of the zone. */
  size: number;
}

/** The square cleared for a logo, and the logo centered in it. */
export interface LogoLayout extends LogoZone {
  /** Width of the logo, in modules; not a whole number in general. */
  logo: number;
}

export const NO_LOGO: LogoZone = { start: 0, size: 0 };

/** Rounds `size` up to the parity of `count`, so it centres with equal margins. */
const toParity = (size: number, count: number) => size + ((count - size) % 2);

/**
 * The logo of a symbol `count` modules wide, and the square cleared for it.
 *
 * The logo is `fraction` of the symbol. The square is the logo plus at least
 * half a module on each side, rounded up to whole modules with the parity of
 * `count`, so it sits on the module grid with equal margins. It never exceeds
 * `LOGO_ZONE_MAX` of the symbol, nor comes level with the finder patterns: on a
 * small code the logo shrinks instead.
 *
 * @param count - Modules per side of the symbol, quiet zone excluded.
 * @param fraction - Logo width as a fraction of the symbol; clamped to
 *   `LOGO_SIZE_MIN`–`LOGO_SIZE_MAX`, and `LOGO_SIZE_DEFAULT` when not a number.
 */
export function logoZone(count: number, fraction: number): LogoLayout {
  const clamped = Math.min(
    Math.max(Number.isFinite(fraction) ? fraction : LOGO_SIZE_DEFAULT, LOGO_SIZE_MIN),
    LOGO_SIZE_MAX,
  );
  let logo = count * clamped;
  let size = toParity(Math.ceil(logo + LOGO_MARGIN * 2), count);
  // Rounded down to the parity: the largest square the cap allows.
  const cap = Math.min(Math.floor(count * LOGO_ZONE_MAX), count - LOGO_ZONE_CLEARANCE * 2);
  const largest = cap - ((count - cap) % 2);
  if (size > largest) {
    size = largest;
    logo = size - LOGO_MARGIN * 2;
  }
  return { start: (count - size) / 2, size, logo };
}

/** Side of a finder pattern, in modules. */
const FINDER = 7;

/**
 * Whether a module belongs to one of the three finder patterns, the squares in
 * the top-left, top-right and bottom-left corners of a symbol `count` modules wide.
 */
export function inFinder(count: number, x: number, y: number): boolean {
  const far = count - FINDER;
  return (x < FINDER && y < FINDER) || (x >= far && y < FINDER) || (x < FINDER && y >= far);
}

/**
 * SVG path data for the dark modules of a symbol.
 *
 * Each horizontal run of dark modules becomes one rectangle, which roughly
 * halves the path against one rectangle per module. Modules inside `zone` are
 * left out.
 *
 * @param modules - The symbol, `modules[y][x]`, `true` for a dark module.
 * @param quiet - Margin added on every side, in modules.
 * @param zone - Square to leave empty for a logo.
 * @param keep - Modules to draw, all by default: lets the finder patterns and
 *   the rest be drawn as two paths.
 */
export function matrixToPath(
  modules: readonly (readonly boolean[])[],
  quiet: number = QUIET_ZONE,
  zone: LogoZone = NO_LOGO,
  keep: (x: number, y: number) => boolean = () => true,
): string {
  const end = zone.start + zone.size;
  const cleared = (x: number, y: number) =>
    (zone.size > 0 && x >= zone.start && x < end && y >= zone.start && y < end) || !keep(x, y);

  let d = '';
  modules.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x] || cleared(x, y)) continue;
      const first = x;
      while (row[x + 1] && !cleared(x + 1, y)) x++;
      d += `M${first + quiet},${y + quiet}h${x - first + 1}v1H${first + quiet}z`;
    }
  });
  return d;
}
