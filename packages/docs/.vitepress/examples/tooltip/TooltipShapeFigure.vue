<script setup>
/**
 * The outline of the tooltip's arrow under a magnifying glass (`elements/tooltip.md`),
 * with the points and the handles of its curves.
 *
 * The curve is the one of `tooltip.shadow.css`, with its default `--arrow-size`:
 * the same ratios (`--_nib`, `--_point`, `--_cap`, `--_fall`, foot, slide, neck), in
 * pixels from the middle of the arrow, on the edge of the bubble. Change both together.
 */
const SIZE = 6;
const FOOT = SIZE * 1.6;
const SLIDE = FOOT * 0.52;
const NECK = SIZE * 0.56;
const FALL = SIZE * 0.44;
const NIB = SIZE * 0.25;
const POINT = SIZE * 0.84;
const CAP = SIZE * 1.16;
/** `distance`, from the bubble to the button. */
const GAP = 9;

const ARROW = `C${SLIDE},0 ${NECK},${FALL} ${NIB},${POINT}Q0,${CAP} ${-NIB},${POINT}C${-NECK},${FALL} ${-SLIDE},0 ${-FOOT},0`;

/** The bubble, from the middle of its arrow, drawn `SCALE` times larger. */
const SCALE = 1.5;
const HALF = 56;
const HEIGHT = 28;
const RADIUS = 10;
const SOFT = RADIUS * 0.22;
const BUBBLE = [
  `M${FOOT},0${ARROW}H${RADIUS - HALF}`,
  `C${SOFT - HALF},0 ${-HALF},${-SOFT} ${-HALF},${-RADIUS}V${RADIUS - HEIGHT}`,
  `C${-HALF},${SOFT - HEIGHT} ${SOFT - HALF},${-HEIGHT} ${RADIUS - HALF},${-HEIGHT}H${HALF - RADIUS}`,
  `C${HALF - SOFT},${-HEIGHT} ${HALF},${SOFT - HEIGHT} ${HALF},${RADIUS - HEIGHT}V${-RADIUS}`,
  `C${HALF},${-SOFT} ${HALF - SOFT},0 ${HALF - RADIUS},0Z`,
].join('');

/** The points of the curves, and each handle with the point it pulls on. */
const POINTS = [
  [FOOT, 0],
  [NIB, POINT],
  [-NIB, POINT],
  [-FOOT, 0],
];
const HANDLES = [
  [SLIDE, 0, FOOT, 0],
  [NECK, FALL, NIB, POINT],
  [-NECK, FALL, -NIB, POINT],
  [-SLIDE, 0, -FOOT, 0],
];

/** The glass: `VIEW` pixels of the page on each side of its middle, `ZOOM` times larger. */
const VIEW = 14.5;
const ZOOM = 7.5;
const R = VIEW * ZOOM;
const LENS = [424, 120];
/** Height of the middle of the glass, from the edge of the bubble. */
const MIDDLE = 4.5;
const SMALL = [164, 107];

/** The middle of the top left corner of the bubble, halfway along its curve. */
const CORNER = [
  SMALL[0] - (HALF - (RADIUS + SOFT * 3) / 8) * SCALE,
  SMALL[1] - (HEIGHT - (RADIUS + SOFT * 3) / 8) * SCALE,
];

const GRID = Array.from({ length: Math.ceil(VIEW) * 2 + 1 }, (_, i) => i - Math.ceil(VIEW));

/** The two lines that touch both circles from outside. */
const RAYS = (() => {
  const from = [SMALL[0], SMALL[1] + MIDDLE * SCALE];
  const dx = LENS[0] - from[0];
  const dy = LENS[1] - from[1];
  const angle = Math.atan2(dy, dx);
  const spread = Math.acos((VIEW * SCALE - R) / Math.hypot(dx, dy));
  return [angle - spread, angle + spread].map((a) => ({
    x1: from[0] + VIEW * SCALE * Math.cos(a),
    y1: from[1] + VIEW * SCALE * Math.sin(a),
    x2: LENS[0] + R * Math.cos(a),
    y2: LENS[1] + R * Math.sin(a),
  }));
})();
</script>

<template>
  <div
    class="vp-raw @container my-6 grid justify-items-center rounded-lg border border-(--vp-c-divider) p-4"
    role="img"
    aria-label="The tooltip enlarged: its bubble and its arrow are a single line with squircle corners, drawn with border-shape and the CSS function shape()."
  >
    <svg
      v-for="wide in [true, false]"
      :key="String(wide)"
      :viewBox="
        wide ? '0 0 608 240' : `${LENS[0] - R - 4} ${LENS[1] - R - 4} ${R * 2 + 8} ${R * 2 + 8}`
      "
      :class="wide ? 'hidden w-full @xl:block' : 'w-full max-w-60 @xl:hidden'"
    >
      <defs>
        <clipPath :id="`tooltip-lens-${wide}`">
          <circle :r="VIEW" />
        </clipPath>
      </defs>

      <line
        v-for="(ray, i) in wide ? RAYS : []"
        :key="i"
        v-bind="ray"
        stroke="var(--vp-c-brand-1)"
        stroke-opacity="0.35"
      />

      <!-- The tooltip and its button -->
      <g
        v-if="wide"
        :transform="`translate(${SMALL[0]} ${SMALL[1]}) scale(${SCALE})`"
      >
        <rect
          x="-41"
          :y="GAP"
          width="82"
          height="36"
          rx="6"
          fill="var(--l-color-bg-surface)"
          stroke="var(--l-color-border-control)"
          stroke-width="0.75"
        />
        <text
          y="27.5"
          text-anchor="middle"
          dominant-baseline="central"
          font-size="14"
          font-weight="600"
          fill="var(--l-color-text-primary)"
        >
          Hover me
        </text>
        <path
          :d="BUBBLE"
          fill="var(--l-color-bg-surface-overlay)"
          stroke="var(--l-color-border-control)"
          stroke-width="0.75"
        />
        <text
          :y="-HEIGHT / 2"
          text-anchor="middle"
          dominant-baseline="central"
          font-size="12"
          fill="var(--l-color-text-primary)"
        >
          This is a tooltip
        </text>
        <circle
          :cy="MIDDLE"
          :r="VIEW"
          fill="none"
          stroke="var(--vp-c-brand-1)"
          stroke-width="1"
        />
      </g>

      <g v-if="wide">
        <path
          :d="`M${CORNER}l-16,-23`"
          stroke="var(--vp-c-brand-1)"
          stroke-width="0.75"
        />
        <text
          :x="CORNER[0] - 20"
          :y="CORNER[1] - 32"
          text-anchor="middle"
          dominant-baseline="central"
          font-size="12"
          font-weight="600"
          class="fill-(--vp-c-brand-1) font-mono"
        >
          squircle
        </text>
      </g>

      <!-- The same arrow under the glass, one square for one pixel -->
      <g :transform="`translate(${LENS[0]} ${LENS[1]}) scale(${ZOOM})`">
        <g :clip-path="`url(#tooltip-lens-${wide})`">
          <circle
            :r="VIEW"
            fill="var(--vp-c-bg-soft)"
          />
          <g :transform="`translate(0 ${-MIDDLE})`">
            <path
              :d="`M${VIEW},0H${FOOT}${ARROW}H${-VIEW}V${-VIEW}H${VIEW}Z`"
              fill="var(--l-color-bg-surface-overlay)"
            />
            <g
              stroke="var(--vp-c-text-1)"
              stroke-opacity="0.07"
              stroke-width="0.06"
            >
              <path
                v-for="n in GRID"
                :key="n"
                :d="`M${n},-20V20M-20,${n + 3}H20`"
              />
            </g>
            <rect
              :x="-VIEW * 2"
              :y="GAP"
              :width="VIEW * 4"
              height="20"
              fill="var(--l-color-bg-surface)"
              stroke="var(--l-color-border-control)"
              stroke-width="0.16"
            />
            <path
              d="M2.2,-3.2L4.3,1.4"
              stroke="var(--vp-c-brand-1)"
              stroke-width="0.1"
            />
            <text
              y="-4.4"
              text-anchor="middle"
              dominant-baseline="central"
              font-size="1.6"
              font-weight="600"
              class="fill-(--vp-c-brand-1) font-mono"
            >
              border-shape: shape()
            </text>
            <path
              :d="`M${VIEW},0H${FOOT}${ARROW}H${-VIEW}`"
              fill="none"
              stroke="var(--l-color-border-control)"
              stroke-width="0.32"
            />
            <g
              stroke="var(--vp-c-brand-1)"
              stroke-width="0.11"
            >
              <line
                v-for="[x, y, px, py] in HANDLES"
                :key="`${x}`"
                :x1="px"
                :y1="py"
                :x2="x"
                :y2="y"
              />
            </g>
            <circle
              v-for="[x, y] in HANDLES"
              :key="`${x}`"
              :cx="x"
              :cy="y"
              r="0.36"
              fill="var(--vp-c-brand-1)"
            />
            <rect
              v-for="[x, y] in POINTS"
              :key="`${x}`"
              :x="x - 0.43"
              :y="y - 0.43"
              width="0.86"
              height="0.86"
              fill="var(--vp-c-bg)"
              stroke="var(--vp-c-brand-1)"
              stroke-width="0.16"
            />
          </g>
        </g>
        <circle
          :r="VIEW"
          fill="none"
          stroke="var(--vp-c-brand-1)"
          stroke-width="0.2"
        />
      </g>
    </svg>
  </div>
</template>
