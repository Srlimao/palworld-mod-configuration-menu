## 2024-05-19 - Accessible Checkboxes
**Learning:** Custom checkboxes were built using `<div>` wrappers with `onClick` handlers and `readOnly` inputs, which broke native keyboard interaction (like pressing Space to toggle).
**Action:** Always prefer native `<label>` elements wrapping an `<input type="checkbox">` and use the `onChange` event to handle state changes, even when heavily styling the wrapper.

## 2024-05-20 - Keyboard Accessible Divs
**Learning:** Custom interactive elements built with `<div>` (like dropdown toggles and list items) often rely solely on `onClick`, completely breaking keyboard accessibility for screen reader users and those navigating via keyboard.
**Action:** When building interactive components without native interactive HTML elements (like `<button>`), always add `tabIndex={0}`, appropriate ARIA roles (e.g., `role="button"`, `role="listbox"`), and listen for keyboard events (like Enter and Space keys) to match the `onClick` behavior.
