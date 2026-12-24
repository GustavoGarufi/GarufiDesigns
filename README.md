# Garufi Designs

Static portfolio for [www.garufidesigns.com](https://www.garufidesigns.com).

This branch is a design prototype. Production remains on `gh-pages` until a rebuild is approved.

## Local preview

```bash
npm install
npm run dev
```

Then open the local URL printed by Astro.

## Production build

```bash
npm run build
npm run preview
```

The build writes static files to `dist/`, including `CNAME` for the custom domain.

## Deployment

GitHub Pages currently publishes the `gh-pages` branch. Do not change that source, and do not publish this prototype to `gh-pages`, until the rebuild is approved.

The workflow in `.github/workflows/build.yml` only builds the site and stores the output as an artifact.
