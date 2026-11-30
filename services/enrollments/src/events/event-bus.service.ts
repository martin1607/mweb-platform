import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqplib';

export const EXCHANGE = 'platform.events';

@Injectable()
export class EventBus implements OnModuleInit, OnModuleDestroy {
  private log = new Logger(EventBus.name);
  private conn?: { close(): Promise<void> };
  private chPromise?: Promise<amqp.Channel>;

  /** Conexión perezosa y memoizada: no importa en qué orden arranquen los módulos. */
  private channel() {
    return (this.chPromise ??= this.connect());
  }

  private async connect() {
    const url = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';
    const conn = await amqp.connect(url);
    this.conn = conn;
    const ch = await conn.createChannel();
    await ch.assertExchange(EXCHANGE, 'topic', { durable: true });
    this.log.log('Conectado a RabbitMQ');
    return ch;
  }

  async onModuleInit() {
    await this.channel(); // si RabbitMQ no está arriba, falla al arrancar y se nota
  }

  async onModuleDestroy() {
    await this.conn?.close().catch(() => undefined);
  }

  async publish(routingKey: string, payload: unknown) {
    const ch = await this.channel();
    ch.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(payload)), {
      persistent: true,
      contentType: 'application/json',
    });
    this.log.log(`Evento publicado: ${routingKey}`);
  }

  async subscribe(queue: string, routingKey: string, handler: (payload: any) => Promise<void>) {
    const ch = await this.channel();
    await ch.assertQueue(queue, { durable: true });
    await ch.bindQueue(queue, EXCHANGE, routingKey);
    await ch.consume(queue, async (msg) => {
      if (!msg) return;
      try {
        await handler(JSON.parse(msg.content.toString()));
        ch.ack(msg);
      } catch (e) {
        this.log.error(`Falló el manejo de ${routingKey}: ${(e as Error).message}`);
        ch.nack(msg, false, false); // sin reintento infinito; más adelante se puede añadir una dead-letter queue
      }
    });
    this.log.log(`Escuchando ${routingKey} en la cola ${queue}`);
  }
}