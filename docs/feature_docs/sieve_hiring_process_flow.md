**Sieve Hiring Process Flow**

1. **Job Posting & Talent Notification**

* The client submits a job posting.  
* The system matches the role to relevant talent based on **skills provided during onboarding/registration** and the talent’s job preferences.  
* Matching talent receive an **email notification** to the address they used to register on Sieve**, sent** immediately after the job is posted**.** *(If a talent has opted out of email notifications, they will not receive this message.)*

2. **Talent Application & Pre-Screening**

Talents apply for the role and complete a short, job-category assessment during the application process.

* Assessments are **configured in the admin panel** for each job category.  
* For each applicant, the system **randomly selects 10 questions** from the category’s question bank.  
* Assessments are **based on job category, not experience level**.  
* If you later want experience-level differentiation, you can add an **AI-based layer** that reviews resumes/cover letters and generates tailored questions (noting this would introduce **per-applicant API costs**).

The system pre-screens applicants by filtering out candidates who do not meet the minimum assessment performance threshold.

3. **Reviewer Availability Check**  
* Once a minimum number of applications is received *(e.g., **n \= 5**)*, the system notifies a pool of **pre-vetted reviewers** (both in-house and public) that the role is approaching closure and will soon be ready for review.

**Scenario 1: Standard review launch (capacity met on time)**

* When the job closes *(e.g., **n \= 10** applications received)*, the system emails the **same reviewer pool** that the role is now **open for review**.  
* The **first three reviewers** to start the review process receive **exclusive access** and must complete their reviews within **48 hours**.  
* Once three reviewers have started, access is **closed** for reviewers who did not begin in time.

**Scenario 2: Review capacity not met within 48 hours**

* If **fewer than three reviewers** complete their reviews within **48 hours**, the system re-opens access by notifying the remaining eligible reviewers (those who did not start earlier).  
* Review access remains open until the required number of completed reviews is reached, at which point the system closes review access again.

4. **Review Process Initiation**  
* Once **three reviewers confirm availability**, the system assigns them to the role and prompts them to **complete their reviews within 48 hours**.  
* In the client dashboard, the job status updates from **“To Be Reviewed” → “Under Review.”**  
* **Best-case timeline:** **72 hours (3 days)** total, calculated as **24 hours** for the reviewer availability window \+ **48 hours** for review completion.

**If reviewer completion is insufficient**

* If **fewer than three reviewers** submit completed reviews within the 48-hour window, the system escalates by sourcing and activating additional reviewers, which extends the review cycle.  
* **Worst-case timeline:** **144 hours (6 days)** total, calculated as:  
  * **First cycle:** 24 hours (availability check) \+ 48 hours (review window) \= 72 hours  
  * **Second cycle (escalation):** 24 hours (additional availability check) \+ 48 hours (review window) \= 72 hours  
  * **Total:** 72 \+ 72 \= **144 hours**

**Time Estimates**

* **Best case:** **72 hours (3 days)** to deliver results  
* **Worst case:** **Up to 144 hours (6 days)** if reviewer availability is low (or if escalation is required)

5. **Decision-Making with SSM**  
* The system evaluates reviewer alignment using **SSM (Sieve Statistical Method)** agreement calculations.

**Scenario 1: Strong agreement**

* If agreement meets the predefined threshold, the process stops.  
* Applicant scores are **summarized and ranked**, and the recommended top candidates are delivered to the client.

**Scenario 2: Insufficient agreement**

* If agreement does not meet the threshold, the system engages **two additional reviewers** (bringing the total to **five**) and **recalculates SSM**.  
* The system then uses the **three reviews with the strongest SSM-based alignment** to generate the final **summary and ranking**, which is delivered to the client.

6. **Final Selection & Client Review**  
   Once reviewer agreement meets the predefined threshold, the system forwards the **top-ranked applicants** to the client.  
   The client reviews the shortlist and makes the **final hiring decision**. 

