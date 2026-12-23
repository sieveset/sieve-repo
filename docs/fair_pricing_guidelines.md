
# Sieve Fair & Anonymous Platform: Operational Guidelines

## 1. Objective

To establish a system that ensures fair global competition and objective, anonymous reviews for all users. This document outlines the operational models for two core challenges: maintaining a double-blind review system and mitigating regional economic disparities in pricing.

---

## 2. Challenge 1: The Portfolio & Profile Neutrality Problem

**The Challenge:** How can Sieve maintain a double-blind review system when portfolios, work experience, and education history often reveal personal details (e.g., name, school, company, or location)?

**The Solution:** An **AI-Powered Profile Sanitization Flow** that creates an intermediate, anonymized version of a professional's profile for the review stage.

### Operational Model for Anonymity

1.  **Profile Ingestion:** When a Professional completes their profile, all potentially identifying information—including their CV, portfolio links (e.g., GitHub, Behance), work experience, and education history—is intercepted by our system before being shown to any reviewer.

2.  **AI Sanitization Flow:** The content is processed by a Genkit AI flow designed to neutralize Personally Identifiable Information (PII)
    *   **Extract & Parse:** The flow scrapes and parses content from all sources.
    *   **Identify & Redact PII:** A language model identifies and redacts or neutralizes sensitive data:
        *   **Names:** "Designed by Jane Doe" becomes "Designed by the Professional."
        *   **Company Mentions:** "Software Engineer at Google" becomes "Software Engineer at a large technology corporation."
        *   **School Names:** "M.S. from Stanford University" becomes "M.S. from a top-tier private research university."
        *   **Contact Details & Links:** All emails, phone numbers, and links to personal sites are stripped out.
    *   **Generate Anonymized Profile:** The flow generates a temporary, sterile, "Sieve Anonymized Profile." This presents the professional's work, skills, and the *quality* of their experience without revealing their identity.

3.  **Anonymous Review:** The Reviewer is **only** given access to this anonymized version. This allows them to assess the quality of the work, the thought process, and the technical skill purely on its merits.

---

## 3. Challenge 2: The Pricing & Regional Imbalance Problem

**The Challenge:** In a global marketplace, a fixed USD amount has different real-world values. Direct USD-based bidding can lead to a "race to the bottom," where professionals from lower-income regions consistently underbid, creating an unbalanced ecosystem.

**The Solution:** A **"Fair Value" Model** that decouples the client's budget from the professional's bid value using an internal point system and PPP-adjusted payouts.

### Pillar 1: Client Budgets Remain in USD
- **Action:** Clients will continue to define their project budgets in US Dollars (e.g., "$1000 fixed price" or "$50-$80/hr").
- **Rationale:** This provides simplicity, transparency, and predictability for clients.

### Pillar 2: Professional Bidding is Done in "Sieve Value Points"
- **Action:** When a client posts a job with a USD budget, Sieve's backend converts this budget into a corresponding number of **Sieve Value Points (SVPs)**. This conversion is based on a baseline rate (e.g., 1 USD = 10 SVP).
- **Action:** Professionals do not see the USD budget. Instead, they see the job's value in SVPs and place their bids in SVPs.
- **Rationale:** This abstracts the bidding process away from a direct currency value. All professionals compete on a neutral, standardized unit of value. A bid of "9,500 SVP" means the same thing competitively whether it comes from a professional in Switzerland or the Philippines.

### Pillar 3: Payouts are Adjusted by Purchasing Power Parity (PPP)
- **Action:** When a professional wins a job and earns SVPs, the final cash payout in their local currency is calculated by converting the SVPs back to a monetary value that is adjusted by their country's **Purchasing Power Parity (PPP) index**.
- **Rationale:** This is the key to leveling the playing field. It ensures that the earnings have a comparable "real-world" value in the professional's local economy.
  - A professional in a **high-cost-of-living** country will have their SVP earnings converted at a higher rate.
  - A professional in a **lower-cost-of-living** country will have their SVP earnings converted at a standard rate, ensuring a strong, competitive local wage without devaluing their skills on a global stage.

### Operational Flow: Example

1.  **Client Posts Job:** A client in the US posts a job with a **$1,000 USD** budget.
2.  **Sieve Converts to SVP:** The platform converts this to **10,000 SVP** (using a 1:10 ratio).
3.  **Bidding Occurs:**
    - Professional A (from San Francisco) sees the 10,000 SVP budget and bids **9,800 SVP**.
    - Professional B (from Lagos) sees the 10,000 SVP budget and bids **9,500 SVP**.
4.  **Client Hires:** The client hires Professional B.
5.  **Payout Calculation:** Professional B completes the work and earns 9,500 SVP.
    - **Payout Logic:** The system converts 9,500 SVP to a USD baseline ($950) and then applies a PPP adjustment factor for Nigeria. The final amount transferred reflects a high-value project in their local economy.
    - **Transparency:** The platform will show the professional an *estimated payout* in their local currency for the SVP amount they are bidding.

---
This document provides the foundational principles for building the required backend logic, AI flows, and UI components to support this fair and anonymous platform model.
