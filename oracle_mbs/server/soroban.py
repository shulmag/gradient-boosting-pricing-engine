'''
@Date: 2025-07-01

Description: This code defines the interaction between the backend and the Soroban smart contract located at: /mbs-oracle/soroban-mbs-contract/contracts/src/lib.rs/
             It contains functionality to add, prepare and submit transactions, and retrieves historical price data.

             NOTE: to test the smart contract on Testnet, uncomment the correct NETWORK_PASSPHRASE, HORIZON_URL, SOROBAN_RPC_URL
'''
from stellar_sdk import (
    SorobanServer, 
    Server, 
    TransactionBuilder, 
    scval, 
    TransactionEnvelope, 
    xdr as stellar_xdr,
)
from typing import Dict, Any

BASE_FEE = 10000

# For Mainnet
NETWORK_PASSPHRASE = "Public Global Stellar Network ; September 2015"
HORIZON_URL = "https://horizon.stellar.org"
SOROBAN_RPC_URL = "https://soroban-rpc.mainnet.stellar.gateway.fm"

# For Testnet:
# NETWORK_PASSPHRASE = "Test SDF Network ; September 2015"
# HORIZON_URL =  "https://horizon-testnet.stellar.org"
# SOROBAN_RPC_URL = "https://soroban-testnet.stellar.org"

'''
Simulates transaction to calculate fees required for the transaction.
Called by main.py/prepare_price_update()

Parameters: 
 - contract_id
 - public_key
 - cusip
 - price
 - amount
 - trade_type

Return:
 Fees(Dict[str, int]):
  - minimum resource fee
  - instructions fee
  - read bytes fee
  - write bytes fee
  - transaction size fee
'''
def add_transaction_soroban(
    contract_id: str,
    public_key: str,
    cusip: str,
    price: float,
    amount: int,
    trade_type: str
) -> Dict[str, Any]:
    try:
        print(contract_id)
        server = Server(HORIZON_URL)
        source_account = server.load_account(public_key)
        soroban_server = SorobanServer(SOROBAN_RPC_URL)

        # Prepare contract parameters
        params = [
            scval.to_address(public_key),
            scval.to_string(cusip),
            scval.to_int128(int(price * 1000)),
            scval.to_int128(amount),
            scval.to_string(trade_type)
        ]

        # Build transaction
        transaction = (
            TransactionBuilder(
                source_account=source_account,
                network_passphrase=NETWORK_PASSPHRASE,
                base_fee=100000
            )
            .set_timeout(300)
            .append_invoke_contract_function_op(
                contract_id=contract_id,
                function_name="add_price",
                parameters=params
            )
            .build()
        )

        # Simulate it
        simulation = soroban_server.simulate_transaction(transaction.to_xdr())
        print(simulation)
        # Parse fees
        fees = {
            "min_resource_fee": int(simulation.min_resource_fee),
            "instructions_fee": int(getattr(simulation, 'instructions_fee', 0)),
            "read_bytes_fee": int(getattr(simulation, 'read_bytes_fee', 0)),
            "write_bytes_fee": int(getattr(simulation, 'write_bytes_fee', 0)),
            "transaction_size_fee": int(getattr(simulation, 'transaction_size_fee', 0)),
        }

        # include base fee and total fee
        fees["base_fee"] = BASE_FEE
        fees["total_fee"] = sum(fees.values())
        return fees

    except Exception as e:
        print(f"[simulate_add_price] Error: {e}")
        return {"error": str(e)}
    
'''
Prepare unsigned transaction. Called by main.py/prepare_price_update()

Parameters:
 - contract_id
 - public_key
 - cusip
 - price
 - amount
 - trade_type
 - fee (total_fee)

Return: unsigned transaction (xdr)
'''
def prep_transaction_soroban(
    contract_id=str,
    public_key=str,
    cusip=str,
    price=float,
    amount=int,
    trade_type=str,
    fee = int
) -> str:
    try:
        server = Server(HORIZON_URL)
        source_account = server.load_account(public_key)
        soroban_server = SorobanServer(SOROBAN_RPC_URL)

        params = [
            scval.to_address(public_key),
            scval.to_string(cusip),
            scval.to_int128(int(price * 1000)),
            scval.to_int128(amount),
            scval.to_string(trade_type)
        ]

        transaction = (
            TransactionBuilder(
                source_account=source_account,
                network_passphrase=NETWORK_PASSPHRASE,
                base_fee=fee
            )
            .set_timeout(300)
            .append_invoke_contract_function_op(
                contract_id=contract_id,
                function_name="add_price",
                parameters=params
            )
            .build()
        )
        print(transaction)
        print("done")
        simulation = soroban_server.simulate_transaction(transaction.to_xdr())
        print(simulation)
        prepared_transaction = soroban_server.prepare_transaction(transaction, simulation)

        return prepared_transaction.to_xdr()

    except Exception as e:
        print(f"[get_transaction] Error: {str(e)}")
        raise

'''
Submit signed transaction. Called by main.py/submit_transaction()

Parameter: signed transaction 

Return: network response(Dict[str, Any])
'''
def submit_transaction_soroban(signed_xdr: str) -> dict:
    try:
        te = TransactionEnvelope.from_xdr(signed_xdr, network_passphrase=NETWORK_PASSPHRASE)
        response = SorobanServer(SOROBAN_RPC_URL).send_transaction(te)
        return response

    except Exception as e:
        print("Submit transaction error:", str(e))
        return {
            "status": "error",
            "message": str(e)
        }

'''
Gets price history for the given cusip. Called by main.py/handle_get_price()

Parameters:
 - contract_id
 - cusip
 - public_key

Return: transaction history(Dict[str, Any])
'''
def get_price_soroban(
    contract_id: str,
    public_key: str,
    cusip: str,
) -> Dict[str, Any]:
    try:
        server = Server(HORIZON_URL)
        source_account = server.load_account(public_key)
        soroban_server = SorobanServer(SOROBAN_RPC_URL)

        transaction = (
            TransactionBuilder(
                source_account=source_account,
                network_passphrase=NETWORK_PASSPHRASE,
                base_fee=BASE_FEE
            )
            .set_timeout(300)
            .append_invoke_contract_function_op(
                contract_id=contract_id,
                function_name="get_cusip_prices", 
                parameters=[scval.to_string(cusip)]
            )
            .build()
        )
        
        simulation_result = soroban_server.simulate_transaction(transaction.to_xdr())
        raw_xdr = simulation_result.results[0].xdr
        sc_val_price = stellar_xdr.SCVal.from_xdr(raw_xdr) # in smart contract value(SCVal)

        return {
            "status": "success",
            "cusip": cusip,
            "history": str(sc_val_price) # send back as string
        }
    
    except Exception as e:
        print(f"[get_price_history] Error fetching history for CUSIP {cusip}: {str(e)}")
        return {
            "status": "error",
            "message": str(e)
        }

'''
Gets the most recent n cusips from the blockchain

Parameters:
 - contract_id
 - public_key
 - limit: number of cusips we want

Return: n number of transactions(Dict[str, Any])
'''
def get_latest_prices_soroban(
    contract_id: str,
    public_key: str,
    limit: int = 10
) -> Dict[str, Any]:
    try:
        server = Server(HORIZON_URL)
        source_account = server.load_account(public_key)
        soroban_server = SorobanServer(SOROBAN_RPC_URL)

        params = [scval.to_uint32(limit)]

        transaction = (
            TransactionBuilder(
                source_account=source_account,
                network_passphrase=NETWORK_PASSPHRASE,
                base_fee=BASE_FEE
            )
            .set_timeout(300)
            .append_invoke_contract_function_op(
                contract_id=contract_id,
                function_name="get_all_latest_prices",
                parameters=params
            )
            .build()
        )

        simulation_result = soroban_server.simulate_transaction(transaction.to_xdr())
        raw_xdr = simulation_result.results[0].xdr

        return {
            "status": "success",
            "prices": raw_xdr
        }

    except Exception as e:
        print(f"[get_all_latest_prices] Error: {str(e)}")
        return {
            "status": "error",
            "message": str(e)
        }