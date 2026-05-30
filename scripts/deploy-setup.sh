#!/usr/bin/env bash

# deploy-setup.sh - Provision Azure resources for Hono URL Shortener (Idempotent, Single Environment)
# Registers providers, sets up RG, Storage Account, File Shares, a single CAE, Redis, and App Placeholders.

set -euo pipefail

# Colors for logging
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Global Configuration
RG_NAME="rg-url-shortener"
LOCATION="southeastasia"
STORAGE_ACCOUNT_NAME="sturlshortener"
CAE_NAME="cae-url-shortener"
DEV_SHARE_NAME="redis-data-dev"
PROD_SHARE_NAME="redis-data-prod"
DEV_STORAGE_DEF="redis-storage-dev"
PROD_STORAGE_DEF="redis-storage-prod"

log_info() {
  echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
  echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
  echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
  echo -e "${RED}[ERROR]${NC} $1"
}

# 1. Prerequisite Checks
log_info "Running prerequisite checks..."
if ! command -v az &> /dev/null; then
  log_error "Azure CLI ('az') is not installed. Please install it and try again."
  exit 1
fi

# Check if logged in
log_info "Verifying Azure CLI authentication..."
if ! az account show &> /dev/null; then
  log_error "You are not logged into Azure CLI. Run 'az login' first."
  exit 1
fi

SUBSCRIPTION_ID=$(az account show --query id -o tsv)
log_success "Authenticated to Subscription: $SUBSCRIPTION_ID"

# 2. Register Resource Providers (Required for Container Apps)
log_info "Verifying resource provider registration..."
for provider in "Microsoft.App" "Microsoft.OperationalInsights"; do
  STATUS=$(az provider show --namespace "$provider" --query registrationState -o tsv)
  if [ "$STATUS" != "Registered" ]; then
    log_info "Registering provider $provider..."
    az provider register --namespace "$provider" --wait
    log_success "$provider registered successfully."
  else
    log_info "Provider $provider is already registered."
  fi
done

# 3. Create Resource Group
log_info "Checking Resource Group '$RG_NAME'..."
if ! az group show --name "$RG_NAME" &> /dev/null; then
  log_info "Creating Resource Group '$RG_NAME' in '$LOCATION'..."
  az group create --name "$RG_NAME" --location "$LOCATION" > /dev/null
  log_success "Resource Group '$RG_NAME' created."
else
  log_info "Resource Group '$RG_NAME' already exists."
fi

# 4. Create Storage Account
log_info "Checking Storage Account '$STORAGE_ACCOUNT_NAME'..."
if ! az storage account show -g "$RG_NAME" -n "$STORAGE_ACCOUNT_NAME" &> /dev/null; then
  log_info "Checking name availability for '$STORAGE_ACCOUNT_NAME'..."
  NAME_AVAILABLE=$(az storage account check-name --name "$STORAGE_ACCOUNT_NAME" --query "nameAvailable" -o tsv)
  if [ "$NAME_AVAILABLE" != "true" ]; then
    log_error "Storage Account name '$STORAGE_ACCOUNT_NAME' is taken globally. Change STORAGE_ACCOUNT_NAME in script."
    exit 1
  fi
  
  log_info "Creating Storage Account '$STORAGE_ACCOUNT_NAME'..."
  az storage account create \
    -g "$RG_NAME" \
    -n "$STORAGE_ACCOUNT_NAME" \
    --location "$LOCATION" \
    --sku Standard_LRS \
    --kind StorageV2 \
    --allow-blob-public-access false > /dev/null
  log_success "Storage Account created."
else
  log_info "Storage Account '$STORAGE_ACCOUNT_NAME' already exists."
fi

# Get Storage Account Key
STORAGE_KEY=$(az storage account keys list -g "$RG_NAME" -n "$STORAGE_ACCOUNT_NAME" --query "[0].value" -o tsv)

# 5. Create File Shares for Redis persistence
log_info "Configuring Redis file shares..."
for share in "$DEV_SHARE_NAME" "$PROD_SHARE_NAME"; do
  if ! az storage share show --account-name "$STORAGE_ACCOUNT_NAME" --account-key "$STORAGE_KEY" --name "$share" &> /dev/null; then
    log_info "Creating File Share '$share'..."
    az storage share create \
      --account-name "$STORAGE_ACCOUNT_NAME" \
      --account-key "$STORAGE_KEY" \
      --name "$share" > /dev/null
    log_success "File Share '$share' created."
  else
    log_info "File Share '$share' already exists."
  fi
done

# 6. Create the single Container Apps Environment
log_info "Checking Container Apps Environment '$CAE_NAME'..."
if ! az containerapp env show -n "$CAE_NAME" -g "$RG_NAME" &> /dev/null; then
  log_info "Creating Container Apps Environment '$CAE_NAME'..."
  az containerapp env create \
    -n "$CAE_NAME" \
    -g "$RG_NAME" \
    --location "$LOCATION" > /dev/null
  log_success "Environment '$CAE_NAME' created."
else
  log_info "Environment '$CAE_NAME' already exists."
fi

# 7. Bind both Storage shares to the single Environment
map_storage_to_env() {
  local storage_def=$1
  local share_name=$2
  
  log_info "Checking Storage mapping '$storage_def' in '$CAE_NAME'..."
  if ! az containerapp env storage show -n "$CAE_NAME" -g "$RG_NAME" --storage-name "$storage_def" &> /dev/null; then
    log_info "Mapping storage share '$share_name' to environment '$CAE_NAME' under definition '$storage_def'..."
    az containerapp env storage set \
      -n "$CAE_NAME" \
      -g "$RG_NAME" \
      --storage-name "$storage_def" \
      --azure-file-account-name "$STORAGE_ACCOUNT_NAME" \
      --azure-file-account-key "$STORAGE_KEY" \
      --azure-file-share-name "$share_name" \
      --access-mode ReadWrite > /dev/null
    log_success "Storage mapped."
  else
    log_info "Storage mapping '$storage_def' already configured."
  fi
}

map_storage_to_env "$DEV_STORAGE_DEF" "$DEV_SHARE_NAME"
map_storage_to_env "$PROD_STORAGE_DEF" "$PROD_SHARE_NAME"

# 8. Deploy Redis Containers (Create basic container, then update with volumes using Bun & JSON update)
setup_redis() {
  local redis_name=$1
  local storage_def=$2
  
  log_info "Checking Redis Container App '$redis_name'..."
  if ! az containerapp show -n "$redis_name" -g "$RG_NAME" &> /dev/null; then
    log_info "Creating basic Redis container '$redis_name'..."
    az containerapp create \
      -n "$redis_name" \
      -g "$RG_NAME" \
      --environment "$CAE_NAME" \
      --image redis:7-alpine \
      --cpu 0.25 --memory 0.5Gi \
      --min-replicas 1 --max-replicas 1 \
      --ingress internal --target-port 6379 > /dev/null

    log_info "Configuring persistent storage volume for '$redis_name'..."
    
    # 1. Export JSON configuration
    az containerapp show -n "$redis_name" -g "$RG_NAME" -o json > "${redis_name}.json"
    
    # 2. Modify JSON in-place using Bun (since CLI doesn't support volumes directly in 'create')
    bun -e "
      const fs = require('fs');
      const file = '${redis_name}.json';
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      
      // Configure Volume
      data.properties.template.volumes = [{
        name: 'redis-volume',
        storageName: '${storage_def}',
        storageType: 'AzureFile'
      }];
      
      // Configure Volume Mount inside the container
      data.properties.template.containers[0].volumeMounts = [{
        volumeName: 'redis-volume',
        mountPath: '/data'
      }];
      
      // Configure Command Arguments for persistence
      data.properties.template.containers[0].args = [
        'redis-server',
        '--appendonly',
        'yes',
        '--save',
        '60',
        '1'
      ];
      
      fs.writeFileSync(file, JSON.stringify(data, null, 2));
    "
    
    # 3. Update the container app using the modified JSON configuration
    az containerapp update -n "$redis_name" -g "$RG_NAME" --yaml "${redis_name}.json" > /dev/null
    
    # 4. Clean up temporary file
    rm -f "${redis_name}.json"
    
    log_success "Redis container '$redis_name' deployed with persistent storage successfully."
  else
    log_info "Redis container '$redis_name' already exists."
  fi
}

setup_redis "ca-redis-dev" "$DEV_STORAGE_DEF"
setup_redis "ca-redis-prod" "$PROD_STORAGE_DEF"

# 9. Deploy App Placeholders (External Ingress, Port 3000)
setup_app_placeholder() {
  local app_name=$1
  local redis_url=$2
  
  log_info "Checking App Container App '$app_name'..."
  if ! az containerapp show -n "$app_name" -g "$RG_NAME" &> /dev/null; then
    log_info "Deploying placeholder Container App '$app_name'..."
    az containerapp create \
      -n "$app_name" \
      -g "$RG_NAME" \
      --environment "$CAE_NAME" \
      --image nginx:alpine \
      --cpu 0.25 --memory 0.5Gi \
      --min-replicas 0 --max-replicas 2 \
      --ingress external --target-port 3000 > /dev/null
    
    log_info "Setting API Key secret placeholder..."
    az containerapp secret set -n "$app_name" -g "$RG_NAME" --secrets api-key="placeholder-env-key-change-me" > /dev/null
    
    log_info "Setting configuration environment variables..."
    az containerapp update \
      -n "$app_name" \
      -g "$RG_NAME" \
      --set-env-vars PORT=3000 REDIS_URL="$redis_url" API_KEY=secretref:api-key > /dev/null
      
    log_success "App container '$app_name' placeholder deployed."
  else
    log_info "App container '$app_name' already exists."
  fi
}

setup_app_placeholder "ca-app-dev" "redis://ca-redis-dev:6379"
setup_app_placeholder "ca-app-prod" "redis://ca-redis-prod:6379"

# 10. Create Service Principal for GitHub Actions scoped to Resource Group
log_info "Generating deployment credentials for GitHub Actions..."
SP_NAME="sp-github-url-shortener"
SP_JSON=$(az ad sp create-for-rbac --name "$SP_NAME" --role contributor --scopes "/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$RG_NAME" --sdk-auth 2>/dev/null || true)

if [ -n "$SP_JSON" ]; then
  log_success "Service Principal created successfully."
  echo ""
  echo -e "${YELLOW}==================== GITHUB ACTIONS SECRET VALUE ====================${NC}"
  echo "$SP_JSON"
  echo -e "${YELLOW}=====================================================================${NC}"
  echo ""
  echo "Copy the JSON block above and add it to your GitHub Repository Secrets as: AZURE_CREDENTIALS"
else
  log_warning "Could not create Service Principal automatically (this often happens due to insufficient active directory permissions)."
  log_warning "If so, please ask your Azure Administrator to create a Service Principal for you scoped to the Resource Group: '$RG_NAME'."
fi

log_success "Infrastructure setup check completed successfully."
