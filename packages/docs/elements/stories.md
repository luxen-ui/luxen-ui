---
description: 'Plays short videos as stories, such as product demos, in a fullscreen player, with rounded, squared or portrait thumbnails, chapters and shoppable overlays.'
outline: deep
---

<script setup>
import storiesRounded from '../.vitepress/examples/stories/StoriesRounded.html?raw'
import storiesSquared from '../.vitepress/examples/stories/StoriesSquared.html?raw'
import storiesPortrait from '../.vitepress/examples/stories/StoriesPortrait.html?raw'
import storiesGradientRing from '../.vitepress/examples/stories/StoriesGradientRing.html?raw'
import storiesChapters from '../.vitepress/examples/stories/StoriesChapters.html?raw'
import storiesShoppable from '../.vitepress/examples/stories/StoriesShoppable.html?raw'
</script>

# Stories <Badge type="tip">&lt;l-stories&gt; &lt;l-story&gt; &lt;l-stories-viewer&gt;</Badge>

Plays short videos as stories, such as product demos or customer reviews.

<ElementSpec element="stories" />

## Options

### Rounded stories

The default appearance — circular thumbnails with a label below. Videos open in full screen.

<ComponentWrapper vertical :html="storiesRounded" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesRounded.html [HTML]
:::

The thumbnail ring:

- `--ring-color`: any `background` value (solid, `linear-gradient`, `conic-gradient`, image).
- `--ring-offset`: the gap, filled with `--ring-offset-color`.

Pair a thicker `--ring-width` with the gap to make fresh stories stand out:

<ComponentWrapper vertical :html="storiesGradientRing" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesGradientRing.html [HTML]
:::

### Squared stories

Set `appearance="squared"` for square thumbnails with rounded corners. Videos open in full screen.

<ComponentWrapper vertical :html="storiesSquared" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesSquared.html [HTML]
:::

### Portrait stories

Set `appearance="portrait"` for tall video cards (9:16). Videos open in full screen.

<ComponentWrapper vertical :html="storiesPortrait" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesPortrait.html [HTML]
:::

### Chapters

Split a single video into chapters with `chapters="0,5,12,20"` (start times in seconds, comma-separated; `0` is implicit). The progress bar renders one segment per chapter; tap or `→` advances to the next chapter, then auto-advances to the next story at the last chapter.

<ComponentWrapper vertical :html="storiesChapters" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesChapters.html [HTML]
:::

### Shoppable overlay

Slot a CTA into `<l-story slot="cta">`. The viewer surfaces it only on the active story.

<ComponentWrapper vertical :html="storiesShoppable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesShoppable.html [HTML]
:::

## Accessibility

### Criteria

This section covers the three elements that work together: the row (`<l-stories>`), its thumbnails ([`<l-story>`](/elements/story)) and the viewer ([`<l-stories-viewer>`](/elements/stories-viewer)).

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Thumbnails exposed as a list of buttons', Description: 'The row takes `role=&quot;list&quot;`, each story `role=&quot;listitem&quot;`, and each thumbnail is a native `<button>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.3)' },
  { Category: 'Roles and names', Check: 'Thumbnails named from `label`', Description: 'Each thumbnail button takes `label` as its `aria-label`, and shows it as its caption', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Viewer exposed as a named dialog', Description: 'A native modal `<dialog>` in the shadow root, labelled “Stories”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Viewer buttons named', Description: 'Close, Pause, Unmute, Previous story and Next story are native buttons with an `aria-label` in the page’s language', Note: 'Pause becomes Play and Unmute becomes Mute: the name alone tells the state, with no `aria-pressed` beside it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Details: 'toggle' },
  { Category: 'Roles and names', Check: 'Chapters exposed as a progress bar', Description: 'A `role=&quot;progressbar&quot;` named “Story progress”, whose value is the chapter on screen out of the number of chapters', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'Focus moves into the viewer on open', Description: 'To its Close button, the first control of the dialog', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept out of the page behind', Description: 'The native modal `<dialog>` makes the rest of the page inert', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus returns to a thumbnail on close', Description: 'To the thumbnail of the story that was on screen, which may not be the one that opened the viewer', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'A 2px outline via `:focus-visible`: around the picture of a thumbnail, and in the viewer a light ring edged with a dark band, readable on any video frame', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Every viewer action has a key', Description: 'The arrow keys change chapter or story, Space pauses, `M` mutes and Escape closes', Note: 'On a focused button or link, Space activates it, as it does everywhere else', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Motion', Check: 'Story changes announced', Description: 'A polite live region (`aria-live=&quot;polite&quot;`) holds “Story 2 of 5”, the label, and the chapter when the story has several', Note: 'A screen reader reads it when the story changes, without focus moving', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Playback can be paused', Description: 'The Pause button and Space stop the video, its progress bar and the move to the next story', Note: 'Holding a press on the video pauses it for as long as it is held', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
  { Category: 'Motion', Check: 'Video opens muted', Description: 'Sound starts only when the person asks for it, with `M` or the Unmute button', WCAG: '[WCAG 1.4.2](https://www.w3.org/WAI/WCAG22/Understanding/audio-control), [RGAA 4.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#4.10)' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce` the viewer opens and closes without a transition, whatever durations the page sets, the progress fill is not smoothed, and thumbnails neither grow on hover nor `pulse`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Pointer', Check: 'Swipes have a tap alternative', Description: 'Swiping sideways changes story and swiping down closes; a tap on the left or the right of the video, and the Close button, do the same without a swipe', WCAG: '[WCAG 2.5.1](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures), [RGAA 13.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.10)' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'Viewer buttons are 32px discs with a 44px hit area', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
]" :rules="[
  { Check: 'Label every story', Description: 'Set `label` on every `<l-story>`: it names the thumbnail button and is announced when the story starts', Note: 'Without it, every thumbnail is announced as “Open story”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Burn captions into videos with speech', Description: 'The viewer shows no caption track: draw the captions in the video itself', Note: 'Stories open muted, so most people read them before they listen', WCAG: '[WCAG 1.2.2](https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded), [RGAA 4.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#4.3)', Details: 'captions' },
  { Check: 'Say in text what a video shows', Description: 'When the pictures carry information that the sound does not give, write it in the `cta` slot or on the page', Note: 'A person who cannot see the video gets only its sound and the story label', WCAG: '[WCAG 1.2.3](https://www.w3.org/WAI/WCAG22/Understanding/audio-description-or-media-alternative-prerecorded), [RGAA 4.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#4.1)' },
  { Check: 'Offer a way to stop looping previews', Description: 'A `preview` video loops for as long as its thumbnail is on screen and has no pause control: leave it out, or add a button that removes the `preview` attributes', Note: 'Content that moves by itself for more than 5 seconds needs a way to stop it', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
]">

<template #toggle>

A toggle button tells its state in one of two ways, never both: a fixed name with `aria-pressed`, or a name that changes. With both, “Mute, pressed” would be heard on a video that is playing with sound. The [APG button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/#aboutthispattern) asks that the label of a toggle with `aria-pressed` does not change; the [APG carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#wai-ariaroles,states,andproperties) names its play and pause button the way the viewer does.

</template>

<template #captions>

Captions drawn in the picture are called open captions, and [WCAG accepts them](https://www.w3.org/WAI/WCAG22/Techniques/general/G93): the criterion asks that captions exist, not that they can be switched off.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter, Space', Description: 'On a thumbnail: opens the viewer at that story' },
  { Key: 'Tab, Shift + Tab', Description: 'In the viewer: moves between its buttons and the controls of the `cta` slot, never to the page behind' },
  { Key: 'Arrow Right', Description: 'Next chapter, then the next story after the last chapter; closes the viewer after the last story' },
  { Key: 'Arrow Left', Description: 'Restarts the chapter; within its first second, goes to the previous chapter, then to the previous story' },
  { Key: 'Space', Description: 'Plays or pauses; on a focused button or link, activates it instead' },
  { Key: 'M', Description: 'Mutes or unmutes' },
  { Key: 'Escape', Description: 'Closes the viewer' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/stories';
import 'luxen-ui/story';
import 'luxen-ui/stories-viewer';
```

```css [CSS]
@import 'luxen-ui/css/stories';
@import 'luxen-ui/css/story';
```

:::

### Attributes & Properties

<ApiTable element="stories" section="properties" />

To customize size, radius, gap, or hide labels, set the [CSS custom properties](#css-custom-properties) directly via inline `style` or external CSS — no extra attributes needed.

### Methods

<ApiTable element="stories" section="methods" />

### Events

<ApiTable element="stories" section="events" />

### CSS custom properties

These tokens are set on `<l-stories>` and cascade to every `<l-story>` child.

<CssPropertiesFigure :parts="[
  { property: '--ring-color-seen', target: 'l-story:first-child .l-story-thumb', side: 'start', at: 'top', dy: -14 },
  { property: '--radius', target: 'l-story:first-child .l-story-thumb', side: 'start', at: 'top-start', x: 0.146, y: 0.146 },
  { property: '--size', target: 'l-story:first-child .l-story-thumb', side: 'start', at: 'start' },
  { property: '--gap', target: 'l-story:first-child', side: 'start', at: 'bottom-end', dy: 16 },
  { property: '--ring-width', target: 'l-story:last-child .l-story-thumb', side: 'end', at: 'top-end', x: 0.854, y: 0.146 },
  { property: '--ring-color', target: 'l-story:last-child .l-story-thumb', side: 'end', at: 'end' },
  { property: '--label-color', target: 'l-story:last-child .l-story-label', side: 'end', at: 'text-end' },
]">
<l-stories class="[--size:56px] [--ring-color-seen:var(--l-color-border)]"><l-story :seen="true" src="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_1280,q_auto/dog.mp4" poster="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_240,q_auto/dog.jpg" label="New"></l-story><l-story src="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_1280,q_auto/sea_turtle.mp4" poster="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_240,q_auto/sea_turtle.jpg" label="Sale"></l-story><l-story src="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_1280,q_auto/elephants.mp4" poster="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_240,q_auto/elephants.jpg" label="Gifts"></l-story></l-stories>
</CssPropertiesFigure>

<ApiTable element="stories" section="cssProperties" />

The play-icon disc inside `.l-story-play l-icon` is styled inline (white icon, 35 % black background). Override it directly via standard CSS: `l-story .l-story-play l-icon { background: …; color: … }`.
