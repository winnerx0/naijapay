# Contributing to NaijaPay

Use Node.js 20 or newer. Fork and clone the repository, then run:

```bash
npm ci
npm test
npm run build
npm run start:dev
```

Swagger is available at http://localhost:3000/api/docs.

For a bug report, include the provider, scenario, request, expected response,
and actual response. For a new scenario, describe the merchant behavior it
helps test and link to the relevant provider documentation. Use synthetic data
and test credentials in fixtures and examples. Include a regression test when
changing payment or webhook behavior and update the README for API changes.

Open a PR with a short description and the checks you ran. See [SECURITY.md](SECURITY.md)
for security reports.
