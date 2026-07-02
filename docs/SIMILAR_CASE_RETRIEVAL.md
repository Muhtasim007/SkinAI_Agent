# Similar-Case Retrieval

Retrieves de-identified historical case profiles to support clinical context without storing user media.

## Architecture

* Matches condition, severity, and skin type attributes against a structured database.
* Excludes raw patient images, base64 data, and object URLs.
* Show similarity results in Expert View only.
* If de-identified database is missing, returns `SIMILAR_CASE_CORPUS_NOT_CONFIGURED` gracefully.
