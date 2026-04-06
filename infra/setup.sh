#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# infra/setup.sh – Azure Infrastructure Bootstrap Script
#
# Provisions all Azure resources needed for the AzureChat microservices demo.
# Run this ONCE before first deployment.
#
# Prerequisites:
#   - Azure CLI installed & logged in: az login
#   - kubectl installed
#   - helm installed
#
# Usage:
#   chmod +x infra/setup.sh
#   ./infra/setup.sh
# ═══════════════════════════════════════════════════════════════════════════

set -euo pipefail

# ─── Configuration – edit these ──────────────────────────────────
SUBSCRIPTION_ID="${SUBSCRIPTION_ID:-$(az account show --query id -o tsv)}"
RESOURCE_GROUP="${RESOURCE_GROUP:-rg-chat-demo}"
LOCATION="${LOCATION:-eastus}"
AKS_CLUSTER="${AKS_CLUSTER:-aks-chat-demo}"
ACR_NAME="${ACR_NAME:-acrchatdemo}"            # globally unique, no hyphens
KEY_VAULT_NAME="${KEY_VAULT_NAME:-kv-chat-demo}"  # globally unique
SQL_SERVER="${SQL_SERVER:-sql-chat-demo}"
SQL_DB="${SQL_DB:-chatdb}"
SQL_ADMIN="${SQL_ADMIN:-chatadmin}"
SQL_PASSWORD="${SQL_PASSWORD:-$(openssl rand -base64 16)}"  # auto-generated
NAMESPACE="chat-app"
SA_NAME="chat-service-sa"
# ─────────────────────────────────────────────────────────────────

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🚀 AzureChat Infrastructure Bootstrap"
echo "  Subscription: $SUBSCRIPTION_ID"
echo "  Resource Group: $RESOURCE_GROUP ($LOCATION)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

az account set --subscription "$SUBSCRIPTION_ID"

# ── 1. Resource Group ──────────────────────────────────────────────────────
echo -e "\n[1/9] Creating resource group..."
az group create \
  --name "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --tags project=chat-demo environment=demo \
  --output none
echo "✅ Resource group: $RESOURCE_GROUP"

# ── 2. Azure Container Registry ────────────────────────────────────────────
echo -e "\n[2/9] Creating Azure Container Registry..."
az acr create \
  --name "$ACR_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --sku Standard \
  --admin-enabled false \
  --output none
ACR_ID=$(az acr show --name "$ACR_NAME" --query id -o tsv)
echo "✅ ACR: $ACR_NAME"

# ── 3. AKS Cluster ────────────────────────────────────────────────────────
echo -e "\n[3/9] Creating AKS cluster (this takes ~5 mins)..."
az aks create \
  --name "$AKS_CLUSTER" \
  --resource-group "$RESOURCE_GROUP" \
  --node-count 2 \
  --node-vm-size Standard_D2s_v3 \
  --enable-addons monitoring,azure-keyvault-secrets-provider \
  --enable-oidc-issuer \
  --enable-workload-identity \
  --attach-acr "$ACR_NAME" \
  --generate-ssh-keys \
  --network-plugin azure \
  --output none
echo "✅ AKS cluster: $AKS_CLUSTER"

# ── 4. Get AKS credentials ────────────────────────────────────────────────
echo -e "\n[4/9] Fetching AKS credentials..."
az aks get-credentials \
  --resource-group "$RESOURCE_GROUP" \
  --name "$AKS_CLUSTER" \
  --overwrite-existing
echo "✅ kubectl context set"

# ── 5. Azure Key Vault ────────────────────────────────────────────────────
echo -e "\n[5/9] Creating Key Vault..."
AKS_OBJECT_ID=$(az aks show --name "$AKS_CLUSTER" \
  --resource-group "$RESOURCE_GROUP" \
  --query "identityProfile.kubeletidentity.objectId" -o tsv)

az keyvault create \
  --name "$KEY_VAULT_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --enable-rbac-authorization true \
  --output none

# Grant AKS managed identity access to secrets
az role assignment create \
  --role "Key Vault Secrets User" \
  --assignee-object-id "$AKS_OBJECT_ID" \
  --assignee-principal-type ServicePrincipal \
  --scope "$(az keyvault show --name $KEY_VAULT_NAME --query id -o tsv)" \
  --output none

echo "✅ Key Vault: $KEY_VAULT_NAME"

# ── 6. Azure SQL Database ─────────────────────────────────────────────────
echo -e "\n[6/9] Creating Azure SQL Database..."
az sql server create \
  --name "$SQL_SERVER" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --admin-user "$SQL_ADMIN" \
  --admin-password "$SQL_PASSWORD" \
  --output none

# Allow Azure services to connect (for AKS pods)
az sql server firewall-rule create \
  --server "$SQL_SERVER" \
  --resource-group "$RESOURCE_GROUP" \
  --name "AllowAzureServices" \
  --start-ip-address 0.0.0.0 \
  --end-ip-address 0.0.0.0 \
  --output none

az sql db create \
  --server "$SQL_SERVER" \
  --resource-group "$RESOURCE_GROUP" \
  --name "$SQL_DB" \
  --service-objective S1 \
  --output none

SQL_CONN="jdbc:sqlserver://${SQL_SERVER}.database.windows.net:1433;database=${SQL_DB};encrypt=true;trustServerCertificate=false;loginTimeout=30;"
echo "✅ Azure SQL: $SQL_SERVER/$SQL_DB"

# ── 7. Store secrets in Key Vault ─────────────────────────────────────────
echo -e "\n[7/9] Storing secrets in Key Vault..."
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "chat-db-url"      --value "$SQL_CONN"    --output none
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "chat-db-username" --value "$SQL_ADMIN"   --output none
az keyvault secret set --vault-name "$KEY_VAULT_NAME" --name "chat-db-password" --value "$SQL_PASSWORD" --output none
echo "✅ Secrets stored in Key Vault (db-url, db-username, db-password)"

# ── 8. Workload Identity for the service account ──────────────────────────
echo -e "\n[8/9] Setting up Workload Identity..."
OIDC_ISSUER=$(az aks show --name "$AKS_CLUSTER" \
  --resource-group "$RESOURCE_GROUP" \
  --query "oidcIssuerProfile.issuerUrl" -o tsv)

# Create managed identity
az identity create \
  --name "mi-chat-app" \
  --resource-group "$RESOURCE_GROUP" \
  --output none

MI_CLIENT_ID=$(az identity show --name "mi-chat-app" \
  --resource-group "$RESOURCE_GROUP" --query "clientId" -o tsv)
MI_OBJECT_ID=$(az identity show --name "mi-chat-app" \
  --resource-group "$RESOURCE_GROUP" --query "principalId" -o tsv)

# Grant identity access to Key Vault
az role assignment create \
  --role "Key Vault Secrets User" \
  --assignee-object-id "$MI_OBJECT_ID" \
  --assignee-principal-type ServicePrincipal \
  --scope "$(az keyvault show --name $KEY_VAULT_NAME --query id -o tsv)" \
  --output none

# Federated credential for the K8s service account
az identity federated-credential create \
  --name "fc-chat-app" \
  --identity-name "mi-chat-app" \
  --resource-group "$RESOURCE_GROUP" \
  --issuer "$OIDC_ISSUER" \
  --subject "system:serviceaccount:${NAMESPACE}:${SA_NAME}" \
  --output none

TENANT_ID=$(az account show --query tenantId -o tsv)
echo "✅ Workload Identity: MI_CLIENT_ID=$MI_CLIENT_ID"

# ── 9. Install Nginx Ingress Controller ───────────────────────────────────
echo -e "\n[9/9] Installing Nginx Ingress Controller via Helm..."
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx --force-update
kubectl create namespace ingress-nginx --dry-run=client -o yaml | kubectl apply -f -
helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx \
  --set controller.replicaCount=2 \
  --set controller.nodeSelector."kubernetes\.io/os"=linux \
  --wait --timeout 3m
echo "✅ Nginx Ingress installed"

# ── Summary ───────────────────────────────────────────────────────────────
INGRESS_IP=$(kubectl get svc ingress-nginx-controller -n ingress-nginx \
  --output jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null || echo "pending...")

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Infrastructure ready!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  ACR Name:              $ACR_NAME"
echo "  AKS Cluster:           $AKS_CLUSTER"
echo "  Key Vault:             $KEY_VAULT_NAME"
echo "  SQL Server:            $SQL_SERVER.database.windows.net"
echo "  Ingress IP:            $INGRESS_IP"
echo "  Workload Identity:     $MI_CLIENT_ID"
echo "  Tenant ID:             $TENANT_ID"
echo ""
echo "  ➡️  Next steps:"
echo "  1. Point your DNS A record → $INGRESS_IP"
echo "  2. Set these Azure DevOps pipeline variables:"
echo "       ACR_NAME=$ACR_NAME"
echo "       AKS_RESOURCE_GROUP=$RESOURCE_GROUP"
echo "       AKS_CLUSTER_NAME=$AKS_CLUSTER"
echo "       KEY_VAULT_NAME=$KEY_VAULT_NAME"
echo "       KEY_VAULT_TENANT_ID=$TENANT_ID"
echo "       WORKLOAD_IDENTITY_CLIENT_ID=$MI_CLIENT_ID"
echo "  3. Push to main branch → pipeline deploys automatically"
echo ""
echo "  💡 SQL Admin password (save securely!): $SQL_PASSWORD"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
