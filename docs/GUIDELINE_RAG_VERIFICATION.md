# Guideline RAG Verification

> Consolidated report-ready context: [docs/skinagent-report-pack/05_AGENTIC_AI_CONTRIBUTION.md](skinagent-report-pack/05_AGENTIC_AI_CONTRIBUTION.md), [docs/skinagent-report-pack/08_SAFETY_PRIVACY_GUARDRAILS.md](skinagent-report-pack/08_SAFETY_PRIVACY_GUARDRAILS.md), and [docs/skinagent-report-pack/14_PAPER_CLAIMS_GUIDE.md](skinagent-report-pack/14_PAPER_CLAIMS_GUIDE.md).

Verifies final generated non-diagnostic support claims against local guideline text offline.

## Implementation Mechanics

1. **Chunking**: Plain text files placed inside `data/guidelines` are loaded into paragraphs.
2. **Retrieval**: Term-frequency keyword matches retrieve the top 3 relevant chunks offline.
3. **Verification**: Draft claims are split into sentences and checked for matching keyword overlap.
4. **Offline-Only**: System runs offline without making network queries. Missing corpus returns `GUIDELINE_CORPUS_NOT_CONFIGURED` without inventing fake citations.

---

### Guideline Corpus Verification Setup
* **Corpus Directory**: Located at the project root `data/guidelines` (supporting both `.txt` and `.md` formats).
* **Chunk Strategy**: Loaded dynamically split by paragraph breaks (`\n\n+`) with minimum paragraph length of 20 characters.
* **Lexical Match Algorithm**: Uses keyword term-frequency scoring over search queries to match reference textbook statements.
* **Verification Outcome**: Benchmark evaluates matching rates, confirming valid non-diagnostic safety claims against evidence-based sources.
