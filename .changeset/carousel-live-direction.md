---
'luxen-ui': patch
---

`l-carousel`: follows a change of reading direction while it is on the page

When `dir` changed on the carousel or on any element around it, the slides slid out of view and the buttons moved them the wrong way, until the carousel was taken out of the page and put back. It now keeps its slide on screen and goes on in the new direction.

With `with-scrollbar`, a move started just as the slides came to rest no longer sends extra `slide-change` events for the slide it leaves.
