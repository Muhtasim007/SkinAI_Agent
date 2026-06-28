# Presentation Demo Script

Use this step-by-step sequence of actions and talking points to demonstrate the application to examiners.

## Step 1: Initialization & Controls
- **Action**: Navigate to `http://localhost:3000/demo`.
- **Explanatory Point**: Explain that this control dashboard manages thesis evaluations. Show that the backend is connected and running database integrity tests.

## Step 2: Gatekeeper & Resolution Triage Check
- **Action**: Click "Test Gatekeeper FAIL" on the `/demo` panel. Show that an image with dimensions `120x120` is immediately rejected.
- **Action**: Click "Test Gatekeeper PASS" showing that a proper `1200x1600` input passes quality checks.
- **Explanatory Point**: Highlight that the system implements a strict "garbage-in-garbage-out" pre-filter (Face Gatekeeper v2) to prevent low-resolution, blurred, or poorly-lit captures from consuming LLM tokens.

## Step 3: Interactive Chat App Flow
- **Action**: Click "Enter Main Chat App".
- **Action**: Initiate a chat, upload an image, and select a simulated skin profile (e.g. Oily, mild acne).
- **Explanatory Point**: Show how the AI assistant responds in real-time, matching products from the local database.

## Step 4: Patient vs. Expert View Toggle
- **Action**: Toggle the "Patient View / Expert View" switch at the top of the chat or inside an assistant message bubble.
- **Explanatory Point**: Demonstrate that "Expert View" displays technical parameters like model-estimated severity indexes, grounding percentages, and AI reasoning traces, while "Patient View" simplifies definitions for home care users.

## Step 5: Ingredient Evidence & Citations
- **Action**: Click on a product card, then click "View Evidence". The Ingredient Evidence Drawer slides open.
- **Explanatory Point**: Point out that every product recommendation lists active ingredients with direct evidence matches (High, Moderate, Limited strength) to prevent hallucinated medical assertions.
