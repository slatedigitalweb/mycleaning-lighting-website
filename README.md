# My Cleaning & Lighting website

Permanent LED, landscape and commercial lighting in Downriver and Metro Detroit.

## Two ways this site runs

- **GitHub Pages (`pages/`)**: a static build of the same pages. The quote designer emails each design to the owner's inbox as photo attachments through FormSubmit. `.github/workflows/pages.yml` builds and publishes it on every push to `main`.
- **Higgsfield (`app/`)**: the full app, with quote storage, the `/admin` dashboard and shareable quote links. Live at https://mycleaning-lighting.higgsfield.app.

The page code lives once, in `app/src`. The `pages/` build reuses it.

## Turning on GitHub Pages

1. Settings > Pages > Build and deployment > Source: **GitHub Actions**.
2. Re-run the "Deploy site to GitHub Pages" workflow, or push to `main`.
3. The site is served at the root of the custom domain, mycleaningandlighting.com (set under Settings > Pages). To serve it from the github.io address instead, set a repository variable `SITE_BASE` to `/mycleaning-lighting-website/`.

## Local build

```
cd pages
npm install
npm run build        # SITE_BASE=/mycleaning-lighting-website/ for the github.io address
```
