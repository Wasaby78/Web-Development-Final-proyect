# SoundMind AI — Front-End System Constitution

1. MARKUP: Use semantic HTML5 elements. Prefer `header`, `nav`, `main`, `section`, `article`, and `footer`. Use native buttons and form controls.
2. STYLING: Use CSS custom properties declared in `css/style.css`. Do not generate inline styles.
3. SCRIPTING: Use JavaScript ES6+ modules and event delegation where appropriate. Never use `eval()` or `innerHTML`.
4. SECURITY: Render user-controlled or dynamic text with `textContent`; validate input and avoid unsafe DOM sinks.
5. ACCESSIBILITY: Provide labels, keyboard support, visible focus, sufficient contrast, and status announcements.
6. DEPENDENCIES: Do not add React, Bootstrap, Tailwind, jQuery, or other external frameworks.
7. AI: Never expose private API keys in browser JavaScript. AI requests must go through a protected backend.
8. EXPLANATION: Students must understand and be able to explain every code section submitted.
