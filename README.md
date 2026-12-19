# Qingming · 清明

A science-fiction comic that ends as a horizontal handscroll. Inspired by Liu Cixin’s *Death’s End* and Zhang Zeduan’s *Along the River During the Qingming Festival*.

Open `index.html` or run `python3 -m http.server 8000` in the repository root. No dependencies or build step.

The first four WebP files contain the portrait pages. The scene list in `index.html` pairs panel boundaries with accessible descriptions. The original 3:1 foldout remains in `5.webp` for reference.

## The handscroll

Open `#journey` to start at the far station. Scroll or drag toward the Sun. Use Full view to see the entire painting and tap a location to return to detail. The optional story guide uses left for next and right for previous, following the reading direction. Link directly to a stop with `#story-54`.

Ten 1536 × 768 WebP tiles in `scroll/` form a 15,360 × 768 panorama. Tile 0 starts on the right. Each chapter in `stories.js` contains a name and ten triples of horizontal percentage, vertical percentage and text. Coordinates start at the upper left of the finished tile. Edit these directly to revise a story without repainting.

The reader uses the finished tiles directly. To recompose from the separate source illustrations, use Node with Sharp installed and run `node tools/compose.cjs ../qingming-art` from this directory. The input directory holds 0.png through 9.png in reading order. The compositor trims the borders, finds a path through each overlap and blends along it before cutting the tiles. Inspect both adjacent joins and adjust story positions after replacing a painting.

Production follows main. Check the pause before the foldout, dragging, zoom, story links, full view, reduced motion and restart on portrait and landscape screens.
