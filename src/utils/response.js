/**
 * Standard API response formatter with i18n and accessibility support
 */

/**
 * Get translated message with accessibility attributes
 * @param {Function|string} t - Translation function or fallback message
 * @param {string} key - Translation key
 * @param {Object} req - Express request object (optional)
 * @returns {Object} Message object with text and accessibility attributes
 */
const getAccessibleMessage = (t, key, req = null) => {
  const messageText = typeof t === 'function' ? t(key) : (t || key);
  
  // ARIA-friendly error messages for screen readers
  const accessibleMessages = {
    VALIDATION_ERROR: `Validation error: ${messageText}`,
    UNAUTHORIZED: `Authentication required: ${messageText}`,
    FORBIDDEN: `Access denied: ${messageText}`,
    NOT_FOUND: `Resource not found: ${messageText}`,
    ERROR: `Error occurred: ${messageText}`,
    INTERNAL_ERROR: `Server error: ${messageText}`,
  };
  
  return {
    text: messageText,
    ariaLabel: accessibleMessages[key] || messageText,
    role: key.includes('ERROR') || key.includes('FAILED') ? 'alert' : 'status',
  };
};

/**
 * Success response with i18n support
 */
export const successResponse = (res, data, message = 'Success', code = 'SUCCESS', statusCode = 200) => {
  const req = res.req || null;
  const t = req?.t || ((key) => key);
  const msg = getAccessibleMessage(t, message.includes('_') ? message : code, req);
  
  return res.status(statusCode).json({
    success: true,
    code,
    message: msg.text,
    ariaLabel: msg.ariaLabel,
    role: msg.role,
    data,
    lang: req?.lang || 'en',
  });
};

/**
 * Error response with i18n and accessibility support
 */
export const errorResponse = (res, message = 'Error', code = 'ERROR', statusCode = 400, details = null, req = null) => {
  const request = req || res.req || null;
  const t = request?.t || ((key) => key);
  const msg = getAccessibleMessage(t, code, request);
  
  // Use provided message or translated code
  const finalMessage = message !== 'Error' && message !== code 
    ? message 
    : msg.text;
  
  const response = {
    success: false,
    code,
    message: finalMessage,
    ariaLabel: msg.ariaLabel,
    role: msg.role,
    lang: request?.lang || 'en',
  };
  
  if (details) {
    response.details = details;
    // Make details accessible
    if (Array.isArray(details)) {
      response.details = details.map(d => ({
        ...d,
        ariaLabel: typeof d === 'object' && d.field 
          ? `Field ${d.field}: ${d.message || d}` 
          : String(d),
      }));
    }
  }
  
  return res.status(statusCode).json(response);
};

export const validationErrorResponse = (res, errors, req = null) => {
  const t = req?.t || ((key) => key);
  const msg = getAccessibleMessage(t, 'VALIDATION_ERROR', req);
  
  const accessibleErrors = Array.isArray(errors)
    ? errors.map(err => ({
        ...err,
        ariaLabel: err.field ? `Field ${err.field}: ${err.message}` : String(err.message || err),
      }))
    : errors;
  
  return res.status(422).json({
    success: false,
    code: 'VALIDATION_ERROR',
    message: msg.text,
    ariaLabel: msg.ariaLabel,
    role: 'alert',
    details: accessibleErrors,
    lang: req?.lang || 'en',
  });
};

export const notFoundResponse = (res, message = 'Resource not found', req = null) => {
  const request = req || res.req || null;
  const t = request?.t || ((key) => key);
  const msg = getAccessibleMessage(t, 'NOT_FOUND', request);
  return errorResponse(res, msg.text, 'NOT_FOUND', 404, null, request);
};

export const unauthorizedResponse = (res, message = 'Unauthorized', req = null) => {
  const t = req?.t || ((key) => key);
  const msg = getAccessibleMessage(t, 'UNAUTHORIZED', req);
  return errorResponse(res, msg.text, 'UNAUTHORIZED', 401);
};

export const forbiddenResponse = (res, message = 'Forbidden', req = null) => {
  const t = req?.t || ((key) => key);
  const msg = getAccessibleMessage(t, 'FORBIDDEN', req);
  return errorResponse(res, msg.text, 'FORBIDDEN', 403);
};

export const conflictResponse = (res, message = 'Conflict', details = null, req = null) => {
  const t = req?.t || ((key) => key);
  const msg = getAccessibleMessage(t, 'CONFLICT', req);
  return errorResponse(res, msg.text, 'CONFLICT', 409, details);
};

