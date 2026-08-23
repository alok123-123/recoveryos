# RecoveryOS Pitch Script (5 Minutes)

**Target Audience:** Razorpay AI Buildathon Judges (Track 3)

---

### [0:00 - 1:00] The Hook & The Problem
**Visual:** The sleek RecoveryOS Dashboard showing the "At-Risk Value" metric.

"Hi, I'm Alok, and this is RecoveryOS. 
For Track 3, Razorpay asked us to build an agent that doesn't just act like a chatbot, but acts like a compliant financial operator. It needs to detect revenue at risk, decide on an intervention, execute it, and crucially—know when to stop. 

Most AI tools fail here because they hallucinate or break policy. RecoveryOS solves this with a strict 'Detect, Decide, Recover' pipeline governed by a hard-coded Policy Engine."

### [1:00 - 2:30] The Demo: Batch Simulation
**Visual:** Terminal running `run_simulator.ts`, then switching to the Frontend Dashboard.

"Let's look at the data. I've generated 200 synthetic failed transactions. When I run our batch simulator, the Agent Pipeline takes over. 

For every single transaction, the agent uses Structured Outputs to analyze the failure reason and calculate a recovery score based on the customer's lifetime value. It then chooses between a retry, sending a message, or offering an alternate payment method.

Here on the dashboard, we see it processed nearly ₹500,000 at risk, achieving a 61% recovery rate on eligible cases."

### [2:30 - 3:30] The Secret Sauce: The Policy Engine & Audit Trail
**Visual:** Clicking into a case on the dashboard to show the Audit Trail modal.

"But the most important metric on this dashboard is this one: 'Stopped Cases'. 
Out of 200 cases, exactly 91 were halted. Why? Because the agent is bounded by a Policy Engine. 

If we look at the audit trail for this stopped case, we can see the system aborted because the transaction was below our ₹500 minimum threshold. On another case, the agent was forced to choose a conservative 'Retry' action first because the customer was identified as high-value. 

The AI is smart, but the Policy Engine is the boss. Every single step is logged immutably in MongoDB, creating the exact audit trail compliance teams need."

### [3:30 - 4:30] Transparency & Honesty
**Visual:** Showing the README's "What's Real vs Mocked" section.

"To be completely transparent with the judging panel: the decision engine, the structured LLM reasoning, the policy guardrails, and the audit logging are 100% real and running locally. 

Because we don't have access to live SMS gateways or real bank endpoints, the actual sending of WhatsApp messages and the final money movement are mocked and explicitly logged as 'simulated' in the audit trail. All financial metrics shown are synthetic."

### [4:30 - 5:00] Conclusion
**Visual:** Back to the Dashboard overview.

"RecoveryOS proves that AI can be trusted with revenue recovery if you constrain it with deterministic policies and demand full auditability. 
Thank you."
