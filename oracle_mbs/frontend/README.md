# Frontend

Covers the UI of the oracle, and the functionality of wallet connection, prepare/sign/submit transactions, and search/fetch prices on blockchain. The underlying functionality is powered by the backend and smart contract logic, the frontend acts as the key starting point for these interactions.

## Deployment

Use this following command to deploy the frontend to App Engine (after correctly retrieving the yaml file)
```bash
    gcloud app deploy mbs-oracle.yaml
```

## Key files to look out for:
- App.jsx
- BlockchainPrices.jsx

