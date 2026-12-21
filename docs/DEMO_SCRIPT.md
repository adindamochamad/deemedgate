# DeemedGate Demo Script (2:30–2:50)

Target length: 2 minutes 40 seconds. English narration. Hard-block before 1:00.

## Narration

If you assign one Jira ticket inside your Texas office to the wrong dual-national engineer, U.S. law calls that an illegal export. Civil penalties reach $1.27 million per ITAR violation.

DeemedGate is a deterministic EAR and ITAR deemed-export gate that runs entirely on Atlassian. No external APIs. No LLM math.

This is the Export Control Tower on a clean judge project. One click loads the demo program. Statutory exposure prevented: $1,645,552.

Ticket JUDGE-6 is EAR ECCN 3E001, assigned to Dr. Wei Chen, born in China, now a Canadian citizen. Under EAR 15 CFR 734.13(b), only the most recent nationality counts. Canada is NLR. Verdict: CLEAR.

The same engineer on JUDGE-7, ITAR USML Category IV. ITAR 22 CFR 120.50(b) evaluates every current and prior nationality. China is a 126.1 proscribed country. Verdict: PROHIBITED. Hard-block armed.

Watch the workflow. Moving JUDGE-7 from Backlog to In Progress fails. DeemedGate blocked the transition. Max civil penalty: $1,271,078.

One-click reassignment to Marcus Vance, a U.S. person, clears the ticket. The hold label drops. The transition succeeds.

JUDGE-9 looks like a routine firmware bug. It is unmarked. DeemedGate traces the parent epic through Teamwork Graph and Jira hierarchy, inherits ECCN 3E001, and fail-closes because Alex Mercer is unverified.

Privacy is statutory. ECO Admin View shows the country analysis. Engineer View strips citizenship under 8 U.S.C. 1324b and keeps only the verdict and cleared teammates.

Rovo, Cursor, and Claude agents call the same deterministic MCP tools. SKILL.md requires check-deemed-export before any controlled spec pull. The payload is privacy-redacted.

Every decision writes a SHA-256 audit receipt. DeemedGate stops the illegal export before the ticket moves.
