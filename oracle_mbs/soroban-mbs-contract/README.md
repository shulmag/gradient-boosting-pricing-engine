# Soroban Smart Contract

## Repository structure:
```bash
soroban-mbs-contract
├── contracts
│   └── mbs-contract
│      ├── src
│      │    ├── lib.rs
│      │    └── test.rs
│      └── Cargo.toml
├── Cargo.toml
├── submit_batch.sh
└── README.md
```

## To deploy a new contract to Mainnet:
### 1. Deploy:
```bash
soroban contract deploy
 --wasm target/wasm32-unknown-unknown/release/mbs_oracle_contract.wasm
 --source-account SAM3KZAZSQ6LGKVJQZHC4JTH25ZMB3Y7HHFLK5LUZFZOGRCR2CVLNAZR
 --rpc-url https://soroban-rpc.mainnet.stellar.gateway.fm
 --network-passphrase "Public Global Stellar Network ; September 2015"
```

### 2. Initialize:
```bash
soroban contract invoke
 --id CCEFDYEQKO32GM527SLZUEZYXDQA26OO4VXFXNA2QXEFTOZDONSS5B2K
 --source SAM3KZAZSQ6LGKVJQZHC4JTH25ZMB3Y7HHFLK5LUZFZOGRCR2CVLNAZR
 --rpc-url https://soroban-rpc.mainnet.stellar.gateway.fm
 --network-passphrase "Public Global Stellar Network ; September 2015"
 -- initialize
 --admin GBYUUOLW5MF6LVPMJIPY75WS6NL5ZBATUQV5AUB54SJU5L462X3B7IDU
```

### ---if you want to add/get price to and from blockchain from terminal---
Adding price:
```bash
soroban contract invoke
  --id CCEFDYEQKO32GM527SLZUEZYXDQA26OO4VXFXNA2QXEFTOZDONSS5B2K
  --source SAM3KZAZSQ6LGKVJQZHC4JTH25ZMB3Y7HHFLK5LUZFZOGRCR2CVLNAZR
  --rpc-url https://soroban-rpc.mainnet.stellar.gateway.fm
  --network-passphrase "Public Global Stellar Network ; September 2015"
  -- add_price
  --public_key GBYUUOLW5MF6LVPMJIPY75WS6NL5ZBATUQV5AUB54SJU5L462X3B7IDU
  --cusip "3618K5HW5"
  --price 100000
  --amount 80
  --trade_type "dealer_dealer"
```

Getting transaction history:
```bash
soroban contract invoke 
 --id CCEFDYEQKO32GM527SLZUEZYXDQA26OO4VXFXNA2QXEFTOZDONSS5B2K 
 --source SAM3KZAZSQ6LGKVJQZHC4JTH25ZMB3Y7HHFLK5LUZFZOGRCR2CVLNAZR 
 --rpc-url https://soroban-rpc.mainnet.stellar.gateway.fm
 --network-passphrase "Public Global Stellar Network ; September 2015"
 -- get_cusip_prices
 --cusip "36192UMD4"
```

Getting latest prices:
```bash
soroban contract invoke 
 --id CCEFDYEQKO32GM527SLZUEZYXDQA26OO4VXFXNA2QXEFTOZDONSS5B2K 
 --source SAM3KZAZSQ6LGKVJQZHC4JTH25ZMB3Y7HHFLK5LUZFZOGRCR2CVLNAZR 
 --rpc-url https://soroban-rpc.mainnet.stellar.gateway.fm
 --network-passphrase "Public Global Stellar Network ; September 2015"
 -- get_all_latest_prices
 --limit 10
```

##
--> Make sure you know what network the contract is on. Depending on that, the contract id, rpc-url, and network-passphrase will change.

Specifically, when using Mainnet, use:  
    - rpc-url: https://soroban-rpc.mainnet.stellar.gateway.fm  
    - network-passphrase: "Public Global Stellar Network ; September 2015"  

For Testnet, use:  
    - rpc-url https://soroban-testnet.stellar.org  
    - network-passphrase: "Test SDF Network ; September 2015"  

Contract ID changes per deployment so watch out for that as well.


