# RC Setups - Google Chrome Local App

This is a Chrome-friendly Progressive Web App (PWA) for storing RC car setups locally.

## How to run locally in Google Chrome

1. Unzip this folder.
2. Open `index.html` in Google Chrome.
3. Use the app normally.

For full install/offline support, run a small local server:

### Windows
If Python is installed:

```bash
cd rc-setups-chrome
python -m http.server 8080
```

Then open Chrome at:

```text
http://localhost:8080
```

Chrome should allow you to install it as an app from the address bar.

## Data storage

This app uses IndexedDB, which is a structured local browser database. It stores:

- Vehicles
- Tracks
- Setup records
- Setup versions
- Remembered custom dropdown entries

The data stays on the device/browser unless you clear Chrome site data.

## Backup

Use the Backup button to export your saved setups and remembered dropdowns as JSON.

## Notes

This is not yet cloud synced. It is designed as a local Chrome app first.
