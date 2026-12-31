# FileFlow — Python File Management System

A beginner-friendly web UI for a Python file handling project. The backend uses Flask and `pathlib`; the frontend uses HTML, CSS and JavaScript.

## Features
- Create a text file
- Read file content
- Append content
- Overwrite content
- Rename a file
- Delete a file
- List files and show file sizes

## Important safety note
The app only reads, creates, edits, renames and deletes files inside the project's `managed_files` folder. It does not allow arbitrary paths from the browser.

## Run on Windows

1. Open this folder in VS Code.
2. Open the VS Code terminal in this folder.
3. Create and activate a virtual environment (recommended):

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

4. Install Flask:

   ```powershell
   py -m pip install -r requirements.txt
   ```

5. Start the server:

   ```powershell
   py app.py
   ```

6. Open this address in your browser:

   `http://127.0.0.1:5000`

Keep the terminal running while using the website. Press `Ctrl+C` in the terminal to stop the server.

## Project structure

```text
file_manager_app/
├── app.py
├── requirements.txt
├── README.md
├── managed_files/
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── app.js
```

## Note about your original Python code
Your original terminal program uses `input()` and `print()`. A browser cannot directly interact with those terminal prompts. Flask provides HTTP routes that connect the web UI to Python file operations.
