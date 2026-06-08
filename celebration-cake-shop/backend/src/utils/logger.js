const { createLogger, format, transports } = require('winston');

const { combine, timestamp, errors, json, colorize, simple } = format;

const isProd = process.env.NODE_ENV === 'production';

const transportList = [
  new transports.Console({
    format: isProd
      ? combine(timestamp(), errors({ stack: true }), json())
      : combine(colorize(), simple()),
  }),
  new transports.File({
    filename: 'logs/error.log',
    level: 'error',
    format: combine(timestamp(), errors({ stack: true }), json()),
  }),
  new transports.File({
    filename: 'logs/combined.log',
    format: combine(timestamp(), json()),
  }),
];

// Loki transport — only load if package is installed and LOKI_URL is set
if (isProd && process.env.LOKI_URL) {
  try {
    const LokiTransport = require('winston-loki');
    transportList.push(
      new LokiTransport({
        host: process.env.LOKI_URL,
        labels: { app: 'cake-shop-backend', env: process.env.NODE_ENV },
        json: true,
        batching: true,
        interval: 5,
      })
    );
  } catch (e) {
    console.warn('winston-loki not installed — Loki transport disabled');
  }
}

const logger = createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(timestamp(), errors({ stack: true }), json()),
  transports: transportList,
  exitOnError: false,
});

module.exports = logger;
