# Chalkloop

**[Try a sample class](https://mio525.github.io/chalkloop/)** · **[Move the 25 tiles](https://mio525.github.io/chalkloop/#tiles)**

A student got the answer right and still wanted help. Chalkloop lets a teacher scan a group of paper slips with one phone, see who asked for help and follow up privately. Anyone who missed class can use the same two questions on paper or in a small offline file.

[![Chalkloop lesson library with a sample class and three lessons](docs/library.png)](https://mio525.github.io/chalkloop/)

[Try the student lesson](https://mio525.github.io/chalkloop/lesson.html) · [Print it](https://mio525.github.io/chalkloop/lesson.pdf) · [Read the reply as a teacher](https://mio525.github.io/chalkloop/#home) · [Teach the class](https://mio525.github.io/chalkloop/#class)

The opening animation follows one sample slip. A student fills H, the scan passes over the page and two separate results appear. You can replay it or start immediately. With reduced motion enabled, the final state appears directly.

### Would you move on after a correct answer?

Open [Class check](https://mio525.github.io/chalkloop/#class) and choose **Try a sample class → Read sample photo**. Review the first answers, choose **Check again** and read the second sample photo. Choose **Inspect slips**. Slip 1 has two marks on the second question. The student correctly chose 13 and filled H to ask for help.

Choose **All slips → Review 6 answers**. Open **Group 1, slip 1** to find a question the teacher can ask. After the conversation, select **Mark as discussed**. Check **Feedback cards** to see what the student takes away. These responses are simulated.

### What does 25 measure?

From **Class discussion**, choose **25 · Area or length?** and then **Move the 25 tiles**. The short sides of the triangle have 9 and 16 tiles in their squares. Move them into the square on the long side. Count the tiles along the edge that touches the triangle. There are five.

The entrant wrote the explanation in this [interactive example](https://mio525.github.io/chalkloop/#tiles) and tried the explanation with one volunteer. The volunteer reported understanding it after picturing the squares. That was an informal observation. The interactive version was built afterwards with Codex. The [browser test](tests/tiles.mjs) checks each tile's final position, counts the five edge tiles and verifies that returning to class preserves the discussion. Run it with `node tests/tiles.mjs` after building the app.

### Try the same decision at home

1. In the student lesson, choose **B · 25**. Count the tiles on just one edge. Reveal the explanation.
2. Choose **A · 13** for the next question, then **H · I want help**. You got the second question right. The teacher still needs to hear from you.
3. Read **9515 BAH** aloud or write it down. In the teacher view, choose **Read replies**, enter it and open **Guide a conversation**. The code contains a four-digit sheet number, the two answer letters and the student’s choice of help (H) or explanation (E). It contains no name. Keep the replies private and in order so you can follow up with the right person.

<p><img src="docs/home-hint.png" alt="The student chose 25. A hint asks how many tiles touch one edge." width="31%"> <img src="docs/home-sample.png" alt="Simulated class replies with a help request after a correct answer" width="31%"> <img src="docs/home-class.png" alt="One teacher phone can run a paper check or create a take-home lesson" width="31%"></p>

### Which version can the learner use?

|Available to the learner|What the teacher gives them|What comes back|
|---|---|---|
|Pencil and paper|A printed lesson. Cover the lower sections and read the hint beside the chosen letter.|A written explanation, letters and optional request for help|
|A basic phone call|Read the questions and choices aloud using the teacher preview. Let the student explain before showing the next step.|Spoken choices and questions. Chalkloop does not place calls.|
|A browser, even without a connection|Use **Take-home lesson → Save offline lesson**. Transfer the HTML file locally before opening it in a modern browser.|Seven characters spoken, written or passed along later. Nothing is transmitted by the lesson.|
|The full viewer on both devices|A drawing, a replay or a teacher check by file or QR|A 12-character question anchored to a specific drawing in the same version|

Each preset and custom check can make a self-study edition. It contains the answers. **Open student copy** in Library serves a different purpose during class and leaves out the second question. HTML attachments can be blocked, and some mobile viewers only show a preview. Use a browser that supports CSS `:has()`, or use the printed page. A link requires connectivity until the file has been saved. Receiving the file or paper still requires a delivery route.

**What was measured.** The triangle edition is 12,636 bytes with the drawing, two questions, hints, answers and print layout. A Chrome download matched the exported HTML exactly. The [offline browser test](tests/home.mjs) opened four files in clean, disconnected profiles with page JavaScript disabled. The 32 possible responses per file appeared as expected in Chrome, WebKit and Firefox, covering 384 combinations. No external requests were observed. Chrome printed each example on one A4 page. Long custom content and other print settings can change pagination. These are software tests.

**Why follow up?** [J-PAL’s five-country study](https://www.povertyactionlab.org/evaluation/phone-based-tutoring-support-learning-during-school-closures-evidence-five-countries) found stronger learning outcomes with tutoring calls and texts together than with texts alone. That research involved a different program. Here it motivates giving teachers a question to ask and a fresh problem to try later. A real test still needs to establish whether learners request help, whether teachers follow up and how much time the routine costs.

**Limits.** Sheet numbers can collide and letter substitutions may still be valid. Confirm the title and repeat the reply back. A matching number cannot establish identity or prove the student did the work. Each entered line counts separately, including identical answers. Entries with a different number, invalid format or index beyond the 36 accepted replies are excluded. Closing the teacher panel clears the list. It stays separate from in-class records.

[Open the app](https://mio525.github.io/chalkloop/) · [Standalone HTML](https://mio525.github.io/chalkloop/Chalkloop.html) · [Tear-off worksheet](docs/worksheet.pdf) · [Full-page QR codes](https://mio525.github.io/chalkloop/triangle.pdf)

## Does it change the teacher’s decision?

Use the [one-page trial record](docs/trial.pdf). Ask a helper to cover the H marks. Privately decide which slips to follow up on from answers alone. Reveal the requests, check them against the reader and count any additions to the plan. Record how many conversations actually happen. If nobody is added, report zero. Compare time including review and corrections with a hand tally. This is a proposed test. No classroom outcomes have been collected.

The reader checks H independently from the score. An unclear mark needs manual review. Missing slips retain their previous entries when rescanning the same group. Correcting a response reopens that slip’s discussion. The summary includes aggregate requests, correct answers with requests and teacher-reported conversations. A discussion mark records a teacher action. It cannot establish whether the student understood.

## One teacher’s phone, up to 36 paper responses

[Open Class check](https://mio525.github.io/chalkloop/#class) · [Triangle slips](docs/triangles.pdf) · [Fraction slips](docs/fractions.pdf) · [Discount slips](docs/discounts.pdf) · [Printable trial record](docs/trial.pdf)

A student writes **25** for the length of a missing side. How many others saw the area and stopped there? Chalkloop lets a teacher ask everyone, use a picture to discuss the mistake, and see who needs another explanation without requiring a phone or login for each learner. The teacher can load the app once or bring the standalone HTML file.

**Try it in a minute.** Choose **Try a sample class** and then **Read sample photo**. The app draws a simulated photo, compresses it to JPEG and runs its optical reader. Check the circles and change a letter to see how that changes the suggested explanation. Review the answers. Choose **Open mini-lesson** to draw the tile grid step by step. Return to class, ask the next question and choose **Read sample photo**. Both sample rounds are fictional. Their scores demonstrate the calculation and say nothing about student performance.

<p><img src="docs/class-marks.png" alt="Checking six simulated slips against the photo" width="31%"> <img src="docs/class-teach.png" alt="Discussing area versus side length using a five by five grid" width="31%"> <img src="docs/class-result.png" alt="Simulated class result showing two help requests" width="31%"></p>

### Run it with a group

1. Choose a lesson and select **Print 6 slips**. Then choose **Start class check**. Cut six numbered slips from one printout, keeping white space around the black frames. Keep the questions at the top for yourself. Read out one question and its options at a time. Without a printer, use numbered scraps and **Enter by hand**.
2. Use one set of six per group. Each learner fills one circle on row 1 in dark pencil. Photograph the slips together on a flat surface with all edges visible. Use **Open slip photo**. Verify against the paper and correct or clear uncertain marks. The camera roll may retain the photo. Keep faces and names out.
3. Select **+ Group** for another set. Track the order on paper. The same number in a different group is a different slip. Before continuing, check the total for the whole class. Another photo in the same group replaces detected rows. The reader cannot determine who held a slip.
4. Ask how people reasoned before picking an explanation. Chalkloop suggests the most frequent incorrect choice, flags ties and offers an extension if all are correct. Each topic has one diagram and four starting prompts. **Open mini-lesson** creates a replay that also works with the existing paper transfer.
5. Keep the same slips and groups. Ask the second question. Have learners fill row 2 and optionally H if they want help, even after a correct answer. Keep responses private. Ask learners to remember their group and slip number so you can find each other. Verify every H against the paper. Use the group selector when reading each set. A conflicting readable first mark blocks automatic pairing. Results include changes in both directions for matched slips. Check the unpaired count. **Save summary** exports group totals without pictures, individual rows or names. Choose **Feedback cards** to make a [paper follow-up](docs/sample-feedback.pdf) for each slip with a recorded answer. Fold the check under. A student who selected 169 for a length gets a question about the edge of a square. A learner who got the diagonal right can try a ladder problem. If they asked for help, the card prompts them to point to the step that still feels uncertain instead.
6. Clear responses with **Finish and clear** before sharing the device. Where session storage works, live entries survive reloads in that tab. Photos and sample sessions are excluded. Browser restoration can preserve tabs. Library lessons persist separately. Treat any downloaded summary or printed feedback as private.

### Write a check in another subject

[English teacher sheet](docs/grammar-teacher.pdf) · [English slips](docs/grammar-slips.pdf) · [Teacher file](docs/grammar.loop)

Try **New lesson** or **Adapt**. Give each question four distinct choices, select the correct answer and explain it. Write a prompt for each first answer, or keep the suggestions. **Save check** adds a new version to the library.

To try a different way of explaining the same problem, choose **Right triangles → Adapt**. Give your version a name. Change the explanation and the prompt for B, then save. The five-by-five drawing stays with the lesson, and the edge label appears with the worked answer. Editing the first question, its choices or its key clears the inherited board to avoid showing an outdated solution. You can also select a different drawing on the **Teaching prompts** screen.

Interrupted while writing? **Finish later** returns to Lessons. When tab storage is available, **Resume draft** reopens the same step after a reload, including your choices, explanations, prompts and selected drawing. Unfinished drafts stay separate from the student files. Discard them before handing over a shared device. Finish and export important work before closing the tab. If the library cannot save your check, use **View lesson → Share → Save file**. The [offline draft test](tests/draft.mjs) checks recovery, multiple drafts and storage failures.

For example, try “___ backpack is on the bus?” If someone chooses “who’s”, try substituting “who is” aloud. The follow-up, “___ coming to rehearsal?”, tests whether the same substitution works in a different sentence.

- **For teachers** select **View lesson → Share**. The printed codes and file include the keys. In another copy of Chalkloop use **Scan**, then **Teach this check**. The English example needs two of three codes.
- **For students** choose **Open student copy** or share the mini-lesson from the discussion. They include the first explanation and omit the check data. Read your own text and drawings before sharing. The viewer does not protect secrets or restrict who can read a file.
- **For a field test** print the [one-page record](docs/trial.pdf) and triangle slips. Compare the time to verify a hand tally with the full photo workflow, including retries. Record missed and incorrect reads separately. Keep the filled record private.

### Check a reading against the paper

**Inspect slips** straightens each slip from the photo the teacher just took. Green circles the detected answer. Amber circles a request for help. Tap a button to correct a reading. The rings stay on the scanner's original reading so you can compare it with your edit. **Restore** undoes the correction. If a number is missing or repeated, check the paper by hand.

<p><img src="docs/inspect-help.png" alt="Simulated slip 1 with the answer 13 and a request for help" width="35%"> <img src="docs/inspect-blur.png" alt="Slip 2 from the rotated, blurred test photo, upright with C and H marked" width="35%"></p>

The app keeps the photo in memory during review. Reloading a real class restores the recorded marks in the same tab when session storage is available. To see the photo again, reopen it. The [inspection test](tests/inspect.mjs) checks the actual pixels, duplicate and missing numbers, corrections, undo and reload offline in Chrome, WebKit and Firefox.

### What the reader actually measured

The [worker](src/slips.worker.ts) runs [frame detection and optical mark reading](src/slips.ts) locally. It finds connected dark borders, estimates four corners and maps the printed circle positions into the photo. A corner square orients each slip. A second marker encodes the slip number. It compares the fill with nearby paper. Duplicate IDs and ambiguous marks require review.

**A missed request and the fix.** In [this simulated photo](docs/blurred-slip.jpg), slip 2 has A in the first row, C in the second and a filled H. Blur shifted the apparent edge of the black frame. The previous reader found only 28 of 36 border samples and skipped that slip. It now checks three points across the stroke at each position. It requires a majority on each edge and at least 30 positions overall. The [regression test](tests/classroom.mjs) imports this exact JPEG in Chrome, WebKit and Firefox and checks both rows and every H.

In Chrome the app printed an A4 PDF. Poppler rasterized it, then the test drew marks and varied rotation, shear, mark position, shading, blur and JPEG quality. Each of four image sizes had 24 cases. On the same layout, the previous reader found 575 of 576 first answers and missed one help request. The revised reader matched **576 of 576 first answers**, all 288 filled H circles and all 288 blank H circles. A blank means no request was recorded. Separate checks cover double, faint and blank answers. [First answers](docs/optics.json) · [Help marks](docs/help-optics.json) · [Previous readings](docs/before-border.json)

A [second test](tests/optical.mjs) covered 14 sizes from 416 to 1280 pixels. It compares both answers and H on each slip. Of 672 slips on the first seven sizes, the old reader missed seven. The revised reader read all 672, then passed another 672 with different sizes and rotations. It rejected all 336 deliberately damaged slips on 56 sheets with open borders, missing corner marks, missing IDs or two IDs. [Results by scene](docs/validation.json) · [First grid before the change](docs/validation-before.json)

These are development fixtures, including cases used to tune handling of small images. They do not measure phone cameras, handwriting, real classrooms or learning gains. The tool is for low-stakes discussion. Keep a manual count if photos are unclear.

[UNICEF Ukraine](https://www.unicef.org/ukraine/en/media/53936/file/2025_Better%20Learning%20and%20Skills%20brief.pdf.pdf) describes limited access to devices, power and connectivity. The [Education Endowment Foundation](https://educationendowmentfoundation.org.uk/news/eef-blog-five-ways-to-use-diagnostic-assessment-in-the-mathematics-classroom) describes using wrong answers to guide a follow-up question. [Plickers](https://help.plickers.com/hc/en-us/articles/360009395854-What-is-Plickers) already supports a teacher scanning paper cards and [ZipGrade](https://support.zipgrade.com/hc/en-us/articles/202512589-How-do-I-get-started-with-ZipGrade) scans answer sheets. The contribution explored here is connecting a reviewed response to a shareable offline explanation and a second check on the same paper.

## When someone misses class

A final answer on the board can be easy to photograph and hard to learn from. Chalkloop lets a tutor share the intermediate drawings, short explanations and practice questions. A student with a copy of the app can replay the lesson offline, circle the confusing part and hand back a short code. The tutor can send an explanation attached to that exact spot.

![A printed lesson with three tear-off QR tabs](docs/paper.png)

## Try a lesson that isn't in the starting library

Load the [whiteboard](https://mio525.github.io/chalkloop/#lesson) once. Wait for **Ready offline**, disconnect, then choose **Scan → Try a damaged sheet → Read the two visible codes**. The example is a [PNG with one code digitally covered](public/courtyard.png). It goes through the photo importer. The app reads the two remaining QR symbols to recover an editable map and question about walking across a courtyard. The sample image is bundled so the test can run offline.

For an independent check, draw your own route in **Library → New lesson**. For a short lesson, **Paper → Save image** exports all three codes together. On a second device with Chalkloop already loaded, use **Scan → Open file or image**. Compare **Share → Save file** on the two devices. The [automated check](tests/worksheet.mjs) compares the exported text with [the source lesson](docs/courtyard.loop), then tests a stationary simulated camera, reopening the lesson and editing a separate copy.

[Print the courtyard challenge](docs/courtyard.pdf) or [print the triangle challenge](docs/worksheet.pdf). Each has room to work with a pencil, even without the viewer. Wait for the app to finish loading before taking the viewer offline. The [portable HTML file](https://mio525.github.io/chalkloop/Chalkloop.html) can also travel by USB.

## Can you lose a code and keep the lesson?

1. [Open the paper demo](https://mio525.github.io/chalkloop/#paper) and wait for **Ready offline**. On a fresh device, pull down on one tab or press **Tear off code 1**. The app decodes the two remaining images and checks what it recovered. Choose **Play recovered lesson**, then **Next step**. To go straight to the board, choose **Open lesson**. If a saved lesson is already open, choose **Paper** to try that lesson instead.

   ![An interactive triangle with squares of area 9, 16 and 25](docs/lesson.png)

    On a phone, tap the step counter below the board to jump to a different step. The bottom bar keeps the library, worksheet, player, editor and scanner within reach.

    The white corner marks the right angle. Tap any colored square to see the calculation behind its area. Tap again to restore the equation. With a keyboard, Tab to a square, press Enter to explore and Escape to return. This works on the unmarked comparison step so it never covers a drawing.
2. Select **See the proof**. Press **Move the triangles** or drag the slider by hand. The four triangles slide inside a fixed square without changing shape. A single gold square becomes two smaller squares with the same total area. Select **Back to lesson** or close the diagram.
3. Move the sliders from 3 and 4 to 6 and 8. Doubling the lengths quadruples the areas. Select **Reset**. A changed triangle also changes the practice question's answer. The sliders start a separate experiment so the source stays in Library. Drawings and tutor replies keep their original dimensions. Choose **Explore a fresh triangle** to change the lengths on a clean board.
4. Choose **Try offline sharing**. One code is already hidden. Tap a second code to see why one is insufficient. Restore one, then choose **Recover lesson**. The app decodes the remaining QR images and compares the reconstructed lesson with the original.
5. Choose **Replay copy** and advance twice. Try **25**. That's the area of the gold square. The hint leaves the solution hidden. Select **Try again** and enter **5** for its side length.

## What if a student gets stuck at 25?

Try this on a fresh copy of the app. Select **Scan → Enter question code** and type **6PSF T9CB T8WT**. The tutor sees the student's ring around 25, on the step before the solution. Choose **Explain in a copy**, write a hint about counting tiles along one edge, then **Create reply copy**. The original stays in the library. Send the new copy with **Paper** or **Share**.

![Question about the number 25 and a tutor's hint beside the same spot](docs/reply.png)

To start from the student side, choose **Ask about this step**, tap the drawing, select one of four questions and choose **Make question code**. Show the QR or write the characters in the boxes on the printed sheet. On one shared device, use **Preview tutor view → Reply on this device**.

The tutor needs the same version of the lesson. If you changed the example, choose **Library → New Pythagoras example** to restore a fresh copy for the code above. Changing a drawing or its steps clears the pin. A question about a revealed solution keeps the reply hidden until the solution is visible again.

## Import a whole page

Save [this simulated photo with one covered code](docs/covered-sheet.jpg) to your device. Change a side in the app, then select **Scan → Open file or image** and choose the photo. The recovered lesson starts at step one with lengths 3 and 4. All image processing runs on your device. No camera permission is needed to open a saved photo.

## Try a real transfer

- Load the app on a second device before going offline. You can also save [the standalone HTML](https://mio525.github.io/chalkloop/Chalkloop.html) and transfer it by USB. The QR codes carry the data for a lesson. A compatible viewer is still required.
- Print [the example sheet](https://mio525.github.io/chalkloop/triangle.pdf) or use **Share lesson** on the first device. Cover one code. Use **Scan** on the second device and aim at each remaining code separately. Allow camera access when prompted. Alternatively, open a clear photo of the page. If a code remains unreadable, take a closer photo of that code.
- For a stronger test, use **Library → New lesson**. Give it a unique title, draw with the pen, add a step and write a question. Use **Watch** to try it, then share it and check your drawing on the other device. Export important work as .loop files. Local browser storage can be cleared or unavailable, especially for local files.

## Build and check

Developed on Windows with Node 26, npm 12 and Google Chrome. The browser suite also uses Playwright's Firefox and WebKit. Run the UI test first to create the QR images they import.

~~~sh
npm ci
npm test
npm run build
npm run ui
npm run accessibility
npx playwright install firefox webkit
npm run browsers
node tests/return.mjs
node tests/worksheet.mjs
node tests/classroom.mjs
node tests/teacher.mjs
node tests/home.mjs
node tests/mobile.mjs
npm run preview
~~~

Open the local URL printed by preview. For development use npm run dev. Offline caching applies to production builds. Deploy dist to an HTTPS static host. No secrets, accounts, database or server API are required.

The [motion generator](motion.mjs) samples a Remotion spring and uses Three.js to project rotating paper layers into CSS transforms. Run **npm run motion** to regenerate the keyframes. The build does this automatically. The app ships the SVG and CSS without a runtime 3D renderer. **node tests/landing.mjs** checks label placement, alignment of the H ring, replay, reduced motion and immediate launch.

Run **node tests/library.mjs** to exercise the first visit, demo, offline reload, sample requests, take-home view, whiteboard and return navigation at three viewport sizes in Chromium, Firefox and WebKit.

With Poppler's pdfinfo and pdftoppm on your PATH, run **node tests/paper.mjs** to check keyboard, dragging, touch and all three missing tabs on the rendered printout. With the same utilities, run **node tests/classroom.mjs** to exercise class mode. The [teacher test](tests/teacher.mjs) writes a new English check through the UI, drops the first QR, and compares the restored file byte for byte in another offline profile. It verifies the second question is absent from student exports, then checks two groups, missing responses, reloads, card printing in Chrome, and explicit clearing. Chrome, WebKit and Firefox passed. Set STRESS to 1 and run **node tests/classroom.mjs chrome** to generate both 96-image reports in test-results/optics.json and test-results/help-optics.json. Run **node tests/optical.mjs** to reproduce the 280 additional scenes in test-results/validation.json. Run **npm run sheets** to test full-page imports from the supplied PDF. Set the environment variable PRINT_PROOF to 1 when running **npm run ui** to also test every pair of cropped codes and the printout of a new drawing.

To refresh the public right-triangle example after an intentional design change, set REGENERATE to 1 and run **node tests/home.mjs chrome**. Copy Take-home-Triangles.html and Take-home-Triangles.pdf from the output folder to public/lesson.html and public/lesson.pdf, rebuild, then rerun without the variable. The test checks the published source against a fresh export.

## How a drawing survives a missing code

- [Tear-off worksheet](src/Paper.tsx) prints short lessons of up to 576 compressed bytes as three tabs. The missing tab is excluded before decoding. Longer lessons use the standard sharing panel.
- [QR worker](src/codec.worker.ts) encodes and reads QR symbols off the main thread. When worker canvas export is unavailable, the worker sends a module matrix back to the page for drawing. For a tear-off, the worker reads the actual PNGs with OffscreenCanvas where supported. The fallback draws the images in the document and transfers their pixels for decoding. Both builds include the worker.
- [Editor and player](src/main.tsx) store strokes, text and circles in a 1000 × 510 coordinate space. The player draws marks in order using SVG path lengths. Replay timing is synthesized, so pauses during writing do not extend the lesson.
- [Mobile player](src/main.tsx) isolates frequent playback and pen updates in the board. A short delay combines rapid edits into one local save, with a synchronous flush on page exit. The [touch tests](tests/mobile.mjs) check five viewport sizes in Chromium and WebKit, including tab removal, changing steps, quiz retries and the bottom controls.
- [Interactive geometry](src/Theorem.tsx) uses the leg lengths stored in the lesson. The viewer constructs the squares, grid and equations locally. The lesson contains the steps, quiz and any annotations, so the drawing code need only be downloaded once.
- [Rearrangement proof](src/Proof.tsx) starts with four copies of the same triangle inside a square of side a + b. The four hypotenuses enclose a square because the two acute angles of a right triangle sum to 90°. Move one triangle, then slide its two neighbors. The remaining space is now two squares with sides a and b. The outer area and the four triangle areas are unchanged. The same two leg lengths already in the lesson drive this animation. [Geometry tests](tests/geometry.test.ts) check all 64 size pairs at 101 positions, including disjoint interiors, side lengths and bounds.
- [Geometry and validation](src/lesson.ts) simplify pointer paths. For a segment, keep the point farthest from the straight line if it is over 1.5 units away, then repeat on the two shorter segments. This reduces the number of coordinates.
- [Transport](src/pack.ts) encodes UTF-8 JSON with raw DEFLATE. The file contains a version, checksum and base64 data. The QR encoder splits the compressed bytes into equal parts up to 288 bytes each, pads the last part and adds a spare. For two pieces A and B the spare is A XOR B. If A is missing, B XOR spare gives A because B XOR B is zero. The same idea works with more parts.
- [Receiver](src/Transfer.tsx) scans locally, checks each packet, ignores duplicates and prevents mixed lesson IDs. It reconstructs the missing block, trims padding, checks the combined bytes, inflates with a size limit and validates the lesson. FNV-1a checksums flag accidental corruption only. They cannot authenticate a sender.
- [Question codes](src/question.ts) pack the 32-bit lesson checksum, step index, quiz state, two coordinates on a 128 × 128 grid and a prompt number into 11 base-32 characters. A twelfth character detects a single mistyped digit. The code omits names, attempts and answers. Anyone with the code and matching lesson can read the question. Checksums can collide. The code provides no authentication or encryption.
- [Sheet reader](src/sheet.ts) marks high-contrast cells on a small grid, joins adjacent cells, then checks roughly square regions at several scales. The same collector receives codes from photos and the live camera. A partial scan can be completed with another photo.
- [Offline build](cache.mjs) precaches the app shell and inlines the production JS, CSS and fonts into a second portable copy. Lesson data stays in browser storage unless exported by the user.

## Measured results and limitations

|Example|Compressed payload|QR codes|Needed|
|---|---:|---:|---:|
|Pythagorean theorem, legs 3 and 4|329 bytes|3|2|
|Courtyard shortcut, drawn map and quiz|520 bytes|3|2|
|English check, two questions and four prompts|424 bytes|3|2|

Payload size excludes the viewer, base64, headers, padding, parity and QR overhead. The default example has two data blocks and one spare. Longer lessons can require more codes.

The automated [transport tests](tests/pack.test.ts) rasterize QR codes and recover lessons in reverse order with every possible single omission. They cover Unicode, duplicates, corruption, mixed lessons and simplification. The [browser test](tests/ui.mjs) covers offline reload, standalone launch, editing, quiz feedback, a synthetic camera stream and code image imports. It also creates a two-step lesson with Unicode punctuation, a pen stroke, a circle and a question. It drops a data code and imports the remaining images in reverse order in an isolated offline browser profile. The two file exports must match byte for byte. It writes screenshots and PDF samples to test-results. The [whole-sheet test](tests/sheets.mjs) uses four combinations of page rotation, resolution and JPEG quality. Each of the three codes is covered in turn. Chrome, Firefox and WebKit recovered the exact file in all 36 simulated cases. Physical phone and printer testing and learning outcomes remain unverified.

The [worksheet test](tests/worksheet.mjs) also decodes a newly exported image with one code covered, checks duplicate imports, then verifies that editing the received map leaves the original intact. To regenerate the example, run `npx tsx tests/courtyard.ts`, build the app and run the worksheet test with the environment variable GENERATE set to 1. Rebuild after updating the PNG and run the test again without GENERATE.

The [question and reply test](tests/return.mjs) uses two isolated offline profiles. One sends the pin by QR. The other also opens the written code, adds a hint and returns two of three QR images. The first profile reloads the reply and tries the question again. Chrome, Firefox and WebKit passed. It also checks the shared-device path after the solution is visible.

A second missing packet means the scanner must wait for more data. Lessons above 9,216 compressed bytes use the file route. The editor limits lessons to 32 steps, 1,200 marks and 256,000 bytes of JSON. Frame one code at a time and avoid glare. The file importer expects a .loop file, photos of full sheets or individual QR images. A PDF is a print sheet. Camera support and permissions depend on browser and origin.

Anyone with a copy can see the answer key. Use short, unambiguous practice answers. Grading ignores case and outer whitespace. The built-in question also accepts decimal points or commas and trailing zeros. It cannot evaluate equivalent expressions. Avoid personal information on shared devices. A device with no app and no connection needs the standalone file transferred first.

## Context and credits

[UNICEF Ukraine](https://www.unicef.org/ukraine/en/stories/unicef-distributes-learning-kits-for-distance-learning) describes interrupted connectivity and power during distance learning. Existing tools include [Slate](https://myslate.netlify.app/guide) for replay and [Foldnote](https://devpost.com/software/foldnote) for compact lessons. Chalkloop explores how to make a replay recoverable from an incomplete printed sheet. No code or lesson assets were copied from either project.

This Cosmo Hacks prototype was started December 19, 2026. OpenAI Codex proposed and screened ideas, generated the implementation, examples, tests, documentation and draft demo materials. OpenAI image generation supplied a UI concept. All interactive board graphics are rendered by the app. The prototype uses no AI service at runtime. The interactive proof, hints and offline importer run locally. The student participant tested the first interface, identified unclear phone navigation, called for a more mature visual design and suggested the Pythagorean theorem. Codex implemented that redesign. Design references included [Anthropic's frontend design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design) and [Vercel's interface guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines). [Impeccable](https://github.com/pbakaus/impeccable) and [Web Quality Skills](https://github.com/addyosmani/web-quality-skills) informed the interface, accessibility and performance review.

Built with React, TypeScript, Vite, fflate, node-qrcode, jsQR, Lucide and DM Sans via Fontsource. Tests use Playwright, axe-core and Node. See [third-party notices](public/THIRD-PARTY.txt).
