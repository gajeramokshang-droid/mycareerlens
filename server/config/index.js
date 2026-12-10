const mongoUri = process.env.MONGO_URI || (
  process.env.NODE_ENV === 'production'
    ? null
    : 'mongodb://localhost:27017/mycareerlens'
);

if (!mongoUri) {
  throw new Error('MONGO_URI must be set in production. Configure it in your hosting provider environment settings.');
}

module.exports = {
  port: process.env.PORT || 5000,
  mongoUri,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000'
};