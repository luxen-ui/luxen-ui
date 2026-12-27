---
description: 'Plays short videos as stories, such as product demos: a row of thumbnails opens a player with chapters and shoppable links. A custom element for any framework.'
outline: deep
---

<script setup>
import storiesRounded from '../.vitepress/examples/stories/StoriesRounded.html?raw'
import storiesSquared from '../.vitepress/examples/stories/StoriesSquared.html?raw'
import storiesPortrait from '../.vitepress/examples/stories/StoriesPortrait.html?raw'
import storiesLandscape from '../.vitepress/examples/stories/StoriesLandscape.html?raw'
import storiesPreview from '../.vitepress/examples/stories/StoriesPreview.html?raw'
import storiesSeen from '../.vitepress/examples/stories/StoriesSeen.html?raw'
import storiesAutoViewer from '../.vitepress/examples/stories/StoriesAutoViewer.html?raw'
import storiesGradientRing from '../.vitepress/examples/stories/StoriesGradientRing.html?raw'
import storiesGradientRingCss from '../.vitepress/examples/stories/StoriesGradientRing.css?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import storiesChapters from '../.vitepress/examples/stories/StoriesChapters.html?raw'
import storiesShoppable from '../.vitepress/examples/stories/StoriesShoppable.html?raw'
</script>

# Stories <Badge type="tip">&lt;l-stories&gt; &lt;l-story&gt; &lt;l-stories-viewer&gt;</Badge>

Plays short videos as stories, such as product demos or customer reviews.

<ElementSpec element="stories" />

## Options

### Rounded stories

The default appearance: round thumbnails, with a ring and a label.

<ComponentWrapper vertical :html="storiesRounded" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesRounded.html [HTML]
:::

`--ring-color` takes any `background` value, a gradient included:

<ComponentWrapper vertical :html="scopedExample(storiesGradientRing, storiesGradientRingCss)" />

::: details Code
::: code-group

<<< @/.vitepress/examples/stories/StoriesGradientRing.css [CSS]

<<< @/.vitepress/examples/stories/StoriesGradientRing.html [HTML]

:::

### Squared stories

`appearance="squared"` for square thumbnails with rounded corners.

<ComponentWrapper vertical :html="storiesSquared" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesSquared.html [HTML]
:::

### Portrait stories

`appearance="portrait"` for tall video cards (9:16).

<ComponentWrapper vertical :html="storiesPortrait" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesPortrait.html [HTML]
:::

### Landscape stories

`appearance="landscape"` for wide video cards (16:9).

<ComponentWrapper vertical :html="storiesLandscape" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesLandscape.html [HTML]
:::

### Preview

`preview` on a story, the URL of a short silent video, plays it in the thumbnail while it is on screen.

<ComponentWrapper vertical :html="storiesPreview" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesPreview.html [HTML]
:::

### Seen stories

`seen` on a story turns its ring gray. The viewer sets it on each story it shows.

<ComponentWrapper vertical :html="storiesSeen" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesSeen.html [HTML]
:::

### Automatic viewer

Without `for`, the row adds its own `<l-stories-viewer>` to the page on the first click.

<ComponentWrapper vertical :html="storiesAutoViewer" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesAutoViewer.html [HTML]
:::

### Chapters

`chapters` on a story, its start times in seconds (`"0,5,10"`), splits the video into parts to skip through.

<ComponentWrapper vertical :html="storiesChapters" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesChapters.html [HTML]
:::

### Shoppable overlay

An element with `slot="cta"` in a story shows over its video, only while that story plays.

<ComponentWrapper vertical :html="storiesShoppable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/stories/StoriesShoppable.html [HTML]
:::

The viewer shows a copy of it. A click on the copy reaches the `click` listeners of your element, but no other event does. Put a form, or content that changes while the viewer is open, in the `cta` slot of [`<l-stories-viewer>`](/elements/stories-viewer#slots) instead.

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)', Description: 'The viewer is a native modal `<dialog>`: focus moves in on open, `Escape` closes it, and focus returns to a thumbnail', Difference: 'From the last control, `Tab` can go on to the browser’s own controls instead of looping back to the first' },
]" />

### Criteria

This section covers the three elements that work together: the row (`<l-stories>`), its thumbnails ([`<l-story>`](/elements/story)) and the viewer ([`<l-stories-viewer>`](/elements/stories-viewer)).

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Thumbnails exposed as a list of buttons', Description: 'The row takes `role=&quot;list&quot;`, each story `role=&quot;listitem&quot;`, and each thumbnail is a native `<button>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.3)' },
  { Category: 'Roles and names', Check: 'Thumbnails named from `label`', Description: 'Each thumbnail button takes `label` as its `aria-label`, shows it as its caption, and says that it opens a dialog (`aria-haspopup=&quot;dialog&quot;`)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Viewer exposed as a named dialog', Description: 'A native modal `<dialog>` in the shadow root, labelled “Stories”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Viewer buttons named', Description: 'Close, Pause, Unmute, Previous story and Next story are native buttons with an `aria-label` in the page’s language', Note: 'Pause becomes Play and Unmute becomes Mute: the name alone tells the state, with no `aria-pressed` beside it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Details: 'toggle' },
  { Category: 'Focus and keyboard', Check: 'Focus moves into the viewer on open', Description: 'To its Close button, the first control of the dialog', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept out of the page behind', Description: 'The native modal `<dialog>` makes the rest of the page inert', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus returns to a thumbnail on close', Description: 'To the thumbnail of the story that was on screen, which may not be the one that opened the viewer', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept when a story changes', Description: 'When the focused button or `cta` goes away with its story, the focus moves to the Pause button', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'A 2px outline via `:focus-visible`: around the picture of a thumbnail, and in the viewer a light ring edged with a dark band, readable on any video frame', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Every viewer action has a key', Description: 'The arrow keys change chapter or story, Space pauses, `M` mutes and Escape closes', Note: 'On a small screen, the Previous and Next buttons stay available to screen readers and show when the keyboard reaches them', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Motion', Check: 'Story changes announced', Description: 'A polite live region (`aria-live=&quot;polite&quot;`) holds “Story 2 of 5”, the label, and the chapter when the story has several, in the page’s language', Note: 'A screen reader reads it when the story changes, without focus moving', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'A video that fails is announced', Description: '“This video can’t be played” shows over the poster, in a `role=&quot;status&quot;` region', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'A story waits for the person using it', Description: 'It does not move on while the focus is in its `cta` or `header`, nor while the browser tab is hidden', WCAG: '[WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable), [RGAA 13.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.1)' },
  { Category: 'Motion', Check: 'Playback can be paused', Description: 'The Pause button and Space stop the video, its progress bar and the move to the next story, until Play', Note: 'Holding a press on the video pauses it for as long as it is held', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
  { Category: 'Motion', Check: 'Video opens muted', Description: 'Sound starts only when the person asks for it, with `M` or the Unmute button', WCAG: '[WCAG 1.4.2](https://www.w3.org/WAI/WCAG22/Understanding/audio-control), [RGAA 4.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#4.10)' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce` the viewer opens and closes without a transition, whatever durations the page sets, the progress fill is not smoothed, and thumbnails show their poster instead of their `preview`, and neither grow on hover nor `pulse`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Motion', Check: '`pulse` stops by itself', Description: 'After less than 5 seconds, or once the story is seen', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
  { Category: 'Pointer', Check: 'Swipes have a tap alternative', Description: 'Swiping sideways changes story and swiping down closes; a tap on either side of the video, and the Close button, do the same without a swipe', WCAG: '[WCAG 2.5.1](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures), [RGAA 13.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.10)' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'Viewer buttons are 32px discs with a 44px hit area', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Seen stories named as such', Description: '“seen” is added to the name of its thumbnail: the gray ring is not the only sign', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Category: 'Display', Check: 'Title and buttons readable on any video', Description: 'A dark veil under the title and dark discs under the icons: white on them reaches 4.5:1 even on a white video', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'No horizontal page scroll at 320px', Description: 'The row scrolls on its own, and brings the focused thumbnail into view', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
]" :rules="[
  { Check: 'Label every story', Description: 'Set `label` on every `<l-story>`: it names the thumbnail button and is announced when the story starts', Note: 'Without it, every thumbnail is announced as “Open story”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Burn captions into videos with speech', Description: 'The viewer shows no caption track: draw the captions in the video itself', Note: 'Stories open muted, so most people read them before they listen', WCAG: '[WCAG 1.2.2](https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded), [RGAA 4.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#4.3)', Details: 'captions' },
  { Check: 'Say in text what a video shows', Description: 'When the pictures carry information that the sound does not give, write it in the `cta` slot or on the page', Note: 'A person who cannot see the video gets only its sound and the story label', WCAG: '[WCAG 1.2.3](https://www.w3.org/WAI/WCAG22/Understanding/audio-description-or-media-alternative-prerecorded), [RGAA 4.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#4.1)' },
  { Check: 'Offer a way to stop looping previews', Description: 'Unless the person asked for reduced motion, a `preview` video loops for as long as its thumbnail is on screen, and has no pause control: leave it out, or add a button that removes the `preview` attributes', Note: 'Content that moves by itself for more than 5 seconds needs a way to stop it', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
]">

<template #toggle>

A toggle button tells its state in one of two ways, never both: a fixed name with `aria-pressed`, or a name that changes. With both, “Mute, pressed” would be heard on a video that is playing with sound. The [APG button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/#aboutthispattern) asks that the label of a toggle with `aria-pressed` does not change; the [APG carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#wai-ariaroles,states,andproperties) names its play and pause button the way the viewer does.

</template>

<template #captions>

Captions drawn in the picture are called open captions, and [WCAG accepts them](https://www.w3.org/WAI/WCAG22/Techniques/general/G93): the criterion asks that captions exist, not that they can be switched off.

</template>

</AccessibilityTable>

### Keyboard interactions

The arrow keys, Space and `M` keep their usual effect in a field of the `cta`.

<KeyboardTable :data="[
  { Key: 'Enter, Space', Description: 'On a thumbnail: opens the viewer at that story' },
  { Key: 'Tab, Shift + Tab', Description: 'In the viewer: moves between its buttons and the controls of the `cta` slot, never to the page behind' },
  { Key: 'Arrow Right', Description: 'Next chapter, then the next story after the last chapter; closes the viewer after the last story. Arrow Left in a right-to-left page' },
  { Key: 'Arrow Left', Description: 'Restarts the chapter; within its first second, goes to the previous chapter, then to the previous story. Arrow Right in a right-to-left page' },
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

### Methods

<ApiTable element="stories" section="methods" />

### Events

<ApiTable element="stories" section="events" />

### CSS custom properties

These tokens are set on `<l-stories>` and cascade to every `<l-story>` child.

<CssPropertiesFigure :parts="[
  { property: '--ring-color-seen', target: 'l-story:first-child .l-story-thumb', side: 'start', at: 'top', dy: -14 },
  { property: '--border-radius', target: 'l-story:first-child .l-story-thumb', side: 'start', at: 'top-start', x: 0.146, y: 0.146 },
  { property: '--size', target: 'l-story:first-child .l-story-thumb', side: 'start', at: 'start' },
  { property: '--gap', target: 'l-story:first-child', side: 'start', at: 'bottom-end', dy: 16 },
  { property: '--ring-thickness', target: 'l-story:last-child .l-story-thumb', side: 'end', at: 'top-end', x: 0.854, y: 0.146 },
  { property: '--ring-color', target: 'l-story:last-child .l-story-thumb', side: 'end', at: 'end' },
  { property: '--label-color', target: 'l-story:last-child .l-story-label', side: 'end', at: 'text-end' },
]">
<l-stories class="[--size:56px]"><l-story :seen="true" src="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_1280,q_auto/samples/cld-sample-video.mp4" poster="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_240,q_auto/samples/cld-sample-video.jpg" label="New"></l-story><l-story src="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_1280,q_auto/docs/walking_talking.mp4" poster="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_240,q_auto/docs/walking_talking.jpg" label="Sale"></l-story><l-story src="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_1280,q_auto/finish_line.mp4" poster="https://res.cloudinary.com/demo/video/upload/c_fill,ar_9:16,h_240,q_auto/finish_line.jpg" label="Gifts"></l-story></l-stories>
</CssPropertiesFigure>

<ApiTable element="stories" section="cssProperties" />

To restyle the play icon, target it in your CSS: `l-story .l-story-play l-icon { background: …; color: … }`.
