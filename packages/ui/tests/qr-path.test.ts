import { describe, expect, it } from 'vite-plus/test';
import {
  LOGO_SIZE_DEFAULT,
  NO_LOGO,
  inFinder,
  logoZone,
  matrixToPath,
} from '../src/html/elements/qr-code/qr-path';

const grid = (...rows: string[]) => rows.map((row) => Array.from(row, (c) => c === '#'));

describe('matrixToPath draws the dark modules of a QR code', () => {
  it('draws one rectangle per horizontal run, not per module', () => {
    expect(matrixToPath(grid('##.#'), 0)).toBe('M0,0h2v1H0zM3,0h1v1H3z');
  });

  it('draws nothing for a row without dark modules', () => {
    expect(matrixToPath(grid('...', '.#.'), 0)).toBe('M1,1h1v1H1z');
  });

  it('shifts every module by the quiet zone', () => {
    expect(matrixToPath(grid('#'), 4)).toBe('M4,4h1v1H4z');
  });

  it('defaults to the 4-module quiet zone of the standard', () => {
    expect(matrixToPath(grid('#'))).toBe('M4,4h1v1H4z');
  });

  it('leaves the logo zone empty and splits the runs that cross it', () => {
    const modules = grid('#####', '#####', '#####', '#####', '#####');

    expect(matrixToPath(modules, 0, { start: 1, size: 3 })).toBe(
      'M0,0h5v1H0z' +
        'M0,1h1v1H0zM4,1h1v1H4z' +
        'M0,2h1v1H0zM4,2h1v1H4z' +
        'M0,3h1v1H0zM4,3h1v1H4z' +
        'M0,4h5v1H0z',
    );
  });

  it('clears nothing without a logo', () => {
    expect(matrixToPath(grid('###'), 0, NO_LOGO)).toBe('M0,0h3v1H0z');
  });
});

describe('logoZone sizes a logo and the square cleared around it', () => {
  const COUNTS = [21, 25, 29, 33, 45, 57, 177];
  const FRACTIONS = [0.1, 0.15, 0.2, 0.25];

  it('makes the logo the requested fraction of the code', () => {
    // 10% of 29 modules: a logo 2.9 modules wide, not a 3-module hole.
    expect(logoZone(29, 0.1).logo).toBeCloseTo(2.9);
    expect(logoZone(57, 0.2).logo).toBeCloseTo(11.4);
  });

  it('centres the cleared square on the module grid', () => {
    // A 5-module logo needs 6 modules with its margin, 7 to share 25's parity.
    expect(logoZone(25, 0.2)).toEqual({ start: 9, size: 7, logo: 5 });
  });

  for (const count of COUNTS) {
    it(`keeps whole modules on each side of a ${count}-module code`, () => {
      for (const fraction of FRACTIONS) {
        const { start, size } = logoZone(count, fraction);

        expect(Number.isInteger(start)).toBe(true);
        expect(start * 2 + size).toBe(count);
      }
    });

    it(`leaves at least half a module of light around the logo of a ${count}-module code`, () => {
      for (const fraction of FRACTIONS) {
        const { size, logo } = logoZone(count, fraction);

        expect((size - logo) / 2).toBeGreaterThanOrEqual(0.5);
      }
    });

    it(`never clears more than 35% of the width of a ${count}-module code`, () => {
      for (const fraction of FRACTIONS) {
        expect(logoZone(count, fraction).size).toBeLessThanOrEqual(count * 0.35);
      }
    });
  }

  it('shrinks the logo rather than clearing more, when the code is too small for it', () => {
    // 25% of 25 would clear 9 modules; 35% of 25 allows 7.
    expect(logoZone(25, 0.25)).toEqual({ start: 9, size: 7, logo: 6 });
  });

  it('keeps the square of the smallest code clear of its finder patterns', () => {
    // 35% of 21 would allow 7 modules, level with the finder patterns and the
    // format information along them.
    expect(logoZone(21, 0.2)).toEqual({ start: 8, size: 5, logo: 4 });
    expect(logoZone(21, 0.25)).toEqual({ start: 8, size: 5, logo: 4 });
  });

  it('keeps the logo between 10% and 25% of the code', () => {
    expect(logoZone(57, 0.9)).toEqual(logoZone(57, 0.25));
    expect(logoZone(57, 0)).toEqual(logoZone(57, 0.1));
    expect(logoZone(57, -1)).toEqual(logoZone(57, 0.1));
  });

  it('defaults to the 20% the element documents for logo-size', () => {
    expect(LOGO_SIZE_DEFAULT).toBe(0.2);
  });

  it('falls back to the default when the size is not a number', () => {
    expect(logoZone(57, Number.NaN)).toEqual(logoZone(57, LOGO_SIZE_DEFAULT));
  });
});

describe('inFinder tells the three corner squares apart', () => {
  for (const [x, y] of [
    [0, 0],
    [6, 6],
    [20, 0],
    [14, 6],
    [0, 20],
    [6, 14],
  ]) {
    it(`counts module ${x},${y} of a 21-module code as a finder pattern`, () => {
      expect(inFinder(21, x, y)).toBe(true);
    });
  }

  for (const [x, y] of [
    [7, 0],
    [0, 7],
    [13, 0],
    [7, 14],
    [14, 14],
    [20, 20],
  ]) {
    it(`leaves module ${x},${y} out, the bottom-right corner included`, () => {
      expect(inFinder(21, x, y)).toBe(false);
    });
  }
});

describe('matrixToPath can draw part of the modules', () => {
  it('draws only the modules kept, and splits the runs at the edge', () => {
    expect(matrixToPath(grid('####'), 0, NO_LOGO, (x) => x < 2)).toBe('M0,0h2v1H0z');
    expect(matrixToPath(grid('####'), 0, NO_LOGO, (x) => x >= 2)).toBe('M2,0h2v1H2z');
  });
});
