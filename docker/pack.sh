#!/bin/sh
# Packs what the image is built from into river-park-app.tar, for Portainer's Build a new image, Upload.
cd "$(dirname "$0")/.." && node build.mjs --check &&
tar --owner=0 --group=0 --exclude=node_modules --exclude=docker/site --exclude=docker/test -cf "${1:-river-park-app.tar}" Dockerfile .dockerignore build.mjs src artifact docker && ls -lh "${1:-river-park-app.tar}"
