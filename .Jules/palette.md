## 2024-05-19 - Accessible Checkboxes
**Learning:** Custom checkboxes were built using `<div>` wrappers with `onClick` handlers and `readOnly` inputs, which broke native keyboard interaction (like pressing Space to toggle).
**Action:** Always prefer native `<label>` elements wrapping an `<input type="checkbox">` and use the `onChange` event to handle state changes, even when heavily styling the wrapper.
