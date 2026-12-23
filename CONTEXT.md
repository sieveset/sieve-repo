# Sieve

A merit-based evaluation platform. Clients owe a flat Evaluation Fee (unless a Fee Waiver applies) to have their Job's applicants screened and ranked by an agreement-tested panel of blind peer Reviewers; Sieve delivers a Shortlist and introductions, and Reviewers are paid for every accepted Review.

## Language

**User**:
An account on Sieve, identified by one Firebase Auth identity. Holds one or more Roles.
_Avoid_: Account, member, person

**Role**:
A capacity in which a User participates: Client, Professional, Reviewer, or Admin. A User may hold several at once (e.g. a Professional who also hires). Client, Professional and Reviewer are recorded on the User; Admin is held only through the `admin` claim, never recorded as a Role on the User. A User can act in a Role only once their email is verified.
_Avoid_: Type, userType

**Principal**:
The verified identity behind one server request — the User's uid, their Roles, whether they hold the `admin` claim, and whether their email is verified — resolved on the server from the session cookie, never from anything the browser sends. Controllers turn it into the Actor for a command by choosing which Role they act in.
_Avoid_: Current user, session, caller-supplied userId

### Roles

**Client**:
A User who posts **Jobs** and owes an **Evaluation Fee** for each one's evaluation and **Shortlist**, unless a **Fee Waiver** applies.
_Avoid_: Employer, business, buyer

**Professional**:
A User who seeks work by submitting **Applications**.
_Avoid_: Candidate, applicant, talent (except in "talent pool" marketing copy)

**Reviewer**:
A User who performs **Blind Reviews** on anonymized Applications. Paid a fixed per-tier amount for every accepted Review Assignment, regardless of concordance or panel outcome — unless the Assignment was offered under a **Volunteer Agreement**; agreement is tracked as reliability statistics, never used as a reward signal.
_Avoid_: Rater, evaluator, judge

**Volunteer Agreement**:
A Reviewer's recorded consent to review without pay (e.g. during the pilot), given once through a dedicated agreement and revocable only by an Admin. Every invitation Sieve sends while it is active is a volunteer review, and stays one even if the agreement ends later. Volunteers are selected, reviewed, and tracked exactly like paid Reviewers.
_Avoid_: Unpaid reviewer, free reviewer, payout waiver, pro bono

**Reviewer Admission**:
An Admin's decision on a User's request to become a **Reviewer**: admit them, recording the job roles they are qualified for, each with its highest **Panel Tier**, or turn them down. A User whose admission is pending can't be invited to a **Reviewer Panel**.
_Avoid_: Reviewer application (conflicts with Application), reviewer approval, vetting

**Admin**:
A User holding the `admin` custom claim, who operates the admin console.
_Avoid_: Superuser, moderator

### The hiring pipeline

**Job**:
A Client's request for evaluated candidates for one role, with required skills, budget, and 1–3 openings. Moves through a fixed lifecycle that ends at **Delivery** (or an earlier stop).
_Avoid_: Posting, req, gig

**Evaluation Fee**:
The flat fee owed upfront, in full, to publish a Job — the price of Sieve's evaluation and ranked Shortlist. Set by the Job's **Panel Tier**, never by the Job's budget or number of openings, and unchanged if an **Expansion** occurs. Fixed when the Job is approved; the Job publishes once it is paid via a **Transaction**, or immediately on approval when a **Fee Waiver** applies.
_Avoid_: Commitment Fee (retired), deposit, upfront, listing fee

**Fee Waiver**:
A Pricing Schedule's standing instruction that the Evaluation Fee is not charged, naming the program it belongs to (e.g. the pilot). Applies automatically to every Job approved under that schedule — never granted case by case — and is frozen on the Job with its prices, so ending the program never affects Jobs already approved. The Evaluation Fee keeps its list value; only the amount due becomes zero.
_Avoid_: Free tier, discount (a partial reduction, not yet a Sieve concept), promo, $0 price

**Panel Tier**:
The ordered level of reviewer expertise a Job's evaluation is bought at — **Standard** < **Senior**. Chosen by the Client at or above the Job's **Minimum Tier**; determines the **Evaluation Fee**, each Reviewer's payout, and which Reviewers are qualified to sit on the panel.
_Avoid_: Plan, package, level

**Minimum Tier**:
The lowest **Panel Tier** Sieve will evaluate a Job at, set by **Job Classification** from the role's seniority and evidence demands. Protects shortlist quality and the comparability of Reputation data; a Client may buy above it, never below.
_Avoid_: Recommended tier (the recommendation may be higher than the floor)

**Job Classification**:
Sieve's decision, before payment, of a Job's rubric role and **Minimum Tier**, plus approval of any client-suggested screening questions. Made by an Admin in the pilot and by an automated classifier later; every decision is recorded with who/what made it.
_Avoid_: Job review (conflicts with Blind Review), vetting

**Pricing Schedule**:
The versioned table of Evaluation Fees and Reviewer payouts per **Panel Tier**, plus any **Fee Waiver** in force. A Job freezes the schedule version in force when it is approved; later schedule changes never affect it.
_Avoid_: Price list, rates

**Application**:
A Professional's entry into a Job's pipeline: sanitized profile, **Screening** result, and — if passed — a place in the Job's **Qualified Pool**.
_Avoid_: Candidate, submission, bid
See flagged ambiguity: "Application".

**Screening**:
The one-attempt, server-graded baseline qualification screen every Application must pass to join the **Qualified Pool**. Two parts, both required: **Eligibility Checks** and a **Knowledge Check**. Publicly described as a baseline qualification screen, never as a skills assessment.
_Avoid_: Skill Test (retired), quiz, assessment, pre-vetting

**Eligibility Checks**:
The Professional's declared answers on availability, fit with the Job's budget, and any required qualifications; any failing answer fails Screening. Also captures the Professional's rate for the Job, which stays blinded until **Delivery**.
_Avoid_: Pre-qualification, questionnaire

**Knowledge Check**:
A set of multiple-choice questions drawn at random from the role's versioned **Question Bank** (plus any client-suggested questions Sieve approved), passed at a per-role pass mark.
_Avoid_: Test, quiz, skills test

**Question Bank**:
Sieve's versioned, per-role pool of Knowledge Check questions. Clients may suggest questions for a Job; Sieve approves them during **Job Classification** before use.
_Avoid_: Question pool, test bank

**Application Window**:
The period during which a published Job accepts Applications. Ends in two moments: **intake close** (no new Applications or screening sessions may start) and **pool settlement** (every in-flight screening session has finished or expired, so the **Qualified Pool** is final). Extended at most once, automatically, when the pool is too small.
_Avoid_: Posting period, open period

**Qualified Pool**:
The Applications of a Job that passed screening, counted at pool settlement. Must reach openings + 4 for a normal Panel Start; below that (after the one extension) the Client may proceed with a smaller pool, down to a configurable floor, or cancel for a full refund.
_Avoid_: Review pool, candidate pool, shortlist pool

**Seat**:
One of a Job's capped places in the Qualified Pool (default 12). Occupied by a passed Application, a running screening session, or an active **Seat Hold**; a new screening session may start only while a Seat is free. A Seat is released when its session fails or expires, or its hold lapses.
_Avoid_: Slot (reserved for Shortlist positions), spot (UI copy only)

**Intake Queue**:
The first-come line of Professionals waiting for a Seat on a Job whose Seats are all occupied. The head of the queue is offered a **Seat Hold** when a Seat frees; everyone still waiting is told when intake closes for good.
_Avoid_: Waitlist (a waitlist implies passing and still being excluded — Sieve never does that)

**Seat Hold**:
A Seat reserved for the Intake Queue's head for a short, configurable time; claimed by starting screening, otherwise it lapses and passes to the next in line. Never outlives intake close.
_Avoid_: Reservation, invite

**Panel Start**:
The moment the settled Qualified Pool is released to the Reviewer Panel. The single boundary for refund eligibility — a Client cancelling before it is fully refunded, after it is not — and the moment the panel's review deadlines begin.
_Avoid_: Review start, "Reviewer Panel work begins" (spec phrasing)

**Withdrawal**:
A Professional's exit from their own Application at any time before **Delivery**. Before Panel Start it frees the Seat; after it, the Application's Reviews are kept but it can no longer be shortlisted. The only meaning of "withdraw" in Sieve.
_Avoid_: Using "withdraw" for Jobs (Cancellation), Reviewers (Step-down), or money (Payout)

**Evidence Package**:
The frozen snapshot of an Application's sanitized CV, anonymous bio, and portfolio items, taken when Screening is passed. Reviewers score exactly this snapshot; later profile edits never change it, and it is kept for as long as the Reviews of it are.
_Avoid_: Profile (the live, editable thing), submission, portfolio (alone)

**Sanitization**:
The removal of PII from a Professional's CV so reviewers see skills, not identity. The sanitized form is the Professional's public face in the pipeline.
_Avoid_: Anonymization (use Sanitization for the CV process; the resulting profile is "anonymized")

**Blind Review**:
A Reviewer's scoring of an anonymized Application, performed without knowledge of identity. One Application receives several Reviews before shortlisting.
_Avoid_: Evaluation, marking

**Review**:
One Reviewer's immutable, permanently kept scoring of one Application's **Evidence Package** against the role's versioned rubric: one **Response** per rubric question. A Review Assignment is submitted as a complete set of Reviews — one per Application in the Qualified Pool.
_Avoid_: Rating, feedback, evaluation

**Response**:
One Reviewer's answer to one rubric question in a Review: a 1–5 score and its **Justification**, both required. There is no "unable to assess" answer — a Reviewer always gives their best judgement on the evidence in front of them, and thin or missing evidence earns a low score with a justification saying so.
_Avoid_: Insufficient Evidence / N/A (retired), answer, rating

**Justification**:
The Reviewer's written reason for one Response's score, pointing at the evidence (or its absence) that supports it. Required on every Response.
_Avoid_: Rationale (reserved for the combined narrative rationale of a **Candidate Report**, not yet written), comment, note

**Candidate Score**:
One Reviewer's single number for one Application: the total of their Review's question scores. Every Review yields one — no Application is ever unassessable.
_Avoid_: Overall score, rating

**Panel Score**:
The deciding panel's combined number for one Application — the total, mean, or median of the deciding Reviewers' Candidate Scores, as the Job's **Aggregation Method** says. The ranking orders Applications by it.
_Avoid_: Final score (code name only), overall score, average

**Aggregation Method**:
The versioned rule turning a Review into a Candidate Score and Candidate Scores into a Panel Score. Recorded on every panel decision so historical rankings are reproducible.
_Avoid_: Scoring formula, weights

**Agreement Method**:
The versioned rule for building the concordance input from a panel's Reviews — per Application (**candidate**, the default) or per Application × question (**item**) — plus the OCCC threshold used. Recorded on every panel decision.
_Avoid_: Agreement score, SSM (legacy name)

**Review Assignment**:
The pairing of one Reviewer with one Job's evaluation, in a **Panel Position** (panelist, standby, or expansion). Invited by Sieve, accepted or declined within the acceptance window, then — from **Panel Start** — due by its review deadline. A Reviewer who accepts an invitation is **committed**; one who misses the review deadline is **removed**. Declining or not answering an invitation is never counted against them. Only an **accepted** Review (or a Job cancelled mid-review) is paid.
_Avoid_: Task, job (conflicts with Job), kick/kicked (use removed), accepted (for the invitation — use committed; "accepted" is reserved for **Review Acceptance**)

**Review Acceptance**:
Sieve's quality sign-off on a complete Review Assignment submission — automatic in the pilot, manual by an Admin when enabled (auto-accepting on timeout). Only accepted Reviews count toward concordance, ranking, and pay; a rejected submission is unpaid, recorded against the Reviewer, and backfilled like a removal.
_Avoid_: Approval (reserved for Job Classification), verification

**Step-down**:
A Reviewer's own exit from a Review Assignment they had committed to, before submitting. Unpaid, recorded against their reliability (more mildly than a missed deadline), and backfilled like a removal.
_Avoid_: Withdrawal (reserved for a Professional withdrawing an Application), recusal, dropout

**Reviewer Panel**:
The Reviewers evaluating one Job's Qualified Pool: three panelists plus one standby, assigned by Sieve when the Job is published, and grown to five reviewers by an **Expansion** if needed. Every panel member scores every Application in the pool.
_Avoid_: Review batch (for the people), committee, jury

**Standby Reviewer**:
The fourth, accepted member of a Reviewer Panel who reviews only if activated — replacing a removed panelist, or as the first **Expansion** reviewer. Paid only if activated and their review is accepted.
_Avoid_: Backup, alternate, reserve

**Reviewer Eligibility**:
Whether a Reviewer may be assigned to a Job: qualified for the Job's role at or above its **Panel Tier**, no declared conflict of interest, has not applied to the Job, under the active-evaluation limit, and never previously assigned, declined, or removed on that Job.
_Avoid_: Matching (implies algorithmic fit scoring), availability

**OCCC**:
The Overall Concordance Correlation Coefficient — Sieve's measure of agreement across a panel's Candidate Scores (or item scores, per the **Agreement Method**). A panel at or above the threshold is concordant and its ranking forms the Shortlist; below it triggers an **Expansion**.
_Avoid_: Agreement score, consensus, SSM

**Expansion**:
The one-time growth of a Reviewer Panel from three to five reviewers, triggered when the initial panel's OCCC is below the threshold. An expanded panel is resolved by adopting its **Winning Trio**; there is never a second Expansion.
_Avoid_: Re-run, second round

**Winning Trio**:
In an expanded panel, the three reviewers with the highest OCCC among the C(5,3) possible trios. Their Reviews alone determine the ranking and Shortlist; the other two reviewers' work counts for pay and reliability statistics only.
_Avoid_: Best three, consensus panel

**Inconclusive Panel**:
An expanded panel whose Winning Trio is still below the threshold. Escalated to an Admin for a configurable grace period (default 24 hours): the Admin may approve the Winning Trio's ranking, select a different trio with a reason, or cancel the Job with a full refund. With no Admin action, the Winning Trio's ranking is used at expiry, so the pipeline never stalls. A below-threshold Shortlist is always disclosed to the Client.
_Avoid_: Inconclusive batch, stalled batch, disputed batch

**Panel Decision**:
The immutable record of one concordance decision on a Job's Reviewer Panel — who was evaluated, every candidate trio's OCCC, the deciding trio, exclusions, the outcome, and the methods and threshold used. The single source for reviewer agreement statistics, which are always derived from it at read time.
_Avoid_: Participation event (retired), batch result, verdict

**Job Policy**:
The snapshot of platform settings (windows, pool limits, deadlines, grace periods, acceptance mode, aggregation and agreement methods, threshold) a Job takes when it is approved. Every rule for that Job reads its Job Policy, so later settings changes never alter an evaluation in progress.
_Avoid_: Settings (for the live, platform-wide values), config

**Disclosure**:
A limitation of an evaluation stated to the Client at **Delivery**: a small Qualified Pool the Client chose to proceed with, a below-threshold Shortlist, a Shortlist larger than promised because of a tie at the cut-off, or a Shortlist left short because withdrawals exhausted the ranking.
_Avoid_: Warning, caveat

**Cancellation**:
A Job's stop before **Delivery**, by the Client, an Admin, or the system, with a recorded reason. Whether the Evaluation Fee is refunded is decided by the refund rules — for a Client, solely by whether **Panel Start** has happened. A Job under a **Fee Waiver** is never refunded, because nothing was charged.
_Avoid_: Withdrawal (reserved for a Professional withdrawing an Application), closing, termination

**Shortlist**:
The ranked set of **n + 2** Applications Sieve delivers for a Job, where n is the Job's number of openings (1–3) — more when Applications tie at the cut-off, since tied Applications are never separated arbitrarily. Drawn from the top of the deciding panel's ranking as soon as it is final; an Application withdrawn after Panel Start gives up its place to the next-ranked one. Availability is declared once, at Screening, and never re-asked. The Client sees only the Shortlist, never the full ranking.
_Avoid_: Finalists, top candidates, top three

**Delivery**:
The moment Sieve's service for a Job completes, immediately once the ranking is final: the Shortlist, with a **Candidate Report** for each member, is released to the Client and **Introductions** are sent. The shortlisted Professionals are unblinded to the Client at Delivery — no one else ever is.
_Avoid_: Completion, handoff, close

**Candidate Report**:
What the Client receives at **Delivery** for one shortlisted Application: its rank and Panel Score, each deciding Reviewer's scores and Justifications under an anonymous label (Reviewer A, B, C — consistent across the Job), the panel's agreement facts, the candidate's screening and pool facts, rate against budget, and the Job's Disclosures. Reviewer identities and non-deciding Reviewers' work are never shown; non-shortlisted Applications get no report.
_Avoid_: Summary, scorecard, feedback

**Introduction**:
The message sent at **Delivery** that shares contact details with the Client and each shortlisted Professional at the same time.
_Avoid_: Connect, match

**Hire Outcome**:
A Client-reported fact, gathered at the 30-day follow-up or whenever reported, about which shortlisted Professionals were hired and how it went. Research and Reputation data only — it never changes a Job's state. Sieve is not a party to the hire.
_Avoid_: Hire (as a platform action), offer, placement

### Money

**Transaction**:
One operation with a payment provider — a charge, a refund, or a payout — in one of pending/succeeded/failed states. Advances only from verified provider events; terminal states are idempotent. A refund is its own Transaction pointing at the charge it reverses.
_Avoid_: Payment (use for the user-facing act of paying), charge (as a general term), order

**Ledger Entry**:
An immutable, append-only record of value moving into or out of one **Ledger Account**. Entries are written only in balanced **Postings**.
_Avoid_: Wallet transaction, balance update

**Posting**:
A set of Ledger Entries recording one business event (fee paid, Review accepted, payout sent, refund issued) whose amounts sum to zero. Identified by an idempotency key so the same event can never be posted twice.
_Avoid_: Journal (acceptable in accounting prose), transfer

**Ledger Account**:
A named bucket of value — a User's Wallet, or one of Sieve's own accounts (revenue, reviewer expense, provider clearing, payout in flight). Its balance is the sum of its entries.
_Avoid_: Account (alone — conflicts with User), bucket

**Wallet**:
The Ledger Account a User holds with Sieve. Clients hold Wallets to fund and pay Evaluation Fees; Reviewers hold Wallets to receive Review pay and cash it out via **Payout**. Professionals hold no Wallet — Sieve never pays them. The balance is derived from the ledger, never stored as the truth.
_Avoid_: Balance (for the Wallet itself)

**Payout**:
A Reviewer's cash-out of Wallet funds to their linked payment account; held as in-flight value until the provider confirms it, and returned to the Wallet if it fails.
_Avoid_: Withdrawal, transfer

**Refund**:
The return of an Evaluation Fee to the Client — to the original card for card-paid fees, or to the Client's Wallet for Wallet-paid fees. Always full; triggered only by the refund rules, and never due on a Job under a **Fee Waiver**.
_Avoid_: Chargeback (a provider dispute, not a refund), reversal

### Messages

**Notification**:
A message Sieve sends to one User because something happened that concerns them. Its wording is fixed by Sieve, and it reaches the User even if they've opted out of **Broadcasts**.
_Avoid_: Alert, transactional email

**Broadcast**:
A message an Admin writes and sends to a segment of Users. Users can opt out of Broadcasts.
_Avoid_: Email marketing, campaign, newsletter

### Deferred

**Shadow AI**:
The parallel multi-LLM vetting panel that benchmarks human review. Excluded from the current rebuild; the architecture must leave room to re-add it as a background job.
_Avoid_: AI vetting (alone), AI panel

## Flagged ambiguities

**"Application"**: means a job **Application** (the pipeline entry), never the software/app. In prose, prefer "job application" when a sentence could read either way.

**"Review"**: a Review is one Reviewer's scoring of one Application. The *process* of a Reviewer Panel scoring the Qualified Pool is "the review stage" / "blind review". Never "a review" for the whole stage.

**"Accepted"**: a Reviewer *commits* to an invitation; Sieve *accepts* a submitted Review (Review Acceptance). Never "accepted" for the invitation.

**"Withdraw"**: only a Professional withdraws (an Application). Jobs are *cancelled*, Reviewers *step down*, money leaves via *Payout*.

**"Panel" vs "batch"**: the Reviewer Panel is the people; there is no separate "batch" concept — use Reviewer Panel, Qualified Pool, or Panel Decision as meant.

**"In review" vs "in-review"**: in prose, "in review" describes the Job's pipeline stage; the hyphenated string is the machine status value only.

## Example dialogue

> **Dev:** When the third Review is accepted, do we shortlist immediately?
> **Domain expert:** No. We compute the OCCC across the three reviewers' Candidate Scores. At or above the threshold the panel is concordant and its ranking is final — we deliver the top openings + 2 straight away. Below it, we run the one Expansion: two more reviewers, and the Winning Trio of the five decides. If even that trio is below threshold, it's an Inconclusive Panel: an Admin has 24 hours to approve it, pick another trio, or cancel with a refund; otherwise we use the Winning Trio and disclose the low agreement at Delivery.
> **Dev:** And if a Reviewer misses the deadline?
> **Domain expert:** Their Review Assignment is removed — unpaid, and it counts against their reliability — and the Standby Reviewer is activated with a fresh deadline. The Client sees each shortlisted candidate's Candidate Report — the deciding reviewers' scores and justifications under anonymous labels, never who they are — and only shortlisted Professionals are unblinded.
> **Dev:** Does the Client get their money back if they cancel now?
> **Domain expert:** Not after Panel Start — that's the single refund boundary for a Client. If Sieve can't deliver, though, the refund is automatic.
