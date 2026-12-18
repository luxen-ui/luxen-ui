---
'luxen-ui': minor
---

`luxen-ui/metadata`: union properties list their `values`, attributes their `default`

Each entry of `properties[]` gains a `values` array: the members of its type when that type is made of string literals only (`size` → `xs`, `sm`, `md`, `lg`, `xl`; `placement` → the 12 floating positions), in the order the type declares them. It is empty for any other type (boolean, number, function, object). The generated Agent Skill writes these values in place of the type's name, so an agent sees `size: xs | sm | md | lg | xl` instead of `size: SelectSize`.

Each entry of `attributes[]` gains a `default`: the value the attribute's absence stands for (`data-size` → `md` on `l-button`), or `null`. Fourteen defaults that only lived in a description's wording now reach the metadata and the skill, `l-drawer`'s `placement` (`start`) among them.
