import os
import textwrap
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE = os.path.dirname(os.path.abspath(__file__))

valid_cmd = (
    'curl -X POST http://127.0.0.1:5000/api/predict ^\n'
    '  -H "Content-Type: application/json" ^\n'
    '  -d @valid_request.json'
)
valid_resp = open(os.path.join(BASE, "valid_response.json")).read()

invalid_cmd = (
    'curl -X POST http://127.0.0.1:5000/api/predict ^\n'
    '  -H "Content-Type: application/json" ^\n'
    '  -d @invalid_request.json'
)
invalid_resp = open(os.path.join(BASE, "invalid_response.json")).read()

def render(title, cmd, resp, outname):
    lines = []
    lines.append("$ " + cmd.replace("\n", "\n  "))
    lines.append("")
    lines.append(resp.strip())
    text = "\n".join(lines)
    wrapped = []
    for line in text.split("\n"):
        wrapped.extend(textwrap.wrap(line, width=100) or [""])
    fig, ax = plt.subplots(figsize=(10, 0.35 * len(wrapped) + 1.5))
    ax.axis("off")
    ax.text(0.02, 0.98, title, transform=ax.transAxes, fontsize=13, fontweight="bold", va="top")
    ax.text(0.02, 0.90, "\n".join(wrapped), transform=ax.transAxes, fontsize=9,
            family="monospace", va="top")
    fig.tight_layout()
    path = os.path.join(BASE, outname)
    fig.savefig(path, dpi=150)
    plt.close(fig)
    print("Saved", path)

render("API test - valid request to /api/predict (HTTP 200)", valid_cmd, valid_resp, "api_valid_call.png")
render("API test - invalid/missing input to /api/predict (HTTP 400)", invalid_cmd, invalid_resp, "api_invalid_call.png")
