<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A spy on one element's method replaced it for every element

**Date:** 2026-11-21
**Category:** testing

## What happened

`OutsideLinkTips` turns a bubble that would leave the screen, and it reads
where things are from `getBoundingClientRect`. happy-dom computes no layout,
so the spec made the layout up. A spy on the prototype gave every element a
default place, and a helper then stood one link somewhere else:

```ts
vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(/* the default */);

const stand = (name: string, where: Where): void => {
  vi.spyOn(markOf(name), 'getBoundingClientRect').mockReturnValue(box(where));
};
```

Twenty-one tests passed. The one that stood a link twice failed, with the
bubble hung below a link that had all the room in the world. A log of what
the component measured showed why:

```
PLACE 140px 28px 100 80 100
PLACE 140px 28px 640 400 420
```

The last number is the foot of the page's `<header>`. It was set to 70 and
never touched, and it followed the link around.

## Why

An element has no `getBoundingClientRect` of its own; it inherits the
prototype's. `vi.spyOn(element, 'getBoundingClientRect')` found that the
method it was asked to spy on was already a mock, and handed that mock back
instead of making one for the element. `mockReturnValue` then set the answer
for every element in the document, the header included.

So "stand this link here" had meant "stand everything here" in every test.
One test that passed was about the header ("hangs it below the arrow when
it would rise behind the pinned header") and passed by arithmetic: the
header's foot had moved to 20px under the link's top, where a 28px bubble
never fits, whatever the component did with the header.

## The rule

- Give one element a made-up layout with a property of its own, not a spy:
  `Object.defineProperty(element, 'getBoundingClientRect', { configurable:
true, value: () => rect })`. It shadows the prototype for that element and
  no other, and it goes when the element does.
- Do not spy on a prototype method and on an instance's copy of it in the
  same spec. One of the two is the other.
- When a spec makes up the measurements of two things, change one and check
  the other has not moved before trusting any test built on both.

## Generalisation

A stand-in is shared state when it sits on something shared. A spy on a
prototype is one object for every instance, and asking for it again by way
of an instance does not make a second one.
