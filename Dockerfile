FROM node:24-bookworm-slim AS web-build
ARG VITE_LEGAL_COMPANY_NAME
ARG VITE_LEGAL_COMPANY_REGISTRATION
ARG VITE_LEGAL_COMPANY_ADDRESS
ARG VITE_LEGAL_CONTACT_EMAIL
WORKDIR /build/web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci
COPY apps/web/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS api-build
WORKDIR /build/api
COPY apps/api/pom.xml ./
COPY apps/api/src/main/ ./src/main/
COPY --from=web-build /build/web/dist/ ./src/main/resources/static/
RUN mvn -B -ntp -Dmaven.test.skip=true package \
    && cp target/oficio-api-0.0.1-SNAPSHOT.jar /build/oficio.jar

FROM eclipse-temurin:21-jre-noble
ENV OFICIO_SECURE_COOKIES=true
RUN apt-get update \
    && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home oficio
WORKDIR /app
COPY --from=api-build /build/oficio.jar ./oficio.jar
USER oficio
EXPOSE 10000
ENTRYPOINT ["java", "-Djava.awt.headless=true", "-jar", "/app/oficio.jar"]
