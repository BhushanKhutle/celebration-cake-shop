/**
 * Logger utility - Winston with structured JSON logging
 */
const winston = require('winston');
const LokiTransport = require('winston-loki');

const { combine, timestamp, errors, json, colorize, simple } = winston.format;

const transports = [
  new winston.transports.Console({
    format: process.env.NODE_ENV === 'production'
      ? combine(timestamp(), errors({ stack: true }), json())
      : combine(colorize(), simple())
  }),
  new winston.transports.File({
    filename: 'logs/error.log',
    level: 'error',
    format: combine(timestamp(), errors({ stack: true }), json())
  }),
  new winston.transports.File({
    filename: 'logs/combined.log',
    format: combine(timestamp(), json())
  })
];

// Add Loki transport in production
if (process.env.LOKI_URL) {
  transports.push(new LokiTransport({
    host: process.env.LOKI_URL,
    labels: { app: 'celebration-cake-shop', env: process.env.NODE_ENV },
    json: true,
    format: combine(timestamp(), json()),
    replaceTimestamp: true,
    onConnectionError: (err) => console.error('Loki connection error:', err)
  }));
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: { service: 'cake-shop-api' },
  transports
});

module.exports = logger;
