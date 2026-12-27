<script setup>
/**
 * Anatomy of a QR code (`elements/qr-code.md`): a real version 2 symbol with
 * each part filled in the color of its group and named beside it. Below the
 * `@xl` container width the names give way to numbers matched in the legend.
 *
 * MATRIX is `uqr`'s `encode('https://luxen-ui.com', { ecc: 'M', border: 0 })`,
 * one letter per module: upper case dark, lower case light. The letter is the
 * module's type as uqr reports it: p position (finder pattern and separator),
 * t timing, a alignment, f format information and dark module, d data.
 */
const MATRIX = `
PPPPPPPpFDdDDDDDDpPPPPPPP
PpppppPpfDdDddDddpPpppppP
PpPPPpPpfdddddDddpPpPPPpP
PpPPPpPpFddDDDDdDpPpPPPpP
PpPPPpPpFDdDDdDDdpPpPPPpP
PpppppPpFddDDdddDpPpppppP
PPPPPPPpTtTtTtTtTpPPPPPPP
ppppppppFdDdddDDDpppppppp
FfffFfTFFDddDddDdFFFFFffF
DDdDDdtdDdDDddDDDDddDDdDd
dDDdddTDddDDDdDDdddddDDdd
DddDdDtdddddDdDDdddDDdDDd
dDddDdTDDDDDdDDdDDDDdDDDD
DdDDddtDDDddDdDDDDddDddDd
dddDddTDdDdDDDDDdDDDDDDdd
ddDdDDtDDDdDdDdDdDdDDdDDd
DDddDdTDDdDdDDdDAAAAADDdd
ppppppppFDdddDDdAaaaAdddd
PPPPPPPpFDDdddddAaAaAdddd
PpppppPpfdddDdDDAaaaADDDd
PpPPPpPpFdDDdDDdAAAAADDDD
PpPPPpPpfDDdDdddDDDDddDDD
PpPPPpPpfDdDDDDddDDddDdDd
PpppppPpfDdDdDdDdddDDDDDd
PPPPPPPpFDDdDDdDdDDdddDDD`
  .trim()
  .split('\n');

const N = MATRIX.length;
/** Modules of quiet zone. */
const QUIET = 4;
const SIDE = N + QUIET * 2;
/** The one module the "Module" part points at, in symbol coordinates. */
const MODULE = [23, 23];

/**
 * The three groups. `ink` fills the part's dark modules and `tint` its light
 * ones, on the white symbol in both themes; `tone` colors names on the page
 * and `swatch` the legend markers.
 */
const GROUPS = {
  basics: {
    name: 'The basics',
    ink: 'var(--vp-c-brand-1)',
    tint: 'var(--vp-c-brand-soft)',
    tone: 'text-(--vp-c-brand-1)',
    swatch: 'bg-(--vp-c-brand-1)',
  },
  locate: {
    name: 'How a scanner finds the code',
    ink: 'var(--l-palette-blue-700)',
    tint: 'var(--l-palette-blue-300)',
    tone: 'text-blue-700 dark:text-blue-300',
    swatch: 'bg-blue-700',
  },
  content: {
    name: 'What the code says',
    ink: 'var(--l-palette-green-700)',
    tint: 'var(--l-palette-green-300)',
    tone: 'text-green-700 dark:text-green-300',
    swatch: 'bg-green-700',
  },
};

/**
 * Each part: its name and description, and where it is called out, in SVG
 * units (one module = 1, quiet zone included). `label` is the name's side and
 * height, `to` the point its line reaches; `badge` places the number shown
 * instead on narrow screens, and `aim` the point that number's line reaches.
 */
const PARTS = [
  {
    key: 'module',
    group: 'basics',
    term: 'Module',
    text: 'One square of the code, dark or light. Sizes are counted in modules: this code is 25 modules wide.',
    label: ['r', 27.5],
    to: [27.7, 27.5],
    badge: [SIDE + 1.5, 27.5],
    aim: [28, 27.5],
  },
  {
    key: 'quiet',
    group: 'basics',
    term: 'Quiet zone',
    text: 'The empty margin around the code, 4 modules wide. It shows a scanner where the code ends. The element draws it inside `--size`.',
    label: ['l', 1.5],
    to: [1.5, 1.5],
    badge: [-1.5, 16.5],
    aim: [0, 16.5],
  },
  {
    key: 'finder',
    group: 'locate',
    term: 'Finder patterns',
    text: 'The three large squares in the corners. They tell a scanner where the code is and which way up.',
    label: ['l', 7.5],
    to: [4.3, 7.5],
    badge: [-1.5, 7.5],
    aim: [4, 7.5],
  },
  {
    key: 'separator',
    group: 'locate',
    term: 'Separators',
    text: 'A light line, one module wide, that keeps each finder pattern apart from the rest.',
    label: ['l', 11.5],
    to: [4.3, 11.5],
    badge: [11.5, -1.5],
    aim: [11.5, 4],
  },
  {
    key: 'timing',
    group: 'locate',
    term: 'Timing patterns',
    text: 'Two dotted lines between the finder patterns, one dark module then one light. They give a scanner the size of a module.',
    label: ['l', 16.5],
    to: [10.5, 16.5],
    badge: [16.5, -1.5],
    aim: [16.5, 10],
  },
  {
    key: 'alignment',
    group: 'locate',
    term: 'Alignment pattern',
    text: 'A small square that helps read a code seen at an angle or on a curved surface. Larger codes have several.',
    label: ['r', 22.5],
    to: [24.7, 22.5],
    badge: [SIDE + 1.5, 22.5],
    aim: [25, 22.5],
  },
  {
    key: 'format',
    group: 'content',
    term: 'Format information',
    text: 'Two strips next to the finder patterns. They say how much error correction the code has and how its data is laid out.',
    label: ['r', 12.5],
    to: [28.7, 12.5],
    badge: [SIDE + 1.5, 12.5],
    aim: [29, 12.5],
  },
  {
    key: 'dark',
    group: 'content',
    term: 'Dark module',
    text: 'One module that is always dark, next to the bottom-left finder pattern.',
    label: ['l', 21.5],
    to: [12.5, 21.5],
    badge: [12.5, SIDE + 1.5],
    aim: [12.5, 22],
  },
  {
    key: 'data',
    group: 'content',
    term: 'Data and error correction',
    text: 'All the other modules. They hold `value`, plus spare modules that let a damaged or partly hidden code still scan.',
    label: ['r', 17.5],
    to: [28.7, 17.5],
    badge: [22.5, SIDE + 1.5],
    aim: [22.5, 26],
  },
].map((part, i) => Object.assign(part, { n: i + 1 }, GROUPS[part.group]));

const BY_KEY = Object.fromEntries(PARTS.map((part) => [part.key, part]));
const LEGEND = Object.entries(GROUPS).map(([key, group]) =>
  Object.assign({ parts: PARTS.filter((part) => part.group === key) }, group),
);

/** Which part a module belongs to. */
function partOf(x, y) {
  if (x === MODULE[0] && y === MODULE[1]) return 'module';
  const type = MATRIX[y][x].toLowerCase();
  if (type === 'p') {
    const finder = (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
    return finder ? 'finder' : 'separator';
  }
  if (type === 't') return 'timing';
  if (type === 'a') return 'alignment';
  if (type === 'f') return x === 8 && y === N - 8 ? 'dark' : 'format';
  return 'data';
}

/**
 * The symbol as one path per color. Data modules stay black: coloring them
 * would turn the whole code green and hide the other parts.
 */
const LAYERS = (() => {
  const layers = new Map();
  MATRIX.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      const dark = letter === letter.toUpperCase();
      const part = partOf(x, y);
      const color =
        part === 'data' ? (dark ? '#000' : null) : dark ? BY_KEY[part].ink : BY_KEY[part].tint;
      if (!color) return;
      layers.set(color, (layers.get(color) ?? '') + `M${x + QUIET},${y + QUIET}h1v1h-1z`);
    }),
  );
  return [...layers].map(([fill, d]) => ({ fill, d }));
})();

/** Quiet zone: the square minus the symbol, drawn in its group tint. */
const QUIET_PATH = `M0,0h${SIDE}v${SIDE}h${-SIDE}zM${QUIET},${QUIET}v${N}h${N}v${-N}z`;

/** Room for the names on each side, in SVG units. */
const LEFT = 19;
const RIGHT = 25;
const WIDE = `${-LEFT} -1 ${SIDE + LEFT + RIGHT} ${SIDE + 2}`;
const NARROW = `-3 -3 ${SIDE + 6} ${SIDE + 6}`;

/** Where a name's line starts, just outside the symbol. */
const edge = (part) => (part.label[0] === 'l' ? -1.5 : SIDE + 1.5);

/** `code` spans in the descriptions. */
const pieces = (text) => text.split(/`([^`]+)`/);
</script>

<template>
  <figure
    class="vp-raw @container my-6 overflow-hidden rounded-lg border border-(--vp-c-divider) text-sm text-(--vp-c-text-1)"
  >
    <div class="grid gap-6 p-4">
      <svg
        v-for="wide in [true, false]"
        :key="String(wide)"
        :viewBox="wide ? WIDE : NARROW"
        :class="
          wide
            ? 'hidden w-full max-w-160 justify-self-center @xl:block'
            : 'w-full max-w-72 justify-self-center @xl:hidden'
        "
        aria-hidden="true"
      >
        <!-- The symbol stays dark on white in both themes, like a real code. -->
        <rect
          :width="SIDE"
          :height="SIDE"
          fill="#fff"
        />
        <path
          :d="QUIET_PATH"
          :fill="BY_KEY.quiet.tint"
        />
        <path
          v-for="layer in LAYERS"
          :key="layer.fill"
          :d="layer.d"
          :fill="layer.fill"
        />
        <rect
          :x="MODULE[0] + QUIET - 0.15"
          :y="MODULE[1] + QUIET - 0.15"
          width="1.3"
          height="1.3"
          fill="none"
          :stroke="BY_KEY.module.ink"
          stroke-width="0.3"
        />
        <g
          v-for="part in PARTS"
          :key="part.key"
          :class="part.tone"
        >
          <template v-if="wide">
            <line
              :x1="edge(part)"
              :y1="part.label[1]"
              :x2="part.to[0]"
              :y2="part.label[1]"
              stroke="currentColor"
              stroke-width="0.2"
            />
            <circle
              :cx="part.to[0]"
              :cy="part.to[1]"
              r="0.45"
              :fill="part.ink"
              stroke="#fff"
              stroke-width="0.15"
            />
            <text
              :x="part.label[0] === 'l' ? edge(part) - 0.8 : edge(part) + 0.8"
              :y="part.label[1]"
              dominant-baseline="central"
              :text-anchor="part.label[0] === 'l' ? 'end' : 'start'"
              font-size="1.55"
              font-weight="600"
              fill="currentColor"
            >
              {{ part.term }}
            </text>
          </template>
          <template v-else>
            <line
              :x1="part.badge[0]"
              :y1="part.badge[1]"
              :x2="part.aim[0]"
              :y2="part.aim[1]"
              stroke="currentColor"
              stroke-width="0.18"
            />
            <circle
              :cx="part.badge[0]"
              :cy="part.badge[1]"
              r="1.25"
              :fill="part.ink"
            />
            <text
              :x="part.badge[0]"
              :y="part.badge[1]"
              dominant-baseline="central"
              text-anchor="middle"
              font-size="1.5"
              font-weight="700"
              fill="#fff"
            >
              {{ part.n }}
            </text>
          </template>
        </g>
      </svg>
      <div class="grid gap-5 @xl:grid-cols-3">
        <section
          v-for="group in LEGEND"
          :key="group.name"
        >
          <p
            class="m-0 mb-2 text-xs font-semibold tracking-wider uppercase"
            :class="group.tone"
          >
            {{ group.name }}
          </p>
          <ol class="m-0 grid list-none gap-2.5 p-0">
            <li
              v-for="part in group.parts"
              :key="part.key"
              class="m-0 grid grid-cols-[1.5rem_1fr] gap-2 @xl:grid-cols-[0.75rem_1fr]"
            >
              <span
                class="grid size-6 place-items-center rounded-full text-xs font-semibold text-white @xl:hidden"
                :class="part.swatch"
                aria-hidden="true"
                >{{ part.n }}</span
              >
              <span
                class="mt-1.5 hidden size-3 rounded-sm @xl:block"
                :class="part.swatch"
                aria-hidden="true"
              ></span>
              <span>
                <b>{{ part.term }}</b>
                <br />
                <span class="text-(--vp-c-text-2)">
                  <template
                    v-for="(piece, j) in pieces(part.text)"
                    :key="j"
                  >
                    <code v-if="j % 2">{{ piece }}</code>
                    <template v-else>{{ piece }}</template>
                  </template>
                </span>
              </span>
            </li>
          </ol>
        </section>
      </div>
    </div>
    <figcaption
      class="border-t border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-2 text-[13px] leading-normal text-(--vp-c-text-2) [&_a]:font-medium [&_a]:text-(--vp-c-brand-1) [&_a]:underline [&_a]:underline-offset-2"
    >
      <slot />
    </figcaption>
  </figure>
</template>
