// packages/server/src/index.ts
import Fastify from 'fastify';
import { Server as SocketServer } from 'socket.io';
import { randomUUID } from 'node:crypto';
import type { Player } from '@antiyoy/engine';
import { RoomRegistry } from './rooms.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
} from './protocol.js';

const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

const fastify = Fastify({ logger: true });

// Healthcheck — пригодится на Netrun, чтобы хостинг видел живой процесс.
fastify.get('/health', async () => ({ ok: true, ts: Date.now() }));

await fastify.listen({ port: PORT, host: '0.0.0.0' });

const io = new SocketServer<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>(fastify.server, {
  cors: { origin: CLIENT_ORIGIN, credentials: true },
});

const rooms = new RoomRegistry();

io.on('connection', (socket) => {
  fastify.log.info({ id: socket.id }, 'socket connected');

  // Инициализируем данные сокета (пока без авторизации)
  socket.data.playerId = randomUUID();
  socket.data.playerName = 'Игрок';

  socket.on('room:create', ({ playerName }, ack) => {
    try {
      const player: Player = {
        id: socket.data.playerId,
        name: playerName?.trim() || 'Хост',
        colorIndex: 0,
        isBot: false,
      };
      socket.data.playerName = player.name;

      const session = rooms.create(player);
      socket.data.roomId = session.id;
      socket.join(session.id);

      ack({ roomId: session.id, playerId: player.id });
      socket.emit('game:state', session.state);
    } catch (err) {
      fastify.log.error(err);
      ack({ error: 'failed to create room' });
    }
  });

  socket.on('room:join', ({ roomId, playerName }, ack) => {
    const session = rooms.get(roomId);
    if (!session) return ack({ error: 'room not found' });
    if (session.isFull) return ack({ error: 'room is full' });

    const player: Player = {
      id: socket.data.playerId,
      name: playerName?.trim() || 'Гость',
      colorIndex: 1,
      isBot: false,
    };
    socket.data.playerName = player.name;

    const res = session.addPlayer(player);
    if (!res.ok) return ack({ error: res.error });

    socket.data.roomId = session.id;
    socket.join(session.id);

    ack({ roomId: session.id, playerId: player.id, state: session.state });
    socket.to(session.id).emit('room:playerJoined', {
      playerId: player.id,
      name: player.name,
    });
    // Всем участникам — актуальное состояние
    io.to(session.id).emit('game:state', session.state);
  });

  socket.on('game:action', ({ roomId, action }) => {
    const session = rooms.get(roomId);
    if (!session) {
      socket.emit('game:error', { message: 'room not found' });
      return;
    }
    const res = session.applyAction(socket.data.playerId, action);
    if (!res.ok) {
      socket.emit('game:error', { message: res.error });
      return;
    }
    io.to(roomId).emit('game:state', res.state);
  });

  socket.on('room:leave', ({ roomId }) => {
    leaveRoom(roomId);
  });

  socket.on('disconnect', () => {
    const roomId = socket.data.roomId;
    if (roomId) leaveRoom(roomId);
  });

  function leaveRoom(roomId: string) {
    const session = rooms.get(roomId);
    if (!session) return;

    session.removePlayer(socket.data.playerId);
    socket.leave(roomId);
    socket.data.roomId = undefined;

    if (session.playerIds.length === 0) {
      rooms.remove(roomId);
      return;
    }
    // Если кто-то остался — уведомляем его, что комната распалась
    io.to(roomId).emit('room:playerLeft', { playerId: socket.data.playerId });
    io.to(roomId).emit('room:closed', {
      reason: 'Соперник покинул комнату',
    });
    rooms.remove(roomId);
  }
});

fastify.log.info(`Server listening on :${PORT}, CORS origin: ${CLIENT_ORIGIN}`);