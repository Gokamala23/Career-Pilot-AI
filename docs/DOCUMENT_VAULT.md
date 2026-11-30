# Document vault

Documents are stored in a private Cloudflare R2 bucket. The browser sends file bytes and a document category; the server validates the file, assigns a workspace and owner scoped object key, and persists metadata. Object keys are never returned from the API. Downloads use signed URLs that expire after 60 seconds.

Supported files are PDF, DOCX, UTF-8 TXT, PNG, and JPEG up to 10 MB. Resume uploads can either create a new document or append a version to an existing resume. The active document points to the latest upload, and each resume version keeps its own filename, content type, size, and storage key. Deleting the resume removes its tracked objects and metadata.

Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` in the runtime environment. The API returns `503 STORAGE_UNAVAILABLE` when these values are missing. Live upload, signing, and deletion behavior still requires verification against a configured R2 account; no credentials are included in this repository.

The extraction API supports PDF, DOCX, and TXT. It returns bounded plain text for downstream resume analysis. Image OCR is not configured.
