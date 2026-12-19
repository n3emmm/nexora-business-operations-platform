# Optional standalone runtime. Compose reuses the cached Node binary in the n8n image.
FROM docker.n8n.io/n8nio/n8n:2.50.16@sha256:f2531b82433134a65f364167aa6b0e7999475e4b4683a54aedf665aabb75154a
USER node
ENV CONTAINER=1
WORKDIR /home/node
COPY --chown=node:node package.json *.js *.sql ./
COPY --chown=node:node public ./public
ENTRYPOINT ["node","server.js"]
