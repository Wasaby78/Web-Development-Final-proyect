# SoundMind AI — revised capstone
An accessible, framework-free music player for students and everyday listeners. Recommendations are rule-based keyword matches, not a trained AI model or medical advice.

## Run
Open this folder in VS Code and launch index.html with Live Server. Alternatively run `python server.py` and visit http://127.0.0.1:8000. Do not open the HTML directly: ES modules and Fetch require an HTTP origin.

## Features
- Play, pause, seek, volume, next/previous, uploaded music and demo track.
- IndexedDB persists uploaded media on the same browser profile and origin; storage can be cleared or evicted. Remove individual tracks or clear uploaded music (demo retained).
- Nonempty supported media up to 50 MiB per file. MIME and extension checks are preliminary; browser decoding determines actual compatibility.
- Fetch loads data/preferences.json with built-in fallback rules.
- Web Audio equalizer and visualizer; reduced-motion preference disables visualizer animation.
- Optional speech recognition depends on browser and microphone permission. Browser speech services may process audio remotely; music files are not uploaded by this application.

## Privacy and security
IndexedDB is not encrypted by this app. Avoid sensitive media on shared profiles. No external frameworks or API keys. Use server.py for the frame-ancestors HTTP header; Live Server only receives the HTML meta policy unless configured separately.

## Verification
See SECURITY-AUDIT.md for static findings and remaining manual tests. Browser execution was blocked by the review environment; test locally before submission.
