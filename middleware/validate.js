const validate = (schema) => (req, res, next) => {
  try {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      // eslint-disable-next-line no-console
      console.error('[validate] Request validation failed', {
        path: req.originalUrl,
        method: req.method,
        body: req.body,
        issues: result.error.issues,
      });

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: result.error.issues,
      });
    }

    req.body = result.data;
    next();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[validate] Unexpected error', error);
    res.status(400).json({
      success: false,
      message: error?.message || 'Invalid request',
    });
  }
};

module.exports = validate;

