## 2024-05-19 - Accessible Checkboxes
**Learning:** Custom checkboxes were built using `<div>` wrappers with `onClick` handlers and `readOnly` inputs, which broke native keyboard interaction (like pressing Space to toggle).
**Action:** Always prefer native `<label>` elements wrapping an `<input type="checkbox">` and use the `onChange` event to handle state changes, even when heavily styling the wrapper.
## 2026-07-30 - Modal Accessibility
**Learning:** Modal components across the app were missing critical keyboard and screen reader accessibility features (Escape to close, scroll locking, ARIA roles).
**Action:** Ensure all newly created or updated modals implement 'role="dialog"', 'aria-modal="true"', 'aria-labelledby', background scroll locking, and an 'Escape' keydown listener to close.
