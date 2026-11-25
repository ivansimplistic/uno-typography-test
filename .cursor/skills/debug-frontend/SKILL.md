---
name: debug-frontend
description: >
  Diagnose a UNO front-end bug by proving which CSS rule, custom property,
  Liquid render, or script actually applies before editing. The fix is a guard
  on the existing call, not new listeners, flags, or a pause system. Use when
  the user asks to analyze, debug, or fix a visual, layout, CSS, spacing,
  cascade, specificity, or front-end behavior bug, and on the follow-ups while
  that bug is still open. Do not use for code review, new sections or snippets,
  or features built from scratch.
---

# Front-end bug diagnosis

Prove the cause, then change that line. A plausible story is not a cause. That includes the user's guess.

Keep this skill for the rest of the bug. "It still happens" means the last cause is dead.

Read `.cursor/rules/css-theming.mdc` when the bug is visual. Read `.cursor/rules/js-component.mdc` when a custom element or `$s` is involved. Do not restate those rules.

## What to take from the request

Use the symptom and the condition. Verify the guessed subsystem (a recent commit, a function, a payload) before editing it.

These conditions change which rule wins:

- Viewport. The first rule in the file may be desktop. The matched one may be a `max-width` / responsive prefix (`large--`, `medium--`, `medium-down--`, `medium-up--`, `small--`). `body.is-mobile` is touch detection, not that viewport. Hover is guarded with `.not-mobile`.
- Input. Mouse, Tab, and a screen reader are different paths. `event.detail === 0` does not mean a screen reader is on. `body.user-is-tabbing` is its own flag.
- State. Sold out, a toggle, a combined-listing variant, drawer vs dropdown vs inline accordion.
- A working twin. The side cart vs the cart page, another section, or a file the user pointed at in another project. Diff that before writing a new path.

## Before editing

1. Name the element and the wrong behavior under that condition.
2. Open the rule that applies. For a visual bug, when a browser is available, read the computed value and the matched selector. A screenshot does not show the winner. Custom elements default to `display: inline`; a measured width of 0 is often that, not a broken observer.
3. A console violation names a stack. Read the top frame before editing the handler the user clicked.
4. If the symptom exists only with one toggle, product state, or layout, the cause is in that branch. Read the Liquid that prints the value (an empty `value` from a nil variant, a second `style` attribute that does not override the first).
5. Drop the other candidates in one line each. Do not write them up as a report, and do not edit one to see if it helps.

## The edit

Find the statement that already produces the bad effect. Add the condition on that statement. A bug that goes away by skipping it is a few lines.

The condition goes where the effect happens. If that effect runs later, inside a callback that is already scheduled, the check goes in the callback. A check that only wraps the code that scheduled it misses the case where the condition becomes true afterward.

Do not build a controller around that call. New flags, listeners, a shared held state, or a refactor of a neighboring behavior are a new feature. The reported bug is "skip this call while X".

If the patch adds a function or a listener, stop and show the early return in the existing code. Follow "Changing Existing Code" in `AGENTS.md`.

A guard in a shared function covers every caller. Do not also branch for one surface, or for a second mode, in the same fix.

## When the user says it still happens

Revert the speculative edit unless they kept part of it. Their new message is the evidence (a computed pixel value, `event.detail`, sold out, the same console warning). Read that path.

Do not stack another attempt on the dead one. If the cause is still not in the files, say the single missing fact and stop.

## Reply

In the user's language, before or with the edit:

- The winning file, selector, property, or branch, and the condition.
- What else that change touches, and what it leaves alone.
- The lines. Analysis only: stop. A fix, with the cause shown: apply only those lines.
