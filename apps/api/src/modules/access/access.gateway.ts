import { WebSocketGateway, WebSocketServer, SubscribeMessage, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../../prisma/prisma.service';

@WebSocketGateway({ cors: { origin: '*' }, namespace: 'access' })
export class AccessGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private prisma: PrismaService) {}

  async handleConnection(client: Socket) {
    const count = await this.countPeopleInside();
    client.emit('people_inside', count);
  }

  handleDisconnect() {}

  @SubscribeMessage('scan_event')
  async handleScan(client: Socket, payload: { action: 'ENTRY' | 'EXIT' }) {
    const count = await this.countPeopleInside();
    this.server.emit('people_inside', count);
  }

  async broadcastPeopleInside() {
    const count = await this.countPeopleInside();
    this.server.emit('people_inside', count);
  }

  private async countPeopleInside(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const entries = await this.prisma.accessLog.findMany({
      where: { action: 'ENTRY', scanned_at: { gte: today, lt: tomorrow } },
      select: { user_id: true },
    });
    const entryIds = new Set(entries.map(e => e.user_id));

    const exits = await this.prisma.accessLog.findMany({
      where: { action: 'EXIT', scanned_at: { gte: today, lt: tomorrow } },
      select: { user_id: true },
    });
    for (const e of exits) entryIds.delete(e.user_id);

    return entryIds.size;
  }
}
