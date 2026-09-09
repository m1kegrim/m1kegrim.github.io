# Michael Grimalovsky — Portfolio

Source for [m1kegrim.github.io](https://m1kegrim.github.io/).

## Update the website

1. Edit `app/page.tsx` for text and project details.
2. Edit `app/globals.css` for styling.
3. Add or replace images in `public/`.
4. Commit and push the changes to `main`.

GitHub Actions automatically rebuilds and publishes the site after each push. You can also run the workflow manually from the repository's **Actions** tab.

## Preview changes locally

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Check the production build

```bash
npm run build
```

The static website is generated in `dist/client/`.
