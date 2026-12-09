import Fastify from 'fastify';
import { Server as SocketServer } from 'socket.io';
import fastifyStatic from '@fastify/static';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { existsSync } from 'node:fs';
import type { Player } from '@antiyoy/engine';
import { RoomRegistry } from './rooms.js';
import { verifyToken, registerUser, loginUser } from './auth.js';
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from '@antiyoy/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

const fastify = Fastify({ logger: true });

fastify.get('/health', async () => ({ ok: true, ts: Date.now() }));

fastify.post<{ Body: { email: string; password: string; name: string } }>(
  '/auth/register',
  async (req, reply) => {
    const { email, password, name } = req.body ?? {};
    const result = await registerUser(email, password, name);
    if ('error' in result) return reply.code(400).send({ error: result.error });
    return result;
  },
);

fastify.post<{ Body: { email: string; password: string } }>(
  '/auth/login',
  async (req, reply) => {
    const { email, password } = req.body ?? {};
    const result = await loginUser(email, password);
    if ('error' in result) return reply.code(401).send({ error: result.error });
    return result;
  },
);

// --- Статика клиента ---
const candidatePaths = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(__dirname, '../../../client/dist'),
  path.resolve(process.cwd(), 'packages/client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
];
const clientDist = candidatePaths.find((p) =>
  existsSync(path.join(p, 'index.html')),
);

fastify.log.info({ clientDist, candidatePaths }, 'Static client path resolution');

if (clientDist) {
  await fastify.register(fastifyStatic, {
    root: clientDist,
    prefix: '/',
  });
}

// SPA fallback + 404 для API
fastify.setNotFoundHandler((req, reply) => {
  const url = req.url;
  if (
    url.startsWith('/auth') ||
    url.startsWith('/health') ||
    url.startsWith('/socket.io')
  ) {
    return reply.code(404).send({ error: 'Not found' });
  }
  if (clientDist) {
    return reply.sendFile('index.html');
  }
  return reply.code(404).send({
    error: 'Client build not found',
    hint: 'Run npm run build --workspace=@antiyoy/client',
    candidates: candidatePaths,
  });
});

// Явный корневой маршрут — чтобы даже без статики не было «голого» 404
fastify.get('/', async (req, reply) => {
  if (clientDist) return reply.sendFile('index.html');
  return {
    name: 'Antiyoy server',
    status: 'ok',
    clientDist: null,
    hint: 'Client build not found. Check build logs.',
  };
});

await fastify.listen({ port: PORT, host: '0.0.0.0' });

const io = new SocketServer<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>(fastify.server, {
  cors: { origin: CLIENT_ORIGIN, credentials: true },
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: false,
  },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token as string | undefined;
  if (!token) return next(new Error('unauthorized: no token'));

  const payload = verifyToken(token);
  if (!payload) return next(new Error('unauthorized: invalid token'));

  socket.data = {
    userId: payload.sub,
    userName: payload.name,
    rating: payload.rating,
  };
  next();
});

const rooms = new RoomRegistry();

io.on('connection', (socket) => {
  fastify.log.info({ id: socket.id, userId: socket.data.userId }, 'socket connected');

  socket.on('room:create', ({ playerName }, ack) => {
    try {
      const player: Player = {
        id: socket.data.userId,
        name: playerName?.trim() || socket.data.userName || 'Хост',
        colorIndex: 0,
        isBot: false,
      };
      socket.data.userName = player.name;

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
      id: socket.data.userId,
      name: playerName?.trim() || socket.data.userName || 'Гость',
      colorIndex: 1,
      isBot: false,
    };
    socket.data.userName = player.name;

    const res = session.addPlayer(player);
    if (!res.ok) return ack({ error: res.error });

    socket.data.roomId = session.id;
    socket.join(session.id);

    ack({ roomId: session.id, playerId: player.id, state: session.state });
    socket.to(session.id).emit('room:playerJoined', {
      playerId: player.id,
      name: player.name,
    });
    io.to(session.id).emit('game:state', session.state);
  });

  socket.on('game:action', ({ roomId, action }) => {
    const session = rooms.get(roomId);
    if (!session) {
      socket.emit('game:error', { message: 'room not found' });
      return;
    }
    const res = session.applyAction(socket.data.userId, action);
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

    session.removePlayer(socket.data.userId);
    socket.leave(roomId);
    socket.data.roomId = undefined;

    if (session.playerIds.length === 0) {
      rooms.remove(roomId);
      return;
    }
    io.to(roomId).emit('room:playerLeft', { playerId: socket.data.userId });
    io.to(roomId).emit('room:closed', {
      reason: 'Соперник покинул комнату',
    });
    rooms.remove(roomId);
  }
});

fastify.log.info(`Server listening on :${PORT}, CORS origin: ${CLIENT_ORIGIN}`);