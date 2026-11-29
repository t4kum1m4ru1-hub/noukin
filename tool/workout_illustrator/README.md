# Noukin Workout Illustrator

Programmatic 3D voxel and low-poly studio renderer that generates unified `1536x1024` (3:2) RGB PNG workout illustrations on a pure `#FFFFFF` background with soft ground contact shadows.

## Prerequisites

- **Node.js** (v20+)
- **Google Chrome** (installed on Windows)
- **Python 3** with `Pillow`
- **Three.js `0.187.0`** installed in an external dependency directory (outside the repository):

```powershell
npm install --prefix "$env:LOCALAPPDATA\Temp\noukin_render_deps" three@0.187.0
```

You can override the dependency directory with the `NOUKIN_RENDER_DEPS` environment variable.

## Rendering

Render the pilot set:

```powershell
node tool/workout_illustrator/render_batch.mjs --only mac01,mac11,mac16,mac24,mac27
```

Render all registered exercises:

```powershell
node tool/workout_illustrator/render_batch.mjs --all
```

Each scene renders at `3072x2048` (2x supersampled) via headless Chrome WebGL2 and is downsampled with `finalize_png.py` (`Pillow` `LANCZOS`) to a `1536x1024` 24-bit RGB PNG under `assets/images/workout/`.

## Verification

`finalize_png.py` automatically checks:
- Exact dimensions (`1536x1024`) and `RGB` mode (no alpha channel)
- All four corners equal `(255, 255, 255)`
- Foreground bounding box coverage and margin percentages
