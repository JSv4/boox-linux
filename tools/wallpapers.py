#!/usr/bin/python3
"""Redraws the wallpapers. Needs gcc and python3-pil."""
import io, os, subprocess, tempfile
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE = ["3200", "1800"]  # the monitor's own resolution
SCENES = {  # kind, center x, center y, span, julia re, julia im, rotation, merge, contours
    "spiral": "0 -0.74555 0.11265 0.0062 0 0 180 2.2 1",
    "dragon": "1 0 0 3.75 -0.8 0.156 0 2.2 1.5",
    "shells": "1 0 0 3.7 0.285 0.01 90 2.2 1.5",
}

with tempfile.TemporaryDirectory() as tmp:
    tool = f"{tmp}/fractal"
    subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-fopenmp", "-o", tool, f"{HERE}/fractal.c", "-lm"], check=True)
    for name, scene in SCENES.items():
        image = Image.open(io.BytesIO(subprocess.run([tool, *SIZE, *scene.split()], check=True, capture_output=True).stdout))
        # Drop specks too small for the panel to show cleanly.
        image = image.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MedianFilter(3))
        image.convert("1", dither=0).save(f"{HERE}/../boox-eink/wallpapers/{name}.png", optimize=True)
        print(name)
