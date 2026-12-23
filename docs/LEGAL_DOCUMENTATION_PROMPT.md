# Prompt for Legal Counsel: Drafting Legal Documents for Sieve Platform

## 1. Introduction & Goal

**To Legal Counsel:**

We require three comprehensive legal documents for our web platform, "Sieve":
1.  **Terms of Service (T&S)**
2.  **Privacy Policy**
3.  **Cookie Policy**

This document provides a detailed overview of the Sieve platform, its users, and its core functionalities to give you the necessary context to draft these documents. Our goal is to be transparent with our users while ensuring legal compliance and protecting the company.

---

## 2. What is Sieve?

**Sieve** is a merit-based hiring platform designed to eliminate bias from the hiring process. It connects businesses (**Clients**) with skilled individuals (**Professionals**) through a system of anonymous peer review and AI-powered vetting. A third user group, expert **Reviewers**, evaluates the skills of Professionals.

**Core Value Proposition:**
*   **Objectivity:** Candidates are judged on proven skills, not resumes or demographics.
*   **Fairness:** Anonymization and statistical validation (OCCC) are used to ensure unbiased reviews.
*   **Efficiency:** We automate the screening process to deliver a shortlist of top candidates quickly.

---

## 3. User Roles & Data Collection

The platform has three main user roles:

### A. Clients (Businesses)
*   **Goal:** To hire skilled professionals for projects.
*   **Actions:**
    *   Create accounts (company name, contact person, email, billing info).
    *   Post detailed job descriptions (skills, scope, budget).
    *   Pay a 10% commitment fee via Stripe or PayPal to post a job.
    *   Receive a shortlist of vetted, anonymous candidates.
    *   Interview candidates via in-app video/audio calls.
    *   Offer contracts and pay the remaining balance.
*   **Data Collected:** Company information, personal name, email, payment information (processed by Stripe/PayPal), job post details, communication logs.

### B. Professionals (Candidates)
*   **Goal:** To find work based on their skills.
*   **Actions:**
    *   Create accounts (name, email, password, location, phone number).
    *   Complete a detailed profile, including uploading a CV/resume and creating a professional bio.
    *   Apply for jobs, which requires passing an AI-generated skills assessment quiz.
    *   Have their profiles (CV, bio, portfolio) sanitized by AI to remove PII before being sent for review.
    *   Get scored and ranked by peer Reviewers and our AI system.
    *   If shortlisted, participate in interviews and receive job offers.
*   **Data Collected:** Name, email, location, phone, CV/resume content, portfolio links/files, skills test results, user-generated bio, communication logs.

### C. Reviewers (Peer Experts)
*   **Goal:** To earn money by evaluating the skills of Professionals.
*   **Actions:**
    *   Apply to become a reviewer; their expertise is vetted by Sieve admins.
    *   Get assigned to review a batch of anonymous candidates for a specific job.
    *   Score candidates based on a predefined rubric.
    *   Get paid for their review services, contingent on their scores being statistically consistent with other reviewers.
*   **Data Collected:** Same as Professionals, plus their review scores and feedback provided for candidates.

---

## 4. Key Platform Mechanics with Legal Implications

### A. Anonymization & AI Sanitization
*   **Process:** When a Professional applies for a job, their CV and bio are processed by a Genkit (Google AI) flow. This flow identifies and redacts/neutralizes Personally Identifiable Information (PII) like names, company names, university names, and contact details.
*   **Purpose:** To create an "Anonymized Profile" for the double-blind peer review process.
*   **Legal Questions:**
    *   How do we disclose this AI processing to users in the Privacy Policy?
    *   What are our responsibilities if the sanitization fails and PII is accidentally exposed to a reviewer?
    *   What are the data processing terms with our AI provider (Google)?

### B. Statistical Peer Review & OCCC
*   **Process:** A panel of 3-5 human Reviewers scores a batch of 10+ anonymous candidates. We use a statistical algorithm called the **Overall Concordance Correlation Coefficient (OCCC)** to measure the level of agreement between reviewers.
*   **High Agreement (OCCC ≥ 0.7):** The review is considered valid.
*   **Low Agreement (OCCC < 0.7):** The system automatically engages two additional reviewers to find a more reliable consensus.
*   **Legal Questions:**
    *   How should the T&S describe this process, especially the fact that a reviewer's payment may be contingent on their statistical alignment?
    *   What is our liability if a candidate feels they were unfairly scored?

### C. AI Shadow Vetting System
*   **Process:** In parallel with human reviewers, a panel of 5 different AI models (from Google, OpenAI, DeepSeek, Mistral, Cohere) also reviews and ranks the same candidates.
*   **Current Purpose:** For data collection and benchmarking against human reviewers. The results are only visible to Sieve admins and do not currently affect the hiring outcome.
*   **Future Purpose:** This system may eventually augment or replace the human review process.
*   **Legal Questions:**
    *   How must we disclose the use of these third-party AI models for candidate evaluation in our Privacy Policy?
    *   What are our data sharing obligations and liabilities with each of these AI providers?
    *   How do we handle user data rights (e.g., right to be forgotten) when data is processed by these external models?

### D. Payments & Transactions
*   **Flow:**
    1.  **Client:** Pays a 10% commitment fee to post a job (via Stripe/PayPal).
    2.  **Client:** Pays the remaining 90% upon hiring a candidate.
    3.  **Sieve:** Takes a platform service fee from the total payment.
    4.  **Professional & Reviewers:** Are paid out from the remaining funds.
*   **Features:** Users have an internal wallet. Payouts can be made to bank accounts (via Stripe Connect) or PayPal.
*   **Legal Questions:**
    *   Terms must clearly define all fees (commitment, service, payout).
    *   Clarify our role as a payment intermediary, not a bank.
    *   Define policies for refunds, disputes, and chargebacks.
    *   Specify terms for Stripe Connect and PayPal integrations.

### E. User-Generated Content & Communication
*   **Features:** In-app messaging and peer-to-peer WebRTC audio/video calls between Clients and shortlisted Professionals.
*   **Content:** Users upload CVs, portfolios, and create job descriptions and bios.
*   **Legal Questions:**
    *   Who owns the intellectual property of uploaded content (portfolios, etc.)? What license does the user grant Sieve?
    *   Our T&S needs a strong Acceptable Use Policy for communications.
    *   What is our liability for content shared or statements made during calls? Are calls recorded? (Currently, no).

---

## 5. Specific Guidance for Each Document

### A. For the Terms of Service
Please draft terms covering:
*   **User Roles & Responsibilities:** Clear definitions for Clients, Professionals, and Reviewers.
*   **Account Security:** User responsibility for their credentials.
*   **Payment & Fee Structure:** Detailed breakdown of all fees, payment flow, and refund policy.
*   **Intellectual Property:** Ownership of user-generated content and the license granted to Sieve.
*   **Code of Conduct:** Prohibited activities and professional communication standards.
*   **Dispute Resolution:** The process for handling disagreements between users (e.g., Client and Professional).
*   **Termination:** Conditions under which Sieve or a user can terminate an account.
*   **Limitation of Liability & Disclaimers:** Clarifying Sieve's role as a platform, not an employer or contracting party.

### B. For the Privacy Policy
Please draft a policy that is GDPR and CCPA compliant, addressing:
*   **Data Collection:** What specific data is collected for each user type and at what stage (registration, job application, etc.)?
*   **Use of Data:** How we use this data to provide our services, including for the anonymization and AI vetting processes.
*   **Data Sharing with Third Parties:**
    *   Explicitly list the types of third parties we share data with (Payment processors: Stripe, PayPal; AI Providers: Google, OpenAI, etc.; Notification services: OneSignal).
    *   Clarify what data is shared with each (e.g., anonymized data for AI review).
*   **User Rights:** How users can access, correct, or delete their data.
*   **Data Security & Retention:** Our security measures and how long we store user data.
*   **International Data Transfers:** Acknowledge that data will be processed in the US.

### C. For the Cookie Policy
Please draft a policy covering:
*   **What Cookies Are:** A simple explanation.
*   **Types of Cookies We Use:**
    *   **Essential:** For login sessions, security, etc.
    *   **Performance/Analytics:** (e.g., Google Analytics) to understand platform usage.
    *   **Marketing/Targeting:** If any.
*   **Third-Party Cookies:** Cookies set by services like Stripe, PayPal, or any analytics tools.
*   **Managing Cookies:** How users can control or opt-out of cookies through their browser settings and through our consent mechanism.
*   **Consent Banner:** We will need a compliant cookie consent banner.

Please let me know if you require any further clarification on the platform's functionality.