# Resume matching

The pipeline's **Resume match** action selects a resume owned by the same candidate as the application. The API checks membership, application scope, document workspace, owner, and resume type before loading content through the server-side document extractor. It never accepts a storage key from the browser.

Gemini is required for matching; unlike job fit estimation, this operation does not return a deterministic score when the model is unavailable. The match response uses a strict bounded schema for its score, evidence-based strengths, missing skills, and next-step roadmaps. Transferable skill paths are an optional second response. Malformed or unsupported paths are discarded while preserving a valid match, and accepted relationships are cached in `SkillRelationship`.

Configure `GOOGLE_GENERATIVE_AI_API_KEY` and Upstash REST credentials for rate limiting, plus Cloudflare R2 credentials for the resume source file. Missing model, rate-limit, or storage configuration is reported as an actionable service error. Resume text is bounded before it is sent to the model; uploaded content is marked as untrusted input in model instructions.

Automated validation of model outputs and forbidden document access remains tracked in the parity issue's test acceptance criteria.
