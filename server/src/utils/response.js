// utils/response.js
// Standard JSON envelope helpers.
// Every API response uses one of these so the shape is always predictable.
// Success: { success: true, data: {...} }
// Error:   { success: false, error: { code, message, details? } }

/** Send a successful response */
export function success(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

/** Send an error response */
export function error(res, code, message, status = 500, details) {
  const body = { success: false, error: { code, message } };
  if (details) body.error.details = details;
  return res.status(status).json(body);
}
