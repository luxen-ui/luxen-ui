import { useRouter } from 'vitepress';

/**
 * The `select` handler of a dropdown whose items are real links: a plain click
 * goes through VitePress's router, or opens another site in a new tab.
 */
export function useMenuLinks() {
  const router = useRouter();
  return (event) => {
    const { href } = event.item;
    event.preventDefault();
    if (/^https?:/.test(href)) window.open(href, '_blank', 'noopener');
    else void router.go(href);
  };
}
