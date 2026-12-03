# AI red-team review — static assessment

| Threat | Finding / mitigation | Verification |
|---|---|---|
| Malicious filename or speech transcript | Dynamic strings rendered with textContent; no HTML interpretation | Static inspection; runtime pending |
| Form bypass | Recommendation selections checked against allowed options and rules | Static inspection; runtime pending |
| Unsupported or oversized upload | Extension, MIME and size checks; decoding errors handled | Static inspection; runtime pending |
| Storage leakage | IndexedDB is origin-scoped but not app-encrypted; disclosure and deletion controls added | Residual risk; runtime pending |
| Script injection / framing | Restrictive meta CSP; optional static server sends frame-ancestors header | Static inspection; header test pending |
| Stale recommendation after deletion | Results invalidated on library change | Static inspection; runtime pending |

## Manual acceptance tests (not yet executed)
1. Start server.py or Live Server. Check console and Network for successful JSON fetch.
2. Upload a valid WAV/MP3 with a filename containing HTML-like text; confirm literal rendering and no execution. Reject HTML, empty and oversized files. Try a corrupt MP3 and confirm playback error.
3. Reload and confirm persistence; delete one track, cancel a clear operation, then confirm clear and reload. Demo must remain.
4. Play, pause, seek, change volume and equalizer; verify voice play does not pause already playing music. Test denied microphone permission.
5. Generate recommendations for all mood/activity choices; block JSON request and confirm fallback. Remove a track and verify old recommendations disappear.
6. Test keyboard-only navigation and visible focus, screen reader labels, contrast, reduced motion, and widths 320/375/768/1280px. Check for horizontal overflow.
7. With server.py, inspect response CSP header and verify framing is blocked. Verify no music uploads in Network.

## Test status
All five JavaScript files passed Node syntax checks. Browser automation was attempted but navigation to localhost and 127.0.0.1 was blocked by environment administrator policy. No claim of full WCAG compliance, successful runtime tests or complete security assurance is made.
