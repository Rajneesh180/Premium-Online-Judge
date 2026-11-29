# Security

This project is a development online judge. The current subprocess executor is not a sandbox for hostile code.

- Keep ALLOW_TRUSTED_CODE_EXECUTION=false by default.
- Enable execution only in a disposable local environment with trusted programs, no production credentials and no public ingress.
- Configure separate high-entropy JWT and compiler service secrets; never commit credentials.
- Before a public deployment, implement per-job isolation with a dedicated runtime, resource quotas and restricted network and filesystem access. Add authentication, rate-limit and abuse tests.
- Timeouts, output caps, process-group termination and Docker packaging alone do not establish an isolation boundary.
- Password reset challenges expire and are single-use; deploy with a unique index on the normalized email field and remove obsolete challenges before migration.

Report suspected vulnerabilities privately to the repository maintainer. Do not include credentials or personal data in public issues.
