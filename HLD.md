# System design

## Service boundaries

The React client calls the Express application API. The API authenticates sessions using JWT cookies and resolves the current user from MongoDB. Administrative routes require the database-backed administrator role. Submission reads use the authenticated user's ID.

The compiler API accepts requests with a shared service credential. It validates language and payload size before queueing a job. Execution must be explicitly enabled for trusted local development.

## Submission lifecycle

```mermaid
stateDiagram-v2
    [*] --> Queued
    Queued --> Processing
    Queued --> Error: enqueue failure
    Processing --> Queued: retryable failure
    Processing --> Error: attempts exhausted
    Processing --> Accepted
    Processing --> WrongAnswer
```

A submission is persisted before enqueueing. Its MongoDB ID is also the BullMQ job ID. Queue insertion failures are recorded; completed verdicts are not deliberately overwritten by retries. Grading validates the number of test fixtures retrieved from S3 before running code.

MongoDB and Redis are separate systems: this is not an atomic distributed transaction. A crash between writes can leave a record requiring reconciliation. A stable job ID reduces duplicate work but does not guarantee exactly-once execution. A partial unique MongoDB index limits first-acceptance awards to one per user and problem title. The concurrency integration test checks concurrent accepted submissions and replay.

## Execution

The run queue handles interactive code and the submission queue handles grading. Workers create temporary directories and remove them in finally blocks. The executor launches processes without a shell, measures monotonic elapsed time, limits output, applies compilation and execution deadlines, and attempts process-group termination on Unix.

The current compiler container is a deployment unit, not a per-job sandbox. Execution is disabled by default. Timeouts and a reduced environment do not prevent filesystem access, network access, memory exhaustion or process escape.

## Data and operational boundaries

MongoDB stores user, problem and submission records. S3 holds test-case inputs and expected outputs. Redis holds queue data and bounded job history. No credentials are stored in environment examples. Compose starts development MongoDB and Redis on loopback interfaces.

## Validation

The compiler regression suite covers subprocess behavior and request validation. CI also checks the frontend build. CI includes a MongoDB scoring integration test. Full Redis, S3 and email integration coverage, per-job isolation and abuse controls remain future work. See [SECURITY.md](SECURITY.md) for deployment restrictions.
