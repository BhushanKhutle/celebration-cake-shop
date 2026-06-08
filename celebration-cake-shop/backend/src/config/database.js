const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'cakeshopdb',
  process.env.DB_USER || 'cakeadmin',
  process.env.DB_PASSWORD || '',
  {
    host:    process.env.DB_HOST || 'postgres',
    port:    parseInt(process.env.DB_PORT || '5432'),
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max:     parseInt(process.env.DB_POOL_MAX  || '10'),
      min:     parseInt(process.env.DB_POOL_MIN  || '2'),
      acquire: 30000,
      idle:    10000,
    },
    dialectOptions: {
      connectTimeout: 10000,
    },
  }
);

module.exports = { sequelize, Sequelize };
