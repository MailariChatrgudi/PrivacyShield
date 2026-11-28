// utils/asyncHandler.js
// Wraps an async route handler so it catches any thrown error and passes it
// to Express's next() — no try/catch boilerplate in every controller.
// Think of it as a safety net: if the async function throws, Express's
// central error middleware handles it instead of the server crashing.

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
