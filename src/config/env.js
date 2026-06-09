function validateEnv() {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    console.error('生产环境必须设置 JWT_SECRET 环境变量');
    process.exit(1);
  }
}

module.exports = { validateEnv };
