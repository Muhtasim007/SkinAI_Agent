# Glossary of Terms - SkinAgent AI

This glossary defines the technical terms, safety categories, explainability models, and architectural components utilized within the SkinAgent AI project.

---

## 1. Safety & Privacy Gates

* **Face Gatekeeper v2**: A pre-inference quality filter that checks image dimensions, brightness, contrast, blur, face size coverage, centeredness, and face count before allowing visual API processing.
* **OOD (Out-of-Distribution)**: Images that do not match the expected distribution (e.g., uploading a cat, landscape, or blurred object instead of a centered human face). Checked by Face Gatekeeper.
* **Input Quality**: The computed rating score (0-100) assigned by the Face Gatekeeper v2. Scans below the threshold are blocked client-side.
* **Safety Triage**: The classification system sorting queries and skin estimates into four safety risk tiers (`LOW_RISK`, `MODERATE_RISK`, `HIGH_RISK`, `UNCERTAIN`) which govern product matching.
* **HIGH_RISK**: Safety class assigned to severe conditions or clinical queries. Restricts matching to gentle supportive cosmetics and forces dermatologist-consultation alerts.
* **UNCERTAIN**: Safety class assigned if downstream APIs time out or fail. Restricts product suggestions to cleanser, basic moisturizer, and SPF.

---

## 2. Explainability (XAI) & Reports

* **XAI (Explainable Artificial Intelligence)**: Models and techniques that expose internal deep learning layers to developers, clinicians, and users to verify model decisions.
* **Grad-CAM**: Gradient-Weighted Class Activation Mapping. Generates visual heatmaps highlighting which image pixels had the highest activation for a target prediction class.
* **Grad-CAM++**: An advanced Grad-CAM variation providing better localization of multiple occurrences of the same concern.
* **EigenCAM**: An explainability CAM method that does not depend on target class gradients, showing general feature layout activations.
* **Model-Gradient Visualization**: The correct term describing the heatmaps and overlays produced by CAM. It is not an exact lesion boundary detector or clinical diagnosis.
* **Non-Diagnostic Visual Analysis**: Skincare analysis based on model-estimated parameters. It does not constitute a doctor-grade medical examination.
* **Patient View**: The standard layout of skin reports and chat bubbles formatted for laypeople, hiding complex XAI heatmaps and run latencies.
* **Expert View**: The detailed panel containing model activation CAM heatmaps, tool latencies, agentic retry counters, and safety triage rules, tailored for researchers.
* **SHA-256 Report Hash**: A unique digital signature generated from report metrics to guarantee data integrity and audit compliance.

---

## 3. Grounding & Commerce

* **Recommendation Grounding**: The validation step matching LLM-suggested items against active catalog products in the database.
* **Hallucination Guard**: Intercepts product selections and removes any suggested IDs/slugs that do not exist in the database, preventing hallucinated product recommendations.
* **Safety Recommendation Guard**: Prevents recommending active chemicals (e.g. acids) to high-risk or uncertain skin profiles, prioritizing barrier-support formulas.
* **Ingredient Evidence Drawer**: A slide-out panel showing product roles, ingredient active chips, citation records, and clinical disclaimers.

---

## 4. Agentic AI Framework

* **Agentic Workflow**: An autonomous plan-execute-verify cycle run by structured LLM agents rather than static conditional code paths.
* **Deterministic Validator**: A regex-based rule checker auditing drafts for prohibited clinical words (e.g. *cure*) before text is sent to the user.
* **LLM Critic**: An internal evaluator agent that reviews drafts against safety and wording guidelines and outputs structured JSON audit feedback.
* **Reflective Rewriter**: An LLM agent that edits drafts based on critic feedback during revision loops.
* **Conservative Fallback**: Pre-written safety-compliant responses returned immediately if revision loops fail or exceed retry limits.
* **AgentOps**: System monitoring logs capturing latency, intents distribution, safety signals, and retry frequencies.
* **Trace Replay**: A timeline component rendering states, planner paths, and tool performance metrics.
* **Ablation**: Testing system safety by running scenarios with safety features bypassed to verify safety filter effectiveness.
