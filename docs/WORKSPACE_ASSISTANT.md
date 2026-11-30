# Workspace assistant

The assistant is available at `/dashboard/assistant`. It answers using a bounded snapshot of current applications, upcoming pending interviews, contacts, and open tasks in the selected workspace. SEEKER requests are restricted to records owned by that user; OWNER and COACH requests use records from their authorized workspace membership.

The API accepts at most 12 alternating user/assistant turns, requires a user message at both ends, limits each message to 2,000 characters and the whole conversation to 8,000 characters, and validates an assistant response up to 3,000 characters. Workspace context is capped before it is sent to Gemini. Both records and browser-provided conversation history are treated as untrusted input. The assistant cannot perform actions.

The conversation lives only in the current page session. It is not saved for future chats. The implementation uses bounded relational records only; it does not use vector retrieval, citations, or persistent chat history. Set `GOOGLE_GENERATIVE_AI_API_KEY` and Upstash REST credentials to enable requests. Missing configuration and invalid model responses return controlled errors. AI run state and latency are recorded for accepted requests, including model failures.
