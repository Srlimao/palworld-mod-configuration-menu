## 2024-05-19 - Accessible Checkboxes
**Learning:** Custom checkboxes were built using `<div>` wrappers with `onClick` handlers and `readOnly` inputs, which broke native keyboard interaction (like pressing Space to toggle).
**Action:** Always prefer native `<label>` elements wrapping an `<input type="checkbox">` and use the `onChange` event to handle state changes, even when heavily styling the wrapper.

## 2024-05-19 - Interactive Dropdowns
**Learning:** Dropdowns and custom listboxes were built using `<div>` elements with `onClick` handlers, which fail basic accessibility tests (lack of native keyboard focus, screen reader unfriendliness).
**Action:** Always prefer native `<button>` tags with `type="button"` for custom toggles, along with proper `aria-haspopup`, `aria-expanded`, and `role="listbox"` attributes for the resulting popups.
