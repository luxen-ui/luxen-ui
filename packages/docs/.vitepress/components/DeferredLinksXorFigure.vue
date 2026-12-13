<script setup>
/**
 * How the xor encoding turns a URL into a `data-deferred-to` value, step by step, for
 * the Deferred links page. Shows the start of a `mailto:` link, since every
 * such link starts with these characters.
 */
const PREFIX = 'mailto:';
const hex = (byte) => byte.toString(16).padStart(2, '0');

const chars = [...PREFIX];
const bytes = chars.map((char) => char.charCodeAt(0));

/** The same text under two keys: nothing but the layout is shared. */
const KEYS = [0x6e, 0xc4].map((key) => ({
  key: hex(key),
  bytes: bytes.map((byte) => hex(byte ^ key)),
}));

const HEAD = 'py-1.5 pr-4 text-left text-xs font-medium whitespace-nowrap text-(--vp-c-text-2)';
const CELL = 'w-11 py-1.5 text-center font-mono text-[13px]';
const KEY = 'rounded bg-(--vp-c-brand-soft) px-1 font-semibold text-(--vp-c-brand-1)';
</script>

<template>
  <figure
    class="vp-raw my-6 overflow-hidden rounded-lg border border-(--vp-c-divider) text-sm text-(--vp-c-text-1)"
  >
    <div class="grid gap-5 overflow-x-auto p-4">
      <table class="border-collapse">
        <tbody>
          <tr>
            <th
              scope="row"
              :class="HEAD"
            >
              1. The URL
            </th>
            <td
              v-for="(char, i) in chars"
              :key="i"
              :class="[CELL, 'font-semibold']"
            >
              {{ char }}
            </td>
            <td :class="[CELL, 'text-(--vp-c-text-3)']">…</td>
          </tr>
          <tr>
            <th
              scope="row"
              :class="HEAD"
            >
              2. Its bytes, in hexadecimal
            </th>
            <td
              v-for="(byte, i) in bytes"
              :key="i"
              :class="CELL"
            >
              {{ hex(byte) }}
            </td>
            <td :class="[CELL, 'text-(--vp-c-text-3)']">…</td>
          </tr>
          <tr>
            <th
              scope="row"
              :class="HEAD"
            >
              3. Each one XOR a random key, here <span :class="KEY">{{ KEYS[0].key }}</span>
            </th>
            <td
              v-for="(byte, i) in KEYS[0].bytes"
              :key="i"
              :class="[CELL, 'border-t border-(--vp-c-divider)']"
            >
              {{ byte }}
            </td>
            <td :class="[CELL, 'border-t border-(--vp-c-divider) text-(--vp-c-text-3)']">…</td>
          </tr>
        </tbody>
      </table>

      <div class="grid gap-2">
        <p class="m-0 text-xs font-medium text-(--vp-c-text-2)">
          4. The value: the key, then the result
        </p>
        <p
          v-for="(variant, i) in KEYS"
          :key="variant.key"
          class="m-0 flex flex-wrap items-baseline gap-x-3 gap-y-1"
        >
          <code class="font-mono text-[13px] whitespace-nowrap"
            >data-deferred-to="<span :class="KEY">{{ variant.key }}</span
            >{{ variant.bytes.join('') }}…"</code
          >
          <span class="text-xs text-(--vp-c-text-2)">{{
            i === 0 ? 'with this key' : 'the same URL with another key'
          }}</span>
        </p>
      </div>
    </div>
    <figcaption
      class="border-t border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-2 text-[13px] leading-normal text-(--vp-c-text-2)"
    >
      <slot />
    </figcaption>
  </figure>
</template>
