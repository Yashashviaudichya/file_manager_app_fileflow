from pathlib import Path
from flask import Flask, jsonify, render_template, request
from werkzeug.utils import secure_filename

app = Flask(__name__)

# All file operations are restricted to this folder.
FILES_DIR = (Path(__file__).parent / "managed_files").resolve()
FILES_DIR.mkdir(exist_ok=True)


def get_safe_path(filename: str) -> Path:
    """Return a safe path inside managed_files; reject invalid names."""
    cleaned = secure_filename(filename or "")
    if not cleaned or cleaned != filename:
        raise ValueError("Use a simple filename, such as notes.txt.")
    path = (FILES_DIR / cleaned).resolve()
    if path.parent != FILES_DIR:
        raise ValueError("Invalid filename.")
    return path


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/files")
def list_files():
    items = []
    for path in sorted(FILES_DIR.iterdir(), key=lambda p: p.name.lower()):
        if path.is_file():
            stat = path.stat()
            items.append({
                "name": path.name,
                "size": stat.st_size,
                "modified": stat.st_mtime
            })
    return jsonify(items)


@app.post("/api/files")
def create_file():
    data = request.get_json(silent=True) or {}
    try:
        path = get_safe_path(data.get("name", ""))
        if path.exists():
            return jsonify(error="A file with that name already exists."), 409
        path.write_text(data.get("content", ""), encoding="utf-8")
        return jsonify(message="File created successfully.", name=path.name), 201
    except (ValueError, OSError) as exc:
        return jsonify(error=str(exc)), 400


@app.get("/api/files/<filename>")
def read_file(filename):
    try:
        path = get_safe_path(filename)
        if not path.is_file():
            return jsonify(error="File not found."), 404
        return jsonify(name=path.name, content=path.read_text(encoding="utf-8"))
    except (ValueError, OSError, UnicodeError) as exc:
        return jsonify(error=str(exc)), 400


@app.put("/api/files/<filename>")
def update_file(filename):
    data = request.get_json(silent=True) or {}
    try:
        path = get_safe_path(filename)
        if not path.is_file():
            return jsonify(error="File not found."), 404
        mode = data.get("mode")
        content = data.get("content", "")
        if mode == "append":
            with path.open("a", encoding="utf-8") as file:
                file.write(content)
        elif mode == "overwrite":
            path.write_text(content, encoding="utf-8")
        else:
            return jsonify(error="Choose append or overwrite."), 400
        return jsonify(message=f"File {mode} successful.")
    except (ValueError, OSError) as exc:
        return jsonify(error=str(exc)), 400


@app.patch("/api/files/<filename>")
def rename_file(filename):
    data = request.get_json(silent=True) or {}
    try:
        old_path = get_safe_path(filename)
        new_path = get_safe_path(data.get("new_name", ""))
        if not old_path.is_file():
            return jsonify(error="File not found."), 404
        if new_path.exists():
            return jsonify(error="The new filename is already in use."), 409
        old_path.rename(new_path)
        return jsonify(message="File renamed successfully.", name=new_path.name)
    except (ValueError, OSError) as exc:
        return jsonify(error=str(exc)), 400


@app.delete("/api/files/<filename>")
def delete_file(filename):
    try:
        path = get_safe_path(filename)
        if not path.is_file():
            return jsonify(error="File not found."), 404
        path.unlink()
        return jsonify(message="File deleted successfully.")
    except (ValueError, OSError) as exc:
        return jsonify(error=str(exc)), 400


if __name__ == "__main__":
    app.run(debug=True)
