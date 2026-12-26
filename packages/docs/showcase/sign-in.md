---
description: 'A live sign-in screen built only with Luxen elements and Tailwind: email and password, or a Google or Apple account, with a photo and the name of the company beside it on wide screens.'
sidebar: false
aside: false
---

<nav
  aria-label="Breadcrumb"
  class="l-breadcrumb vp-raw mb-4 text-sm"
>
  <ol>
    <li><a href="/showcase/">Showcase</a></li>
    <li>
      <a
        href="/showcase/sign-in"
        aria-current="page"
      >
        Sign in
      </a>
    </li>
  </ol>
</nav>

# Sign in

The sign-in screen of a company that runs guided volcano hikes. Nothing is sent: any email and password sign you in, except the password `wrong`, which is refused.

<SignInShowcase />

## Built with

[Form field](/elements/form-field), [input](/elements/input), [button](/elements/button), [alert](/elements/alert), [divider](/elements/divider), [icon](/elements/icon), [toast](/elements/toast).

## Source

A Vue single-file component, as a Nuxt app would write it. The markup is `<l-*>` tags and Tailwind classes.

<<< @/.vitepress/components/pages/showcase/sign-in/SignIn.vue [SignIn.vue]
