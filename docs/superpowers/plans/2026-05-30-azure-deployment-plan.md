# Azure Deployment Implementation Plan

**Date**: 2026-05-30  
**Status**: IN_PROGRESS  
**Spec Reference**: [2026-05-30-azure-deployment-design.md](file:///var/home/jackieee/Documents/Projects/Personal/url-shortener/docs/superpowers/specs/2026-05-30-azure-deployment-design.md)

This plan maps out the step-by-step implementation of the Azure Container Apps deployment and the GitHub Actions CI/CD pipeline.

---

## Phase 1: Local Setup Script (`scripts/deploy-setup.sh`)

We will create an idempotent bash script that provisions the Azure resources, mounts the storage shares for Redis persistence, and generates the Service Principal for GitHub CI/CD.

### Tasks:
*   [ ] **1.1 Create `scripts/deploy-setup.sh`**:
    *   Set strict environment variables and functions.
    *   Implement validation checks (`az` command presence, active login).
    *   Implement robust existence-checks before creating any Azure resource.
*   [ ] **1.2 Register Azure Providers**:
    *   `Microsoft.App` and `Microsoft.OperationalInsights` namespace validation.
*   [ ] **1.3 Provision Storage**:
    *   Create Resource Group `rg-url-shortener` in `southeastasia`.
    *   Create Storage Account `sturlshortener` (or verify if already taken; check name availability).
    *   Create file shares `redis-data-dev` and `redis-data-prod`.
*   [ ] **1.4 Create Container App Environments**:
    *   Provision `cae-url-shortener-dev` and `cae-url-shortener-prod`.
    *   Bind the file shares to their respective environments.
*   [ ] **1.5 Deploy Redis Containers**:
    *   Provision `ca-redis-dev` and `ca-redis-prod` using `redis:7-alpine`.
    *   Expose port `6379` internally only.
    *   Mount the file shares to `/data`.
*   [ ] **1.6 Deploy App Placeholders**:
    *   Deploy `ca-app-dev` and `ca-app-prod` using a lightweight placeholder image (`nginx:alpine` or similar).
    *   Enable external ingress on port `3000`.
*   [ ] **1.7 Service Principal Generation**:
    *   Create a localized Service Principal scoped to the resource group.
    *   Format and print the JSON credentials for GitHub Secrets.

---

## Phase 2: CI/CD Workflow (`.github/workflows/deploy.yml`)

We will create the GitHub Actions pipeline to handle automated building, tagging, publishing to GHCR, and deploying to Azure Container Apps.

### Tasks:
*   [ ] **2.1 Create `.github/workflows/deploy.yml`**:
    *   Set up push triggers on `dev` and `prod` branches.
    *   Define permissions (`packages: write`, `contents: read`).
*   [ ] **2.2 Configure Build & Push Job**:
    *   Log in to `ghcr.io` via `GITHUB_TOKEN`.
    *   Build the image from the existing project `Dockerfile`.
    *   Apply environment tags (`dev`, `latest`) and commit SHA tags (`dev-<sha>`, `prod-<sha>`).
*   [ ] **2.3 Configure Deploy Job**:
    *   Authenticate with Azure using `AZURE_CREDENTIALS` secret.
    *   Dynamically target the correct Container App based on the active branch (`ca-app-dev` or `ca-app-prod`).

---

## Phase 3: Validation and Documentation

*   [ ] **3.1 Test Biome Formatting & Linting**:
    *   Validate the project code formatting using `bun run check`.
*   [ ] **3.2 Create Deployment Documentation**:
    *   Provide explicit steps on configuring the GitHub Secrets.
