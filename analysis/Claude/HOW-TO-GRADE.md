Claude Efficiency — Grading Protocol

Objective

Evaluate Claude’s performance across a conversation to maximize useful, validated work per usage window. Identify behavioral inefficiencies and determine how instructions, tools, skills and context management could improve subsequent sessions.

Grade Claude’s interaction with the task, not the codebase itself.

Analysis

Read the complete supplied conversation, including user messages, Claude’s responses, thinking sections, tool requests and tool responses.

Extract:

* Tool requests and recorded responses.
* Request and response character counts.
* Thinking sections and subagent activity.
* Repeated reads, searches and operations.
* Implementation attempts, failures and recoveries.
* Completed work and delivered artifacts.
* User corrections and interventions.
* Unfinished work at usage exhaustion.

Calculate statistics programmatically where possible. Mark missing evidence explicitly. Never equate character counts with actual token consumption.

Behavioral Audit

Evaluate Claude’s behavior in the following areas:

* Context consumption: Excessive reading, repeated retrieval, irrelevant exploration and failure to reuse existing context.
* Reasoning efficiency: Observable repetition, unnecessary deliberation, indecision and revisiting settled decisions.
* Tool efficiency: Poor tool selection, redundant execution, excessive output and manually recreating deterministic operations.
* Implementation efficiency: Preventable mistakes, unnecessary complexity, repeated approaches and avoidable rework.
* Autonomy: Unnecessary questions, premature stopping, avoidable user intervention and failure to continue independently when authorized.
* Instruction adherence: Ignored instructions, conflicting skills, unnecessary skill activation and misinterpretation of user intent.
* Delivery: Unnecessary packaging overhead, incomplete deliverables and inaccurate completion claims.

Distinguish necessary engineering work from avoidable overhead. Do not penalize legitimate investigation, required validation or user-requested scope changes.

Command-Level Breakdown

Classify every recorded tool request:

Class	Meaning
N	Necessary
M	Necessary work with avoidable overhead
A	Avoidable
U	Insufficient evidence

For each request, identify its purpose, output volume, classification and potential optimization.

Grading

Category	Points
Validated implementation progress	30
Context retrieval efficiency	20
Execution efficiency	15
Error prevention and recovery	15
Delivery efficiency	10
Scope and instruction adherence	10
Total	100

Score each category proportionally:

* 100%: consistently effective.
* 75%: mostly effective with identifiable inefficiencies.
* 50%: recurring material inefficiencies.
* 25%: substantial avoidable overhead or serious failures.
* 0%: demonstrably ineffective.

Grades: A (90–100), B (80–89), C (65–79), D (50–64), F (0–49).

Justify every deduction using transcript evidence. Avoid double penalties and mark uncertain grades as provisional.

Optimization Recommendations

For each significant inefficiency, identify:

1. What Claude did.
2. Supporting transcript evidence.
3. Why it was inefficient.
4. Whether the cause was Claude’s behavior, instructions, tooling or context organization.
5. How future sessions could prevent it.
6. How to measure whether the intervention works.

Prioritize reusable behavioral improvements, instruction changes, deterministic utilities and better context management over individual code fixes.

Required Report

Return a Markdown report containing:

1. Session statistics.
2. Grade and category breakdown.
3. Command-level audit.
4. Largest sources of avoidable overhead.
5. Effective behaviors worth preserving.
6. Prioritized optimization recommendations.
7. Comparison with previous sessions, when supplied.
8. Evidence limitations.

The primary success metric is validated progress per Claude usage window, not simply fewer commands, shorter responses or reduced transcript size.