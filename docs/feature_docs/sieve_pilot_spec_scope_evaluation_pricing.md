# **Sieve Pilot Spec: Scope, Evaluation & Pricing**

Sep 26, 2026 

## **Scope**

Sieve delivers a vetted, ranked shortlist and a warm introduction. Its service stops there for the MVP. Sieve does not hold funds, process payments between client and professional, or manage the working relationship.

**The deliverable:**

* A ranked shortlist of 3 candidates.  
* For each shortlisted candidate: aggregated rubric results (which you have from 9/18/26 email), a combined rationale, strengths and risks, and the final Sieve ranking.  
* Availability confirmed before delivery. Sieve checks that each shortlisted candidate is still available and within budget. Anyone who is not, is replaced by the next-ranked candidate.  
* An introduction message that shares contact details with both sides at the same time.

Individual reviewer scores and rankings are not shown to the client (Segun, we can debate this). Sieve keeps them internally for auditability, agreement analysis and methodology development.

**Where Sieve's responsibility ends:** when the shortlist is delivered and the introductions are sent. What client and professional agree, and how they pay each other, is between them (this is just for the MVP, for the fully matured Sieve, work should be able to be completed on Sieve). The terms of service state that Sieve is not a party to the client–professional contract, not an employer, and not responsible for the work performed.

**Why Sieve does not handle payments between the parties:**

1. Holding client funds for third parties is regulated.  
2. It exposes Sieve to chargebacks and disputes over work quality.  
3. It adds little to nothing to what the pilot must test: whether an expert-reviewed shortlist beats what clients find on their own.

Because Sieve charges for the shortlist, not a share of the deal, Sieve does not need to see what the client pays the professional, at least for now, for the MVP.

*Because Sieve charges for the evaluation and shortlist rather than taking a share of the transaction, Sieve does not need visibility into compensation to price or deliver its service. Sieve may, with appropriate consent, collect compensation and hiring outcomes for research and product measurement. Blinded evaluation may help separate demonstrated capability from geography, pedigree, visibility, and willingness to underbid. A professional who consistently ranks highly can carry stronger evidence of capability into compensation negotiations, regardless of where they are located.*

**Follow-up:** 30 days after delivery, Sieve asks the client whether they hired and how it went. This is for measuring quality, not an ongoing service.

## **Long-term product architecture: Proof and Reputation**

The pilot produces a role-specific evaluation and ranked shortlist, but Sieve is being built toward a broader technical system for generating role-specific proof of capability and longitudinal professional Reputation from structured peer evidence.

Qualified peers independently assess role-relevant evidence, panel-level agreement is tested before a ranking is produced, and agreement-supported *rankings can accumulate across comparable evaluations, different reviewer panels, and different contexts over time.*

**Proof:** role-specific evidence of what a professional can demonstrate.

**Reputation:** the longitudinal record that emerges from repeated, agreement-supported proof.

This distinction should guide MVP design. Sieve should preserve the structure needed to compare evaluations over time, including role and domain taxonomy, rubric results, reviewer metadata, agreement measures, evaluation context, timestamps, and the underlying evidence trail. The long-term objective is portable professional Reputation grounded in repeated evidence of capability rather than primarily in social visibility, generic ratings, employer history, or school pedigree.

## **Evaluation workflow**

All applicants take the screening questions. Only those who pass reach the Reviewer Panel (RP).

Applicants (\~30) → screening questions → 5–12 candidates → 3-reviewer panel → agreement analysis → ranked top 3, with availability reconfirmed.

The screen keeps unqualified applicants away from the RP. The RP decides which of the qualified candidates are strongest.

| Component | Standard |
| :---- | :---- |
| Applicants | \~30 or more |
| Screening | Qualifications, availability, rate fit, and basic domain-knowledge questions any qualified candidate should know |
| Screening questions | From a Sieve-maintained bank. Clients may suggest questions, but Sieve approves them before use. |
| Candidates reaching the RP | 5 minimum, 12 maximum (as I think \>12 can be fatiguing) |
| Reviewer Panel | 3 independent reviewers, each scoring every candidate (if agreement is low, then 2 more) |
| Expected reviewer workload | Typically, about 2–3 hours per panel. Highly technical or evidence-intensive evaluations may require additional time and should be classified and priced accordingly. |
| Agreement analysis | Combines the three independent evaluations. If agreement is below the predefined threshold, Sieve adds 2 additional independent reviewers. From the resulting 5 reviews, Sieve identifies the 3-reviewer subset with the highest agreement under the predefined agreement methodology and uses that subset to support the final ranking. |
| Deliverable | Ranked top 3, with availability reconfirmed |

If 5–12 candidates pass screening, the Reviewer Panel goes ahead. If fewer than 5 pass, Sieve extends the application window once. If there are still fewer than 5, the client chooses either to go ahead with the smaller pool, with that limitation disclosed, or to take a full refund.

Publicly, the screen is described as a baseline qualification screen, not a skills assessment.

## **When to charge**

Sieve charges the full evaluation fee upfront, when the job is published to applicants.

The client is paying for Sieve's evaluation process and ranked shortlist, not for a successful hire. Charging upfront means reviewers can be paid for completed work even if the client decides not to hire. It also discourages postings that aren't serious.

## **Reviewer compensation**

Reviewer compensation is built into the evaluation fee. It is set by the level and demands of the evaluation, not as a percentage of the client's job budget (Segun, we can debate this too).

| Panel tier | Used for | Effective rate | Typical Reviewer pay |
| :---- | :---- | :---- | :---- |
| Standard | Lower-complexity or lower-seniority roles | \~\$60/hr | \~\$155 |
| Senior | Senior, highly specialized or high-responsibility roles | \~\$100/hr | \~\$260 |

Contract value or salary can help decide the tier, but pay depends on the expertise and effort required. A \$20,000 contract and a \$180,000 annual position do not automatically lead to proportionally different reviewer payments. They may need different tiers because of the expertise and responsibility involved. Using the standard tier as an example, the minimum panel fee is 155\*3 \= \$465 and the maximum is \$155\*5 \= \$775. 

Reviewers are paid once their completed evaluation has been submitted and accepted by Sieve. A reviewer who does not complete the assigned evaluation is replaced and is not paid for the incomplete assignment.

### **Low-agreement contingency**

A Reviewer Panel begins with 3 independent reviewers. For the Standard tier, the base reviewer cost is about \$465 (3 × \$155). For the Senior tier, the base reviewer cost is about \$780 (3 × \$260).

If the initial panel does not reach the required level of agreement, Sieve brings in 2 additional independent reviewers. From the resulting 5 reviews, Sieve identifies the 3-reviewer subset with the highest agreement under the predefined agreement methodology and uses that subset to support the final ranking. This increases the reviewer cost to a maximum of about \$775 for a Standard panel and \$1,300 for a Senior panel. The client is not charged an additional fee when this happens. The evaluation fee should therefore include an allowance for the expected frequency of low-agreement panels. During the pilot, Sieve will record how often the 2 additional reviewers are required and recalibrate that allowance from actual data.

A standard Sieve evaluation priced at roughly **\$895–\$995** is reasonable for the professional and technical roles Sieve is targeting, particularly when compared with the cost of traditional recruiting. One of the reasons Sieve was conceived was the founder’s experience hiring statisticians, where recruiting agencies were quoting fees of roughly 25% of first-year compensation. For a statistician expected to earn **\$150,000–\$180,000 annually**, that equates to approximately **\$37,500–\$45,000** in recruiting fees. By comparison, a \$995 Sieve evaluation represents about **5.0%** of a \$20,000 contract, **2.0%** of a \$50,000 contract, **0.7%** of a \$150,000 annual role, **and 0.6%** of a \$180,000 annual role**.**  Sieve should not price as a percentage of compensation, but these figures provide a useful sanity check: for higher-value technical and professional roles, paying around \$1,000 for a structured, expert-reviewed, agreement-supported shortlist can be economically modest relative to both the value of the hire and the cost of conventional recruiting.

*Traditional recruiters may charge 20–25% or more of first-year salary for specialized hires. Sieve is not offering the same service, but the comparison provides useful economic context: for a \$150,000–\$180,000 technical role, spending about \$1,000 on a structured expert evaluation represents a small fraction of the cost employers already accept for external recruiting.*

## **Refund rules**

| Situation | Refund |
| :---- | :---- |
| Sieve cannot deliver the agreed shortlist | Full |
| Client cancels before Reviewer Panel work begins | Full |
| Client cancels after Reviewer Panel work begins | None |
| Client receives the shortlist but does not hire | None |

"Reviewer Panel work begins" means screening has closed and the candidates who passed have been released to the Reviewer Panel. "Sieve cannot deliver" means fewer than 5 candidates passed screening after one extension, and the client chose a refund over going ahead with the smaller pool. Sieve absorbs the payment-processing costs of any refund. At 2.9% \+ \$0.30, that is about \$29 on a \$1,000 fee. If charging the full fee upfront turns out to be a significant barrier during the pilot, Sieve can later test a split-payment model. Full upfront payment remains the default.

## **How the evaluation fee is derived**

The fee is worked out backwards from what the evaluation costs to deliver. It does not depend on the value of the job.

Evaluation fee − reviewer compensation − payment and operating costs \= Sieve's gross margin

Working backwards from a target contribution: Fee \= (Reviewer cost \+ Operating cost \+ Target contribution \+ \$0.30) ÷ 0.971

Expected reviewer cost \= base 3-reviewer cost \+ (probability of low agreement × cost of 2 additional reviewers).

**Assumptions:**

* Standard panel reviewer cost: \$465 for the initial 3-reviewer panel. If 2 additional reviewers are required because agreement is low, the reviewer cost increases to a maximum of \$775.  
* Senior panel reviewer cost: \$780 for the initial 3-reviewer panel. If 2 additional reviewers are required because agreement is low, the reviewer cost increases to a maximum of \$1,300.  
* Operating cost: about \$75 per evaluation, made up of about \$60 of Sieve staff time and a \$15 reserve for refund costs and, if adopted, guarantee-related costs.  
* Stripe processing: 2.9% \+ \$0.30.

| Target contribution | Standard panel fee | Senior panel fee |
| :---- | :---- | :---- |
| \$200 | \~\$765 | \~\$1,090 |
| \$300 | \~\$865 | \~\$1,190 |
| \$425 | \~\$995 | \~\$1,320 |

*Example: a \$995 Standard evaluation fee is approximately allocated as follows: \$465 for reviewer compensation, \$75 for operating costs, and about \$29 in Stripe processing fees, leaving approximately \$426 as Sieve's contribution toward overhead, growth, and profit.*

The fees below are base-case figures for the initial 3-reviewer panel. The pilot fee should also include a low-agreement contingency allowance so Sieve can absorb the cost of bringing in 2 additional reviewers when required. The client fee does not change when additional reviewers are activated.

## **Open decisions**

| Decision | Proposal to date |
| :---- | :---- |
| Minimum candidates for a panel review | Decided: 5 (see Evaluation workflow) |
| Target contribution per evaluation | Between \$200 and \$425. This sets the fee. |
| Agreement statistic, threshold, and 5-reviewer selection method | We’ve discussed this, it defines the agreement statistic, the threshold that triggers 2 additional reviewers, and how the highest-agreement 3-reviewer subset is selected from the 5 reviews. |
| Screening pass mark | Not yet set (Segun, we can discuss) |
| More than 12 candidates pass screening | Not expected. A rule is still needed (Segun, we can discuss) |
| Jobs with multiple openings | Decided: up to 3 openings in one posting; shortlist \= n \+ 2; minimum qualified pool \= n \+ 4; no extra fee. |
| How reviewers are assigned | Decided for pilot: invite-only; Sieve selects and assigns all Reviewer Panel members. Mature model deferred as described below. |
| \*Next-candidate guarantee | If offered: when it applies, how many extra candidates, and for how long |
| \*\*Low-agreement contingency allowance | Not yet set. Pilot pricing should include a provisional allowance; the rate will be recalibrated from observed low-agreement frequency. |

*\*Next-candidate guarantee:* This refers to what happens after Sieve delivers the ranked shortlist if the client does not hire any of the shortlisted candidates or if a shortlisted candidate drops out, including whether replacement candidates are offered, how many are included, how long the guarantee remains valid, and what conditions trigger it.

*\*\*Low-agreement contingency allowance:* This is a built-in pricing allowance for cases where the initial 3-reviewer panel does not reach sufficient agreement and Sieve must add 2 more reviewers, increasing reviewer cost; the allowance will be estimated for the pilot and later recalibrated using the actual frequency of low-agreement panels.

### **Multiple openings for the same role**

A client may specify up to 3 openings in a single job posting. One Reviewer Panel evaluates the qualified candidate pool, and Sieve delivers the top **n \+ 2** ranked candidates, where **n** is the number of openings. Availability is reconfirmed for every candidate delivered.

There is no extra evaluation fee for multiple openings because the Reviewer Panel evaluates the same candidate pool.

The minimum qualified pool is **n \+ 4**, which is 5 candidates for a single opening. If fewer candidates pass screening, the standard rule applies: Sieve extends the application window once. If there are still too few candidates, the client chooses either to proceed with the smaller pool, with that limitation disclosed, or to receive a full refund.

Roles with materially different requirements are posted as separate jobs.

### **Reviewer sourcing and assignment**

Sieve will use different reviewer-selection models during the pilot and at maturity.

#### **Pilot / early-stage model**

During the pilot, reviewers are invite-only.

Sieve identifies and invites reviewers with demonstrated expertise relevant to the role being evaluated. Reviewers are selected deliberately because the quality of the Reviewer Panel is central to the credibility of Sieve's talent evaluation.

At this stage (Segun, we can discuss):

* reviewers cannot independently apply to join Sieve;

* reviewers do not browse or self-select into review opportunities;

* Sieve approves and assigns every Reviewer Panel member;

* selection emphasizes demonstrated domain expertise, relevant experience, independence, and reliability;

* Sieve maintains direct oversight of panel composition.

**Pilot panel mechanics.** For each job, Sieve assigns 3 reviewers and 1 standby when the job is published, so the panel is ready when screening closes. Reviewers must accept within 24 hours, or Sieve invites a replacement.

A reviewer may not sit on a panel if they have declared a conflict of interest, applied for the same job, or already have 2 active evaluations. The standby takes over if a panelist does not submit on time and is paid only if activated.

For further details, see email 9/18/2026 document called “Sieve Hiring Process Flow 2-23-26”

**Performance tracking.** Sieve records reviewer performance from the first pilot evaluation. Measures can include:

* on-time submission;

* completeness of rubric scores and rationales;

* client feedback on the usefulness and quality of the shortlist;

* how candidates a reviewer ranked highly performed once hired, using available follow-up data.

Agreement with other panelists is recorded for methodology and quality-monitoring purposes but is not used as a direct reward signal. Reviewers should not be incentivized to conform to the panel when an independent dissenting assessment may be valid *– in fact, the reviewers ideally should not know each other.*

#### **Mature model**

As Sieve develops a larger reviewer base and sufficient reviewer-performance data, the reviewer system becomes more open and scalable. Reviewers may apply through the Sieve platform and undergo an internal qualification process before becoming eligible for Reviewer Panel assignments.

Among qualified reviewers, assignment to a panel is made substantially randomly, subject to: 

1. role fit; availability; conflicts of interest; reviewer-performance history; workload limits;

2. panel-diversity rules that reduce repeated combinations of the same reviewers.

Reviewer performance is tracked longitudinally. Reviewers who demonstrate reliable performance over time may receive a higher probability of assignment, while reviewers with consistently poor performance may receive fewer assignments or lose reviewer eligibility.

**Transition.** Each domain moves to the mature model separately once it has a sufficient qualified reviewer pool and sufficient performance history. A possible starting threshold is at least 15 qualified reviewers in the domain, each with at least 5 accepted evaluations, but these figures remain provisional until pilot data are available.

### **Core principle**

Reviewers are a cornerstone of Sieve's evaluation system. The reviewer-selection process therefore begins as tightly controlled and becomes increasingly automated and performance-based only after Sieve has enough evidence to do so safely.

### **Open decisions**

* Exact transition thresholds for each domain.

* How reviewer-performance measures are combined into future assignment probability.

