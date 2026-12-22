# Kenzan Ink Koi

A minimal Three.js experiment extracted from [Kenzan](https://kenzannyorai.com/en) — sketch an ink koi on a 2D canvas and watch it swim into a quiet 3D lotus pond.

[Try the live demo](https://xp20220226-ux.github.io/kenzan-ink-koi-demo/)

![Four painted koi swimming among lotus leaves](docs/preview.jpg)

Choose **Draw a Koi**, sketch from tail to head with the head on the right, then choose **Release**. Tap the water to make ripples. The first interaction starts the water sounds. Use the sound control to mute them.

Four koi start in the pond. The twelve most recent fish stay in memory until you reload the page. No drawings leave your browser.

## How it works

- A 512 × 256 transparent canvas captures pointer strokes. Each release creates a new Three.js `CanvasTexture` without the guide lines.
- A traveling sine wave bends a subdivided plane. Its amplitude grows toward the tail while the head follows the swimming path.
- An underwater render pass feeds a ripple shader. Lotus leaves and blossoms render above the refracted image.
- Web Audio layers filtered pink noise with short, rising tones for water drops.

## Run locally

Use Node.js 22.12 or later and a WebGL 2 browser.

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
npm run preview
```

Publish the contents of `dist/` to GitHub Pages. Relative asset URLs work under a repository subpath. There is no application backend.

[Visit the full Kenzan garden](https://kenzannyorai.com/en)

## Credits

[MIT](LICENSE) © wonky. The lotus pad routines in `src/pads.js` include MIT-licensed work by Sourany Phomhome from [Koi Pond Garden](https://github.com/souranyp-stack/koi-pond-garden). Rendering by [Three.js](https://threejs.org/).
