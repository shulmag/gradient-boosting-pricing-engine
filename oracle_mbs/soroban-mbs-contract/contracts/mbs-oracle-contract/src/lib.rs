/*
 * @Date: 2025-07-01
 * Last Edited: 2025-07-15
 *
 * Description: This code serves as the smart contract for the Stellar blockchain. Key functionalities are:
 * Heavily inspired by: https://github.com/Ficc-ai/ficc/blob/dev/blockchain/soroban-muni-contracts/contracts/munis/src/lib.rs
 *
 * NOTE: if any part of this code is modified, make sure to re-create wasm file, re-deploy, re-initialize, and change the CONTRACT_ID in /mbs-oracle/server/main.py
 * NOTE: when deploying, make sure to check which Stellar network you are deploying to (Mainnet or Testnet)
 *
 */
#![no_std]

// Soroban SDK imports
use soroban_sdk::{contract, contractimpl, contracterror, contracttype, Address, Env, String, Vec};
use core::cmp;

// Data Structures:

// Contains errors
#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum MbsError {
    Unauthorized = 1,
    CusipNotFound = 2,
    NoPriceHistory = 3,
    InvalidInput = 4,
}

// Record of a transaction
#[contracttype]
#[derive(Clone)]
pub struct Transaction {
    price: i128,
    amount: i128,
    trade_type: String,
    timestamp: u64,
}

// Stores pricing history per cusip
#[contracttype]
#[derive(Clone)]
pub struct MbsPriceHist {
    cusip: String, 
    price_history: Vec<Transaction>,
}

// Record of latest transactions per cusip
#[contracttype]
#[derive(Clone)]
pub struct LatestPriceEntry {
    cusip: String,
    latest_price: Transaction,
}

#[contract]
pub struct MbsPriceContract;

#[contractimpl]
impl MbsPriceContract {
    const DAYS_30_IN_LEDGERS: u32 = 30 * 24 * 60 * 60 / 5;

    // Initializatioon
    pub fn initialize(env: Env, admin: Address) {
        env.storage().instance().set(&[0], &admin);
    }

    // Adding price to storage, Updating MbsPriceHist, LatestPriceEntry
    pub fn add_price(
        env: Env,
        public_key: Address,
        cusip: String,
        price: i128,
        amount: i128,
        trade_type: String,
    ) -> Result<(), MbsError> {
        let new_price = Transaction {
            price,
            amount,
            trade_type,
            timestamp: env.ledger().timestamp(),
        };

        let mut mbs: MbsPriceHist = env
            .storage()
            .persistent()
            .get(&cusip)
            .unwrap_or_else(|| MbsPriceHist {
                cusip: cusip.clone(),
                price_history: Vec::new(&env),
            });

        mbs.price_history.push_back(new_price);

        env.storage().persistent().set(&cusip, &mbs);
        env.storage().persistent().extend_ttl(&cusip, Self::DAYS_30_IN_LEDGERS, Self::DAYS_30_IN_LEDGERS);

        let mut cusip_list: Vec<String> = env
            .storage()
            .persistent()
            .get(&[1])
            .unwrap_or_else(|| Vec::new(&env));

        if !cusip_list.contains(&cusip) {
            cusip_list.push_back(cusip);
            env.storage().persistent().set(&[1], &cusip_list);
            env.storage().persistent().extend_ttl(&[1], Self::DAYS_30_IN_LEDGERS, Self::DAYS_30_IN_LEDGERS);
        }

        Ok(())
    }

    // Checks if the admin has the correct public key
    pub fn admin_function(
        env: Env,
        public_key: Address,
    ) -> Result<(), MbsError> {
        let stored_admin: Address = env.storage().instance().get(&[0]).unwrap();
        if stored_admin != public_key {
            return Err(MbsError::Unauthorized);
        }
        Ok(())
    }

    // Gets the transaction history for the given cusip
    pub fn get_cusip_prices(env: Env, cusip: String) -> Vec<Transaction> {
        env.storage()
            .persistent()
            .get(&cusip)
            .map(|m: MbsPriceHist| m.price_history)
            .unwrap_or_else(|| Vec::new(&env))
    }

    // Gets a list of all the cusips on chain
    pub fn get_all_cusips(env: Env) -> Vec<String> {
        env.storage()
            .persistent()
            .get(&[1])
            .unwrap_or_else(|| Vec::new(&env))
    }

    // Gets most recent N cusips that were added to the blockchain
    pub fn get_all_latest_prices(env: Env, limit: Option<u32>) -> Vec<LatestPriceEntry> {

        let cusip_list = Self::get_all_cusips(env.clone());
        let mut latest_prices = Vec::new(&env); 
        
        let limit_value = limit.unwrap_or(cusip_list.len() as u32);

        for i in 0..cmp::min(limit_value as u32, cusip_list.len() as u32) {
            if let Some(cusip) = cusip_list.get(i) {
                if let Some(mbs) = env.storage().persistent().get::<_, MbsPriceHist>(&cusip) {
                    if let Some(latest_price) = mbs.price_history.last() {
                        latest_prices.push_back(LatestPriceEntry {
                            cusip: cusip.clone(),
                            latest_price: latest_price.clone(),
                        });
                    }
                }
            }
        }

        latest_prices
    }
}

// TESTING -- cd soroban-mbs-contract and enter "cargo test" to run test
#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::Address as _;
    use soroban_sdk::{Env, String};

    fn setup(env: &Env) -> (MbsPriceContractClient, Address, Address) {
        let admin = Address::generate(env);
        let user = Address::generate(env);
        let contract_id = env.register_contract(None, MbsPriceContract);
        let client = MbsPriceContractClient::new(env, &contract_id);

        client.initialize(&admin);
        (client, admin, user)
    }

    #[test]
    fn test_add_get_price() {
        let env = Env::default();
        let (client, admin, user) = setup(&env);
        let cusip = String::from_str(&env, "CUSIP1234");

        client.add_price(&user, &cusip, &100_000, &500, &String::from_str(&env, "dealer_buy"));
        let prices = client.get_cusip_prices(&cusip);
        assert_eq!(prices.len(), 1);
    }

    #[test]
    fn test_admin() {
        let env = Env::default();
        let (client, admin, user) = setup(&env);
        assert!(client.try_admin_function(&admin).is_ok());
        assert!(client.try_admin_function(&user).is_err());
    }

    #[test]
    fn test_get_all_latest_prices(){
        let env = Env::default();
        let (client, admin, user) = setup(&env);
        let cusip = String::from_str(&env, "CUSIP1234");

        client.add_price(&user, &cusip, &100_000, &500, &String::from_str(&env, "dealer_buy"));

        let prices = client.get_all_latest_prices(&Some(10));
        assert_eq!(prices.len(), 1)
    }


}