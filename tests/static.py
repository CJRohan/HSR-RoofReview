"""Local repository-subpath test host, serving only the app directory."""
from flask import Flask, send_from_directory
from pathlib import Path

site = Path(__file__).resolve().parents[1] / 'templates'
app = Flask(__name__, static_folder=None)

@app.get('/HSR-RoofReview/')
@app.get('/HSR-RoofReview/<name>')
def serve(name='index.html'):
    return send_from_directory(site, name)

if __name__ == '__main__':
    app.run(port=5579)
