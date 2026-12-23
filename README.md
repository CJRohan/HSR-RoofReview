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
