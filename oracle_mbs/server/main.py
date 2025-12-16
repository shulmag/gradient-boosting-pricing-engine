'''
Description: This is the main server code for the MBS Oracle. It defines five API routes:
    - /get_custom_token: Generates a custom Firebase token using create_custom_token() from the Firebase Admin SDK
    - /prepare_price_update: Simulates a transaction and prepares it for the user to sign
    - /submit_transaction: Submits a signed transaction to the blockchain
    - /get_price/<cusip>: Retrieves historical price data for the given CUSIP from the blockchain
    - /latest_prices: Fetches the most recent N CUSIPs and their associated price data from the blockchain

    NOTE: to run the server locally, uncomment the Google Cloud credentials as well as the correct entry point at the end
    NOTE: when deploying this server to Google Cloud Run, make sure to deploy to "mbs-oracle"
'''

import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from api_call import calculate_price
from google.cloud import secretmanager
import firebase_admin 
from firebase_admin import credentials, auth
from soroban import(
    add_transaction_soroban, 
    prep_transaction_soroban, 
    submit_transaction_soroban,
    get_price_soroban, 
    get_latest_prices_soroban
)
from xdr_parser import parse_price_history_xdr, parse_latest_prices_xdr

# Google Cloud credentials (uncomment when running locally)
# os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = "/Users/tsuyoshikameda/.config/gcloud/application_default_credentials.json"
# os.environ["GOOGLE_CLOUD_PROJECT"] = "eng-reactor-287421"

# FireBase credentials
cred = credentials.Certificate("fbAdminConfig.json")
firebase_admin.initialize_app(cred)

# Directories
PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FRONTEND_DIR = os.path.join(PROJECT_DIR, "frontend", "dist")

# IDs/Keys
CONTRACT_ID = 'CCEFDYEQKO32GM527SLZUEZYXDQA26OO4VXFXNA2QXEFTOZDONSS5B2K'
PUBLIC_KEY = 'GBYUUOLW5MF6LVPMJIPY75WS6NL5ZBATUQV5AUB54SJU5L462X3B7IDU'

app = Flask(__name__)
CORS(app)

# Fetch keys from google cloud secret manager
# def access_secret_version(secret_id: str, project_id: str = 'eng-reactor-287421', version_id='latest'):
#     name = f'projects/{project_id}/secrets/{secret_id}/versions/{version_id}'
#     response = secretmanager.SecretManagerServiceClient().access_secret_version(
#         request={'name': name}
#     )
#     return response.payload.data.decode('UTF-8')

# Gets custom Firebase token
# Called in App.jsx --> handleGetAndUpdatePrice()
@app.route('/get_custom_token', methods=['POST'])
def get_custom_token():
    try:
        token = auth.create_custom_token("helloworld")
        token_str = token.decode("utf-8")
        return jsonify({"token": token_str})
    except Exception as e:
        print(f"Failed to create custom token: {e}")
        return jsonify({"error": str(e)}), 500
    
# - Calculates live price
# - Simulates transaction fees
# - Prepares unsigned transaction
# Called in App.jsx --> handleGetAndUpdatePrice()
@app.route('/prepare_price_update', methods=['POST'])
def prepare_price_update():
    try:

        data = request.json

        # Calculate live MBS price using ficc's api
        pricing_data = calculate_price({
            'cusip': data['cusip'],
            'amount': data['amount'],
            'trade_type': data['trade_type'],
            'token': data['token']
        })
        price = float(pricing_data['predicted_price'])
        print("MBS live price fetched: ", price)

        # Simulate fee
        fees = add_transaction_soroban(
            contract_id=CONTRACT_ID,
            public_key=data['public_key'],
            cusip=data['cusip'],
            price=price,
            amount=data['amount'],
            trade_type=data['trade_type']
        )

        total_xlm = fees['total_fee'] / 10000000

        # Prepare the unsigned transaction
        prepared_transaction = prep_transaction_soroban(
            contract_id=CONTRACT_ID,
            public_key=data['public_key'],
            cusip=data['cusip'],
            price=price,
            amount=int(data['amount']),
            trade_type=data['trade_type'],
            fee=fees['total_fee']
        )

        return jsonify({
            "status": "success",
            "transaction_xdr": prepared_transaction,
            "price_data": {
                "price": price
            },
            "estimated_fees": {
                "base_fee_xlm": fees['base_fee'] / 10000000,
                "min_resource_fee_xlm": fees['min_resource_fee'] / 10000000,
                "total_xlm": total_xlm,
                "approximate_usd": round(total_xlm * 0.33, 2),
                "instructions_fee": fees['instructions_fee'],
                "read_bytes_fee": fees['read_bytes_fee'],
                "write_bytes_fee": fees['write_bytes_fee'],
                "transaction_size_fee": fees['transaction_size_fee']
            }
        })

    except Exception as e:
        print(f"[ERROR] prepare_price_update: {str(e)}")
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

# - submits transaction to blockchain
# Called in App.jsx --> handleTransactionConfirm()
@app.route('/submit_transaction', methods=['POST'])
def submit_transaction():
    try:
        data = request.json
        submitted_transaction = submit_transaction_soroban(
            signed_xdr=data['signed_xdr'],
        )

        return jsonify({
            "status": "success",
            "transaction_hash": submitted_transaction.hash,
            "result": str(submitted_transaction.status),
            "ledger": submitted_transaction.latest_ledger
        })
    
    except Exception as e :
        print("Submit transaction error:", str(e))
        return jsonify({"status": "error", "message": str(e)}), 500
    
# - Gets the mbs price history for the given cusip
# Called in BlockchainPrices.jsx --> handleSearchBlockchain()
@app.route('/get_price/<cusip>', methods=['GET'])
def handle_get_price(cusip):
    try:
        response = get_price_soroban(
            contract_id=CONTRACT_ID,
            public_key=PUBLIC_KEY,
            cusip=cusip,
        )

        history_xdr = response['history']
        parsed_history = parse_price_history_xdr(history_xdr)
        parsed_history.sort(key=lambda x: x['timestamp'], reverse=True) # sort by desceding timestamp (most -> least recent)

        return jsonify({
            "status": "success",
            "cusip": cusip,
            "history": parsed_history # data containing: timestamp, price, amount, trade_type
        })

    except Exception as e:
        print(f"Error in handle_get_price: {e}")
        return jsonify({"Error": str(e)}), 500
    
# - Gets n recent cusips on the blockchain
# - Be able to get the top 10, 20, 50, and 200
# Called in BlockchainPrices.jsx --> fetchBlockchainPrices()
@app.route('/latest_prices', methods=['GET'])
def get_latest_prices():
    try:
        limit = request.args.get('limit', type=int, default=None)
        public_key = request.args.get('public_key')
        response = get_latest_prices_soroban(
            contract_id=CONTRACT_ID,
            public_key=PUBLIC_KEY,
            limit=limit
        )

        raw_xdr = str(response['prices'])
        parsed_prices = parse_latest_prices_xdr(raw_xdr)
        response['prices'] = parsed_prices
        return jsonify(response)

    except Exception as e:
        print(f"Error in get_latest_prices: {str(e)}")
        return jsonify({"error": str(e)}), 500
    
# Run Flask App on GCP (comment out when running locally)
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port, debug=False)

# Run Flask App locally. (uncomment when running locally)
# if __name__ == "__main__":
#     app.run(port=5001, debug=True)