# this two-stage build makes the final image much smaller
# as it contains only the final built app

# build environment
FROM docker-registry.ebrains.eu/neuralactivity/node:22-alpine as build

WORKDIR /prov-vis-app
ENV PATH /prov-vis-app/node_modules/.bin:$PATH
COPY app/package.json ./
COPY app/package-lock.json ./
RUN npm ci --silent
COPY app ./
RUN npm run build


# production environment
FROM docker-registry.ebrains.eu/neuralactivity/nginx:stable-alpine

RUN sed -i 's/^user  nginx;/#user  nginx;/' /etc/nginx/nginx.conf && \
    sed -i 's|^pid .*|pid        /tmp/nginx.pid;|' /etc/nginx/nginx.conf

COPY deployment/nginx-app.conf /etc/nginx/conf.d/default.conf
COPY --from=build /prov-vis-app/dist /usr/share/nginx/html/prov-vis-app

RUN chown -R 1001:0 /var/cache/nginx /var/log/nginx /etc/nginx/conf.d /usr/share/nginx/html && \
    chmod -R g+w /var/cache/nginx /var/log/nginx /etc/nginx/conf.d /usr/share/nginx/html

COPY deployment/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 8080
USER 1001
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
