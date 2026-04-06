# AzureChat – Microservices on Azure AKS

> **Real-time chat application** built with React + Spring Boot, deployed on Azure Kubernetes Service (AKS) with full CI/CD, Key Vault secret management, and Prometheus observability.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│  Client Browser                                                      │
│  React SPA (Vite) ── WebSocket (STOMP/SockJS) ──► Spring Boot      │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTPS
                    ┌───────────▼───────────┐
                    │  Azure Load Balancer  │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────────────────────────┐
                    │         Nginx Ingress Controller           │
                    │  /       → chat-frontend (React/nginx)    │
                    │  /api    → chat-service (Spring Boot)     │
                    │  /ws     → chat-service (WebSocket)       │
                    └───────────┬───────────────────────────────┘
                                │
          ┌─────────────────────▼─────────────────────────┐
          │          Azure Kubernetes Service (AKS)        │
          │                                                │
          │   ┌──────────────┐   ┌──────────────────────┐ │
          │   │  frontend    │   │     chat-service      │ │
          │   │  Deployment  │   │     Deployment        │ │
          │   │  (nginx x2)  │   │  (Spring Boot x2)     │ │
          │   │   + HPA      │   │  + HPA (CPU+Mem)      │ │
          │   └──────────────┘   └──────────┬───────────┘ │
          │                                 │              │
          │                      ┌──────────▼───────────┐ │
          │                      │  Key Vault CSI Driver│ │
          │                      │  (Workload Identity) │ │
          │                      └──────────────────────┘ │
          └───────────────────────────────────────────────┘
                    │                   │
        ┌───────────▼──────┐  ┌─────────▼──────────┐
        │  Azure SQL DB    │  │   Azure Key Vault   │
        │  (chat messages) │  │  db-url, password   │
        └──────────────────┘  └────────────────────┘
                    │
        ┌───────────▼──────────────────┐
        │  Azure Monitor / Prometheus  │
        │  Metrics: /actuator/prometheus│
        └──────────────────────────────┘
```

---

## 📁 Project Structure

```
.
├── chat-frontend/              # React + Vite SPA
│   ├── src/
│   │   ├── App.jsx             # Root: WebSocket + REST orchestration
│   │   ├── components/
│   │   │   ├── Header.jsx      # Azure-branded header
│   │   │   ├── UserSetup.jsx   # Username/avatar join modal
│   │   │   ├── ChatWindow.jsx  # Message list + online users sidebar
│   │   │   ├── MessageBubble.jsx
│   │   │   └── MessageInput.jsx
│   │   └── index.css           # Dark glassmorphism design system
│   ├── nginx.conf              # SPA routing + API proxy
│   └── Dockerfile              # node build → nginx:alpine
│
├── chat-service/               # Spring Boot 3.2 REST + WebSocket
│   ├── src/main/java/com/microservice/chat/
│   │   ├── config/             # WebSocket, Security
│   │   ├── controller/         # REST + STOMP controllers
│   │   ├── model/              # JPA entity + DTO
│   │   ├── repository/         # Spring Data JPA
│   │   └── service/            # Business logic + Prometheus metrics
│   ├── src/main/resources/
│   │   ├── application.yml     # Local / H2 profile
│   │   └── application-azure.yml  # Azure SQL + Key Vault
│   └── Dockerfile              # maven build → eclipse-temurin:21-jre
│
├── helm/chat-app/              # Helm chart for AKS deployment
│   ├── Chart.yaml
│   ├── values.yaml             # All configurable parameters
│   └── templates/
│       ├── backend-deployment.yaml   # Key Vault CSI + Workload Identity
│       ├── frontend-deployment.yaml
│       ├── backend-service.yaml
│       ├── frontend-service.yaml
│       ├── ingress.yaml        # Nginx Ingress + TLS
│       ├── hpa.yaml            # Horizontal Pod Autoscaler (CPU + Mem)
│       ├── secret-provider.yaml # SecretProviderClass (Key Vault CSI)
│       ├── configmap.yaml
│       ├── serviceaccount.yaml # Workload Identity SA
│       └── servicemonitor.yaml # Prometheus ServiceMonitor
│
├── infra/
│   └── setup.sh                # Azure CLI: full infra bootstrap
├── docker-compose.yml          # Local development stack
├── azure-pipelines.yml         # CI/CD: build → push ACR → Helm deploy
└── .gitignore
```

---

## 🚀 Quick Start – Local Development

### Prerequisites
- Java 21, Maven 3.9+
- Node.js 20+
- Docker Desktop

### Option A – Docker Compose (recommended)
```bash
# Build and start both services
docker-compose up --build

# Frontend: http://localhost:3000
# Backend:  http://localhost:8080
# H2 Console: http://localhost:8080/h2-console
# Metrics: http://localhost:8080/actuator/prometheus
```

### Option B – Run natively
```bash
# Terminal 1 – Spring Boot backend
cd chat-service
mvn spring-boot:run

# Terminal 2 – React frontend
cd chat-frontend
npm install
npm run dev
# → http://localhost:3000
```

---

## ☁️ Azure Deployment

### Step 1 – Bootstrap Infrastructure
```bash
# Edit variables at the top of the script first!
chmod +x infra/setup.sh
./infra/setup.sh
```
This provisions: Resource Group, ACR, AKS, Azure SQL, Key Vault, Workload Identity, Nginx Ingress.

### Step 2 – Set Azure DevOps Pipeline Variables
Copy the output values from `setup.sh` into Azure DevOps → Pipelines → Library:

| Variable | Description |
|----------|-------------|
| `ACR_NAME` | Container registry name |
| `AKS_RESOURCE_GROUP` | Resource group |
| `AKS_CLUSTER_NAME` | AKS cluster name |
| `KEY_VAULT_NAME` | Key Vault name |
| `KEY_VAULT_TENANT_ID` | Azure AD tenant ID |
| `WORKLOAD_IDENTITY_CLIENT_ID` | Managed identity client ID |
| `INGRESS_HOST` | Your domain e.g. `chat.example.com` |

### Step 3 – Push to main → auto deploy
```bash
git push origin main
# Pipeline: Build → Test → Docker Push → Helm Deploy ✅
```

### Step 4 – Manual Helm deploy (optional)
```bash
az aks get-credentials --resource-group <rg> --name <cluster>

helm upgrade --install chat-app ./helm/chat-app \
  --namespace chat-app --create-namespace \
  --set global.acrName=<ACR_NAME> \
  --set global.imageTag=latest \
  --set keyVault.vaultName=<KV_NAME> \
  --set keyVault.tenantId=<TENANT_ID> \
  --set keyVault.clientId=<MI_CLIENT_ID> \
  --set ingress.host=chat.example.com \
  --set config.azureKeyVaultUri="https://<KV_NAME>.vault.azure.net/"
```

---

## 🔐 Security Architecture

| Layer | Technology |
|-------|-----------|
| Secrets | Azure Key Vault + CSI Driver (never in code or env files) |
| Pod Identity | Azure Workload Identity (OIDC federation) |
| RBAC | Kubernetes RBAC + Azure RBAC roles |
| Network | Nginx Ingress + TLS (cert-manager / Let's Encrypt) |
| Auth (extendable) | Spring Security (permissive in demo; swap for Azure AD) |

---

## 📊 Observability

| Signal | How |
|--------|-----|
| **Metrics** | Spring Actuator → `/actuator/prometheus` → Prometheus scrape |
| **Logs** | stdout → Azure Monitor Container Insights |
| **Health** | `/actuator/health` (liveness + readiness probes) |
| **Custom metric** | `chat.messages.total` (by type: chat/join/leave) |

---

## 🔄 CI/CD Pipeline Stages

```
Push to main
    │
    ▼
┌─────────────────────────────┐
│  Stage 1: Build & Test       │
│  ├── mvn clean verify        │
│  └── npm ci && npm run build │
└──────────────┬──────────────┘
               │ (only on main branch)
               ▼
┌─────────────────────────────┐
│  Stage 2: Docker Push        │
│  ├── Build chat-service img  │
│  ├── Build chat-frontend img │
│  └── Push both → ACR         │
└──────────────┬──────────────┘
               │ (approval gate)
               ▼
┌─────────────────────────────┐
│  Stage 3: Deploy AKS         │
│  ├── helm upgrade --install  │
│  └── kubectl rollout status  │
└─────────────────────────────┘
```

---

## ⚡ Key Practices Implemented

- ✅ **Helm-versioned deployments** – every deploy is an atomic upgrade
- ✅ **Pod autoscaling** – HPA scales on CPU (65%) + memory (75%)
- ✅ **Zero-downtime deploys** – RollingUpdate with `maxUnavailable: 0`
- ✅ **Secrets in Key Vault** – never in code, images, or Kubernetes Secrets yaml
- ✅ **Non-root containers** – dedicated `appuser` in both Dockerfiles
- ✅ **Container-aware JVM** – `-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0`
- ✅ **Prometheus metrics** – `chat.messages.total` counter with type labels
- ✅ **WebSocket at scale** – STOMP over SockJS with sticky session awareness
- ✅ **SPA routing** – nginx `try_files $uri /index.html` fallback

---

## 📄 API Reference

### REST Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/messages` | Last 50 messages (history on load) |
| `GET` | `/api/messages/health` | Service health info |
| `GET` | `/actuator/health` | Spring Boot health (liveness/readiness) |
| `GET` | `/actuator/prometheus` | Prometheus metrics |

### WebSocket (STOMP)

| Destination | Direction | Description |
|-------------|-----------|-------------|
| `/app/chat.send` | Client → Server | Send a chat message |
| `/app/chat.join` | Client → Server | User joins the room |
| `/topic/messages` | Server → Client | Broadcast new messages |

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 18 + Vite | SPA with hot reload |
| Styling | Vanilla CSS (dark glassmorphism) | No framework dependency |
| Real-time | STOMP over SockJS | WebSocket with fallback |
| Backend | Spring Boot 3.2 + Java 21 | REST + WebSocket API |
| Database | H2 (local) / Azure SQL (prod) | Message persistence |
| Secrets | Azure Key Vault + CSI Driver | Zero-secret-in-code |
| Container | Docker multi-stage builds | Minimal runtime images |
| Orchestration | AKS + Helm 3 | Kubernetes deployment |
| CI/CD | Azure Pipelines | Build → Test → Deploy |
| Observability | Micrometer + Prometheus | Metrics |
| Ingress | Nginx Ingress Controller | Traffic routing + TLS |
