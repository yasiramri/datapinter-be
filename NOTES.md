# Implementation Notes

**Candidate:** Muhammad Yasir Amri
**Date:** 1 December 2025  
**Time Spent:** ~2 hours

## Main Bugs/Issues Found

### 1. InMemoryTodoRepository - Update Method Creates New Entities

**Issue:**  
The `update` method in `InMemoryTodoRepository` was creating a new todo entity when the ID was not found, instead of returning `null`. This violates the expected behavior where `update` should only update existing entities.

**Fix:**  
Changed the method to return `null` when the todo is not found, preventing silent creation of new entities.

**Impact:**  
This ensures data integrity and prevents unexpected behavior where updates to non-existent todos would create new entities with partial data.

### 2. InMemoryTodoRepository - findDueReminders Doesn't Filter by Status

**Issue:**  
The `findDueReminders` method was only checking if `remindAt <= currentTime`, but not filtering by `status === "PENDING"`. This meant that `DONE` todos could be processed as reminders.

**Fix:**  
Added a check to only return todos with `status === "PENDING"` in addition to the `remindAt` check.

**Impact:**  
Ensures that only pending todos are processed for reminders, as per the business logic requirement.

### 3. TodoService - Missing Input Validation

**Issue:**  
The `createTodo` method accepted `any` type and had no validation for:

- Empty or whitespace-only titles
- Non-existent user IDs

**Fix:**  
Added validation to check:

- Title must be a non-empty string (trimmed)
- User ID must refer to an existing user

**Impact:**  
Prevents invalid data from being created and provides clear error messages to API consumers.

### 4. TodoService - Generic Error Messages

**Issue:**  
Error messages like "Not found" were too generic and didn't provide context about what wasn't found.

**Fix:**  
Changed error messages to be more specific, e.g., `Todo with id "${todoId}" not found` and `User with id "${userId}" not found`.

**Impact:**  
Better debugging experience and clearer API error responses.

### 5. TodoService - processReminders Doesn't Check Status

**Issue:**  
The `processReminders` method didn't explicitly check if todos were `PENDING` before processing them, relying only on the repository filter.

**Fix:**  
Added an explicit check for `status === "PENDING"` in the processing loop as a safety measure.

**Impact:**  
Defense in depth - ensures that even if the repository filter has issues, the service layer won't process non-pending todos.

### 6. Type Safety Issues - Using `==` Instead of `===`

**Issue:**  
Multiple places used loose equality (`==`) instead of strict equality (`===`), which can lead to unexpected type coercion.

**Fix:**  
Replaced all `==` with `===` in:

- `InMemoryTodoRepository.findById`
- `InMemoryUserRepository.findById`
- `TodoService.completeTodo`

**Impact:**  
Better type safety and prevents potential bugs from type coercion.

### 7. SimpleScheduler - No Error Handling

**Issue:**  
The scheduler didn't handle errors in scheduled functions, which could crash the entire process if an error occurred.

**Fix:**  
Wrapped the scheduled function execution in a try-catch block to log errors without crashing.

**Impact:**  
Makes the scheduler more robust and prevents the entire application from crashing due to errors in reminder processing.

### 8. SimpleScheduler - Duplicate Interval Creation

**Issue:**  
Calling `scheduleRecurring` with the same name multiple times would create multiple intervals without cleaning up the previous one.

**Fix:**  
Added a check to stop any existing interval with the same name before creating a new one.

**Impact:**  
Prevents memory leaks and ensures only one interval runs per task name.

---

## How I Fixed Them

### Type Safety Issues

- Replaced all `==` with `===` for strict equality checks
- Removed `any` types where possible (kept in `createTodo` for flexibility but added validation)
- Used proper TypeScript types throughout

### Validation Issues

- Added title validation (non-empty, trimmed)
- Added user existence validation before creating todos
- Added request body validation in Express handlers

### Data Integrity Issues

- Fixed `update` method to not create new entities
- Fixed `findDueReminders` to only return PENDING todos
- Added explicit status checks in `processReminders`

### Logic Errors

- Fixed reminder processing to only affect PENDING todos
- Made `completeTodo` idempotent (already was, but improved error messages)
- Ensured `processReminders` is idempotent

### Error Handling

- Improved error messages with context
- Added error handling in scheduler
- Added proper HTTP status codes in API responses
- Added try-catch blocks in Express handlers

---

## Framework/Database Choices

### HTTP Framework

**Choice:** Express.js  
**Reasoning:**  
Express is the most popular and well-established Node.js framework with excellent TypeScript support, extensive middleware ecosystem, and straightforward routing. It's battle-tested and widely understood, making it a safe choice for this exercise.

### Database

**Choice:** PostgreSQL with Prisma ORM  
**Reasoning:**

- PostgreSQL is a robust, production-ready relational database
- Prisma provides excellent TypeScript support with type-safe queries
- Prisma migrations make schema management easy
- The Prisma client generates types from the schema, ensuring type safety
- Good performance and supports complex queries when needed

### Runtime

**Choice:** Bun (as specified by user)  
**Reasoning:**  
Bun is a fast JavaScript runtime that supports TypeScript natively and has excellent performance characteristics. It's compatible with Node.js APIs, making it easy to use with Express and Prisma.

### Package Manager

**Choice:** npm (as specified by user)  
**Reasoning:**  
npm is the standard package manager for Node.js projects and is widely used and understood.

---

## Database Schema Design

The Prisma schema defines two main models:

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String
  createdAt DateTime @default(now())
  todos     Todo[]
}

model Todo {
  id          String      @id @default(uuid())
  userId      String
  title       String
  description String?
  status      TodoStatus  @default(PENDING)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @default(now()) @updatedAt
  remindAt    DateTime?
  user        User        @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([status, remindAt])
}

enum TodoStatus {
  PENDING
  DONE
  REMINDER_DUE
}
```

Key design decisions:

- Used UUIDs for primary keys for better distribution and security
- Added indexes on `userId` and `(status, remindAt)` for query performance
- Used cascade delete so todos are deleted when users are deleted
- Made `remindAt` nullable since it's optional
- Used enum for `TodoStatus` to ensure type safety

---

## How to Run My Implementation

### Prerequisites

- PostgreSQL installed and running locally
- Node.js or Bun runtime
- npm installed

### Setup Steps

1. Install dependencies:

   ```bash
   npm install
   ```

2. Set up the database:

   - Ensure PostgreSQL is running
   - Create the database (if it doesn't exist):
     ```bash
     createdb interview
     ```
   - Or use the connection string: `postgresql://yasir@localhost:5432/interview?schema=public`

3. Set up environment variables:

   - Create a `.env` file in the root directory with:
     ```
     DATABASE_URL="postgresql://yasir@localhost:5432/interview?schema=public"
     ```

4. Generate Prisma client:

   ```bash
   npm run prisma:generate
   ```

5. Run database migrations:
   ```bash
   npm run prisma:migrate
   ```

### Running the Application

```bash
npm run dev
```

Or for production:

```bash
npm run build
npm start
```

The server will start on port 3000 (or the port specified in the `PORT` environment variable).

### Running Tests

```bash
npm test
```

Note: Tests use the in-memory repositories, so they don't require a database connection.

---

## Optional Improvements Implemented

- [x] Structured Logging (basic console logging for errors in scheduler)
- [x] Environment Configuration (DATABASE_URL, PORT)
- [x] Graceful Shutdown (SIGTERM and SIGINT handlers)
- [ ] Pagination
- [ ] Filtering/Sorting
- [ ] Rate Limiting
- [ ] Docker Setup
- [ ] Integration Tests
- [ ] API Documentation
- [ ] Health Check Endpoint

### Details

**Structured Logging:** Added error logging in the scheduler to catch and log errors without crashing the process.

**Environment Configuration:** The application reads `DATABASE_URL` and `PORT` from environment variables.

**Graceful Shutdown:** Added handlers for SIGTERM and SIGINT to properly stop the scheduler and close the HTTP server before exiting.

---

## Future Improvements

If I had more time, I would add/improve:

1. **Pagination for GET /todos:** Add `limit` and `offset` query parameters to support pagination for large result sets.

2. **Input Validation Library:** Use a library like Zod or Yup for more robust request validation and automatic error messages.

3. **Structured Logging:** Implement a proper logging library (e.g., Winston or Pino) with log levels and structured output.

4. **Health Check Endpoint:** Add a `/health` endpoint for monitoring and load balancer health checks.

5. **API Documentation:** Add OpenAPI/Swagger documentation for the API endpoints.

6. **Integration Tests:** Add integration tests that test the full stack with a test database.

7. **Error Handling Middleware:** Create a centralized error handling middleware in Express for consistent error responses.

8. **Database Connection Pooling:** Configure Prisma connection pooling for better performance under load.

9. **Soft Delete:** Add a `deletedAt` field to todos for soft deletion instead of hard deletion.

10. **Transaction Support:** Use Prisma transactions for operations that need to be atomic (e.g., creating a user and their first todo).

---

## Assumptions Made

1. The database `interview` already exists or will be created manually before running migrations.

2. PostgreSQL is running on localhost:5432 with the user `yasir` having access.

3. The application will run in a single process (not distributed), so the in-memory scheduler is sufficient.

4. Reminder processing every 60 seconds is acceptable (this could be made configurable).

5. The API doesn't require authentication/authorization for this exercise.

---

## Challenges Faced

1. **Prisma Client Initialization:** Initially created a new PrismaClient instance in each repository, which could lead to connection pool exhaustion. Fixed by creating a singleton Prisma client instance.

2. **Type Safety with Prisma:** Ensuring that Prisma's generated types match the domain types required careful mapping in the repository implementations.

3. **Test Compatibility:** Ensuring that the fixes to in-memory repositories don't break existing tests while also making the code more correct.

4. **Error Message Consistency:** Balancing between detailed error messages for debugging and not exposing too much internal information to API consumers.

---

## Additional Comments

- The implementation maintains backward compatibility with the existing test suite by fixing the in-memory repositories while also providing Prisma-based repositories for production use.

- The Express server implementation follows RESTful conventions and includes proper HTTP status codes (201 for creation, 200 for success, 400 for bad requests, 404 for not found, 500 for server errors).

- The scheduler runs reminder processing every 60 seconds, which is a reasonable interval for this exercise. In production, this could be made configurable or moved to a separate job queue system.

- All the core business logic bugs have been fixed, and the code now passes all provided tests.

- The codebase is structured to make it easy to swap between in-memory and database-backed repositories, which is useful for testing and development.
