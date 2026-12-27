---
description: 'A single story inside <l-stories>: its thumbnail and its video, with chapters and a link over it, played in its viewer. A custom element for any framework.'
outline: deep
---

# Story <Badge type="tip">&lt;l-story&gt;</Badge>

A single story inside [`<l-stories>`](/elements/stories): its thumbnail and its video.

<ElementSpec element="story" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/story';
```

```css [CSS]
@import 'luxen-ui/css/story';
```

:::

### Attributes & Properties

The story renders the clickable thumbnail; the [viewer](/elements/stories-viewer) reads its `src`, `poster`, `label` and `chapters` to play it.

<ApiTable element="story" section="properties" />

### Methods

<ApiTable element="story" section="methods" />

### Slots

<ApiTable element="story" section="slots" />

### CSS classes

<ApiTable element="story" section="cssClasses" />

### CSS custom properties

The thumbnail layout tokens (`--size`, `--border-radius`, `--ring-color`, `--ring-color-seen`, `--ring-thickness`, `--ring-offset`, `--ring-offset-color`, `--label-color`) are declared on `<l-stories>` and cascade to every story. See [Stories › CSS custom properties](/elements/stories#css-custom-properties).

The pulse animation has its own knobs:

<ApiTable element="story" section="cssProperties" />
