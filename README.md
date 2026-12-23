# HSR Roof Review
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/CJRohan/HSR-RoofReview)

Public code for reviewing private coursework assignments. Flask serves the interface only. Images and edits stay in the reviewer browser. This is a separate project inspired by the VoiceDeck launch workflow. No shared database or live sync.

## Codespaces
Create a codespace on this repository. Wait for installation. In Ports open port 5555 in a new Chrome or Edge tab, keeping the port private. If it did not launch, run `python app.py` in the terminal. Only open assignments using the web page. Do not upload them to the codespace, source tree or GitHub. Use the matching Grouped assignment from the coordinator. A new browser or Codespace address may have an empty cache.

## Local
Install Python 3.12. From the repository root run `python -m pip install -r requirements.txt` and `python app.py`. Open http://127.0.0.1:5555. No server-side assignment storage. No public deployment intended.

## Review
Select your unopened Grouped_A.zip, Grouped_B.zip or Grouped_C.zip. For returning work choose Import ZIP after loading your assignment. Start with one area. Use 1–6 to inspect sections left-to-right in two rows, 0 to fit, H for imagery, B for roofs, E for background, U for uncertainty. Missing green outlines are common. Check all unstriped pixels. Flag problems. Review & next approves the entire area. Save ZIP after each area and keep earlier copies. Return only the latest HSR_Grouped review ZIP. The ZIP records edits, times, status, notes and masks by batch. No names required. Do not edit concurrently. For offline access extract the original assignment and open Review.html.

Google Earth · Image © 2026 Airbus. Boundary and provisional building data © OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright. Imagery is not included in this repository. Use only authorised materials.

## Subtractive review (v4)

Choose Polygon and press B to fill touching roofs. Press Enter to finish a shape. Use E to subtract courtyards, streets, trees and gaps in red. Green fills protect red by default. Undo or temporarily uncheck protection to correct a subtraction. U marks uncertainty in purple. Hold H to inspect the photo and press Y to toggle optional yellow suggestions. Review the entire area before confirming it. Unpainted editable pixels then count as background.

The Flask interface accepts original Grouped assignments and enhanced ZIPs containing uncompressed Hints/Gxx_yy.png overlays. Use the browser assignment picker, since older standalone HTML files inside the ZIP retain their original controls. Hints never become labels automatically.

Import a saved v3 review to continue it. Keep the original backup. New v4 saves require a v4 reader and cannot be merged in the old v3 coordinator. ConfirmedBackground masks record explicit red pixels separately from other background. Red uses state 3 in Review.json. Use only pixels marked white in Validity. Yellow suggestions may use Google Open Buildings and Microsoft Global ML Building Footprints. Keep data outside this repository.
