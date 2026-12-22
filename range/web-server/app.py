# Toy target for module 13. Bugs on purpose. Bound to 127.0.0.1 only.
from flask import Flask, request, Response
import requests, pickle, base64
from jinja2 import Template
from lxml import etree
app = Flask(__name__)

# --- SSRF: fetch any URL the user gives ---
@app.route("/preview")
def preview():
    url = request.args.get("url", "")
    try:
        r = requests.get(url, timeout=3)
        return r.text[:400]
    except Exception as e:
        return f"error: {e}", 502

# --- SSTI: user string is rendered as a template ---
@app.route("/hello")
def hello():
    name = request.args.get("name", "friend")
    return Template("<h1>Hello " + name + "</h1>").render()

# --- Insecure deserialization: pickle from a cookie ---
@app.route("/load")
def load():
    blob = request.args.get("s", "")
    obj = pickle.loads(base64.b64decode(blob))
    return f"loaded: {obj}"

# --- XXE: parse user XML with external entities on ---
@app.route("/xml", methods=["POST"])
def xml():
    parser = etree.XMLParser(resolve_entities=True, no_network=False)
    doc = etree.fromstring(request.data, parser)
    return "parsed: " + (doc.text or "")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8013)  # 0.0.0.0 inside the container; the host port is bound to 127.0.0.1 in docker-compose.yml
