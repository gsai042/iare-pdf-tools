# IARE PDF Tools

A modern, responsive, browser-based PDF utility website for IARE students. PDF files are processed locally in the user's browser using [pdf-lib](https://pdf-lib.js.org/); the site does not upload documents to a server.

## Included tools

- **Merge PDF** — combine up to 20 PDF files; reorder files before merging.
- **Split PDF** — extract chosen pages, for example `1-3, 5, 8-10`.
- **Rotate PDF** — rotate all pages by 90°, 180°, or 270°.
- **Images to PDF** — combine JPG/PNG images into a PDF.

## Run locally

Open `index.html` in a modern browser. The PDF engine is loaded from jsDelivr, so an internet connection is required. No build step or package installation is needed.

For a local server (recommended):
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

## Publish on GitHub Pages

1. Create a GitHub repository, for example `iare-pdf-tools`.
2. Upload **all files in this folder** to the repository root (`index.html`, `styles.css`, `app.js`, and `README.md`).
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then save.
6. Wait for GitHub Pages to publish and open the URL shown in the Pages section.

## Notes

- Files never leave the browser in this implementation.
- This is a static website; no backend, login, or database is required.
- Password-protected or malformed PDFs may fail to process.
- Image-to-PDF currently places each image on a page at its natural pixel dimensions.
