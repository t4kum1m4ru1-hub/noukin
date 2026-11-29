#!/usr/bin/env python3
"""Downsample a 2x supersampled PNG to 1536x1024 24-bit RGB and verify framing."""

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops


TARGET_W = 1536
TARGET_H = 1024


def finalize_png(input_path: Path, output_path: Path, threshold: int = 245) -> dict:
    with Image.open(input_path) as img:
        if img.mode == "RGBA":
            bg = Image.new("RGB", img.size, (255, 255, 255))
            bg.paste(img, mask=img.split()[3])
            rgb = bg
        else:
            rgb = img.convert("RGB")

        if rgb.size != (TARGET_W, TARGET_H):
            rgb = rgb.resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)

        output_path.parent.mkdir(parents=True, exist_ok=True)
        rgb.save(output_path, format="PNG", optimize=True)

        corners = {
            "top_left": list(rgb.getpixel((0, 0))),
            "top_right": list(rgb.getpixel((TARGET_W - 1, 0))),
            "bottom_left": list(rgb.getpixel((0, TARGET_H - 1))),
            "bottom_right": list(rgb.getpixel((TARGET_W - 1, TARGET_H - 1))),
        }
        corners_white = all(tuple(c) == (255, 255, 255) for c in corners.values())

        # Foreground mask: any channel < threshold
        r, g, b = rgb.split()
        mr = r.point(lambda v: 255 if v < threshold else 0)
        mg = g.point(lambda v: 255 if v < threshold else 0)
        mb = b.point(lambda v: 255 if v < threshold else 0)
        fg_mask = ImageChops.lighter(ImageChops.lighter(mr, mg), mb)
        box = fg_mask.getbbox()

    if box is None:
        bbox = None
    else:
        x0, y0, x1_ex, y1_ex = box
        x1 = x1_ex - 1
        y1 = y1_ex - 1
        bbox = {
            "x0": x0,
            "y0": y0,
            "x1": x1,
            "y1": y1,
            "width_pct": round((x1 - x0 + 1) * 100.0 / TARGET_W, 2),
            "height_pct": round((y1 - y0 + 1) * 100.0 / TARGET_H, 2),
            "margin_left_pct": round(x0 * 100.0 / TARGET_W, 2),
            "margin_right_pct": round((TARGET_W - 1 - x1) * 100.0 / TARGET_W, 2),
            "margin_top_pct": round(y0 * 100.0 / TARGET_H, 2),
            "margin_bottom_pct": round((TARGET_H - 1 - y1) * 100.0 / TARGET_H, 2),
        }

    return {
        "output": str(output_path),
        "size": [TARGET_W, TARGET_H],
        "mode": "RGB",
        "corners": corners,
        "corners_white": corners_white,
        "bbox": bbox,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Finalize rendered workout PNG.")
    parser.add_argument("input", type=Path, help="Input raw PNG path")
    parser.add_argument("output", type=Path, help="Output finalized PNG path")
    parser.add_argument("--threshold", type=int, default=245, help="Foreground RGB threshold")
    args = parser.parse_args()

    result = finalize_png(args.input, args.output, threshold=args.threshold)
    print(json.dumps(result))
    if not result["corners_white"]:
        sys.stderr.write(f"ERROR: Non-white corners in {args.output}: {result['corners']}\n")
        return 1
    if result["bbox"] is None:
        sys.stderr.write(f"ERROR: Empty foreground in {args.output}\n")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
