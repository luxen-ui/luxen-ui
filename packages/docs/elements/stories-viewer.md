---
description: 'The fullscreen player for the videos of <l-stories>, the video stories custom element of Luxen UI: its attributes, methods, events, slots and CSS parts.'
outline: deep
---

# Stories viewer <Badge type="tip">&lt;l-stories-viewer&gt;</Badge>

The fullscreen player for the videos of [`<l-stories>`](/elements/stories).

<ElementSpec element="stories-viewer" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/stories-viewer';
```

:::

### Attributes & Properties

Give the viewer an `id` and point the `for` of one or more [`<l-stories>`](/elements/stories) rows at it.

<ApiTable element="stories-viewer" section="properties" />

### Methods

<ApiTable element="stories-viewer" section="methods" />

### Events

<ApiTable element="stories-viewer" section="events" />

### Slots

<ApiTable element="stories-viewer" section="slots" />

### CSS parts

<ApiTable element="stories-viewer" section="cssParts" />

### CSS custom properties

<ApiTable element="stories-viewer" section="cssProperties" />

To change the frame ratio (e.g. `4/5` or `1/1`), target the `frame` part:

```css
l-stories-viewer::part(frame) {
  aspect-ratio: 4/5;
}
```

The `<video>` defaults to `object-fit: cover` so portrait videos fill the 9/16 frame edge-to-edge. For mixed catalogs with landscape or square videos, switch to `contain` to letterbox instead of cropping:

```css
l-stories-viewer::part(video) {
  object-fit: contain;
}
```
