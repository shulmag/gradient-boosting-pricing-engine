/*
 *  @Date: 2025-07-01
 *
 *  Description: This file renders the main UI and handles the majority of frontend functionality
 *  Inspired by/copied from: https://github.com/Ficc-ai/ficc/blob/dev/blockchain/frontend/src/App.jsx
 *
 *  NOTE: The functionality to search and render blockchain history is located in:
 *        /oracle-mbs/frontend/src/components/BlockchainPrices.jsx
 *  NOTE: To connect to a local server, uncomment the correct API_BASE_URL (and make sure the server is running locally!)
 *
 */
import React, { useState, useRef} from 'react';
import axios from 'axios';

// Bootstrap & Icon Imports
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

// Component Imports
import DashboardHeader from './components/DashboardHeader';
import AboutSection from './components/AboutSection';
import FiccBanner from './components/FiccBanner';
import BlockchainPrices from './components/BlockchainPrices';
import FeeConfirmationModal from './components/FeeConfirmationModal';
//import EulaModal from './components/EulaModal';  commented out for now
import WalletErrorMessage from './components/WalletErrorMessage';
import { getAuth, signInWithCustomToken } from "firebase/auth";
import { app } from "./firebase";

// Stellar / Freighter Imports
import * as freighter from '@stellar/freighter-api';
import { isConnected, requestAccess, getAddress } from '@stellar/freighter-api';

// API Configuration
// For GCP
 export const API_BASE_URL = 'https://mbs-oracle-964018767272.us-central1.run.app';

// For local server
// export const API_BASE_URL = 'http://localhost:5001'; 

const API_ENDPOINTS = {
  UPDATE_PRICE: `${API_BASE_URL}/get_and_update_price`,
  PREPARE_PRICE_UPDATE: `${API_BASE_URL}/prepare_price_update`,
  SUBMIT_TRANSACTION: `${API_BASE_URL}/submit_transaction`,
  GET_CUSTOM_TOKEN: `${API_BASE_URL}/get_custom_token`
};

// Text conversion for trade_type
const TRADE_TYPE_OPTIONS = [
  { key: 'dealer_dealer', text: 'Dealer-Dealer' },
  { key: 'dealer_buy', text: 'Dealer Buy' }, 
  { key: 'dealer_sell', text: 'Dealer Sell' },
];

// Style imports
import './App.css';
import { formatDateET } from './utils/dateUtils';

function App() {
  const [cusip, setCusip] = useState('36192UMD4');  // Default CUSIP 36192UMD4
  const [quantity, setQuantity] = useState('100');  // Default quantity of 100(K)
  const [tradeType, setTradeType] = useState('dealer_dealer');
  const [apiResult, setApiResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [walletError, setWalletError] = useState(null);

  // Stellar states
  const [stellarAccount, setStellarAccount] = useState(null);
  const [estimatedFees, setEstimatedFees] = useState(null);
  const [showFeeConfirmation, setShowFeeConfirmation] = useState(false);
  const [transactionXdr, setTransactionXdr] = useState(null);
  const [priceData, setPriceData] = useState(null);

  // const [eulaAccepted, setEulaAccepted] = useState(
  //   localStorage.getItem('eulaAccepted') === 'true'
  // );

  // Reference to the AboutSection component
  const aboutSectionRef = useRef(null);

  // Function to expand the AboutSection
  const handleHowItWorksClick = () => {
    if (aboutSectionRef.current) {
      aboutSectionRef.current.expand();
    }
  };

  
  function timeoutPromise(ms) {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Connection request timed out')), ms);
    });
  }
  
  /* 
   * - Connects the user's browser session to their Freighter Wallet
   * - Gets back wallet address. Ex) GAXZ5...6QVLI
   */
  async function handleConnectWallet() {
    
    try {
      let connected = await isConnected();
      console.log("Connected status:", connected);
  
      // if not connected --> allow login to wallet
      if (!connected.isConnected) {
        console.log("Not connected, requesting access with timeout...");
        try {
          // Race between the access request and a 1-second timeout
          const accessResult = await Promise.race([
            requestAccess(),
            timeoutPromise(1000) // 1 second timeout
          ]);
          
          if (accessResult.address == "") {
            setWalletError("Please log in to Freighter Wallet.");
          } else {
            setStellarAccount(accessResult.address);
            console.log("Wallet address obtained:", addressResult.address)
          }
        } catch (accessErr) {
          console.error("Access request failed:", accessErr);
          
          if (accessErr.message === 'Connection request timed out') {
            setWalletError({
              type: 'timeout',
              message: "Wallet connection timed out"
            });
          } else {
            setWalletError(`Wallet connection failed: ${accessErr.message}`);
          }
        }
      } else { // if already connected --> fetch wallet address
        console.log("Connected, checking if allowed...");
        const allowedResult = await freighter.isAllowed();
        console.log("isAllowed returned:", allowedResult);
  
        if (!allowedResult.isAllowed) {
          console.log("Not allowed, setting allowed...");
          const setAllowedResult = await freighter.setAllowed();
          console.log("setAllowed returned:", setAllowedResult);
        }
  
        const addressResult = await getAddress();
        if (addressResult.address == "") {
          setWalletError("Please log in to Freighter Wallet.");
        } else {
          setStellarAccount(addressResult.address);
          console.log("Wallet address obtained:", addressResult.address)
        }
      }
    } catch (err) {
      console.error("Connection error:", err);
      setWalletError(`Wallet connection failed: ${err.message}`);
    }
  }

  /* 
   * - Connects to the server which fetches mbs live price (use Firebase custom token) 
   * - Calculates transaction fee
   * - Prepares unsigned transaction
   * - Updates states as a result
   */
  async function handleGetAndUpdatePrice() {

    // Check for wallet connection
    if (!stellarAccount) {
      setError("Please connect your wallet first");
      return;
    }

    setLoading(true);
    setError(null);

    try {

      // Create Firebase token
      const customTokenResponse = await axios.post(API_ENDPOINTS.GET_CUSTOM_TOKEN, {});
      const customToken = customTokenResponse.data.token; // data.token gets just the string of the token 
      const auth = getAuth(app);
      await signInWithCustomToken(auth, customToken);
      const idToken = await auth.currentUser.getIdToken();
      console.log("Firebase custom token created:", idToken);

      // Prepares unsigned transaction
      const prepareResponse = await axios.post(
        API_ENDPOINTS.PREPARE_PRICE_UPDATE,
        {
          cusip: cusip,
          amount: parseInt(quantity, 10),
          trade_type: tradeType,
          token: idToken,
          public_key: stellarAccount
        }
      );

      console.log("Transaction prepared: ", prepareResponse);
      console.log("Estimated fees: ", prepareResponse.data.estimated_fees)
      if (prepareResponse.data.status === 'success') {
        setEstimatedFees(prepareResponse.data.estimated_fees);
        setTransactionXdr(prepareResponse.data.transaction_xdr);
        setPriceData(prepareResponse.data.price_data);
        setShowFeeConfirmation(true);
      } else {
        throw new Error(prepareResponse.data.error || 'Failed to prepare transaction');
      }
    } catch (err) {
      console.error('Error preparing transaction:', err);
      setError(err.response?.data?.error || err.message || 'Error preparing transaction');
    } finally {
      setLoading(false);
    }
  }

  /*
   *  - Confirms and signs the prepared transaction using Freighter
   *  - Submits the transaction to blockchain
   *  - Shows result on UI
   */
  async function handleTransactionConfirm() {
    setLoading(true);
    try {
      const networkInfo = await freighter.getNetwork();
      console.log("Current network:", networkInfo);
      
      // Sign transaction
      const signResult = await freighter.signTransaction(
        transactionXdr,
        { networkPassphrase: networkInfo.networkPassphrase }
      );
      console.log(signResult);
      
      if (!signResult.signedTxXdr) {
        throw new Error("Failed to get signed transaction from Freighter");
      } else {
        console.log("Transaction signed: ", signResult);
      }

      // Submit transaction
      const response = await axios.post(API_ENDPOINTS.SUBMIT_TRANSACTION, {
        signed_xdr: signResult.signedTxXdr,
        price_data: {
          cusip: cusip,
          price: priceData.price,
          amount: parseInt(quantity, 10),
          trade_type: tradeType
        }
      });

      console.log("Transaction submitted:", response);

      if (response.data.status === 'success') {
        setApiResult({
          cusip: cusip,
          history: [
            {
              timestamp: Math.floor(Date.now() / 1000),
              price: priceData.price,
              amount: parseInt(quantity, 10),
              trade_type: tradeType,
              transaction_hash: response.data.transaction_hash
            }
          ]
        });
        setShowFeeConfirmation(false);
      } else {
        throw new Error(response.data.error || 'Transaction failed');
      }
    } catch (err) {
      console.error('Transaction error:', err);
      setError(`Transaction failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  // Probably not required for MBS pricing
  // const handleEulaAccept = () => {
  //   setEulaAccepted(true);
  //   localStorage.setItem('eulaAccepted', 'true');
  // };

  /**
   * The main UI layout:
   * - DashboardHeader for wallet connection.
   * - Form for entering CUSIP, quantity(amount), and trade type.
   * - Buttons to search and get live price.
   * - Conditionals showing loading, error messages, or results.
   * - Fee confirmation modal if needed.
   * - BlockchainPrices component --> handles searching blockchain prices
   */
  return (
    <div className="min-vh-100 d-flex flex-column">
      <DashboardHeader 
        isWalletConnected={!!stellarAccount}
        onConnectWallet={handleConnectWallet}
        walletAddress={stellarAccount ? 
          `${stellarAccount.slice(0, 4)}...${stellarAccount.slice(-4)}` : 
          ''}
        onHowItWorksClick={handleHowItWorksClick}
      />

      <main className="flex-grow-1 py-4">
        <div className="container px-2 px-sm-3 px-md-4">
          <div className="row justify-content-center">
            <div className="col-lg-10">
              {/* Banner with proper spacing */}
              <div className="mb-4">
                <FiccBanner />
              </div>
              
              <AboutSection ref={aboutSectionRef} />
              
              {/* Form Card */}
              <div className="card shadow-sm mb-4">
                <div className="card-header bg-light">
                  <h5 className="card-title mb-0">Mortgage-Backed Securities Price Information</h5>
                </div>
                
                <div className="card-body">
                  <WalletErrorMessage 
                    error={walletError} 
                    isConnected={!!stellarAccount} 
                  />

                  <div className="row g-3">
                    {/* CUSIP Input with explanation - full width on mobile */}
                    <div className="col-12 col-md-6">
                      <label htmlFor="cusipInput" className="form-label">
                        CUSIP
                        <i className="bi bi-info-circle ms-2" title="9-character identifier for the municipal bond"></i>
                      </label>
                      <input
                        id="cusipInput"
                        type="text"
                        className="form-control"
                        style={{ fontSize: '0.9rem' }}
                        placeholder="Enter 9-character CUSIP"
                        value={cusip}
                        onChange={(e) => setCusip(e.target.value)}
                      />
                      <div className="form-text">
                        <small>9-character identifier for Mortgage-Backed Securities</small>
                        <br />
                        <a 
                          href="https://capitalmarkets.fanniemae.com/mortgage-backed-securities" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary"
                        >
                          {/* <small>Search for MBS pools on Fannie Mae or Ginnie Mae<i className="bi bi-box-arrow-up-right"></i></small> */}
                        </a>
                      </div>
                    </div>

                    {/* Quantity Input with explanation - full width on mobile */}
                    <div className="col-12 col-md-6">
                      <label htmlFor="quantityInput" className="form-label">
                        Amount
                        <i className="bi bi-info-circle ms-2" title="Number of bonds"></i>
                      </label>
                      <input
                        id="quantityInput"
                        type="number"
                        className="form-control"
                        style={{ fontSize: '0.9rem' }}
                        placeholder="Enter quantity in thousands"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        min="5"
                        step="5"
                        inputMode="numeric"
                      />
                      <div className="form-text">
                        <small>In thousands (e.g., 100 = $100,000). Must be multiples of 5.</small>
                      </div>
                    </div>

                    {/* Move MostActiveCusipBadge outside the columns */}
                    {/* <div className="col-12 mt-2">
                      <div className="px-0">
                        <MostActiveCusipBadge 
                          onSelectCusip={(selectedCusip) => setCusip(selectedCusip)} 
                          className="mt-2"
                        />
                      </div>
                    </div> */}

                    {/* Trade Type Selector */}
                    <div className="col-12">
                      <label htmlFor="tradeTypeSelect" className="form-label">Trade Type</label>
                      <select
                        id="tradeTypeSelect"
                        className="form-select"
                        value={tradeType}
                        onChange={(e) => setTradeType(e.target.value)}
                      >
                        <option value="dealer_dealer">Dealer-Dealer</option>
                        <option value="dealer_buy">Dealer Buy</option>
                        <option value="dealer_sell">Dealer Sell</option>
                      </select>
                    </div>

                    {/* Action Buttons */}
                    <div className="col-12 d-grid gap-2">
                      {/* Get Live Price Button (primary action) */}
                      <button
                        className="btn btn-primary btn-lg"
                        onClick={handleGetAndUpdatePrice}
                        disabled={loading || !cusip || !quantity || !stellarAccount}
                      >
                        {loading ? (
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          />
                        ) : (
                          <i className="bi bi-graph-up-arrow me-2"></i>
                        )}
                        Get Live Price
                      </button>
                      
                      <div className="alert alert-light mb-0">
                        <i className="bi bi-info-circle me-2"></i>
                        <small>To view existing prices, use the "Search Blockchain" option in the Latest Blockchain Prices section below.</small>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Loading Indicator */}
              {loading && (
                <div className="text-center my-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {error && (
                <div className="alert alert-danger" role="alert">
                  <i className="bi bi-exclamation-triangle me-2"></i>
                  {error}
                </div>
              )}

              {/* Results Table */}
              {apiResult && (
                <div className="card shadow-sm mb-4">
                  <div className="card-header bg-light">
                    <h5 className="card-title mb-0">
                      Search Results for {apiResult.cusip}
                    </h5>
                  </div>
                  <div className="card-body">
                    <div className="table-responsive">
                      <table className="table table-striped table-hover">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Price</th>
                            <th>Amount (000s)</th>
                            <th>Trade Type</th>
                          </tr>
                        </thead>
                        <tbody>
                          {/* If the history array is present, we map over it */}
                          {apiResult.history ? (
                            apiResult.history.map((item) => (
                              <tr key={item.transaction_hash || Math.random()}>
                                <td>
                                  {formatDateET(item.timestamp)}
                                </td>
                                <td>
                                  $
                                  {item.price?.toFixed(3) || 'N/A'}
                                </td>
                                <td>
                                  {item.amount?.toLocaleString() || 'N/A'}
                                </td>
                                <td>
                                  {item.trade_type ? TRADE_TYPE_OPTIONS.find(
                                        (opt) => opt.key === item.trade_type
                                            )?.text || item.trade_type
                                                : 'N/A'}
                                </td>
                              </tr>
                            ))
                          ) : (
                            // If no history, display single data row
                            <tr>
                              <td>{formatDateET(Date.now() / 1000)}</td>
                              <td>
                                {apiResult.stored_data?.price != null
                                  ? `$${apiResult.stored_data.price.toFixed(3)}`
                                  : 'N/A'}
                              </td>
                              <td>
                                {apiResult.stored_data?.amount != null
                                  ? apiResult.stored_data.amount.toLocaleString()
                                  : 'N/A'}
                              </td>

                              <td>
                                {apiResult.stored_data?.trade_type || 'N/A'}
                              </td>
                              {/* <td>
                                {apiResult.stored_data?.yield != null
                                  ? `${apiResult.stored_data.yield.toFixed(3)}%`
                                  : 'N/A'}
                              </td> */}
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}


              {/* Displays a paged list of blockchain prices */}
              <BlockchainPrices 
                initialLimit={10}
                publicKey={stellarAccount}
                onSearchResult={(result) => {
                  setApiResult(result);
                  // Optionally scroll to the results section if it exists
                  setTimeout(() => {
                    const resultsElement = document.getElementById('search-results');
                    if (resultsElement) {
                      resultsElement.scrollIntoView({ behavior: 'smooth' });
                    }
                  }, 100);
                }}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Fee Confirmation Modal */}
      {/* Gets you to the Transaction page for you to sign*/}
      <FeeConfirmationModal
        show={showFeeConfirmation}
        fees={estimatedFees}
        priceData={priceData}
        onConfirm={handleTransactionConfirm}
        onCancel={() => setShowFeeConfirmation(false)}
        isLoading={loading}
      />

      {/* <EulaModal 
        show={!eulaAccepted} 
        onAccept={handleEulaAccept} 
      /> */}
    </div>
  );
}

export default App;