import json
import time
from datetime import datetime, timezone

import pika

from .config import settings


def publish_event(event_type: str, payload: dict) -> None:
    credentials = pika.PlainCredentials(settings.rabbitmq_user, settings.rabbitmq_password)
    parameters = pika.ConnectionParameters(
        host=settings.rabbitmq_host,
        port=settings.rabbitmq_port,
        credentials=credentials,
        heartbeat=30,
    )

    event = {
        "event_type": event_type,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "data": payload,
    }

    last_error: Exception | None = None
    for attempt in range(3):
        connection = None
        try:
            connection = pika.BlockingConnection(parameters)
            channel = connection.channel()
            channel.queue_declare(queue=settings.rabbitmq_queue, durable=True)
            channel.basic_publish(
                exchange="",
                routing_key=settings.rabbitmq_queue,
                body=json.dumps(event),
                properties=pika.BasicProperties(delivery_mode=2),
            )
            return
        except Exception as exc:
            last_error = exc
            if attempt < 2:
                time.sleep(1)
        finally:
            if connection and connection.is_open:
                connection.close()

    if last_error:
        raise last_error
