# Chalkloop

[Open the app](https://mio525.github.io/chalkloop/) · [Standalone HTML](https://mio525.github.io/chalkloop/Chalkloop.html) · [Printable triangle lesson](https://mio525.github.io/chalkloop/triangle.pdf) · [Printable Moon lesson](https://mio525.github.io/chalkloop/moon.pdf)

**A worked example you can replay from a sheet of paper, even if one code is missing.**

A final answer on the board can be easy to photograph and hard to learn from. Chalkloop lets a tutor share the intermediate drawings, short explanations and practice questions. A student with a copy of the app can receive and replay the lesson with no connection.

![The Moon in your hand in the Chalkloop editor](docs/lesson.png)

## Try it on one screen

Select **Share lesson → Test a missing code**. Hide two codes to see why recovery needs another block. Restore one and select **Recover lesson**. The app reads the visible full-resolution QR images through the same decoder as the camera, reconstructs the content and compares its re-encoded bytes with the original. Select **Replay copy** to open the result as a separate library entry. No camera or printer is needed for this check.

## Try the missing-code experiment

1. Open the standalone **Chalkloop.html** from the build on two devices in Chrome. Alternatively serve the production build over HTTPS and wait for **Ready offline** on both. The first visit to the hosted app needs a connection.
2. On the first device, open **My lessons** and choose **The Pythagorean theorem**. Select **Share lesson**. Print the sheet or use the arrows to display individual codes.
3. Disconnect the second device. In Chalkloop choose **Scan** and allow the camera. Point it at code 2, then code 3. Keep just one complete code in view. Leave code 1 covered. If camera access is unavailable, use **Open file or image** with individual images of the codes.
4. **Next step** reveals the substitution. On the last step try 25, read the feedback and try 5. Scrub the replay and compare it with the first device.
5. Repeat with your own drawing to rule out a preloaded example. Each lesson includes its own marks. The decoder never looks up a canned lesson.

## Make a lesson

Choose **New lesson**. Drag with the pen, tap with the text tool, or drag from a center point with the circle tool. The eraser removes one mark on its original step. Tap the current step in Edit to rename it or write a caption. Add another step for new marks. Add a question to ask before that step appears. **Watch** always starts at the beginning. The brand and **My lessons** open the local library. Export important lessons as .loop files, especially when using a file URL where storage can vary by browser.

## Build and check

Developed with Node 26 and npm 12 on Windows. The UI checks use local Google Chrome by default. To use bundled Chromium instead, install the Playwright Chromium browser and set the CHROME environment variable to chromium.

~~~sh
npm ci
npm test
npm run build
npm run ui
npm run preview
~~~

Open the local URL printed by preview. For development use npm run dev. Offline caching applies to production builds. The build writes the static site to dist, with an additional self-contained HTML copy in dist/Chalkloop.html. Deploy only the dist folder to an HTTPS static host. No secrets, accounts, database or server API are required.

## How a drawing survives a missing code

- [Editor and player](src/main.tsx) store strokes, text and circles in a 1000 × 510 coordinate space. The player draws marks in order using SVG path lengths. Replay timing is synthesized, so pauses during writing do not extend the lesson.
- [Geometry and validation](src/lesson.ts) simplify pointer paths. For a segment, keep the point farthest from the straight line if it is over 1.5 units away, then repeat on the two shorter segments. This reduces the number of coordinates.
- [Transport](src/pack.ts) encodes UTF-8 JSON with raw DEFLATE. The file contains a version, checksum and base64 data. The QR encoder splits the compressed bytes into equal parts up to 288 bytes each, pads the last part and adds a spare. For two pieces A and B the spare is A XOR B. If A is missing, B XOR spare gives A because B XOR B is zero. The same idea works with more parts.
- [Receiver](src/Transfer.tsx) scans locally, checks each packet, ignores duplicates and prevents mixed lesson IDs. It reconstructs the missing block, trims padding, checks the combined bytes, inflates with a size limit and validates the lesson. FNV-1a checksums flag accidental corruption only. They cannot authenticate a sender.
- [Offline build](cache.mjs) precaches the app shell and inlines the production JS, CSS and fonts into a second portable copy. Lesson data stays in browser storage unless exported by the user.

## Measured results and limitations

|Example|Compressed payload|QR codes|Needed|
|---|---:|---:|---:|
|Pythagorean theorem|548 bytes|3|2|
|The Moon in your hand|1,043 bytes|5|4|

Payload sizes exclude app, base64, headers, padding, parity and QR overhead. The Moon activity uses the approximate [half-degree angular diameter](https://science.nasa.gov/mission/hubble/multimedia/hubble-glossary/) of the Moon. A 5 mm dot at 570 mm spans about 0.503 degrees. The classroom sketch exaggerates the angle.

The automated [transport tests](tests/pack.test.ts) rasterize QR codes and recover lessons in reverse order with every possible single omission. They cover Unicode, duplicates, corruption, mixed lessons and simplification. The [browser test](tests/ui.mjs) covers offline reload, standalone launch, editing, quiz feedback, a synthetic camera stream and code image imports. It also creates a two-step lesson with Unicode punctuation, a pen stroke, a circle and a question. It drops a data code and imports the remaining images in reverse order in an isolated offline browser profile. The two file exports must match byte for byte. It writes screenshots and PDF samples to test-results. Physical phone and printer testing and learning outcomes remain unverified.

A second missing packet means the scanner must wait for more data. Lessons above 9,216 compressed bytes use the file route. The editor limits lessons to 32 steps, 1,200 marks and 256,000 bytes of JSON. Print one code at a time in the camera view and avoid glare. The file importer expects a .loop file or individual QR images. A PDF is a print sheet. Camera support and permissions depend on browser and origin.

Anyone with a copy can see the answer key. Use short, unambiguous practice answers. Grading ignores case and outer whitespace but does not recognize equivalent expressions. Avoid personal information on shared devices. A device with no app and no connection needs the standalone file transferred first.

## Context and credits

[UNICEF Ukraine](https://www.unicef.org/ukraine/en/stories/unicef-distributes-learning-kits-for-distance-learning) describes interrupted connectivity and power during distance learning. Existing tools include [Slate](https://myslate.netlify.app/guide) for replay and [Foldnote](https://devpost.com/software/foldnote) for compact lessons. Chalkloop explores how to make a replay recoverable from an incomplete printed sheet. No code or lesson assets were copied from either project.

This Cosmo Hacks prototype was started December 19, 2026. OpenAI Codex proposed and screened ideas, generated the implementation, examples, tests, documentation and draft demo materials. OpenAI image generation supplied a UI concept. All interactive board graphics are rendered by the app. The prototype uses no AI service at runtime. Participant-specific changes and field results should be documented as they occur.

Built with React, TypeScript, Vite, fflate, node-qrcode, jsQR, Lucide, DM Sans and Caveat via Fontsource. Tests use Playwright and Node. See [third-party notices](public/THIRD-PARTY.txt).
