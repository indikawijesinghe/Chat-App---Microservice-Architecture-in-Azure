# Stage 1: Build with Maven
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Cache dependencies first (better layer caching)
COPY pom.xml .
RUN mvn dependency:go-offline --no-transfer-progress -q

COPY src ./src
RUN mvn package -DskipTests --no-transfer-progress -q

# Stage 2: Minimal JRE runtime
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

# Non-root user for security (AKS best practice)
RUN groupadd --system --gid 1001 appgroup && \
    useradd --system --uid 1001 --gid appgroup appuser

COPY --from=build /app/target/chat-service-*.jar app.jar

# Label for Azure Container Registry metadata
LABEL org.opencontainers.image.title="chat-service" \
      org.opencontainers.image.version="1.0.0" \
      org.opencontainers.image.description="Chat microservice – Azure AKS demo"

USER appuser
EXPOSE 8080

# Tune JVM for containers
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dspring.profiles.active=${SPRING_PROFILES_ACTIVE:-default} -jar app.jar"]
