---
title: 'Introduction'
description: 'Luxen UI starts from HTML and stops at the lightest thing that works: native elements, light-DOM custom elements, and shadow DOM only when it pays off.'
aside: false
layout: doc
outline: deep
---

<script setup>
import { data as platformFeatures } from '../.vitepress/components/platform.data.js';

const features = platformFeatures.flatMap((group) => group.features);
</script>

<IntroHero />

## Four kinds of element

Luxen starts from HTML and stops at the lightest thing that works. Every element is one of four kinds, from plain HTML to its own shadow root:

<ElementSpectrum />

## Why light DOM first

Most web component libraries put every component in its own shadow root, even the ones HTML already has. Luxen keeps three kinds out of it, and you keep what the browser already does:

### It renders on the server

Plain HTML: any server outputs it as is, every tool that reads the page sees it, and it opens before any script loads.

<LightDomExample name="server" />

### Forms just work

The control inside a [form field](/elements/form-field) is a real input: autofill, validation and submit behave the way they always have.

<LightDomExample name="forms" />

### You style it with CSS

Classes, custom properties, cascade layers, Tailwind utilities: your stylesheet reaches every light-DOM element.

<LightDomExample name="css" />

**Where Shadow DOM earns its place.** Dialogs, carousels, trees and tooltips have internals no server needs to render, so Luxen gives them a shadow root you still style through parts and custom properties. For widgets shipped into pages you don’t control, a library that’s all Shadow DOM is the better fit.

## Built on the web platform

<WebPlatformCard :count="features.length" />

## Put your own name on it

A design system has a name, and it isn’t “Luxen”. One config file renames every `l-` identifier Luxen generates, at build time and at no runtime cost:

<PrefixRenameExample />

Your own custom elements take the same prefix, so `<acme-badge>` from Luxen and your `<acme-map>` read as one system. When a Luxen element stops fitting, ship your own under the same name: the rest of your code won’t notice. The full setup is in [Customizing the prefix](/overview/customizing-prefix).
