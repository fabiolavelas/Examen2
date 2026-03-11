const dotenv = require('dotenv');

dotenv.config();

module.exports = {
  port: Number(process.env.PORT || 3000),
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
  rabbitmqQueue: process.env.RABBITMQ_QUEUE || 'user.register',
  mysqlHost: process.env.MYSQL_HOST || 'localhost',
  mysqlPort: Number(process.env.MYSQL_PORT || 3306),
  mysqlUser: process.env.MYSQL_USER || 'app_user',
  mysqlPassword: process.env.MYSQL_PASSWORD || 'app_pass',
  mysqlDatabase: process.env.MYSQL_DATABASE || 'actividad2'
};
