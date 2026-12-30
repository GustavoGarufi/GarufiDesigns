# Garufi Designs

Static portfolio for [www.garufidesigns.com](https://www.garufidesigns.com).

This branch is the current portfolio source. Production is published from the `gh-pages` branch.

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

GitHub Pages publishes the `gh-pages` branch. Keep `CNAME` as `www.garufidesigns.com`.

The workflow in `.github/workflows/build.yml` only builds the site and stores the output as an artifact.

## SEO and GEO checks

After a production build:

```bash
npm run build
npm run seo-check
```

`public/llms.txt` is an experimental overview for assistants. Google Search does not use it as a ranking mechanism.
