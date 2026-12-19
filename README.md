# Qingming · 清明

A science-fiction comic that ends as a horizontal handscroll. Inspired by Liu Cixin’s *Death’s End* and Zhang Zeduan’s *Along the River During the Qingming Festival*.

Open `index.html` or run `python3 -m http.server 8000` in the repository root. No dependencies or build step.

The first four WebP files contain the portrait pages. The scene list in `index.html` pairs panel boundaries with accessible descriptions. The original 3:1 foldout remains in `5.webp` for reference.

## The handscroll

Open `#journey` to start at the far station. Scroll or drag toward the Sun. Use Full view to see the entire painting and tap a location to return to detail. The optional story guide uses left for next and right for previous, following the reading direction. Link directly to a stop with `#story-54`.

Ten 1536 × 768 WebP tiles in `scroll/` form a 15,360 × 768 panorama. Tile 0 starts on the right. Each chapter in `stories.js` contains a name and ten triples of horizontal percentage, vertical percentage and text. Coordinates start at the upper left of the finished tile. Edit these directly to revise a story without repainting.

On mobile, swipe horizontally to coast across the painting or scroll down to advance. Pinch to zoom around your fingers, then drag in both directions at higher magnification. Reduced motion disables coasting.

The reader uses the finished tiles directly. To recompose from the separate source illustrations, use Node with Sharp installed and run `node tools/compose.cjs ../qingming-art` from this directory. The input directory holds 0.png through 9.png in reading order. The compositor trims the borders, finds a path through each overlap and blends along it before cutting the tiles. Inspect both adjacent joins and adjust story positions after replacing a painting.

Production follows main. Check the pause before the foldout, dragging, zoom, story links, full view, reduced motion and restart on portrait and landscape screens.

## Resolution layers

The 5,120 × 256 overview stays behind the visible tiles. Above 256 device pixels of painting height the reader loads nearby standard tiles. Above 800 it switches to the 30,720 × 1,536 detail layer, twenty 1,536-pixel squares. Each chapter is split into a left half numbered 0 and a right half numbered 1. The geometry and all story coordinates are shared.

To rebuild the optional high-resolution layer, use Node, Sharp, ImageMagick, unzip, onnx-proto 8.0.1 and onnxruntime-node 1.20.1. The offline process uses the [Real-ESRGAN general x4v3 weights](https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth). The script checks the checkpoint checksum and runs the model locally. It downsamples the prediction to 2× and mixes back 28% of the original to preserve texture. Very small details are inferred.

```bash
node tools/compose.cjs ../qingming-art ../masters
convert scroll/{9..0}.webp +append -resize 5120x256 -quality 82 scroll/overview.webp
node tools/detail.cjs ../realesr-general-x4v3.pth ../masters
```
