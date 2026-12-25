#!/bin/bash
# 깃허브에서 bangsu.web.app에 올리는 권한을 만드는 명령. Cloud Shell에서 한 번만 실행한다. 비밀번호나 키는 만들지 않는다
P=bangsu; POOL=projects/162317099734/locations/global/workloadIdentityPools/github; REPO=1510978473
gcloud iam workload-identity-pools providers create-oidc bangsu --location=global --workload-identity-pool=github --project=$P \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping=google.subject=assertion.sub,attribute.repository_id=assertion.repository_id \
  --attribute-condition="assertion.repository_id=='$REPO' && assertion.ref=='refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding github-deploy@$P.iam.gserviceaccount.com --project=$P \
  --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/$POOL/attribute.repository_id/$REPO"
echo DONE
