---
'luxen-ui': minor
---

**Breaking:** `l-stories`: whole videos, and swipes and `cta` buttons that work

New:

- A story without a `poster`, or whose `poster` is missing, shows the first frame of its video. The `poster` also shows in the viewer while the video loads.
- A video that cannot be played says so, over its poster.
- The row scrolls sideways when it runs out of room, instead of widening the page.
- A story already seen has a gray ring, and "seen" in the name of its thumbnail. Only the stories really shown are marked.
- `--aspect-ratio` on the viewer sets the shape of its frame.
- Right-to-left pages: the progress bar, the arrows and the swipes follow the reading direction.

Fixed:

- Swiping down closes the viewer on a phone. Swiping up no longer changes story.
- A click on a button in `slot="cta"` reaches your listeners. A click on a text or a field in it no longer changes story, nor do `m` and the arrow keys typed in a field.
- The `cta` or `header` of a story replaces the one of the viewer: both showed.
- The sound stays on when stories change quickly, and a paused viewer stays paused on the next stories.
- A story does not move on while someone uses its `cta`, nor in a hidden tab.
- The frame keeps its shape on a low window, so the video is not cropped: `--width` (`420px`) is now its largest width.
- The title, the progress bar and the icons are readable on a light video.
- `l-story` and `l-stories-viewer` import the icons and the spinner they draw.
- Keyboard focus stays in the viewer on the last story, and Previous and Next exist for screen readers on a phone.
- The words read by a screen reader ("Story 2 of 5", "Open story") are in the language of the page.
- `loop` with chapters goes back to the first one, and fires `story-end` each time.
- `preview` does not play under reduced motion, and `pulse` stops within 5 seconds.
- Stories added to the row or removed from it while the viewer is open are followed.
- The video no longer turns black, nor the backdrop jumps, while the viewer closes.

To update:

| Before                                                 | After                                                  |
| ------------------------------------------------------ | ------------------------------------------------------ |
| `viewer.autoAdvance = false`                           | `without-auto-advance`                                 |
| `viewer.lightDismiss = false`                          | `without-light-dismiss`                                |
| `auto-advance`, `light-dismiss`                        | remove them: both are the default                      |
| `tracks`, `duration` on `l-story`                      | remove them: they had no effect                        |
| `story-change` to know which story the viewer opens on | `story-open` on `l-stories`: it now fires after `show` |
| `l-stories-viewer::part(frame) { aspect-ratio: 1; }`   | `l-stories-viewer { --aspect-ratio: 1; }`              |
| gray ring you do not want                              | `--ring-color-seen: var(--ring-color)`                 |
| `--radius` on `l-stories`                              | `--border-radius`                                      |
| `storyProgress` in a translation of your own           | remove it                                              |

In a translation of your own, five terms are new and optional: `storyPosition`, `chapterPosition`, `openStory`, `storySeen` and `videoError`.
