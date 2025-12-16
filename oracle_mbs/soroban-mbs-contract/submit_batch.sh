# For adding batch of transactions at once
# On soroban-mbs-contract directory, enter ./submit_batch n (where n is the number of transactions you want to enter)
#!/bin/bash

# CONFIG
# mainnet
CONTRACT_ID="CCEFDYEQKO32GM527SLZUEZYXDQA26OO4VXFXNA2QXEFTOZDONSS5B2K"
NETWORK_PASSPHRASE="Public Global Stellar Network ; September 2015"
RPC_URL="https://soroban-rpc.mainnet.stellar.gateway.fm"

# testnet
# CONTRACT_ID="CBFMZKHGMNJZZWBTM735T7L3QM7LSWHZC7WF6IS2S4LQTALS5HWWRN2O"
# RPC_URL="https://soroban-testnet.stellar.org"
# NETWORK_PASSPHRASE="Test SDF Network ; September 2015"

SECRET_KEY="SAM3KZAZSQ6LGKVJQZHC4JTH25ZMB3Y7HHFLK5LUZFZOGRCR2CVLNAZR"
PUBLIC_KEY="GBYUUOLW5MF6LVPMJIPY75WS6NL5ZBATUQV5AUB54SJU5L462X3B7IDU"
NUM_ENTRIES=${1:-50}

# Read CSV and skip the header
tail -n +2 mbsList.csv | head -n "$NUM_ENTRIES" | while IFS=',' read -r cusip price amount trade_type timestamp; do
  echo "Submitting transaction for CUSIP: $cusip"

  soroban contract invoke \
    --id "$CONTRACT_ID" \
    --source "$SECRET_KEY" \
    --rpc-url "$RPC_URL" \
    --network-passphrase "$NETWORK_PASSPHRASE" \
    -- add_price \
    --public_key "$PUBLIC_KEY" \
    --cusip "$cusip" \
    --price "$price" \
    --amount "$amount" \
    --trade_type "$trade_type" \

  echo "Done with $cusip"
  echo "--------------------------------------"
done