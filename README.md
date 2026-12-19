# duet-todo-app

A small, dependency-free Todo app built with plain HTML, CSS and JavaScript. Tasks are saved in your browser's `localStorage`, so they stay put when you reload or come back later.

## Features

- Add, edit (double-click or the Edit button), complete and delete tasks
- Mark all complete / not complete in one click
- Filter by All, Active or Completed (your choice is remembered)
- Count of items left and a Clear completed button
- Saved automatically to `localStorage`, and kept in sync across open tabs
- Light and dark themes that follow your system setting

## How to open it

No build step or install is needed.

1. Clone or download this repository.
2. Open `index.html` in any modern browser.

Or serve the folder locally, for example:

```
python3 -m http.server 8000
```

then visit http://localhost:8000.

## Files

- `index.html`: page structure
- `style.css`: styles
- `app.js`: app logic and `localStorage` persistence
