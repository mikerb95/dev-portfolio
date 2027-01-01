---
title: A guide that fails before it lies
description: I added step-by-step help to the whole site. Writing it was the easy part; the hard part is that in six months it still points at buttons that exist.
date: 2026-12-31
tags: [product, testing, accessibility, astro]
lang: en
translationOf: una-guia-que-falla-antes-de-mentir
decision:
  problem: "A guide ages in silence: a button changes and it keeps pointing at the old one."
  rejected: "A tour library, or videos and screenshots"
  chosen: "Walkthroughs as data, and a test that checks them against every screen"
---

There are tasks in my admin panel I do once a month: issue a payment request, hand out a PIN, check a backup. A month is just long enough to forget them. Something similar happens to my clients with their portal, and to people who open the lab and find me talking about entropy without asking whether they know what it is.

So I added help to the whole site: walkthroughs that point at what to press on the real screen, and cards that explain a term when you hover over it. There are more than fifty walkthroughs. At that count, writing them stops being the problem.

## What breaks does not tell you

A manual with old screenshots gives itself away: the picture does not look like the screen. An interactive guide is worse. It confidently highlights a spot where nothing is left, or the button next door, and whoever is following it assumes the mistake is theirs.

Tour libraries solve the bubble, the shadow and the arrow. None of them answers the question I cared about: how do I find out that a change made today broke a guide written six months ago?

That is why each walkthrough is data, not a program. A step says which page it is on, what it points at, what it explains and when it counts as done:

```ts
{
  pagina: '/admin/cuentas-cobro',
  objetivo: '#concept',
  titulo: 'Concepto',
  avanza: { tipo: 'lleno', selector: '#concept' },
}
```

And because it is data, it can be checked without opening a browser. A test reads the source of every page and looks for whatever each step points at. If someone renames a field, it fails before publishing, with the walkthrough and the step spelled out in the message. The same test checks that no card is left without its term, that no text is longer than what fits on a phone, and that nothing exists in Spanish and is missing in English.

## It waits, it does not push

The guide moves on when the person does what was needed: typed the name, opened the dialog, saved. "Next" is there for the steps that are only for reading.

What it never does is act on their behalf. It does not tick a box, accept a proposal, pay or send. In the lab it walks up to the consent box and waits; in a proposal, the box that says "I accept this amount" is ticked by the person accepting. Help that clicks for you at the exact point where you commit is no longer help.

## Under a modal dialog, nothing exists

The first version looked perfect and did not work. When a `<dialog>` opens, the browser makes everything outside it inert: the guide's bubble was still there, visible, and could not be clicked.

No `z-index` fixes that, because the dialog lives in a layer of its own. The way out was to move house: when a dialog opens, the guide goes inside it, in that same instant. If it waits one frame, the Escape key closes the dialog instead of the guide.

## Explaining with your numbers

A card that says "an error budget is how long a service may be down" is a dictionary. The one on this site reads the figure next to it and adds: "there are still 40 min left here". The definition is the same for everyone; the sentence that actually teaches comes from what the person is looking at.

The same goes for the drawings. The one that explains how the crowd shrinks with every browser signal does the maths instead of illustrating it. The ones that use made-up data say so.

## It weighs something only when used

Opening a page downloads just a listener of under 3 KB. The texts, the drawings and the engine arrive with the first sign of interest: a cursor getting close, a tap, a key. If that download fails, the page stays exactly as it was. The help is dispensable by design: nothing on the site needs it to work.

## What it found along the way

To test it for real I did every task following only what the bubble said, filling in the forms. Things turned up that had nothing to do with the help:

- Creating an invoice without choosing a project failed. "None" reached the server as `null`, and in JavaScript `Number(null)` is 0: a perfectly valid integer that belongs to no project.
- The demo had fixed dates. A few days after seeding it, "last 24 hours" came out empty and the guide pointed at screens with nothing on them.
- With the keyboard, a card would open and close by itself. The browser was scrolling the page to bring the focused term into view, and the card read that movement as the person leaving.

None of them showed up in the tests I already had. They came from doing the whole task, in order, like someone arriving for the first time. Writing a guide forces you to do that, and I suspect it is half of its value.

## What I still do not know

I have not tested it on Safari, and I did the two-device walkthrough with two separate browsers, not with a phone in my hand. I also do not measure at which step people give up: that would mean storing counts, and I would rather wait until I have a concrete question before collecting one more piece of data.
