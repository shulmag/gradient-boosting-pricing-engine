'''
- Created: 2025-07-23
- Edited date: 2025-07-25

Description: This is the test code to test mbs/cloud_functions/mbs-automated-training/main.py. It is useful when checking for model MAE for specific date range.
'''
from main import get_old_and_new_data, process_data, train_model, compare_mae_to_currently_deployed_model
from datetime import datetime
from zoneinfo import ZoneInfo 
from dateutil.relativedelta import relativedelta
import pickle

# This is used later to name files correctly. Ex) model_1_month_data.pkl --> 1 month worth of data
from auxiliary_variables import START_DATE_IN_TRAINING_DATA, now

old_df, new_df, _ = get_old_and_new_data(get_new_data=True)   # Set to False if you want to only use existing processed pickle

# Check that there are no date overlaps 
print("old", old_df)
print("new", new_df)

processed_df = process_data(training_df=new_df, old_training_df=old_df)

print("\n Processed Data Sample:")
print(processed_df)

# Check that the amount of data used for training is restrained using threshold
print("Min execution date:", processed_df['execution_date_time'].min())
print("Max execution date:", processed_df['execution_date_time'].max())

# Check that the cancelled trades are removed before model training
# *** No cancelled trades are stored in the first place, but maybe needed later once the data gets larger ***
# print("Here are the list of non-cancelled trades: ", processed_df[processed_df['mbs_message_type'] == 1])
# print("----------------------")
# print("Here are the list of cancelled trades (should be empty): ", processed_df[processed_df['mbs_message_type'] == 2])
# print("----------------------")

# Check that the data is sorted by dissemination date
# Result will be printed out in main.py. Make sure the result matches with the following query running in BigQuery (change dates accordingly):
'''
SELECT
  cusip,
  execution_date_time,
  last_sale_price,
  trade_type,
  trade_id,
  dissemination_date,
  message_seq_number,
  mbs_message_type
FROM (
  SELECT *,
         ROW_NUMBER() OVER (
           PARTITION BY trade_id, cusip
           ORDER BY dissemination_date DESC, message_seq_number DESC
         ) AS row_num
  FROM `eng-reactor-287421.mbs_auxiliary_views.mbs_materialized_trade_history`
  WHERE execution_date_time >= '2025-06-23'
    AND mbs_message_type != 2
)
WHERE row_num = 1
ORDER BY execution_date_time DESC
LIMIT 1000
'''

# ---- Train model ----
lightgbm_model, (_, X_test, y_test) = train_model(processed_df, return_test_set=True)
new_model_is_more_accurate_than_previous_model = compare_mae_to_currently_deployed_model(lightgbm_model, X_test, y_test) # check if its better than the current model

lightgbm_model_filename = f'model_{now.month - START_DATE_IN_TRAINING_DATA.month}_month_data.pkl'
with open(lightgbm_model_filename, 'wb') as f:
  pickle.dump(lightgbm_model, f)    # save the model locally for testing purposes
  print(f'Model saved to {lightgbm_model_filename}')


