const amqp = require('amqplib');
const { rabbitmqUrl, rabbitmqQueue } = require('./config');

let connection;
let channel;

async function getChannel() {
  if (channel) {
    return channel;
  }

  connection = await amqp.connect(rabbitmqUrl);
  channel = await connection.createChannel();
  await channel.assertQueue(rabbitmqQueue, { durable: true });

  connection.on('close', () => {
    channel = null;
    connection = null;
  });

  return channel;
}

async function publishUserRegisterEvent(payload) {
  const activeChannel = await getChannel();
  const body = Buffer.from(JSON.stringify(payload));

  activeChannel.sendToQueue(rabbitmqQueue, body, { persistent: true });
}

async function consumeUserRegisterEvents(handler) {
  const activeChannel = await getChannel();

  await activeChannel.consume(rabbitmqQueue, async (message) => {
    if (!message) {
      return;
    }

    try {
      const payload = JSON.parse(message.content.toString());
      await handler(payload);
      activeChannel.ack(message);
    } catch (error) {
      console.error('Error procesando mensaje RabbitMQ:', error.message);
      activeChannel.nack(message, false, false);
    }
  });
}

module.exports = {
  publishUserRegisterEvent,
  consumeUserRegisterEvents
};
