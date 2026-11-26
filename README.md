# YATSMaK: Slogans & Such

A browser-based slogan generator. Enter a word or phrase, submit the form, then click the slogan (or focus it and press Enter or Space) for another. Share the resulting URL: `?word=night+owl` shares the input, **not** a particular random draw. `&ignore=on` keeps the spelling and capitalization exactly as entered, without plurals or articles.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open <http://127.0.0.1:8000/>. Use HTTP rather than opening the HTML file directly: the browser loads ES modules and fetches the template list. There are no packages to install and no build step. To run the generator and corpus checks, use Node.js 22.12+ and `node --test tests/generator.test.mjs`.

## Publish with GitHub Pages

1. Push the site files to `master`.
2. In **Settings → Pages → Build and deployment**, select **Deploy from a branch**, `master`, `/docs`, then save. `docs/.nojekyll` tells Pages to publish the static files as-is. Only the site directory is published; no custom Actions workflow or Docker image is needed.
3. Open the URL reported by Pages. For this repository the default project URL is `https://mtdefelice.github.io/yatsmak.com/`. Try a form submission there; assets and the form use paths relative to the page, so the repository prefix is preserved.

The repository name does not configure `yatsmak.com` or `www.yatsmak.com`. If you control the domain, verify ownership, set the chosen custom domain in Pages **before** changing DNS, then follow [GitHub’s custom-domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Enable **Enforce HTTPS** once the certificate is ready. Keep any existing host until the Pages URL works and the cutover is verified.

**Why not Astro?** [Pages serves static HTML, CSS and JavaScript](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). This is one page, one text corpus, and a random choice made interactively in the browser. [Astro on Pages](https://docs.astro.build/en/guides/deploy/github/) would add a build to produce the same kind of files. Reconsider it if the site grows multiple pages with shared layouts or a content publishing pipeline.

**Optional container:** For nginx hosting, run `docker build --pull -t yatsmak .` then `docker run --rm -p 127.0.0.1:8080:80 yatsmak`. Open <http://127.0.0.1:8080/>. The image serves the same files; neither local development nor Pages uses it.

## Maintain the templates

Edit [`docs/list`](docs/list) as UTF-8 plain text, one distinct template per line. Each line must contain at least one lowercase token: `%s` for the word, `%p` for its plural, or `%v` for the word with an indefinite article. Tokens can repeat. The corpus check rejects any other `%` followed immediately by an ASCII letter, including `%S`. Write `%s: 20% off`, not `%s: 20%off`; the space makes the percentage literal.

Pluralization acts on the last word, and “a” versus “an” uses the first letter, not pronunciation. Use **Keep my wording exactly** when the heuristics don’t fit.

[`docs/generator.js`](docs/generator.js) handles the word forms and random draws; [`docs/app.js`](docs/app.js) loads the corpus and renders substitutions as text. Each template is drawn once per cycle on a page, then a new cycle begins without refetching. Reloading or submitting a new word starts a fresh cycle. Distinct templates can still render the same text for some words.

The corpus includes recognizable commercial and political slogans. There is no license or per-entry attribution in this repository; don’t assume permission to redistribute the collection from its public visibility alone.
