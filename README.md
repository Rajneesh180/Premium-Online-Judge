# Code Arena — Online Judge

**[Live interactive demo](https://code-arena-two-black.vercel.app)** · Browser-only sample judge; no sign-in required.

A MERN-based coding practice platform with asynchronous code execution and test-case grading. Interactive runs and graded submissions use separate Redis-backed queues.

![Code Arena interface](Home.png)

## Features

- React and Monaco Editor interface for programming problems.
- Execution paths for C, C++, Python, JavaScript and Java.
- Express API with JWT cookie authentication and bcrypt password hashing.
- BullMQ workers for interactive runs and queued submissions.
- Submission identifiers and MongoDB-backed status, verdict and runtime records.
- AWS S3 storage for problem test cases.
- Optional Gemini-powered code feedback.

## Architecture

```mermaid
flowchart TD
    UI[React client] --> API[Express API]
    API --> DB[(MongoDB)]
    API --> C[Compiler API]
    C --> R[Run queue]
    C --> S[Submission queue]
    R --> RW[Run worker]
    S --> SW[Submission worker]
    SW --> S3[(S3 test cases)]
    SW --> DB
    RW --> E[Execution utility]
    SW --> E
```

The interactive endpoint waits for the run job result. The submission endpoint persists a record, enqueues a grading job and returns its identifier. The client polls the submission status. Grading jobs are configured for three attempts with exponential backoff.

## Repository layout

| Directory | Responsibility |
| --- | --- |
| `client/` | React views, editor and API client |
| `server/` | Authentication, problems, submissions and application API |
| `compiler/` | Execution API, queue workers, grading and test-case retrieval |

## Local development

Use Node.js 22, MongoDB, Redis, GCC, G++, Python 3 and JDK 17. S3 credentials and a test bucket are needed for grading. AI feedback and email flows require their respective service credentials.

```bash
git clone https://github.com/Rajneesh180/Premium-Online-Judge.git
cd Premium-Online-Judge
(cd client && npm ci)
(cd server && npm ci)
(cd compiler && npm ci)
```

Start the local database and queue with `docker compose up -d`. Copy each service's `.env.example` to `.env` and configure the values. Never commit real credentials.

| Service | Environment variables |
| --- | --- |
| Client | VITE_SERVER_URL |
| Server | PORT, CLIENT_URL, COMPILER_SERVICE_URL, COMPILER_SERVICE_TOKEN, MONGODB_URI, SECRET_KEY, AWS_REGION, AWS_S3_BUCKET_NAME, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY |
| Compiler | PORT, SERVER_URL, COMPILER_SERVICE_TOKEN, ALLOW_TRUSTED_CODE_EXECUTION, MONGODB_URI, REDIS_URL, AWS_REGION, AWS_S3_BUCKET_NAME, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY |
| Optional server integrations | GEMINI_API_KEY, COMPILER_API_KEY, EMAIL_USER, EMAIL_PASS, EMAIL, PASS |

Set the client API URL and server compiler URL to the corresponding service addresses. Set `CLIENT_URL` to your frontend origin and use the same randomly generated service token (at least 32 characters) in both backend services. Generate independent JWT and service secrets. Keep `ALLOW_TRUSTED_CODE_EXECUTION=false` unless running exclusively trusted local samples.

Start each service in a separate terminal:

```bash
cd server && npm start
# In a separate terminal, from the repository root:
cd compiler && npm start
# In a separate terminal, from the repository root:
cd client && npm run dev
```

## Engineering trade-offs

Separate queues distinguish interactive execution from asynchronous grading. The current worker implementation cleans up interactive execution directories even when execution fails. Submission status and history endpoints are scoped to the authenticated user, and user-management routes require administrator authorization.

## Testing

```bash
cd compiler && npm test
```

GitHub Actions runs compiler regression tests and the frontend production build. See [CI runs](../../actions) for results. The executor unit tests require no external services; CI also provisions MongoDB for the scoring integration test. No AWS credentials are required.

## Public demo

With no VITE_SERVER_URL configured, the Vite client opens an interactive browser-only sample judge. It evaluates predefined functions on sample or custom inputs; it does not execute arbitrary code or use backend accounts. Configure VITE_SERVER_URL to access the full-stack application locally. The local subprocess executor is disabled by default and is not an isolation boundary for untrusted code. See [security guidance](SECURITY.md) and [system design](HLD.md).

## License

Originally a collaborative internship project; see [LICENSE](LICENSE) for the original MIT copyright notice.
