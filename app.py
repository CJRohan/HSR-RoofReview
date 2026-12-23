"""Serve the reviewer. Assignment files stay in the user's browser."""
import os
from flask import Flask, send_from_directory
app = Flask(__name__, static_folder="templates", static_url_path="")

@app.get("/")
def home():
    return send_from_directory(app.root_path + "/templates", "index.html")

@app.after_request
def headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response

if __name__ == "__main__":
    app.run(host="0.0.0.0" if os.getenv("CODESPACES") else "127.0.0.1", port=5555, debug=False)
