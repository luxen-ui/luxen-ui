import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { onContentUpdated, useData } from 'vitepress';

/**
 * The headings of the page and the one in view, for "On this page": the column
 * (DocOutline.vue) and, where the screen has no room for it, the menu
 * (DocOutlineMenu.vue).
 */
export function useOutline() {
  const { frontmatter } = useData();

  // The levels listed, read as VitePress reads `outline`: a number, a range,
  // `'deep'` (h2 to h6), or `{ level }` holding one of those; false hides it.
  const levels = computed(() => {
    const outline = frontmatter.value.outline;
    if (outline === false) return null;
    const level =
      outline && typeof outline === 'object' && !Array.isArray(outline) ? outline.level : outline;
    if (level === 'deep') return [2, 6];
    if (Array.isArray(level)) return level;
    if (typeof level === 'number') return [level, level];
    return [2, 2];
  });

  // null until the page is read: the server renders no heading list.
  const headers = ref(null);
  const activeId = ref('');

  function collect() {
    if (!levels.value) return (headers.value = []);
    const [min, max] = levels.value;
    const selector = Array.from({ length: max - min + 1 }, (_, i) => `h${min + i}[id]`).join(', ');
    headers.value = [...document.querySelectorAll(`.vp-doc :is(${selector})`)]
      .filter((el) => !el.closest('.vp-raw, .doc-intro'))
      .map((el) => {
        const clone = el.cloneNode(true);
        clone
          .querySelectorAll('.header-anchor, .doc-badge, .ignore-header')
          .forEach((n) => n.remove());
        return { id: el.id, text: clone.textContent.trim(), level: Number(el.tagName[1]) };
      });
    track();
  }

  // The current heading is the last one that has reached the place a link to it
  // lands: under the header (scroll-padding-top on <html>) plus its own
  // scroll-margin.
  function track() {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if (!headers.value) return;
    let current = headers.value[0]?.id ?? '';
    for (const { id } of headers.value) {
      const el = document.getElementById(id);
      const landing = padding + (el ? parseFloat(getComputedStyle(el).scrollMarginTop) || 0 : 0);
      if (el && el.getBoundingClientRect().top - landing <= 1) current = id;
    }
    const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
    activeId.value = atBottom ? (headers.value.at(-1)?.id ?? current) : current;
  }

  onContentUpdated(collect);
  onMounted(() => {
    collect();
    window.addEventListener('scroll', track, { passive: true });
  });
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', track);
  });

  return { headers, activeId, levels };
}
