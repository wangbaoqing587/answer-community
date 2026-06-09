require('dotenv').config();

const { validateEnv } = require('./config/env');
validateEnv();

const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`服务器已启动，监听端口 ${PORT}`);
});
