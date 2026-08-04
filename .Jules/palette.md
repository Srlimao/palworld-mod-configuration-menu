## 2024-05-19 - Accessible Checkboxes
**Learning:** Custom checkboxes were built using `<div>` wrappers with `onClick` handlers and `readOnly` inputs, which broke native keyboard interaction (like pressing Space to toggle).
**Action:** Always prefer native `<label>` elements wrapping an `<input type="checkbox">` and use the `onChange` event to handle state changes, even when heavily styling the wrapper.

## 2025-02-27 - Custom Select Accessibility
**Learning:** Custom dropdown triggers implemented as `<div>` elements with `onClick` cannot be focused by keyboard users. Menu options inside also require explicit keyboard event handlers and ARIA attributes for correct interaction.
**Action:** When building custom dropdowns, always use `<button type="button">` for the trigger with `aria-haspopup="listbox"` and `aria-expanded`. Give the container `role="listbox"` and items `role="option"`, `tabIndex={0}`, and `onKeyDown` handlers to support Enter/Space selection. Ensure all focusable elements have a `focus-visible` style.
