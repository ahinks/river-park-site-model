# The site model, hosted at home. Build from the repository root:  docker build -t river-park:1 .
FROM node:24-alpine AS build
WORKDIR /app
COPY docker/package.json docker/package-lock.json docker/
RUN npm ci --prefix docker --ignore-scripts --no-audit --no-fund
COPY build.mjs ./
COPY src src
COPY artifact artifact
COPY docker docker
RUN node build.mjs && node docker/localize.mjs /out/site

FROM node:24-alpine
ENV NODE_ENV=production NODE_NO_WARNINGS=1 DATA_DIR=/data SITE_DIR=/app/site PORT=8092
WORKDIR /app
COPY docker/*.mjs docker/
COPY src/addons/home-assistant.js src/addons/
COPY --from=build /out/site site
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8092
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:8092/healthz || exit 1
CMD ["node", "docker/server.mjs"]
