# Project Baseline V1 - Current System Configuration

This document establishes the frozen baseline specifications of the SkinAgent AI system before introducing the Multi-Agent Consensus and Selective Deferral research features.

---

## 1. Current Architecture Overview

The baseline system is a database-backed skincare e-commerce assistant featuring:
* **In-Memory Biometric Processing**: The client captures or uploads a user face image, runs client-side quality validation (Face Gatekeeper v2), and submits a multipart/form-data payload to the backend route `POST /api/chat`.
* **External Visual APIs**: The backend forwards in-memory binary image buffers to three external ngrok-tunneled endpoints:
  * Skin Condition classifier
  * Skin Type classifier
  * Acne Severity (including YOLO lesion count and CNN severity grade) classifier
* **post-hoc Visual Explanations**: Heatmaps (Grad-CAM, Grad-CAM++, EigenCAM) are generated on-demand by proxying the image file to an external Colab/ngrok backend during the active chat session.
* **Basic Safety Triage**: Skin classifications are mapped to safety levels (`LOW_RISK`, `MODERATE_RISK`, `HIGH_RISK`, `UNCERTAIN`) which dictate active ingredient allowances.
* **Grounded Recommendations**: Recommendations are cross-referenced with a synthetic catalog in MongoDB. Unresolved selections default to basic barrier support formulas.

---

## 2. Technical Limitations & Black-Box Dependencies

* **Black-Box Dependency**: The acne classification pipeline depends entirely on external web services. If the ngrok tunnels or third-party servers are offline or time out, the system cannot perform evaluations locally and defaults to `UNCERTAIN` classification.
* **Lack of Epistemic Calibration**: The system relies on softmax output probabilities as confidence values. It cannot measure epistemic (model) uncertainty or differentiate between clear inputs vs out-of-distribution (OOD) queries that bypass the initial gatekeeper.
* **No Selective Deferral**: The decision-support engine does not feature an abstention gate. If a low-quality or highly ambiguous image bypasses the Face Gatekeeper v2, the model predicts a severity grade anyway, risking incorrect product recommendations.
* **Uncoordinated Orchestration**: The LangChain-based execution engine plans steps and queries products, but does not execute a collaborative multi-agent consensus review to verify draft responses against clinical safety rubrics.

---

## 3. Safety Fallback & Privacy Boundaries

* **Uncertainty Fallback**: If any visual API times out or fails, the backend immediately halts targeted recommendations, marks the triage status as `UNCERTAIN`, and suggests gentle cleansers/moisturizers.
* **Biometric Privacy Safeguard**: Raw file objects, base64 data, face crops, and Blob URLs are **never saved** in MongoDB collections, log files, or browser storage. All visual analysis metadata is saved as standard scalar keys (e.g. `condition: "acne"`).
* **Banned Vocabulary**: Handled via simple regex checks inside the `guardUserInput` helper. It intercepts and blocks user queries containing diagnostic keywords, returning text refusals before executing any tools.
