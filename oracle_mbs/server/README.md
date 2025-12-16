# Server/Backend of the MBS-Oracle

Key information on https://github.com/Ficc-ai/ficc/tree/dev/blockchain/server

## Deployment

Use this following command to deploy the server to Google Cloud Run (double-check that you are deploying to mbs-oracle):
```bash
gcloud run deploy mbs-oracle \
  --source . \
  --allow-unauthenticated \
  --region us-central1 \
  --cpu 1 \
  --memory 512Mi \
  --timeout 300 \
  --execution-environment gen2
```

## Server Routes: (further details in the code server/main.py)

- ```bash POSt /get_custom_token```
- ```bash POST /prepare_price_update```
- ```bash POST /submit_transaction```
- ```bash GET /get_price/<cusip>```
- ```bash GET /latest_prices```

