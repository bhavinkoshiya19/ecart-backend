export function validate(parts) {
  return (req, res, next) => {
    const validated = {};

    for (const [part, schema] of Object.entries(parts)) {
      const { error, value } = schema.validate(req[part], {
        abortEarly: false,
        convert: true,
        allowUnknown: false,
      });

      if (error) {
        return res.status(400).json({
          success: false,
          message: 'Request validation failed',
          errors: error.details.map(({ message, path }) => ({
            field: path.join('.'),
            message,
          })),
        });
      }

      validated[part] = value;
    }

    req.validated = validated;
    next();
  };
}
