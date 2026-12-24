#!/usr/bin/env bash
# Lets GitHub Actions deploy the Firestore rules and indexes to one Firebase project,
# with no service-account key: Workload Identity Federation trusts GitHub's short-lived
# tokens from one repository and one branch only.
#
# Usage:   scripts/infra/setup-github-deploy.sh <project-id> <branch> [owner/repo]
# Example: scripts/infra/setup-github-deploy.sh sieveset-dev dev
#          scripts/infra/setup-github-deploy.sh sieveset-prod main
#
# Run it in Google Cloud Shell (already signed in), or anywhere `gcloud auth login` has run
# as an Owner of the project. It is safe to run again: it creates what is missing and puts
# back what has drifted (roles, the provider's condition), and changes nothing else.
#
# What it sets up in the project:
#   - the APIs the token exchange and the deploy need;
#   - service account `github-deploy`, with only the roles a rules-and-indexes deploy needs;
#   - Workload Identity pool `github` and OIDC provider `sieve-repo`, which accept tokens
#     only from <owner/repo> on <branch>;
#   - permission for that repository's tokens to act as `github-deploy`.
# It prints the provider and service account names the deploy workflow needs.
set -euo pipefail

if [[ $# -lt 2 || $# -gt 3 ]]; then
  sed -n '6,8p' "$0" | sed 's/^# \{0,1\}//'
  exit 64
fi

PROJECT_ID=$1
BRANCH=$2
REPO=${3:-sieveset/sieve-repo}

POOL=github
PROVIDER=sieve-repo
SA_NAME=github-deploy
SA="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
ROLES=(
  roles/firebaserules.admin              # create and release rulesets
  roles/datastore.indexAdmin             # create and delete composite indexes
  roles/serviceusage.serviceUsageConsumer # the Firebase CLI checks that the APIs are on
)
APIS=(
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
  cloudresourcemanager.googleapis.com serviceusage.googleapis.com
  firebaserules.googleapis.com firestore.googleapis.com
)
CONDITION="assertion.repository=='${REPO}' && assertion.ref=='refs/heads/${BRANCH}'"
MAPPING="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref"

if [[ ! $REPO =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
  echo "Repository must look like owner/repo, got: $REPO" >&2
  exit 64
fi
if [[ ! $BRANCH =~ ^[A-Za-z0-9_./-]+$ ]]; then
  echo "Unexpected branch name: $BRANCH" >&2
  exit 64
fi

step() { printf '\n== %s\n' "$*"; }

PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
POOL_PATH="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}"

cat <<EOF
Project:     $PROJECT_ID ($PROJECT_NUMBER)
Trusts:      GitHub repository $REPO, branch $BRANCH only
Deploys as:  $SA
EOF
if [[ -t 0 ]]; then
  read -r -p "Continue? [y/N] " answer
  [[ $answer == [yY] ]] || { echo "Nothing changed."; exit 1; }
fi

step "Enabling APIs"
gcloud services enable "${APIS[@]}" --project="$PROJECT_ID"

step "Service account $SA"
if gcloud iam service-accounts describe "$SA" --project="$PROJECT_ID" >/dev/null 2>&1; then
  echo "exists"
else
  gcloud iam service-accounts create "$SA_NAME" --project="$PROJECT_ID" \
    --display-name="GitHub Actions rules and indexes deploy"
fi

step "Project roles for the service account"
for role in "${ROLES[@]}"; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:${SA}" \
    --role="$role" --condition=None --quiet >/dev/null
  echo "$role"
done

step "Workload Identity pool $POOL"
pool_state=$(gcloud iam workload-identity-pools describe "$POOL" --project="$PROJECT_ID" \
  --location=global --format='value(state)' 2>/dev/null || true)
case $pool_state in
  ACTIVE) echo "exists" ;;
  DELETED)
    # A deleted pool keeps its ID for 30 days; bring it back instead of failing.
    gcloud iam workload-identity-pools undelete "$POOL" --project="$PROJECT_ID" --location=global ;;
  *)
    gcloud iam workload-identity-pools create "$POOL" --project="$PROJECT_ID" --location=global \
      --display-name="GitHub Actions" ;;
esac

step "OIDC provider $PROVIDER"
provider_state=$(gcloud iam workload-identity-pools providers describe "$PROVIDER" \
  --project="$PROJECT_ID" --location=global --workload-identity-pool="$POOL" \
  --format='value(state)' 2>/dev/null || true)
if [[ $provider_state == DELETED ]]; then
  gcloud iam workload-identity-pools providers undelete "$PROVIDER" --project="$PROJECT_ID" \
    --location=global --workload-identity-pool="$POOL"
  provider_state=ACTIVE
fi
if [[ $provider_state == ACTIVE ]]; then
  # Put the condition and mapping back, in case they were edited by hand.
  gcloud iam workload-identity-pools providers update-oidc "$PROVIDER" --project="$PROJECT_ID" \
    --location=global --workload-identity-pool="$POOL" \
    --attribute-mapping="$MAPPING" --attribute-condition="$CONDITION"
else
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --project="$PROJECT_ID" \
    --location=global --workload-identity-pool="$POOL" --display-name="$REPO" \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="$MAPPING" --attribute-condition="$CONDITION"
fi

step "Letting $REPO act as the service account"
gcloud iam service-accounts add-iam-policy-binding "$SA" --project="$PROJECT_ID" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/${POOL_PATH}/attribute.repository/${REPO}" \
  --quiet >/dev/null
echo "done"

cat <<EOF

Done. The deploy workflow needs these two values (neither is a secret):
  workload_identity_provider: ${POOL_PATH}/providers/${PROVIDER}
  service_account:            ${SA}
EOF
