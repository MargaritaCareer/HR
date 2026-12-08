from pathlib import Path

from flask import Flask, abort, send_from_directory

app = Flask(__name__, static_folder=None)
SITE_ROOT = Path(__file__).resolve().parent
SITE_FILES = {
    "style.css",
    "site-theme-v3.css",
    "experience.css",
    "site-theme-v3.js",
}


@app.get("/")
@app.get("/index.html")
def index():
    return send_from_directory(SITE_ROOT, "index.html")


@app.get("/<filename>")
def site_file(filename):
    if filename not in SITE_FILES:
        abort(404)
    return send_from_directory(SITE_ROOT, filename)


@app.get("/assets/<path:filename>")
def asset(filename):
    return send_from_directory(SITE_ROOT / "assets", filename)


if __name__ == "__main__":
    app.run(port=8080)
