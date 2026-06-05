RC Setups local Chrome app

Open index.html in Google Chrome.
The TLR setup sheet PDF and header image are embedded directly into the HTML file.
Data saves locally in each browser/device using localStorage.
For PDF auto-fill, the app loads pdf-lib from a CDN, so Chrome needs internet access unless hosted with that library bundled.

Tabs:
- Setup: main RC setup entry.
- TLR Sheet: preview the editable TLR sheet and export a filled PDF.
- Saved: saved local setup versions.
