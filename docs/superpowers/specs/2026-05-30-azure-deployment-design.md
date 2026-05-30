# Azure Deployment Design Specification

**Date**: 2026-05-30  
**Status**: APPROVED (Awaiting final user file review)  
**Topic**: Azure Container Apps (ACA) Deployment with Multi-Environment CI/CD via GitHub Actions and GHCR

---

## 1. Executive Summary

This document specifies the deployment architecture, CI/CD workflow, and configuration management for the Bun-based URL shortener application. 

The deployment leverages **Azure Container Apps (ACA)** to run containerized application and Redis database components. The architecture provides a low-cost, serverless, and robust multi-environment environment mapping git branch flows directly to separate cloud environments (**Development** and **Production**).

---

## 2. Architecture & Azure Resource Design

We provision two parallel environments inside a single Azure Resource Group located in the **Singapore (`southeastasia`)** region.

```mermaid
graph TD
    User([User / Client]) -->|HTTPS: Port 443| App[ca-app-env: Bun / Hono]
    subgraph Azure Container Apps Environment
        App -->|Internal Network: Port 6379| Redis[ca-redis-env: Redis]
    end
    subgraph Azure Storage
        Redis -->|Volume Mount| Files[Azure Files Share: redis-data-env]
    end
```

### 2.1 Azure Resource Group
*   **Name**: `rg-url-shortener`
*   **Location**: `southeastasia`

### 2.2 Shared Storage Account
*   **Name**: `sturlshortener` (Standard LRS, Hot tier)
*   **File Shares**:
    *   `redis-data-dev` (Mounted to Development Redis container)
    *   `redis-data-prod` (Mounted to Production Redis container)

### 2.3 Environment Topology

Each environment contains a dedicated Container Apps Environment acting as a secure network and administrative boundary.

#### Development Environment (`dev`)
*   **Container Apps Environment**: `cae-url-shortener-dev`
*   **Web App (`ca-app-dev`)**:
    *   **CPU/Memory**: 0.25 Cores, 0.5 GiB
    *   **Scaling**: Min replicas: `0` (scales to zero when idle to save cost), Max replicas: `2`
    *   **Image**: `ghcr.io/<owner>/url-shortener:dev`
    *   **Ingress**: External, Port `3000` (mapped to SSL port `443` automatically)
    *   **Environment Variables**:
        *   `PORT`: `3000`
        *   `REDIS_URL`: `redis://ca-redis-dev:6379`
        *   `API_KEY`: Secret reference to `api-key`
*   **Redis Database (`ca-redis-dev`)**:
    *   **CPU/Memory**: 0.25 Cores, 0.5 GiB
    *   **Scaling**: Static `1` replica (avoids split-brain volume issues)
    *   **Image**: `redis:7-alpine`
    *   **Ingress**: Internal-only, Port `6379`
    *   **Volume Mount**: Mounts Azure File Share `redis-data-dev` at `/data`
    *   **Startup Command**: `redis-server --appendonly yes --save 60 1`

#### Production Environment (`prod`)
*   **Container Apps Environment**: `cae-url-shortener-prod`
*   **Web App (`ca-app-prod`)**:
    *   **CPU/Memory**: 0.25 Cores, 0.5 GiB
    *   **Scaling**: Min replicas: `1` (prevents cold starts), Max replicas: `5`
    *   **Image**: `ghcr.io/<owner>/url-shortener:latest`
    *   **Ingress**: External, Port `3000` (mapped to SSL port `443` automatically)
    *   **Environment Variables**:
        *   `PORT`: `3000`
        *   `REDIS_URL`: `redis://ca-redis-prod:6379`
        *   `API_KEY`: Secret reference to `api-key`
*   **Redis Database (`ca-redis-prod`)**:
    *   **CPU/Memory**: 0.25 Cores, 0.5 GiB
    *   **Scaling**: Static `1` replica
    *   **Image**: `redis:7-alpine`
    *   **Ingress**: Internal-only, Port `6379`
    *   **Volume Mount**: Mounts Azure File Share `redis-data-prod` at `/data`
    *   **Startup Command**: `redis-server --appendonly yes --save 60 1`

---

## 3. CI/CD Pipeline Design (GitHub Actions)

A single GitHub Actions workflow (`.github/workflows/deploy.yml`) handles the build, publication to **GHCR**, and deployment to **Azure**.

```mermaid
graph TD
    PushDev[Push to dev branch] --> BuildDev[Build & Push tag: dev-sha / dev]
    PushProd[Push to prod branch] --> BuildProd[Build & Push tag: prod-sha / latest]
    
    BuildDev --> DeployDev[Deploy to ca-app-dev]
    BuildProd --> DeployProd[Deploy to ca-app-prod]
```

### 3.1 Environment Selection Matrix
The workflow determines targets dynamically based on the branch context:
```yaml
env:
  ENVIRONMENT_TYPE: ${{ github.ref_name == 'prod' && 'prod' || 'dev' }}
  IMAGE_TAG: ${{ github.ref_name == 'prod' && 'prod-' || 'dev-' }}${{ github.sha }}
```

### 3.2 Workflow Definition Outline
*   **Permissions**:
    *   `packages: write` (Required to authenticate and push to GHCR)
    *   `contents: read` (Required to pull the source code)
*   **Job 1: Build & Push**:
    *   Checks out the code.
    *   Authenticates with GHCR (`ghcr.io`) using `github.token`.
    *   Builds the image using the existing multi-stage `Dockerfile`.
    *   Pushes two tags:
        *   Unique tag: `ghcr.io/<owner>/url-shortener:<env>-<sha>`
        *   Rolling environment tag: `ghcr.io/<owner>/url-shortener:<rolling-tag>` (`dev` or `latest`)
*   **Job 2: Deploy to Azure**:
    *   Runs only after Job 1 succeeds.
    *   Authenticates with Azure using the `AZURE_CREDENTIALS` Service Principal secret.
    *   Executes the dynamic deployment update command:
        ```bash
        az containerapp update \
          --name ca-app-${{ env.ENVIRONMENT_TYPE }} \
          --resource-group rg-url-shortener \
          --image ghcr.io/${{ github.repository_owner }}/url-shortener:${{ env.IMAGE_TAG }}
        ```

---

## 4. Idempotent Infrastructure Setup Script

To provision these resources reliably and allow recovery from partial script failures, `scripts/deploy-setup.sh` is designed around **idempotence** and **resource-existence validation**.

### 4.1 Key Robustness Strategies
1.  **Strict Error Handling with Exception Resiliency**:
    *   Use `set -e` for failure safety but handle speculative queries explicitly (e.g. using `|| true` or `if` statements).
2.  **Resource Existence Checks**:
    *   Instead of blindly executing `create` commands, the script queries Azure first using `az resource show` or type-specific check commands.
    *   If a resource (such as a Storage Account or Container Apps Environment) exists, the script logs the status and skips to the next step.
3.  **Automatic Providers Registration**:
    *   Verifies and registers `Microsoft.App` and `Microsoft.OperationalInsights` namespace providers.
4.  **Automatic Storage Mounting**:
    *   Binds the Storage Account key securely to the Container Apps Environment as a storage definition once, checking if it is already mapped.

### 4.2 Provisioning Pipeline
```mermaid
flowchart TD
    Start([Start Script]) --> Auth[Check az CLI Auth]
    Auth --> Providers[Register Azure Providers]
    Providers --> RG[Create/Validate Resource Group]
    RG --> Storage[Create/Validate Storage Account]
    Storage --> Shares[Create/Validate File Shares]
    Shares --> CAE[Create/Validate CAE Environments]
    CAE --> Mounts[Bind File Shares to CAE]
    Mounts --> Redis[Deploy/Validate ca-redis Container Apps]
    Redis --> AppPlace[Deploy App Placeholders]
    AppPlace --> SP[Generate Service Principal JSON for Github]
    SP --> End([End Script])
```

---

## 5. Security & Secret Management

1.  **Zero Exposed Databases**: Redis has `ingress: internal`, meaning it does not have a public IP or DNS entry. It is completely isolated inside the Container App Environment virtual network.
2.  **Encrypted Volume Storage**: Azure Files storage is encrypted at rest using Microsoft-managed keys by default.
3.  **Scoped Credentials**: The Service Principal generated for GitHub CI/CD is scoped specifically to the `rg-url-shortener` resource group rather than your entire Azure subscription.
4.  **Environment Isolation**: `dev` and `prod` reside in separate environments to prevent noisy neighbors or configuration leaks.
