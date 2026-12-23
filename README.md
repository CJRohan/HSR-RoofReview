# HSR Roof Review
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/CJRohan/HSR-RoofReview)

Public code for reviewing private coursework assignments. Flask serves the interface only. Images and edits stay in the reviewer browser. This is a separate project inspired by the VoiceDeck launch workflow. No shared database or live sync.

## Phone quick start

1. Open the deployed HTTPS link online. On iPhone use Safari → Share → Add to Home Screen. On Android use Chrome → menu → Install app or Add to Home screen.
2. Launch from the home screen **before importing**. Choose the assigned Blocks ZIP. Keep the original in Files. After the first load, test Resume in airplane mode.
3. Pinch and pan with two fingers. Use a single finger for the selected tool. Tap numbered views to inspect the whole tile. Finish shapes before leaving. More opens brush settings and notes. Tiles shows progress and flags.
4. Confirm only fully checked tiles. The six views are navigation aids. They never approve a tile. Save ZIP frequently, check the file in Downloads or use Share ZIP where available.

Keep one active device per batch. To move devices, save a review ZIP, open the original assignment on the new device, then Restore. Back up before updates. Browser storage may be cleared or run out. Only the latest individual assignment is retained for Resume. Committed edits are stored separately per batch on this origin. Open polygons, undo history and interrupted strokes are temporary. For v3, export from the old editor first. There is no automatic cache migration between origins or from v3.

## Switching assignments
Home or browser Back opens a save prompt. Save ZIP & open another prepares a download. Check Downloads before continuing. Keep on device returns to the assignment picker without exporting. Cancel stays in the editor. Switching closes the current assignment and preserves the saved work for each batch. Resume opens the latest single assignment. Reopen the matching ZIP to recover an earlier batch. Restore reads review returns only. Browser refresh may show the assignment screen again. Wait for Saved here first. Finish shapes before navigating. For storage errors keep the tab open and export a backup.

## Coordinator

On desktop select all three matching assignment ZIPs in the first picker. Restore accepts one latest return per batch together. Check the reviewed count and flags, then Save ZIP for the combined All archive. Reopen all three originals to resume coordinator work. Import preserves unchanged tiles and prompts before replacing conflicts. Back up before merging. Never assume a missing PNG means background.

## Publish the app only

After pushing, select GitHub Actions as the repository Pages source and manually run **Deploy Roof Review** from Actions on main. Share the resulting Pages link privately with reviewers. Only the listed app assets are deployed. Never add assignments, review returns or imagery to the repository. For releases change the cache version in templates/sw.js. Close all app windows after saving to activate a waiting update.

Flask and Pages use identical files. storage.js handles local ZIP reading, single-window locking where supported, and offline assignment storage. editor.js keeps one full-resolution editor, packed undo buffers and v4 export path across screen sizes. The service worker caches the interface only.

## Local regression checks

Use a clean test profile. With Flask running on 5578, Node with Playwright and Chrome, and Python with Pillow installed, run the following in the repository. Synthetic data uses the real assignment format and must stay in disposable profiles.

```sh
work=$(mktemp -d)
python tests/fixture.py "$work/input.zip"
node tests/mobile.cjs "$work/input.zip"
node tests/desktop.cjs "$work/input.zip" "$work/result.zip"
python tests/check.py "$work/result.zip"
```

For subpath testing start python tests/static.py and set URL=http://127.0.0.1:5579/HSR-RoofReview/ for the Node tests. Chrome touch emulation cannot certify device memory limits, Safari file sharing or actual home-screen installation.

## Codespaces
Create a codespace on this repository. Wait for installation. In Ports open port 5555 in a new Chrome or Edge tab, keeping the port private. If it did not launch, run `python app.py` in the terminal. Only open assignments using the web page. Do not upload them to the codespace, source tree or GitHub. Use the matching Grouped assignment from the coordinator. A new browser or Codespace address may have an empty cache.

## Local
Install Python 3.12. From the repository root run `python -m pip install -r requirements.txt` and `python app.py`. Open http://127.0.0.1:5555. No server-side assignment storage. Only application assets are suitable for public hosting.

## Review
Select your unopened Grouped_A.zip, Grouped_B.zip or Grouped_C.zip. For returning work choose Restore after loading your assignment. Start with one area. Use 1–6 to inspect sections left-to-right in two rows, 0 to fit, H for imagery, B for roofs, E for background, U for uncertainty. Missing green outlines are common. Check all unstriped pixels. Flag problems. Review & next approves the entire area. Save ZIP after each area and keep earlier copies. Return only the latest HSR_Review_v4_<batch>_<timestamp>.zip. The ZIP records edits, times, status, notes and masks by batch. No names required. Do not edit concurrently. Use Resume for offline access. Avoid the legacy Review.html in the ZIP.

Google Earth · Image © 2026 Airbus. Boundary and provisional building data © OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright. Imagery is not included in this repository. Use only authorised materials.

## Subtractive review (v4)

Choose Polygon and press B to fill touching roofs. Press Enter to finish a shape. Use E to subtract courtyards, streets, trees and gaps in red. Green fills protect red by default. Undo or temporarily uncheck protection to correct a subtraction. U marks uncertainty in purple. Hold H to inspect the photo and press Y to toggle optional yellow suggestions. Review the entire area before confirming it. Unpainted editable pixels then count as background.

The Flask interface accepts original Grouped assignments and enhanced ZIPs containing uncompressed Hints/Gxx_yy.png overlays. Use the browser assignment picker, since older standalone HTML files inside the ZIP retain their original controls. Hints never become labels automatically.

Import a saved v3 review to continue it. Keep the original backup. New v4 saves require a v4 reader and cannot be merged in the old v3 coordinator. ConfirmedBackground masks record explicit red pixels separately from other background. Red uses state 3 in Review.json. Use only pixels marked white in Validity. Yellow suggestions may use Google Open Buildings and Microsoft Global ML Building Footprints. Keep data outside this repository.

## Colour-coded source packs

Open Sources_A.zip, Sources_B.zip or Sources_C.zip in the updated app. Keep previous review backups. On the same origin the matching v4 batch cache is reused. On another device use Restore after loading the Sources assignment. Resume alone may reopen the old pack until you select the new one.

Tap **Layers** or the coloured counts. Orange highlights possible omissions for checking. Cyan highlights Google Open Buildings suggestions supported by Microsoft footprint overlap. Blue is mapped water. Optional pink rings are location clues. Optional green outlines show original OSM independently of painted labels. Disabled switches mean no such marks in this tile. Use Y for all hints and H for the original image.

Arrows cycle through visible orange then cyan areas within the current tile. Counts use eight-connected regions of each clipped candidate mask. They are fixed reference counts, not buildings or remaining work. The dashed box is a viewing aid. Verify every tile, including unmarked areas. Source layers never populate labels, history or validity. Use Sources packs only in the updated editor. Legacy Hints packs retain yellow outlines.

For a private local smoke test with Flask on 5578, run `node tests/sources.cjs /path/to/Sources_A.zip`. Keep assignments outside the repository.

## Roof alignment
Read [the team review protocol](REVIEW_GUIDE.md) or open Guide. Drag translates a four-connected green area up to 250,000 pixels. Cancel if neighbours move too. It rejects cuts across locked pixels, edges or occupied destinations. Vacated pixels revert to implicit background. Red protection cannot be bypassed by moving. Fixed source overlays remain unchanged. Update all editors and the coordinator together since older readers reject the new move event in v4 histories.

## Blocks assignments
Choose Blocks_A.zip, Blocks_B.zip or Blocks_C.zip in the assignment picker. Existing Sources packs support browsing only. Use Pick and tap inside an orange or cyan area, or cycle with the arrows. Inspect the tinted shape before Accept. Touching areas may be one suggestion. For a partial match, paint manually. Accept only fills editable implicit background and records an accept event. Undo removes the last edit. Approval is separate. Use the updated coordinator for these returns. Record assisted labelling and keep independent evaluation references separate.
