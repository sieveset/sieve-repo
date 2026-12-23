**SIEVE SCIENTIFIC**

# **Role-Specific Evidence Evaluation Framework**

Developer Implementation Specification \+ Question, Scoring & Source Register

**Version 1.0 | 29 August 2026**

Initial verticals: Full Stack Development | Penetration Testing | Machine Learning

| Methodological status: The reviewer questions and 1–5 anchors in this document are Sieve-developed adaptations informed by authoritative occupational and assessment frameworks. The cited sources support the job-relevant constructs and evaluation architecture; they do not constitute validation of the exact Sieve questions. Empirical validation of the implemented Sieve instrument should be accumulated and documented over time. |
| :---- |

*Internal implementation and methodology record*

# **Document Control**

| Document | Sieve Role-Specific Evidence Evaluation Framework |
| :---- | :---- |
| **Version** | 1.0 |
| **Status** | Draft for implementation and internal methodological record |
| **Effective date** | To be assigned at production release |
| **Scope** | Full Stack Development, Penetration Testing, Machine Learning |
| **Primary methodological basis** | OPM Accomplishment Records; O\*NET occupational data; NIST NICE / NIST SP 800-115 / NIST SSDF / NIST AI RMF, as applicable |
| **Key governance principle** | Every review stores the exact question version and scale version used; historical reviews are immutable. |

# **Contents**

* Part I — Developer Implementation Specification  
* Part II — Common Reviewer Scale and Reviewer Instructions  
* Part III — Full Stack Development Question & Scoring Dictionary  
* Part IV — Penetration Testing Question & Scoring Dictionary  
* Part V — Machine Learning Question & Scoring Dictionary  
* Part VI — Methodology, Source Register, Licensing & Validation Roadmap

# **Part I — Developer Implementation Specification**

## **1\. Purpose**

Implement a structured evidence-review workflow in which reviewers score role-relevant professional capability from submitted work evidence. The interface should be simple for reviewers, while the underlying system preserves question provenance, scoring anchors, source mappings, version history, and review-level auditability.

| Implementation principle: reviewers assess what the evidence demonstrates. Credentials, reputation signals, or unsupported claims should not substitute for evidence of capability unless a specific role question explicitly calls for them. |
| :---- |

## **2\. Reviewer-facing workflow**

1. Display the role/vertical being assessed and the submitted evidence relevant to that review.  
2. For each competency, display the competency name, reviewer question, evidence guidance, and the 1–5 anchors.  
3. Provide a separate “Insufficient Evidence / Unable to Assess” option. This must not be coded as Score 1\.  
4. Provide an optional reviewer rationale/comment field. If “Insufficient Evidence” is selected, require a short reason.  
5. Save each response immediately or at least autosave drafts; prevent accidental data loss.  
6. At final submission, show a review summary and require explicit confirmation before locking the review.

## **3\. Required data model**

| Entity | Minimum fields |
| :---- | :---- |
| **RoleDefinition** | role\_id, vertical, role\_name, role\_version, active\_from, active\_to, status |
| **QuestionDefinition** | question\_version\_id, question\_id, competency, reviewer\_question, evidence\_guidance, display\_order, scale\_version\_id, status, effective dates |
| **ScoreAnchor** | scale\_version\_id, question\_version\_id, score\_value (1–5), anchor\_text |
| **SourceReference** | source\_id, organization, title, version/date, URL/DOI, access\_date, license\_or\_use\_note |
| **QuestionSourceMap** | question\_version\_id, source\_id, source\_basis, adaptation\_note |
| **ReviewResponse** | review\_id, reviewer\_id, evidence\_package\_id, question\_version\_id, score, insufficient\_evidence flag, rationale, timestamp |
| **ReviewSnapshot** | immutable record of role version, question versions, scale version, evidence package identifier, and submitted responses |

## **4\. Versioning and audit requirements**

* Do not hard-code questions only in frontend code. Store them as versioned assessment content.  
* Once a review is submitted, later wording or scoring changes must not alter the historical review.  
* A revised question creates a new QuestionDefinition version; do not overwrite the old record.  
* Store source mappings with the question version so the rationale used at the time of scoring can be reconstructed.  
* Maintain an admin-accessible Methodology & Sources view that can export the question text, scale anchors, source basis, version history, and citations.  
* Keep aggregation/ranking logic separate and versioned. Do not embed an unchangeable equal-weight average into the question objects.

| Important for future defensibility: over time, add a fourth evidence layer — Sieve’s own empirical validation evidence, including inter-rater agreement, reliability, relationships to downstream performance, reviewer consistency, and other relevant validity/fairness analyses. The strongest future defense will be not only that Sieve’s constructs were informed by authoritative frameworks, but that Sieve has generated evidence showing that its specific implementation works as intended. |
| :---- |

## **5\. Reviewer-interface requirements**

| Requirement | Implementation note |
| :---- | :---- |
| **Question identification** | Show competency name prominently; Question ID may be hidden from ordinary reviewers but retained in the DOM/data layer and admin view. |
| **Evidence context** | Keep the submitted evidence visible or one click away while scoring. |
| **Scoring controls** | Use five discrete selectable anchors plus a visually separate “Insufficient Evidence” option. |
| **No default score** | Do not preselect a rating. |
| **Comments** | Allow rationale; require rationale for “Insufficient Evidence” and optionally for extreme ratings if desired later. |
| **Historical integrity** | Submitted responses become read-only except through an audited correction workflow. |
| **Accessibility** | Keyboard-accessible controls, readable labels, sufficient contrast, and screen-reader labels. |

## **6\. Suggested reviewer instruction shown before scoring**

| Score only what the submitted evidence reasonably demonstrates for the competency. Do not infer capability from prestige, employer or school name, or unsupported claims. Use “Insufficient Evidence” when the available evidence does not permit a reliable judgment. A low score means the evidence demonstrates limited capability; it does not mean evidence is simply missing. |
| :---- |

## **7\. Acceptance criteria for implementation**

* All 24 questions below are available under the correct role and display in the specified order.  
* Every question exposes all five anchors plus “Insufficient Evidence.”  
* Question/source/version metadata are retrievable from the admin view.  
* A submitted review can be reconstructed exactly, including the question wording and scale used on the submission date.  
* Historical reviews are unaffected by later question revisions.  
* Source citations can be exported for audit or external methodological inquiry.

# **Part II — Common Reviewer Scale and Reviewer Instructions**

## **8\. Common scale architecture**

Each question uses the same ordinal 1–5 architecture, but the behavioral/evidence anchors are tailored to the competency. Scores 1 and “Insufficient Evidence” are intentionally distinct.

| Rating | General interpretation |
| :---- | :---- |
| **1 — Weak** | Evidence demonstrates substantially limited capability for the competency. |
| **2 — Developing** | Evidence demonstrates some capability, but important limitations or dependence remain. |
| **3 — Competent** | Evidence demonstrates satisfactory independent capability for typical professional work. |
| **4 — Strong** | Evidence demonstrates advanced capability on complex work, with sound judgment and consistency. |
| **5 — Exceptional** | Evidence demonstrates unusually strong or expert-level capability, including difficult work, depth, and high-quality outcomes. |
| **N/A — Insufficient Evidence** | The available evidence does not permit a reliable assessment. Exclude from numeric scoring; require a brief reason. |

## **9\. Methodological basis for evidence scoring**

The architecture is informed by the U.S. Office of Personnel Management (OPM) Accomplishment Record method. OPM describes a systematic procedure for collecting training, experience, and past-achievement evidence related to critical job competencies, with trained raters evaluating accomplishments against competency-based benchmarks. OPM notes that such benchmarks commonly describe levels of proficiency and that scoring reflects the degree to which demonstrated behaviors and outcomes match those levels \[M1\]. The original research on the accomplishment-record method reported reliable ratings and relationships with job performance in professionals \[M2\].

| The Sieve 1–5 wording is an adaptation. It should not be described as an OPM scale or as a validated Sieve scale until Sieve has accumulated empirical evidence on its own implementation. |
| :---- |

# **Part III — Full Stack Development Question & Scoring Dictionary**

Role label: Software Engineering — Full Stack Development. Primary occupational source: O\*NET Software Developers (15-1252.00) \[S1\]. Secure-development criteria are additionally informed by NIST SSDF \[S2\].

| Source transparency: O\*NET does not publish a separate “Full Stack Developer” occupation. Front-end, back-end, and integration are Sieve subdivisions of the broader Software Developer occupation and should be described as Sieve-developed role decomposition informed by O\*NET data. |
| :---- |

## **FSD-01 — Requirements Translation & Solution Design**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to understand user or business requirements and translate them into a feasible technical design?

**Evidence to consider:** Requirements documents, architecture diagrams, design decisions, trade-off analyses, technical specifications, acceptance criteria, or project artifacts showing how requirements were converted into a solution.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows substantial misunderstanding of requirements or little connection between requirements and the proposed solution. |
| **2** | Evidence shows basic translation of requirements, but important constraints, interfaces, or trade-offs are missed or weakly justified. |
| **3** | Evidence shows a sound, feasible design that addresses typical functional requirements and relevant constraints. |
| **4** | Evidence shows strong design judgment across complex requirements, interfaces, performance constraints, or competing trade-offs. |
| **5** | Evidence shows exceptional systems thinking: requirements are reframed where needed, non-functional constraints are anticipated, trade-offs are explicit, and design choices are strongly justified. |
| **N/A** | Available evidence does not permit a reliable assessment of requirements translation or solution design. |

**Source basis:** O\*NET Software Developers includes analyzing user needs/software requirements, developing software solutions, determining feasibility, defining performance requirements/interfaces, and designing software applications.

**Citations:** \[S1\]

## **FSD-02 — Front-End Development**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to build functional, maintainable, and user-facing application components?

**Evidence to consider:** Deployed applications, UI code, component libraries, responsive interfaces, accessibility evidence, client-side state/data handling, tests, performance work, or repository history.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little functional front-end capability or substantially unreliable/unmaintainable implementation. |
| **2** | Evidence shows basic interface implementation, but limited structure, robustness, accessibility, responsiveness, or maintainability. |
| **3** | Evidence shows competent implementation of functional, maintainable user-facing components for typical application needs. |
| **4** | Evidence shows strong front-end architecture, reusable components, thoughtful state/data handling, testing, performance, and/or accessibility on complex work. |
| **5** | Evidence shows exceptional front-end engineering depth, with sophisticated architecture, high-quality user experience, performance, accessibility, testing, and maintainability demonstrated at scale or under difficult constraints. |
| **N/A** | Available evidence does not permit a reliable assessment of front-end development capability. |

**Source basis:** This is a Sieve role decomposition of the broader O\*NET Software Developer occupation, which covers designing/developing software applications, software solutions, interfaces, testing, modification, and performance. O\*NET does not itself label this competency “front-end development.”

**Citations:** \[S1\]

## **FSD-03 — Back-End & API Development**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to build reliable server-side application logic, services, or APIs?

**Evidence to consider:** API/service code, application logic, authentication/authorization, validation, error handling, concurrency, service architecture, tests, documentation, or production examples.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little reliable server-side capability or major gaps in correctness and application logic. |
| **2** | Evidence shows basic endpoints or services, but limited validation, error handling, structure, or robustness. |
| **3** | Evidence shows competent development of reliable services/APIs with appropriate logic, validation, error handling, and maintainability. |
| **4** | Evidence shows strong back-end engineering across complex integrations, scale, concurrency, security, or reliability requirements. |
| **5** | Evidence shows exceptional depth in designing and operating complex back-end/distributed services with strong reliability, maintainability, and technical judgment. |
| **N/A** | Available evidence does not permit a reliable assessment of back-end/API development. |

**Source basis:** O\*NET Software Developers covers designing/developing software systems, analyzing interfaces/performance requirements, maintaining databases, integrating systems, and modifying software to improve performance.

**Citations:** \[S1\]

## **FSD-04 — Data Persistence & Systems Integration**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to integrate application components, services, interfaces, and data stores into a functioning end-to-end system?

**Evidence to consider:** Database schemas, migrations, ORM/data access layers, API integrations, event/message flows, integration tests, system diagrams, data integrity controls, or end-to-end project evidence.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little ability to connect components or manage data reliably across an application. |
| **2** | Evidence shows basic CRUD/integration work, but notable gaps in data integrity, interface design, or maintainability. |
| **3** | Evidence shows competent integration of services/components and appropriate management of data persistence for typical systems. |
| **4** | Evidence shows strong integration work across multiple systems, with thoughtful handling of consistency, performance, migrations, failure modes, or complex interfaces. |
| **5** | Evidence shows exceptional end-to-end integration capability across complex systems, with robust data integrity, interoperability, resilience, and maintainable architecture. |
| **N/A** | Available evidence does not permit a reliable assessment of data persistence or systems integration. |

**Source basis:** O\*NET Software Developers references hardware/software integration, system interfaces, maintaining databases, coordinating installation, and application/system design.

**Citations:** \[S1\]

## **FSD-05 — Testing & Software Quality**

**Reviewer question:** To what extent does the submitted evidence demonstrate effective testing, verification, defect identification, and attention to software quality?

**Evidence to consider:** Unit/integration/end-to-end tests, test plans, CI quality gates, bug history, validation procedures, code review, regression testing, performance tests, or release-quality evidence.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little systematic testing or quality assurance; defects or correctness risks are largely unmanaged. |
| **2** | Evidence shows limited testing, typically narrow or reactive, with important coverage or validation gaps. |
| **3** | Evidence shows appropriate testing and validation for typical professional software, including meaningful automated or repeatable checks. |
| **4** | Evidence shows a strong layered quality strategy, including automation, CI integration, regression controls, and thoughtful coverage of important failure modes. |
| **5** | Evidence shows exceptional quality engineering with rigorous validation, high-value automation, robust failure-mode coverage, and demonstrable improvement of release reliability. |
| **N/A** | Available evidence does not permit a reliable assessment of testing or software quality. |

**Source basis:** O\*NET Software Developers explicitly includes developing/directing software testing and validation procedures and developing testing routines/procedures.

**Citations:** \[S1\]

## **FSD-06 — Secure & Reliable Software Development**

**Reviewer question:** To what extent does the submitted evidence demonstrate secure development practices and engineering choices that reduce software vulnerabilities and operational risk?

**Evidence to consider:** Secure coding examples, authentication/authorization, secrets handling, dependency controls, input validation, threat modeling, vulnerability remediation, security testing, or secure SDLC practices.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows substantial security weaknesses or little awareness of common software-security risks. |
| **2** | Evidence shows basic security awareness but inconsistent application of secure development practices. |
| **3** | Evidence shows competent secure development for typical applications, including appropriate controls for common risks. |
| **4** | Evidence shows strong security engineering across design, coding, dependencies, testing, and resilience, with proactive risk reduction. |
| **5** | Evidence shows exceptional secure-software judgment integrated across the lifecycle, including prevention, detection, remediation, and reduction of recurring vulnerability classes. |
| **N/A** | Available evidence does not permit a reliable assessment of secure/reliable software development. |

**Source basis:** NIST SSDF recommends integrating secure software development practices across the SDLC to reduce vulnerabilities, mitigate impacts, and address root causes; O\*NET Software Developers also references security needs and software/system design.

**Citations:** \[S1\], \[S2\]

## **FSD-07 — Maintenance, Debugging & Performance Improvement**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to diagnose defects, maintain existing software, and improve performance or reliability?

**Evidence to consider:** Bug fixes, root-cause analyses, refactoring, performance profiling, monitoring/observability, production incident work, maintenance commits, or before/after performance evidence.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little capability to diagnose or safely modify existing software. |
| **2** | Evidence shows basic bug fixing or maintenance, but limited diagnosis, refactoring quality, or performance reasoning. |
| **3** | Evidence shows competent debugging, maintenance, refactoring, and performance improvement for typical software problems. |
| **4** | Evidence shows strong root-cause analysis and effective improvements across complex codebases, performance bottlenecks, or reliability problems. |
| **5** | Evidence shows exceptional ability to diagnose systemic problems and deliver durable performance/reliability improvements across complex production systems. |
| **N/A** | Available evidence does not permit a reliable assessment of maintenance, debugging, or performance improvement. |

**Source basis:** O\*NET Software Developers explicitly includes modifying software to correct errors, upgrading interfaces, improving performance, monitoring system functioning, and providing software maintenance/support.

**Citations:** \[S1\]

## **FSD-08 — Delivery, Documentation & Technical Collaboration**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to document technical work, collaborate effectively, and move software toward reliable release or operational use?

**Evidence to consider:** Technical documentation, pull requests/code review, release/deployment records, project communication, handoff materials, CI/CD evidence, issue tracking, or cross-functional collaboration artifacts.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows poor documentation/collaboration or an inability to move work reliably toward completion. |
| **2** | Evidence shows basic participation in team delivery but inconsistent documentation, coordination, or release discipline. |
| **3** | Evidence shows competent documentation, version-control collaboration, coordination, and delivery for typical professional projects. |
| **4** | Evidence shows strong cross-functional collaboration and reliable delivery practices across complex releases, deployments, or project dependencies. |
| **5** | Evidence shows exceptional technical leadership in delivery: clear documentation, coordinated execution, repeatable release practices, and high-quality handoff/operational readiness. |
| **N/A** | Available evidence does not permit a reliable assessment of delivery, documentation, or collaboration. |

**Source basis:** O\*NET Software Developers includes preparing project reports, consulting with customers/teams, coordinating installation, communicating project information, collaborating on design/IT issues, and organizing/planning work.

**Citations:** \[S1\]

# **Part IV — Penetration Testing Question & Scoring Dictionary**

Role label: Cybersecurity — Penetration Testing. Primary occupational source: O\*NET Penetration Testers (15-1299.04) \[C1\], supplemented by the NIST NICE Workforce Framework \[C2\] and NIST SP 800-115 Technical Guide to Information Security Testing and Assessment \[C3\].

## **PT-01 — Engagement Planning, Scope & Rules of Engagement**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to plan a penetration test with clear scope, constraints, risks, safeguards, and rules of engagement?

**Evidence to consider:** Test plans, scope documents, rules of engagement, assumptions/limitations, schedules, risk controls, communication plans, authorization boundaries, or engagement runbooks.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little planning discipline, unclear authorization/scope, or unsafe disregard for engagement constraints. |
| **2** | Evidence shows a basic plan but incomplete treatment of scope boundaries, risks, safeguards, or coordination. |
| **3** | Evidence shows competent planning with clear scope, rules, test approach, constraints, and reasonable safeguards. |
| **4** | Evidence shows strong planning for complex environments, including nuanced risk controls, contingencies, stakeholder coordination, and explicit boundaries. |
| **5** | Evidence shows exceptional engagement design with rigorous authorization, risk management, stop conditions, logistics, and safeguards tailored to a complex target environment. |
| **N/A** | Available evidence does not permit a reliable assessment of engagement planning or rules of engagement. |

**Source basis:** NIST SP 800-115 provides guidance for planning and conducting security tests and includes a Rules of Engagement template covering purpose, scope, assumptions/limitations, risks, personnel, and schedule. O\*NET Penetration Testers includes developing penetration-testing processes.

**Citations:** \[C1\], \[C3\]

## **PT-02 — Vulnerability Identification & Assessment**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to identify and assess meaningful security weaknesses across relevant systems, networks, or applications?

**Evidence to consider:** Findings, vulnerability research, manual testing evidence, scanner validation, application/network test results, attack-surface analysis, or assessment reports.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows superficial or unreliable vulnerability identification with substantial missed or unsupported findings. |
| **2** | Evidence shows basic identification of common vulnerabilities, often relying heavily on automated tools with limited validation. |
| **3** | Evidence shows competent identification and validation of relevant vulnerabilities across typical target environments. |
| **4** | Evidence shows strong discovery of non-obvious or chained weaknesses using multiple techniques and sound technical judgment. |
| **5** | Evidence shows exceptional vulnerability-discovery depth across complex environments, including difficult, novel, or high-impact weaknesses supported by strong evidence. |
| **N/A** | Available evidence does not permit a reliable assessment of vulnerability identification. |

**Source basis:** O\*NET Penetration Testers includes identifying security-system weaknesses, gathering intelligence to identify vulnerabilities, evaluating vulnerability assessments, and testing networks/web applications/computers. NICE provides a standardized task/knowledge/skill framework for cybersecurity work.

**Citations:** \[C1\], \[C2\]

## **PT-03 — Controlled Exploitation & Adversary Emulation**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to safely exploit validated weaknesses or emulate realistic attacker techniques to assess security controls?

**Evidence to consider:** Proofs of concept, exploit chains, adversary-emulation plans, red-team artifacts, privilege escalation/lateral movement evidence, controlled payloads, or documented attack paths.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little ability to demonstrate exploitability safely or credibly. |
| **2** | Evidence shows limited proof-of-concept exploitation, with narrow technique depth or weak control of risk. |
| **3** | Evidence shows competent, controlled exploitation or attacker emulation sufficient to demonstrate realistic security impact. |
| **4** | Evidence shows strong multi-step exploitation/adversary emulation across complex attack paths while maintaining control and minimizing operational impact. |
| **5** | Evidence shows exceptional adversary-emulation depth, including sophisticated chaining, creative tradecraft, and disciplined control of risk in complex environments. |
| **N/A** | Available evidence does not permit a reliable assessment of exploitation or adversary emulation. |

**Source basis:** O\*NET Penetration Testers defines the occupation around simulated internal/external cyberattacks and includes developing/executing tests that simulate known threat-actor techniques and exploiting device vulnerabilities. NICE describes cybersecurity work through task, knowledge, and skill statements.

**Citations:** \[C1\], \[C2\]

## **PT-04 — Technical Depth, Tool Selection & Adaptation**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to select, configure, adapt, or extend penetration-testing tools and techniques for the target environment?

**Evidence to consider:** Tooling rationale, custom scripts, payloads, manual testing, exploit modification, methodology adaptation, automation, or evidence of choosing techniques based on target characteristics.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows tool execution without meaningful understanding, adaptation, or verification. |
| **2** | Evidence shows competent use of common tools but limited customization or technique selection. |
| **3** | Evidence shows sound selection/configuration of tools and meaningful manual verification or adaptation for typical engagements. |
| **4** | Evidence shows strong technical depth, including custom scripting, technique modification, or tailored testing approaches for complex targets. |
| **5** | Evidence shows exceptional technical depth, including development of novel tooling/techniques or substantial adaptation that solves difficult testing problems. |
| **N/A** | Available evidence does not permit a reliable assessment of tool selection or technical adaptation. |

**Source basis:** O\*NET Penetration Testers includes keeping current with testing tools/methods, developing testing processes, developing infiltration tests, and maintaining knowledge of threat tactics/techniques/procedures.

**Citations:** \[C1\]

## **PT-05 — Finding Validation, Risk & Impact Assessment**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to validate findings and assess their exploitability, significance, and likely technical or organizational impact?

**Evidence to consider:** Reproduction steps, evidence of exploitability, false-positive resolution, severity rationale, attack-chain analysis, affected assets, business-impact reasoning, or prioritization decisions.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence includes unsupported or poorly validated findings and little meaningful assessment of impact. |
| **2** | Evidence shows basic validation/severity labeling but limited context, exploitability reasoning, or prioritization. |
| **3** | Evidence shows competent validation with clear evidence, reasonable exploitability assessment, and context-aware impact/prioritization. |
| **4** | Evidence shows strong analysis of chained vulnerabilities, environmental context, likelihood, technical impact, and business significance. |
| **5** | Evidence shows exceptional risk judgment, distinguishing material from immaterial findings and explaining systemic or high-consequence risk with compelling evidence. |
| **N/A** | Available evidence does not permit a reliable assessment of finding validation or risk/impact. |

**Source basis:** O\*NET Penetration Testers includes evaluating vulnerability assessments, collecting stakeholder data to evaluate risk/develop mitigation strategies, and documenting findings. NIST SP 800-115 addresses analyzing findings and developing mitigation strategies.

**Citations:** \[C1\], \[C3\]

## **PT-06 — Reporting, Communication & Remediation Guidance**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to communicate penetration-test findings clearly and provide practical, prioritized remediation guidance?

**Evidence to consider:** Technical reports, executive summaries, finding write-ups, reproduction steps, risk statements, remediation recommendations, presentations, retest results, or stakeholder communication.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence is unclear, incomplete, or not actionable; important technical details or remediation guidance are missing. |
| **2** | Evidence communicates basic findings but lacks reproducibility, prioritization, audience adaptation, or practical remediation depth. |
| **3** | Evidence provides clear, reproducible findings with reasonable impact explanation and actionable remediation guidance. |
| **4** | Evidence demonstrates strong reporting for both technical and decision-making audiences, with prioritized, context-aware remediation and clear communication. |
| **5** | Evidence demonstrates exceptional reporting and advisory capability: technically rigorous, concise, decision-relevant, and highly actionable, with effective remediation/retest support. |
| **N/A** | Available evidence does not permit a reliable assessment of reporting or remediation guidance. |

**Source basis:** O\*NET Penetration Testers explicitly includes documenting findings, writing audit reports to communicate technical/procedural findings and recommend solutions, discussing solutions with IT/management, and reporting security fixes. NIST SP 800-115 covers analyzing findings and mitigation strategies.

**Citations:** \[C1\], \[C3\]

## **PT-07 — Operational Safety & Scope Discipline**

**Reviewer question:** To what extent does the submitted evidence demonstrate disciplined testing within authorization boundaries while managing the risk of disruption, data exposure, or unintended impact?

**Evidence to consider:** Rules of engagement, stop conditions, test windows, safeguards, sensitive-data handling, coordination/escalation procedures, evidence of safe intrusive testing, or incident contingencies.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence suggests unsafe testing, scope violations, poor authorization discipline, or material disregard for operational risk. |
| **2** | Evidence shows awareness of safety/scope but inconsistent safeguards, communication, or contingency planning. |
| **3** | Evidence shows competent adherence to scope/authorization with reasonable safeguards, communication, and data-handling discipline. |
| **4** | Evidence shows strong operational judgment, proactively managing outage/data risks, dependencies, escalation, and complex constraints. |
| **5** | Evidence shows exemplary control of intrusive testing risk, with mature safeguards, explicit stop conditions, contingency planning, and disciplined execution in sensitive environments. |
| **N/A** | Available evidence does not permit a reliable assessment of operational safety or scope discipline. |

**Source basis:** NIST SP 800-115’s Rules of Engagement guidance explicitly addresses scope, assumptions/limitations, inherent testing risks, mitigation actions, test schedule, personnel, and safeguards.

**Citations:** \[C3\]

## **PT-08 — End-to-End Penetration Testing Capability**

**Reviewer question:** Considering the evidence as a whole, to what extent does the professional demonstrate the capability to independently conduct a penetration-testing engagement and produce useful security outcomes?

**Evidence to consider:** Complete engagements, project portfolios, scope-to-report evidence, client deliverables, coordinated testing across domains, remediation validation, or evidence of ownership for engagement outcomes.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence does not demonstrate the ability to conduct a credible penetration-testing engagement independently. |
| **2** | Evidence demonstrates partial engagement capability but substantial supervision or support is still needed. |
| **3** | Evidence demonstrates independent execution of typical penetration-testing engagements from planning through reporting. |
| **4** | Evidence demonstrates strong independent ownership of complex, multi-domain engagements with high-quality technical and advisory outcomes. |
| **5** | Evidence demonstrates exceptional end-to-end capability, including leadership of complex engagements, sophisticated testing, sound risk control, and consistently high-value outcomes. |
| **N/A** | Available evidence does not permit an overall judgment of end-to-end penetration-testing capability. |

**Source basis:** O\*NET defines penetration testing around simulated attacks, exploitation, vulnerability assessment, reporting, and solutions; NIST SP 800-115 provides an end-to-end planning/testing/analysis/mitigation framework; NICE supplies a standardized cybersecurity work lexicon.

**Citations:** \[C1\], \[C2\], \[C3\]

# **Part V — Machine Learning Question & Scoring Dictionary**

Role label: Data Science — Machine Learning. Primary occupational source: O\*NET Data Scientists (15-2051.00) \[D1\], supplemented by the NIST AI Risk Management Framework (AI RMF 1.0) \[D2\].

## **ML-01 — Problem Formulation & Analytical Framing**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to identify a meaningful problem, determine whether machine learning is appropriate, and formulate measurable analytical objectives?

**Evidence to consider:** Problem statements, stakeholder requirements, target/outcome definition, success metrics, baseline approaches, assumptions, decision context, or evidence of selecting ML versus simpler methods.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows an unclear or inappropriate problem formulation with little connection between the real objective and the ML task. |
| **2** | Evidence shows a basic ML formulation but weak success criteria, target definition, or consideration of alternatives/constraints. |
| **3** | Evidence shows competent framing of the objective, target, data needs, metrics, and an appropriate ML approach for typical problems. |
| **4** | Evidence shows strong framing across complex constraints, decision costs, baselines, feasibility, and stakeholder needs. |
| **5** | Evidence shows exceptional analytical judgment: the problem is reframed when necessary, ML is used only when justified, and success criteria, constraints, risks, and decision consequences are explicitly connected. |
| **N/A** | Available evidence does not permit a reliable assessment of problem formulation. |

**Source basis:** O\*NET Data Scientists includes identifying business/management problems addressable through data analysis, determining appropriate methods, and recommending data-driven solutions.

**Citations:** \[D1\]

## **ML-02 — Data Preparation & Data Quality**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to obtain, clean, transform, and prepare data appropriately for machine-learning analysis?

**Evidence to consider:** Data pipelines, cleaning code, missing-data handling, train/validation/test construction, leakage prevention, labeling, imbalance handling, feature tables, data-quality checks, or lineage documentation.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows poor data preparation or serious quality/leakage issues that undermine the analysis. |
| **2** | Evidence shows basic cleaning/transformation but limited attention to reproducibility, leakage, missingness, labels, or data-quality risks. |
| **3** | Evidence shows competent, reproducible data preparation appropriate to the modeling problem, including sensible splits and quality checks. |
| **4** | Evidence shows strong handling of complex data-quality issues, leakage, imbalance, temporal structure, lineage, or scalable pipelines. |
| **5** | Evidence shows exceptional data engineering/analytical discipline with robust provenance, quality controls, leakage prevention, scalable processing, and clear justification of data choices. |
| **N/A** | Available evidence does not permit a reliable assessment of data preparation. |

**Source basis:** O\*NET Data Scientists explicitly includes cleaning/manipulating raw data, preparing data for analysis, and analyzing/manipulating large datasets using statistical software.

**Citations:** \[D1\]

## **ML-03 — Feature Engineering & Representation**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to create, select, or represent informative predictors appropriately for the machine-learning problem?

**Evidence to consider:** Feature-selection code, transformations, embeddings/representations, domain-derived features, encoding, dimensionality reduction, leakage checks, ablation studies, or documented feature rationale.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little meaningful feature work or includes inappropriate/leaky representations. |
| **2** | Evidence shows basic transformations or feature selection with limited rationale or validation. |
| **3** | Evidence shows competent, problem-appropriate feature creation/selection with reasonable domain and statistical justification. |
| **4** | Evidence shows strong feature engineering for complex, high-dimensional, temporal, unstructured, or domain-specific data, with evidence of value and leakage control. |
| **5** | Evidence shows exceptional representation/feature strategy that materially improves performance or interpretability and is supported by rigorous analysis. |
| **N/A** | Available evidence does not permit a reliable assessment of feature engineering or representation. |

**Source basis:** O\*NET Data Scientists explicitly includes applying feature-selection algorithms and identifying relationships/trends that affect analytical results.

**Citations:** \[D1\]

## **ML-04 — Model Development, Selection & Tuning**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to select, train, tune, and compare appropriate machine-learning models?

**Evidence to consider:** Model code, baselines, algorithm comparisons, hyperparameter tuning, experiment tracking, model-selection rationale, computational trade-offs, or reproducible training pipelines.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows inappropriate or poorly implemented modeling with little rationale or comparison. |
| **2** | Evidence shows basic model fitting but limited baselines, tuning, comparison, or methodological justification. |
| **3** | Evidence shows competent selection, training, tuning, and comparison of appropriate models for typical problems. |
| **4** | Evidence shows strong model-development depth, efficient experimentation, advanced methods, and thoughtful trade-offs across performance, complexity, and constraints. |
| **5** | Evidence shows exceptional model-development judgment, including difficult modeling problems, sophisticated optimization/selection, or substantive methodological innovation with clear justification. |
| **N/A** | Available evidence does not permit a reliable assessment of model development. |

**Source basis:** O\*NET Data Scientists includes applying machine learning, developing mathematical/scientific models, comparing models using statistical performance metrics, testing/validating/reformulating models, and programming analytical functions/applications.

**Citations:** \[D1\]

## **ML-05 — Model Validation, Robustness & Performance Evaluation**

**Reviewer question:** To what extent does the submitted evidence demonstrate rigorous evaluation of model performance, generalization, robustness, and relevant risks such as bias or instability?

**Evidence to consider:** Cross-validation, holdout evaluation, calibration, confidence intervals, error analysis, subgroup analysis, robustness/stress tests, fairness analysis, sensitivity analysis, or external/temporal validation.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence relies on inadequate evaluation (for example, training performance only) or supports conclusions not justified by the validation design. |
| **2** | Evidence uses a basic validation approach but has important gaps in metrics, generalization assessment, robustness, or error analysis. |
| **3** | Evidence shows competent validation using appropriate splits/cross-validation, metrics, and interpretation for the intended task. |
| **4** | Evidence shows strong evaluation of uncertainty, calibration, robustness, subgroup performance, fairness, or distribution shift where relevant. |
| **5** | Evidence shows exceptional evaluation rigor under realistic operating conditions, with comprehensive robustness, uncertainty, bias/fairness, failure-mode, and generalization analysis. |
| **N/A** | Available evidence does not permit a reliable assessment of model validation or robustness. |

**Source basis:** O\*NET Data Scientists explicitly includes testing/validating/reformulating models and comparing models using statistical performance metrics. NIST AI RMF identifies valid/reliable, safe, secure/resilient, explainable/interpretable, privacy-enhanced, and fair-with-harmful-bias-managed characteristics for trustworthy AI.

**Citations:** \[D1\], \[D2\]

## **ML-06 — Statistical & Analytical Reasoning**

**Reviewer question:** To what extent does the submitted evidence demonstrate sound statistical, mathematical, and analytical reasoning when designing analyses and interpreting model results?

**Evidence to consider:** Experimental design, uncertainty quantification, sampling decisions, statistical tests, assumptions, causal/confounding considerations, sensitivity analyses, error decomposition, or quantitative reasoning in technical reports.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows serious analytical misconceptions or conclusions unsupported by the data/methods. |
| **2** | Evidence shows basic quantitative reasoning but limited treatment of assumptions, uncertainty, sampling, or bias. |
| **3** | Evidence shows sound statistical/analytical reasoning for typical ML and data-science work, including appropriate interpretation and assumptions. |
| **4** | Evidence shows strong reasoning about uncertainty, sampling, confounding, bias, sensitivity, and methodological trade-offs in complex analyses. |
| **5** | Evidence shows exceptional quantitative judgment, with deep statistical/mathematical reasoning that materially improves model design, inference, and decision quality. |
| **N/A** | Available evidence does not permit a reliable assessment of statistical/analytical reasoning. |

**Source basis:** O\*NET Data Scientists includes applying mathematical/statistical approaches, identifying trends/relationships, determining analysis methods, and using modeling/data analysis to support decisions.

**Citations:** \[D1\]

## **ML-07 — Interpretation, Explainability & Communication**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to interpret model results, communicate limitations and uncertainty, and translate findings into useful decisions or recommendations?

**Evidence to consider:** Reports, presentations, model cards, explanations, visualizations, stakeholder recommendations, limitations sections, feature attribution/interpretability analyses, or decision-support outputs.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence communicates results poorly or materially overstates what the model/data support. |
| **2** | Evidence presents outputs but provides limited interpretation, limitations, uncertainty, or stakeholder relevance. |
| **3** | Evidence clearly communicates results, limitations, and practical meaning to the intended audience. |
| **4** | Evidence shows strong stakeholder-tailored communication, meaningful explainability, decision relevance, and clear treatment of uncertainty/trade-offs. |
| **5** | Evidence shows exceptional ability to make complex ML results understandable and decision-useful without overstating certainty, including sophisticated explanation of trade-offs, risks, and limitations. |
| **N/A** | Available evidence does not permit a reliable assessment of interpretation or communication. |

**Source basis:** O\*NET Data Scientists includes visualizing/interpreting/reporting findings, delivering oral/written presentations, and recommending data-driven solutions. NIST AI RMF identifies explainability/interpretablity, accountability, and transparency as trustworthiness characteristics.

**Citations:** \[D1\], \[D2\]

## **ML-08 — Deployment, Monitoring & Model Lifecycle**

**Reviewer question:** To what extent does the submitted evidence demonstrate the ability to operationalize machine-learning models and manage performance, reliability, and risk across the model lifecycle?

**Evidence to consider:** Deployment pipelines, containers/cloud services, monitoring dashboards, drift detection, retraining triggers, rollback/versioning, model registry, incident response, governance, or post-deployment performance analyses.

| Score | Question-specific anchor |
| :---- | :---- |
| **1** | Evidence shows little ability to operationalize or monitor models beyond development. |
| **2** | Evidence shows basic/ad hoc deployment with limited monitoring, reproducibility, or lifecycle controls. |
| **3** | Evidence shows competent deployment and monitoring with reproducible artifacts, basic performance tracking, and reasonable maintenance practices. |
| **4** | Evidence shows strong lifecycle engineering, including monitoring for drift/performance, versioning, retraining/rollback, observability, and relevant security/risk controls. |
| **5** | Evidence shows exceptional MLOps/lifecycle maturity, integrating reliability, governance, monitoring, risk management, traceability, and continuous improvement under demanding production conditions. |
| **N/A** | Available evidence does not permit a reliable assessment of deployment, monitoring, or model lifecycle capability. |

**Source basis:** NIST AI RMF is intended for design, development, deployment, use, and evaluation of AI systems and emphasizes ongoing management of validity, reliability, safety, security, transparency, explainability, privacy, and fairness. O\*NET Data Scientists lists relevant programming, cloud/container software skills, and analytical work; the exact “MLOps” framing is Sieve’s role-specific adaptation.

**Citations:** \[D1\], \[D2\]

# **Part VI — Methodology, Source Register, Licensing & Validation Roadmap**

## **10\. How the source framework should be described**

| Recommended external description: “Sieve-developed reviewer questions are informed by occupational work activities and competencies documented in authoritative sources, including the U.S. Department of Labor’s O\*NET database and, where applicable, NIST workforce/technical frameworks. The evidence-review architecture is informed by the U.S. Office of Personnel Management’s Accomplishment Record methodology.” |
| :---- |

Avoid statements such as “O\*NET validated these questions,” “NIST certified the assessment,” or “OPM approved the Sieve scale.” None of those statements is supported by the sources.

## **11\. Source register**

| ID | Source | Publication / framework | Date/version | Use in Sieve |
| :---- | :---- | :---- | :---- | :---- |
| **M1** | U.S. Office of Personnel Management (OPM) | Accomplishment Records [https://www.opm.gov/policy-data-oversight/assessment-and-selection/other-assessment-methods/accomplishment-records/](https://www.opm.gov/policy-data-oversight/assessment-and-selection/other-assessment-methods/accomplishment-records/) | Current OPM assessment-method guidance | Supports evidence-of-accomplishment approach, critical competencies, trained raters, and competency-based benchmarks. |
| **M2** | Hough, L. M. | Development and evaluation of the “accomplishment record” method of selecting and promoting professionals [https://doi.org/10.1037/0021-9010.69.1.135](https://doi.org/10.1037/0021-9010.69.1.135) | Journal of Applied Psychology, 69(1), 135–146 (1984). DOI: 10.1037/0021-9010.69.1.135 | Research basis for accomplishment-record scoring in professionals; reported reliable ratings and relationships with job performance. |
| **G1** | Society for Industrial and Organizational Psychology (SIOP) | Principles for the Validation and Use of Personnel Selection Procedures, 5th ed. [https://www.apa.org/ed/accreditation/personnel-selection-procedures.pdf](https://www.apa.org/ed/accreditation/personnel-selection-procedures.pdf) | 2018 | Professional guidance for job-related, evidence-supported personnel selection procedures and validation. Notes that O\*NET can be a source for validation information. |
| **S1** | U.S. Department of Labor, Employment and Training Administration | O\*NET OnLine — Software Developers, 15-1252.00 [https://www.onetonline.org/link/details/15-1252.00](https://www.onetonline.org/link/details/15-1252.00) | O\*NET 31.0 / occupation updated 2026 | Primary occupational source for software requirements, design/development, testing, maintenance, integration, databases, performance, installation, communication, and planning. |
| **S2** | National Institute of Standards and Technology (NIST) | SP 800-218 — Secure Software Development Framework (SSDF) Version 1.1 [https://csrc.nist.gov/pubs/sp/800/218/final](https://csrc.nist.gov/pubs/sp/800/218/final) | February 2022 | Supports secure software development across the lifecycle and reduction/remediation of software vulnerabilities. |
| **C1** | U.S. Department of Labor, Employment and Training Administration | O\*NET OnLine — Penetration Testers, 15-1299.04 [https://www.onetonline.org/link/summary/15-1299.04](https://www.onetonline.org/link/summary/15-1299.04) | O\*NET 31.0 / occupation updated 2026 | Primary occupational source for simulated attacks, vulnerability identification, penetration-testing processes, exploitation, reporting, risk, and remediation. |
| **C2** | National Institute of Standards and Technology (NIST) | SP 800-181 Rev. 1 — Workforce Framework for Cybersecurity (NICE Framework) [https://csrc.nist.gov/pubs/sp/800/181/r1/final](https://csrc.nist.gov/pubs/sp/800/181/r1/final) | November 2020; components maintained by NICE | Provides standardized Task, Knowledge, and Skill building blocks and a common lexicon for identifying, recruiting, developing, and retaining cybersecurity talent. |
| **C3** | National Institute of Standards and Technology (NIST) | SP 800-115 — Technical Guide to Information Security Testing and Assessment [https://csrc.nist.gov/pubs/sp/800/115/final](https://csrc.nist.gov/pubs/sp/800/115/final) | September 2008 | Supports planning/conducting security testing, analyzing findings, mitigation strategies, and Rules of Engagement including scope, risks, safeguards, personnel, and schedule. |
| **D1** | U.S. Department of Labor, Employment and Training Administration | O\*NET OnLine — Data Scientists, 15-2051.00 [https://www.onetonline.org/link/details/15-2051.00](https://www.onetonline.org/link/details/15-2051.00) | O\*NET 31.0 / occupation updated 2026 | Primary occupational source for data preparation, ML/data modeling, feature selection, model validation/comparison, statistical analysis, visualization, communication, and stakeholder recommendations. |
| **D2** | National Institute of Standards and Technology (NIST) | Artificial Intelligence Risk Management Framework (AI RMF 1.0), NIST AI 100-1 [https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10) | January 2023 | Supports trustworthy AI lifecycle considerations including validity/reliability, safety, security/resilience, accountability/transparency, explainability/interpretability, privacy, and fairness. |
| **L1** | O\*NET Resource Center | O\*NET 31.0 Database Content License [https://www.onetcenter.org/license\_db.html](https://www.onetcenter.org/license_db.html) | CC BY 4.0 | O\*NET 31.0 database content may be copied/adapted with attribution, license link, and disclosure of modifications; use required trademark/attribution wording. |

## **12\. O\*NET licensing and attribution**

O\*NET 31.0 database content is licensed under CC BY 4.0. The license permits copying/adaptation provided the O\*NET 31.0 Database and USDOL/ETA are credited, the CC BY 4.0 license is linked, and modifications are identified \[L1\].

| Suggested attribution for a Sieve methodology page: “This product includes information from the O\*NET® 31.0 Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under the CC BY 4.0 license. O\*NET® is a trademark of USDOL/ETA. Sieve Scientific has modified all or some of this information. USDOL/ETA has not approved, endorsed, or tested these modifications.” |
| :---- |

Also provide a link to the CC BY 4.0 license and maintain an internal record identifying which O\*NET-derived constructs were adapted. O\*NET recommends providing a way for users to determine which material is the product developer’s own work \[L1\].

## **13\. Validation roadmap**

The current framework establishes a documented content basis and reproducible scoring architecture. It should be treated as the starting instrument, not the endpoint of validation. SIOP’s Principles emphasize evidence supporting the inferences made from selection procedures and the use of job-relevant information sources such as workers, managers, archival/performance data, research, and O\*NET \[G1\].

| Validation layer | Recommended evidence |
| :---- | :---- |
| **Phase A — Content governance** | Role SMEs review each question for relevance, redundancy, clarity, and evidence availability. Record SME names/roles, date, decisions, and revisions. |
| **Phase B — Reviewer consistency** | Pilot multiple reviewers on the same evidence packages. Estimate inter-rater agreement/reliability by question and role; identify ambiguous anchors. |
| **Phase C — Internal reliability / structure** | Evaluate item behavior, score distributions, redundancy, missing/N/A rates, and whether questions behave as intended. Do not optimize solely for alpha; preserve job-relevant breadth. |
| **Phase D — Criterion / downstream validity** | Test relationships between Sieve scores and external outcomes such as employer evaluation, work-sample performance, project outcomes, retention/success, or other defensible criteria. |
| **Phase E — Fairness and robustness** | Evaluate reviewer effects, subgroup patterns where legally/ethically appropriate, differential missing evidence, sensitivity to reviewer mix, and stability across role versions. |
| **Phase F — Ongoing calibration** | Version anchors/questions when evidence supports changes; document the reason, expected effect, and validation evidence for each revision. |
| Long-term methodological objective: the external frameworks establish why the constructs are reasonable and job-related; Sieve’s own accumulating data should establish how reliably and validly the implemented instrument measures those constructs in practice. Preserve the data needed to make that evaluation possible from day one. |  |

## **14\. Change-control checklist for any future question revision**

* Document the reason for the change and the evidence prompting it.  
* Identify whether the underlying competency changed or only the wording/anchor clarity changed.  
* Reconfirm source mapping and licensing implications.  
* Obtain role-SME review when the competency or evidence expectations materially change.  
* Create a new question version and effective date; never overwrite prior versions.  
* Assess whether old and new scores remain comparable; if not, flag a break in comparability.  
* Update reviewer training/examples and the public/internal methodology record.

## **15\. Short developer handoff summary**

| Build the assessment as versioned content, not hard-coded copy. Each role contains eight questions. Each question must store its exact wording, evidence guidance, five scoring anchors, N/A option, source mapping, and version. A submitted review permanently references the exact versions used. Keep source documentation available to administrators and exportable for audit. Keep score aggregation separate and versioned so Sieve can evolve the statistical model as validation evidence accumulates. |
| :---- |

**Source access date for web-based references: 29 August 2026\.** The source descriptions in this document are paraphrases intended to document the basis for Sieve-developed questions; the exact Sieve reviewer wording and score anchors are original adaptations unless otherwise stated.