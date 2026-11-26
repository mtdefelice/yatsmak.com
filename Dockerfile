FROM nginx:1.30-alpine
COPY --chmod=644 docs/index.html docs/site.css docs/app.js docs/generator.js docs/list /usr/share/nginx/html/
