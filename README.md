# Notes & Todo App

A complete full stack web application for creating notes, managing todos, attaching images to notes, and copying note content or images to the clipboard.

## Features

- Notes: create, edit, delete notes
- Image attachments: upload an image to a note and copy it to the clipboard
- Todo list: create, complete, and delete tasks
- Backend persistence using a JSON store with file uploads saved to `uploads/`
- Single-page UI served by Express

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the server:

   ```bash
   npm start
   ```

3. Open your browser at http://localhost:3000

## Development

At any time, run with auto-reload using:

```bash
npm run dev
```

## Notes

- Uploaded images are stored in the `uploads/` directory.
- Data is stored in `data/store.json`.
- This app is designed to be lightweight and easy to extend.
