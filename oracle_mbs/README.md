# Mortgage-Backed Securities (MBS) Oracle

A full-stack web application for retrieving real-time Mortgage-Backed Securities (MBS) prices using the Ficc.ai API, and storing those transactions immutably on the Stellar blockchain.

## Overview

This system combines a React frontend, Python backend, and a Rust-based Soroban smart contract to deliver secure, transparent access to live MBS pricing. Users can query live prices using Freighter wallet authentication and have transactions submitted to the Stellar blockchain for public view. Pricing data is retrieved from the Ficc.ai API, processed via Flask, and written to the chain using the Soroban smart contracts platform on Stellar.

MBS Oracle UI:

![MBS Oracle UI](frontend/public/mbs_oracle_ui.png)

## Architecture

The system consists of 3 main components:

### 1. Frontend (React)
- Written primarily in JSX and CSS
- Freighter wallet integration
- Real-time MBS price querying
- Transaction history viewer + CUSIP search
- Simple, intuitive UI
- Located in `/frontend/`

### 2. Backend (Python / Flask)
- Flask server that handles API endpoints
- Connects to Ficc.ai API to calculate live MBS price
- Interfaces with Soroban smart contract for blockchain interaction
- Firebase Authentication SDK integration (generates custom token)
- Google Cloud support (Cloud Storage, Secret Manager)
- Located in `/server/`

### 3. Soroban Contract (Rust)
- Adds and fetches transaction data from the Stellar blockchain
- Stores historical prices per CUSIP (`MbsPriceHist`) and latest price entries (`LatestPriceEntry`)
- Includes basic admin-only logic
- Simple test code is included to avoid repeated deployments
- Located in `/soroban-mbs-contract/`
  - Main contract: `/soroban-mbs-contract/contracts/mbs-oracle-contract/src/lib.rs`

## Development Setup

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/mbs/oracle_mbs.git
   cd /mbs/oracle_mbs/
   ```

### For frontend

1. Navigate to the frontend directory:

   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server (local host):
   ```bash
   npm run dev
   ```

4. To build the production version
   ```bash
   npm run build
   ```

### For backend

1. Navigate to the server directory:
   ```bash
   cd server
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Add your Firebase service account JSON file as fbAdminConfig.json in the server/ directory

4. Run the Flask server:
   ```bash
   python main.py
   ```

### For Soroban Contract (**required only if you plan to modify or redeploy the contract**)

1. Navigate to the smart contract directory
   ```bash
   cd soroban-mbs-contract
   ```

2. Build the smart contract:
   ```bash
   cargo build --release --target wasm32-unknown-unknown
   ```