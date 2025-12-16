# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Frontend (React + Vite)
```bash
cd frontend
npm run dev        # Start development server with HMR
npm run build      # Build for production (outputs to dist/)
npm run lint       # Run ESLint
npm run preview    # Preview production build locally
```

### Cloud Function Deployment
```bash
cd cloud_functions/mbs-server
gcloud functions deploy mbs-server \
  --entry-point=main \
  --runtime=python312 \
  --trigger-http \
  --allow-unauthenticated \
  --region=us-central1 \
  --memory=1024MB \
  --vpc-connector=yield-curve-connector \
  --timeout=540 \
  --min-instances=1
```

### Google App Engine Deployment
```bash
cd frontend
npm run build
gcloud app deploy mbs.yaml dispatch.yaml
```

## Architecture Overview

### Core Components

**Frontend (React SPA)**
- Location: `/frontend/`
- Tech: React 19 + Vite + Bootstrap + Firebase Auth
- Deployment: Google App Engine at `mbs.ficc.ai`
- API Configuration: `REACT_APP_API_URL` in App.jsx points to Cloud Function

**MBS Server (Cloud Function)**
- Location: `/cloud_functions/mbs-server/`
- Entry point: `main.py` - HTTP endpoint with Firebase auth
- Core logic: `pricing.py` - LightGBM model inference + Redis data retrieval
- Deployment: Google Cloud Functions in us-central1

**Data Pipeline (BigQuery + Redis)**
- ETL functions in `/cloud_functions/` for SFTP→GCS→BigQuery workflow
- Redis instances for fast reference data and trade history lookup
- BigQuery views for temporal CUSIP-RDID mappings and trade classification

**ML Model (LightGBM)**
- Location: `/ml_models/mitas/`
- Training: Jupyter notebook `mbs_model.ipynb`
- Artifacts: `model.pkl`, `encoders.pkl`, `features_and_label.pkl`
- Model storage: GCS bucket `gs://mortgage-backed-securities/automated_training/lightgbm_models/accurate/`

### Data Flow

1. **Training Pipeline**: BigQuery → Jupyter notebook → GCS model storage
2. **Real-time Inference**: 
   - User request → Firebase auth → Cloud Function
   - Reference data from Redis (10.252.29.123:6379)
   - Trade history from Redis (10.76.97.155:6379) 
   - Latest model from GCS → LightGBM prediction
   - Response to React frontend

### Key Design Patterns

**Model Management**: Dynamic model loading from GCS with date-based versioning (YYYY-MM-DD format)

**Redis Configuration**: 
- Reference data: `10.252.29.123:6379`
- Trade history: `10.76.97.155:6379`
- Both use VPC connector `yield-curve-connector` for private network access

**Authentication**: Firebase ID tokens with 30-minute server-side caching

**Error Handling**: Exponential backoff retry decorator for Redis connections (`run_five_times_before_raising_redis_connector_error`)

**Feature Engineering**: 
- Categorical encoding with alignment between training/inference
- Trade history features: last_price, last_quantity, last_seconds_ago, last_trade_type
- Reference features: agency, mortgage_product, coupon, wac, wam, wala, loan_to_value

## Environment Specifics

### Redis Connection Notes
- Production uses direct IP connections via VPC
- Local development requires SSH tunnels (see comments in pricing.py)
- Both instances run on port 6379 (not 6380 as shown in SSH tunnel examples)

### Firebase Configuration
- Production: Uses default Google Cloud credentials
- Development: Requires `fbAdminConfig.json` file

### Model Artifacts
- Cloud Function loads latest model from GCS automatically on first request
- Model files cached in `/tmp/` for instance lifetime
- Encoders and features loaded from local pickle files in function directory

## File Structure Notes

```
├── cloud_functions/          # Google Cloud Functions
│   ├── mbs-server/          # Main pricing API
│   ├── load-mbs-trace-data/ # ETL pipeline
│   └── mbs-reference-data-redis-update/ # Redis cache updates
├── frontend/                # React SPA
├── ml_models/mitas/        # Model training and artifacts
└── data_pipeline/          # BigQuery view definitions
```