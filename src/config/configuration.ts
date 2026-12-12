export default () => ({
  port: Number(process.env.PORT) || 3000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5177',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
})
