// src/components/AboutSection.jsx
import React, { useState, useRef, forwardRef, useImperativeHandle } from 'react';

// Using forwardRef to expose methods to parent components
const AboutSection = forwardRef((props, ref) => {
  const [expanded, setExpanded] = useState(false);
  const sectionRef = useRef(null);

  // Expose the expand method to parent components
  useImperativeHandle(ref, () => ({
    expand: () => {
      setExpanded(true);
      if (sectionRef.current) {
        sectionRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }));

  return (
    <div id="about-section" className="card shadow-sm mb-4" ref={sectionRef}>
      <div className="card-header bg-light">
        <h5 className="card-title mb-0">
          About the Mortgage-Backed Securities Oracle
        </h5>
      </div>
      <div className="card-body">
        <p>
          The <strong>MBS Price Oracle</strong> is a decentralized price feed for Mortgage-Backed Securities powered by <a href="https://ficc.ai" target="_blank" rel="noopener noreferrer">ficc.ai</a> and the Stellar blockchain. This oracle provides transparent, immutable price records for MBS instruments using Soroban smart contracts.
        </p>
        
        {!expanded ? (
          <button 
            className="btn btn-sm btn-outline-primary" 
            onClick={() => setExpanded(true)}
          >
            Learn More
          </button>
        ) : (
          <>
            <h6 className="mt-3">Key Concepts</h6>
            <ul className="mb-4">
              <li><strong>CUSIP</strong> - A unique identifier for each MBS pool (e.g., "36192UMD4"). Each MBS references a specific pool of mortgages.</li>
              <li><strong>Amount</strong> - The face value of securities in thousands (e.g., "100" means $100,000 in MBS). Must be in increments of 5.</li>
              <li><strong>Trade Types</strong>:
                <ul className="mt-1">
                  <li><em>Dealer Dealer (D)</em> – Transactions between institutional dealers</li>
                  <li><em>Dealer Buy (P)</em> – Customer sell price</li>
                  <li><em>Dealer Sell (S)</em> – Customer buy price</li>
                </ul>
              </li>
            </ul>
            
            <h6 className="mt-3">How It Works</h6>
            <ol>
              <li><strong>Connect Wallet</strong> – Use the Freighter wallet to connect to the Stellar network</li>
              <li><strong>Enter CUSIP Number</strong> – The default CUSIP number ("36192UMD4") is for a Fannie Mae MBS, or search for others on <a href="https://www.fanniemae.com" target="_blank" rel="noopener noreferrer">Fannie Mae</a> or <a href="https://www.ginniemae.gov" target="_blank" rel="noopener noreferrer">Ginnie Mae</a></li>
              <li><strong>Set Amount and Trade Type</strong> – Specify the notional value and whether it's a buy, sell, or dealer trade</li>
              <li><strong>Get Live Price</strong> – Click to retrieve real-time price data from ficc.ai's pricing engine</li>
              <li><strong>Confirm Transaction</strong> – Review the network fee and confirm to record the price to the blockchain</li>
              <li><strong>View Price History</strong> – Use the "Latest Blockchain Prices" section to search historical MBS pricing records</li>
            </ol>

            <h6 className="mt-3">Benefits of Blockchain Price Oracle</h6>
            <ul className="mb-4">
              <li><strong>Transparency</strong> – All price data is publicly visible and verifiable</li>
              <li><strong>Immutability</strong> – Once recorded, price information cannot be altered or removed</li>
              <li><strong>Trustlessness</strong> – No reliance on a central authority for pricing</li>
              <li><strong>Accessibility</strong> – Anyone can access historical MBS price data anytime</li>
              <li><strong>Auditability</strong> – Full transaction logs with timestamps for compliance and reporting</li>
            </ul>

            <h6 className="mt-3">FAQ</h6>
            <div className="accordion" id="faqAccordion">
              <div className="accordion-item">
                <h2 className="accordion-header">
                  <button className="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faqOne">
                    What is a Mortgage-Backed Securities Oracle?
                  </button>
                </h2>
                <div id="faqOne" className="accordion-collapse collapse" data-bs-parent="#faqAccordion">
                  <div className="accordion-body">
                    A Mortgage-Backed Securities Oracle is a trusted data feed that supplies real-time pricing information for MBS instruments to blockchain applications. This oracle sources institutional-grade pricing from ficc.ai and records it immutably on the Stellar blockchain.
                  </div>
                </div>
              </div>
              
              <div className="accordion-item">
                <h2 className="accordion-header">
                  <button className="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faqTwo">
                    Why use blockchain for MBS pricing?
                  </button>
                </h2>
                <div id="faqTwo" className="accordion-collapse collapse" data-bs-parent="#faqAccordion">
                  <div className="accordion-body">
                    Blockchain technology enables transparency, immutability, and auditability for MBS price records. This builds trust for reporting, compliance, and DeFi applications linked to Mortgage-Backed Securities.
                  </div>
                </div>
              </div>
              
              <div className="accordion-item">
                <h2 className="accordion-header">
                  <button className="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faqThree">
                    Do I need a Freighter wallet?
                  </button>
                </h2>
                <div id="faqThree" className="accordion-collapse collapse" data-bs-parent="#faqAccordion">
                  <div className="accordion-body">
                    You only need a Freighter wallet if you want to submit new MBS price data to the blockchain. Viewing price data does not require a wallet. <a href="https://www.freighter.app/" target="_blank" rel="noopener noreferrer">Install Freighter</a> to participate in recording prices.
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <p>
                This Oracle is powered by <a href="https://ficc.ai" target="_blank" rel="noopener noreferrer" className="fw-bold">ficc.ai</a>, the leading provider of Mortgage-Backed Securities pricing and analytics. 
                Visit <a href="https://ficc.ai" target="_blank" rel="noopener noreferrer">ficc.ai</a> to learn more about our MBS solutions.
              </p>
              <button 
                className="btn btn-sm btn-outline-secondary" 
                onClick={() => setExpanded(false)}
              >
                Show Less
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
});

export default AboutSection;