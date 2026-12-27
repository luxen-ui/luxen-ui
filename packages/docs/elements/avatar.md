---
description: 'Represents a person or an entity with an image, initials or an icon, in any size, with a badge and avatar groups. A custom element for any framework.'
outline: deep
---

<script setup>
import avatarImage from '../.vitepress/examples/avatar/AvatarImage.html?raw'
import avatarInitials from '../.vitepress/examples/avatar/AvatarInitials.html?raw'
import avatarSizes from '../.vitepress/examples/avatar/AvatarSizes.html?raw'
import avatarCustomSize from '../.vitepress/examples/avatar/AvatarCustomSize.html?raw'
import avatarBadge from '../.vitepress/examples/avatar/AvatarBadge.html?raw'
import avatarCircle from '../.vitepress/examples/avatar/AvatarCircle.html?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import avatarInteractive from '../.vitepress/examples/avatar/AvatarInteractive.html?raw'
import avatarGroup from '../.vitepress/examples/avatar/AvatarGroup.html?raw'
import avatarIcon from '../.vitepress/examples/avatar/AvatarIcon.html?raw'
import avatarBesideName from '../.vitepress/examples/avatar/AvatarBesideName.html?raw'
import avatarLink from '../.vitepress/examples/avatar/AvatarLink.html?raw'
import avatarColors from '../.vitepress/examples/avatar/AvatarColors.html?raw'
</script>

# Avatar <Badge type="tip">&lt;l-avatar&gt;</Badge>

Represents a person or an entity with an image, initials or an icon.

<ElementSpec element="avatar" />

## Options

### Image

Set `src` to the URL of the picture and `name` to the person’s name: the initials show while it loads, and stay if it fails.

<ComponentWrapper :html="avatarImage" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarImage.html [HTML]
:::

### Initials

Set `name` alone to show the initials of its first and last words. Without a `name`, the avatar shows the text you put in it.

<ComponentWrapper :html="avatarInitials" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarInitials.html [HTML]
:::

### Icon

Without `name` and `src`, the avatar shows a person icon, or the `<l-icon>` you put in it.

<ComponentWrapper :html="avatarIcon" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarIcon.html [HTML]
:::

### Custom colors

Set `--background-color` to any color: the initials turn black or white to stay readable on it.

<ComponentWrapper :html="avatarColors" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarColors.html [HTML]
:::

### Sizes

Add the `size` attribute: `xs`, `sm`, `md` (default), `lg`, or `xl`.

<ComponentWrapper :html="avatarSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarSizes.html [HTML]
:::

### Custom size

Set `--size` to any length, in rem to follow the text size the user sets. The initials follow.

<ComponentWrapper :html="avatarCustomSize" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarCustomSize.html [HTML]
:::

### Circle

Set `--appearance: circle` once in your app's stylesheet for fully circular avatars. Default is a rounded square.

<ComponentWrapper :html="scopedExample(avatarCircle)" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarCircle.html [HTML]
:::

### Badge

Set `badge` to a number to show a count in the corner.

<ComponentWrapper :html="avatarBadge" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarBadge.html [HTML]
:::

### Interactive

Add `interactive` to make the avatar a button, for example to open a profile menu.

<ComponentWrapper :html="avatarInteractive" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarInteractive.html [HTML]
:::

### Group

Wrap avatars in `.l-avatar-group` to overlap them. Set `--overlap` on it, a length, to cover more or less of each.

<ComponentWrapper :html="avatarGroup" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarGroup.html [HTML]
:::

## Examples

### Avatar next to a name

Hide the avatar from screen readers when the name is written beside it.

<ComponentWrapper :html="avatarBesideName" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarBesideName.html [HTML]
:::

### Link to a profile

Wrap the avatar in a link, without `interactive`: the link takes its name from the avatar.

<ComponentWrapper :html="avatarLink" />

::: details Code
::: code-group
<<< @/.vitepress/examples/avatar/AvatarLink.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Avatar named from `name`', Description: 'With `name`, the avatar is a `role=&quot;img&quot;` whose `aria-label` is the name; an `aria-label` written on the element is kept instead', Note: 'The name stays when the picture fails to load and the initials take its place', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)', Details: 'image' },
  { Check: 'Nameless avatar not announced', Description: 'Without `name`, the avatar takes no role and its default icon is `aria-hidden=&quot;true&quot;`', Note: 'Text slotted in it, such as “+5”, is read as plain text', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Interactive avatar exposed as a named button', Description: 'With `interactive`, the avatar renders a native `<button>` named from `name`, in place of the image role; an `aria-label` written on the element is used instead', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Menu button state exposed', Description: 'As the trigger of an `l-dropdown`, the button carries the `aria-haspopup` and `aria-expanded` the dropdown sets', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus ring on keyboard focus', Description: 'The button of an `interactive` avatar draws a 2px outline, 2px away from its edge, via `:focus-visible`', Note: 'In a group, the focused avatar comes to the front, so the next one does not cover it', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: '24px minimum target', Description: 'Every `size` step is 24px or more, `xs` included', Note: 'In a group, the next avatar covers `--overlap` of it, 8px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Text contrast passes', Description: 'Initials and the default icon use the secondary text color on the neutral fill', Note: 'Over a custom `--background-color` they turn black or white, whichever the browser finds more readable on it', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)', Details: 'contrast' },
  { Check: 'Outline kept in forced-colors mode', Description: 'A 1px border in a system color draws the avatar and its badge, whose fills are dropped' },
]" :rules="[
  { Check: 'Name the avatar', Description: 'Set `name` to the person’s name', Note: 'It is announced in place of the picture, and gives the initials shown when there is no picture', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Hide an avatar that repeats the name beside it', Description: 'Add `aria-hidden=&quot;true&quot;` to an avatar that is not `interactive` when the person’s name is written next to it', Note: 'Otherwise a screen reader says the name twice', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)', Code: 'beside' },
  { Check: 'Say the badge count in text', Description: 'The badge is `aria-hidden=&quot;true&quot;`: add the count to an `aria-label` on the avatar, or write it in the text nearby', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)', Code: 'badge' },
  { Check: 'Use `interactive` only for an action', Description: 'It turns the avatar into a button: add it when pressing the avatar does something, such as opening a profile menu, and always with a `name` or an `aria-label`', Note: 'A button that does nothing, or has no name, misleads keyboard and screen reader users', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Space out small interactive avatars', Description: 'In a group of `interactive` avatars in `xs` or `sm`, set `--overlap` to `0px`', Note: 'The default overlap leaves less than 24px of them to press', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Check the contrast of custom colors', Description: 'Keep 4.5:1 between the initials and a `--background-color` you set, above all when you also set `--text-color`, which switches off the automatic black or white', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]">

<template #image>

The name is on the avatar itself, not in the `alt` of the `<img>` inside, which is empty: an element with [`role="img"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/img_role) is exposed as a single image, and what it contains is not read separately. That is also why a nameless avatar takes no role: text slotted in an unnamed image is not reliably read.

</template>

<template #contrast>

The choice between black and white is made by the CSS [`contrast-color()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/contrast-color) function where the browser has it; the browser picks the algorithm, so the result is readable on most colors, not a measured ratio on every one. Elsewhere the stylesheet estimates the luminance of `--background-color` and switches near the point where black and white contrast equally.

A translucent `--background-color` is weighed over a light page in light mode and a dark one in dark mode. The estimate for older browsers leaves the transparency out.

</template>

<template #beside>

```html
<l-avatar
  name="Elena Moretti"
  aria-hidden="true"
></l-avatar>
<span>Elena Moretti</span>
```

</template>

<template #badge>

```html
<l-avatar
  name="Elena Moretti"
  badge="3"
  aria-label="Elena Moretti, 3 unread messages"
></l-avatar>
```

</template>

</AccessibilityTable>

### Keyboard interactions

When `interactive` is set, the avatar is a native button:

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the avatar, then to the next focusable element' },
  { Key: 'Enter', Description: 'Activates the avatar button' },
  { Key: 'Space', Description: 'Activates the avatar button' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/avatar';
```

```css [CSS (.l-avatar-group)]
@import 'luxen-ui/css/avatar';
```

:::

### Attributes & Properties

<ApiTable element="avatar" section="properties" />

### Slots

<ApiTable element="avatar" section="slots" />

### CSS parts

<ApiTable element="avatar" section="cssParts" />

### CSS classes

<ApiTable element="avatar" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--appearance', target: ':scope', side: 'start', at: 'top-start', x: 0.146, y: 0.146 },
  { property: '--size', target: ':scope', side: 'start', at: 'bottom-start', x: 0.146, y: 0.854, dy: 18 },
  { property: '--background-color', target: ':scope', side: 'end', at: 'top-end', x: 0.75, y: 0.25 },
  { property: '--text-color', target: '.initials', side: 'end', at: 'text-end', dy: 18 },
]">
<l-avatar name="Elena Moretti" class="[--size:4rem] [--appearance:circle] [--background-color:#2f489a]"></l-avatar>
</CssPropertiesFigure>

<ApiTable element="avatar" section="cssProperties" />
