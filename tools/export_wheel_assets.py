"""Exports pictures and the brake arm analysis of the F1 Steering Wheel project to this site.

    python tools/export_wheel_assets.py ["C:/Projects/F1 Steering Wheel"]

Only reads the project. Writes public/images/f1-wheel/*.jpg, public/video/f1-wheel/*.mp4 and
public/data/f1-wheel/brake-arm.json (outer surface of the Femap mesh with the four solved cases).
"""
import json
import os
import shutil
import sys

import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else "C:/Projects/F1 Steering Wheel"
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
ASM, MEAS = SRC + "/Hardware/Assembly/", SRC + "/Hardware/Measurements/"
FEA = SRC + "/Hardware/Analysis/PED-BRK-ARM/"

# name: (source, crop box as fractions or None, max width)
PICTURES = {
    "driver": (ASM + "step11_finished.png", (0, 0, 0.5, 0.92), 1100),
    "finished": (ASM + "step11_finished.png", None, 1400),
    "front-electronics": (ASM + "step09_front_electronics.png", None, 1000),
    "paddles-clutch": (ASM + "step05_paddles_clutch.png", None, 1400),
    "inside": (SRC + "/Specs/wheel-stm32-v1/pictures/inside.png", None, 1200),
    "wiring": (SRC + "/Specs/wheel-stm32-v1/pictures/open.png", None, 1800),
    "wheelbase-inside": (ASM + "wb_colours_inside.png", None, 804),
    "wheelbase-outside": (ASM + "wb_colours_outside.png", None, 804),
    "quick-release": (MEAS + "B_QR_side.jpg", None, 700),
    "encoder": (MEAS + "E_encoder_side.jpg", None, 900),
    "brake-fea": (FEA + "results.png", None, 1400),
}


def pictures():
    out = os.path.join(PUB, "images", "f1-wheel")
    os.makedirs(out, exist_ok=True)
    for name, (path, box, width) in PICTURES.items():
        im = Image.open(path).convert("RGBA")
        im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im).convert("RGB")
        if box:
            w, h = im.size
            im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(os.path.join(out, name + ".jpg"), quality=84, optimize=True)
        print(name, im.size)


def tets(path):
    """Corner nodes of every CTETRA card (8-column fields, first line holds the four corners)."""
    with open(path) as f:
        for line in f:
            if line.startswith("CTETRA"):
                yield [int(line[24 + 8 * i:32 + 8 * i]) for i in range(4)]


def brake_arm():
    J = json.load(open(FEA + "arm_fea.json"))
    cases = [np.genfromtxt(FEA + "out/nodes_%d.csv" % k, delimiter=",", skip_header=1) for k in (1, 2, 3, 4)]
    row = {int(n): i for i, n in enumerate(cases[0][:, 0])}
    xyz = cases[0][:, 1:4]
    count = {}
    for t in tets(FEA + "out/PED-BRK-ARM-002.dat"):
        for a, b, c, d in ((0, 1, 2, 3), (0, 1, 3, 2), (0, 2, 3, 1), (1, 2, 3, 0)):
            tri = [t[a], t[b], t[c]]
            count.setdefault(tuple(sorted(tri)), []).append((tri, t[d]))
    faces = []
    for hits in count.values():
        if len(hits) != 1:
            continue                       # shared by two elements: inside the part
        (a, b, c), d = hits[0]
        A, B, C, D = (xyz[row[n]] for n in (a, b, c, d))
        faces.append((a, b, c) if np.dot(np.cross(B - A, C - A), D - A) < 0 else (a, c, b))  # normal points out
    used = sorted({n for f in faces for n in f})
    new = {n: i for i, n in enumerate(used)}
    idx = [row[n] for n in used]
    # The rule of foot_force.py: stress right at the bearing pocket edge is a model artefact.
    x, y, z = cases[0][:, 1], cases[0][:, 2], cases[0][:, 3]
    r = np.hypot(z - J["P"][0], y - J["P"][1])
    pocket = (abs(r - J["pocket_d"] / 2) < 1.5) & (abs(x) > 7.5)
    ids = cases[0][:, 0]
    stop = (abs(y - J["stop_y"]) < .01) & (ids < 900000)

    def table(A, B):
        rows = []
        for F in list(range(256, 600, 8)) + [600]:
            a = max(0.0, (F - J["F_foot"]) / (600.0 - J["F_foot"]))
            D = (1 - a) * A + a * B
            ok = np.isfinite(D[:, 8]) & ~pocket
            brg = max(np.hypot(*D[ids == i][0][12:14]) for i in (900001, 900002))
            foot = np.linalg.norm(D[ids == 900004][0][5:8])
            rows.append([F, round(float(D[ok, 8].max()), 1), round(float(D[stop, 12].sum())), round(float(brg)), round(float(foot), 1)])
        return rows

    out = {
        "source": "Femap / Simcenter Nastran, tet10, 29908 nodes; outer surface, corner nodes only",
        "F0": round(J["F_foot"], 1), "F1": 600, "pivot": J["P"],
        "xyz": [round(float(v), 1) for i in idx for v in xyz[i]],
        "tri": [new[n] for f in faces for n in f],
        "pocket": [k for k, i in enumerate(idx) if pocket[i]],
        "vm": [[round(float(c[i, 8]), 1) for i in idx] for c in cases],
        "u": [[round(float(v), 2) for i in idx for v in c[i, 5:8]] for c in cases],
        "table": {"centred": table(cases[0], cases[1]), "offset": table(cases[2], cases[3])},
    }
    os.makedirs(os.path.join(PUB, "data", "f1-wheel"), exist_ok=True)
    p = os.path.join(PUB, "data", "f1-wheel", "brake-arm.json")
    json.dump(out, open(p, "w"), separators=(",", ":"))
    print("brake arm: %d nodes, %d faces, %d KB" % (len(used), len(faces), os.path.getsize(p) // 1024))
    for F in (256, 296, 440, 600):
        print(next(t for t in out["table"]["centred"] if t[0] == F), next(t for t in out["table"]["offset"] if t[0] == F))


pictures()
os.makedirs(os.path.join(PUB, "video", "f1-wheel"), exist_ok=True)
shutil.copyfile(ASM + "mechanism_shifter_clutch.mp4", os.path.join(PUB, "video", "f1-wheel", "shifter-clutch.mp4"))
brake_arm()
