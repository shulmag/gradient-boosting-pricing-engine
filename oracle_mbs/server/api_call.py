'''
@Date: 2025-07-01

Description: This code calls the Ficc API, which retrieves live MBS prices.
'''
import requests

# - calls the API to calculate live MBS price
# Called in main.py/prepare_price_update()
def calculate_price(request_params):

    # url to the Ficc API
    url = "https://us-east1-eng-reactor-287421.cloudfunctions.net/mbs-server"
    try:
        payload = {
            "cusip": request_params['cusip'],
            "amount": request_params['amount'],
            "trade_type": request_params['trade_type'],
            "token": request_params['token']
        }

        response = requests.post(url, json=payload)
        return response.json()
    
    except Exception as e: 
        print(f"API fetch failed: {e}")
        return {"error": str(e)}