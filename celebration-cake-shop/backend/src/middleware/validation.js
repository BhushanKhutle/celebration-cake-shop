/**
 * Validation Middleware using express-validator
 */
const { body, query, param, validationResult } = require('express-validator');

/**
 * Central validation error handler
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

/**
 * Cake validation rules
 */
const validateCake = [
  body('name').trim().notEmpty().withMessage('Cake name is required').isLength({ max: 100 }),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').isIn(['Birthday', 'Wedding', 'Anniversary', 'Kids', 'Custom', 'Cupcakes'])
    .withMessage('Invalid category'),
  body('price').isFloat({ min: 0.01 }).withMessage('Price must be a positive number'),
  validate
];

/**
 * Registration validation
 */
const validateRegister = [
  body('firstName').trim().notEmpty().isLength({ min: 2, max: 50 }),
  body('lastName').trim().notEmpty().isLength({ min: 2, max: 50 }),
  body('email').isEmail().normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage('Password must have uppercase, lowercase, number, and special character'),
  body('phone').optional().isMobilePhone(),
  validate
];

/**
 * Login validation
 */
const validateLogin = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  validate
];

/**
 * Order validation
 */
const validateOrder = [
  body('items').isArray({ min: 1 }).withMessage('Order must have at least one item'),
  body('deliveryAddress').notEmpty().withMessage('Delivery address is required'),
  body('deliveryDate').isISO8601().toDate().withMessage('Valid delivery date required'),
  validate
];

module.exports = { validate, validateCake, validateRegister, validateLogin, validateOrder };
