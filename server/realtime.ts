import crypto from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import type { IncomingMessage } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { REACTION_EMOJIS, type RoomMemberOnline } from '../src/shared/types.ts';
import { parseCookieHeader, SESSION_COOKIE_NAME, verifyAuthToken } from './auth.ts';
import {
  advanceRoomTrack,
  banRoomMember,
  buildRoomFullState,
  getRoomByCode,
  getRoomById,
  getRoomTracks,
  getUserById,
  insertMessage,
  recordRoomMember,
  setRoomHost,
  setRoomPlaybackState,
  setRoomRepeatTrack,
} from './db.ts';
import { chatWsLimiter, controlWsLimiter, reactionWsLimiter } from './rateLimit.ts';

interface ClientConnection {
  connId: string;
  ws: WebSocket;
  userId: string;
  username: string;
  displayName: string;
  avatarColor: string;
  isGuest: boolean;
  roomId: string | null;
  joinedAt: number;
  lastChatText: string;
  lastChatAt: number;
  isAlive: boolean;
}

const connectionsById = new Map<string, ClientConnection>();
const connectionsByRoom = new Map<string, Set<ClientConnection>>();
const pendingHostHandoffTimers = new Map<string, NodeJS.Timeout>();
const reportedFailedTracks = new Set<string>();

function getRoomConnections(roomId: string): Set<ClientConnection> {
  let set = connectionsByRoom.get(roomId);
  if (!set) {
    set = new Set();
    connectionsByRoom.set(roomId, set);
  }
  return set;
}

export function getOnlineCountForRoom(roomId: string): number {
  const conns = connectionsByRoom.get(roomId);
  if (!conns) return 0;
  const uniqueUsers = new Set<string>();
  for (const c of conns) {
    uniqueUsers.add(c.userId);
  }
  return uniqueUsers.size;
}

export function getOnlineMembersForRoom(roomId: string, hostId: string): RoomMemberOnline[] {
  const conns = connectionsByRoom.get(roomId);
  if (!conns) return [];
  const grouped = new Map<string, RoomMemberOnline>();
  for (const c of conns) {
    const existing = grouped.get(c.userId);
    if (existing) {
      existing.tabCount += 1;
      if (c.joinedAt < existing.joinedAt) {
        existing.joinedAt = c.joinedAt;
      }
    } else {
      grouped.set(c.userId, {
        userId: c.userId,
        username: c.username,
        displayName: c.displayName,
        avatarColor: c.avatarColor,
        isGuest: c.isGuest,
        isHost: c.userId === hostId,
        joinedAt: c.joinedAt,
        tabCount: 1,
      });
    }
  }
  return Array.from(grouped.values()).sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return a.joinedAt - b.joinedAt;
  });
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function broadcastToRoom(roomId: string, payload: unknown): void {
  const conns = connectionsByRoom.get(roomId);
  if (!conns) return;
  const text = JSON.stringify(payload);
  for (const conn of conns) {
    if (conn.ws.readyState === WebSocket.OPEN) {
      conn.ws.send(text);
    }
  }
}

export function broadcastRoomFullState(roomId: string): void {
  const room = getRoomById(roomId);
  if (!room) return;
  const members = getOnlineMembersForRoom(roomId, room.host_id);
  const conns = connectionsByRoom.get(roomId);
  if (!conns) return;
  for (const conn of conns) {
    if (conn.ws.readyState === WebSocket.OPEN) {
      const state = buildRoomFullState(room, members, conn.userId);
      sendJson(conn.ws, { type: 'room:state', payload: state });
    }
  }
}

export function broadcastPlaybackOnly(roomId: string): void {
  const room = getRoomById(roomId);
  if (!room) return;
  broadcastToRoom(roomId, {
    type: 'playback:state',
    payload: {
      currentTrackId: room.current_track_id,
      isPlaying: room.is_playing === 1,
      positionSec: room.playback_position_sec,
      updatedAtMs: room.playback_updated_at_ms,
      seq: room.playback_seq,
      serverNowMs: Date.now(),
    },
  });
}

export function kickUserFromRoom(roomId: string, targetUserId: string, reason: string): void {
  banRoomMember(roomId, targetUserId);
  const conns = connectionsByRoom.get(roomId);
  if (conns) {
    for (const conn of Array.from(conns)) {
      if (conn.userId === targetUserId) {
        sendJson(conn.ws, { type: 'room:kicked', payload: { message: reason } });
        conns.delete(conn);
        conn.roomId = null;
      }
    }
  }
  broadcastRoomFullState(roomId);
}

export function notifyRoomDeleted(roomId: string): void {
  const conns = connectionsByRoom.get(roomId);
  if (!conns) return;
  for (const conn of Array.from(conns)) {
    sendJson(conn.ws, {
      type: 'room:deleted',
      payload: { message: 'This room has been closed by the host.' },
    });
    conn.roomId = null;
    conns.delete(conn);
  }
  connectionsByRoom.delete(roomId);
}

function cancelPendingHostHandoff(roomId: string): void {
  const timer = pendingHostHandoffTimers.get(roomId);
  if (timer) {
    clearTimeout(timer);
    pendingHostHandoffTimers.delete(roomId);
  }
}

function scheduleOrPerformHostHandoff(roomId: string, immediate: boolean): void {
  const room = getRoomById(roomId);
  if (!room) return;
  const members = getOnlineMembersForRoom(roomId, room.host_id);
  const hostStillHere = members.some((m) => m.userId === room.host_id);
  if (hostStillHere) {
    cancelPendingHostHandoff(roomId);
    return;
  }
  const candidates = members.filter((m) => m.userId !== room.host_id);
  if (candidates.length === 0) return;

  const executeHandoff = () => {
    pendingHostHandoffTimers.delete(roomId);
    const latestRoom = getRoomById(roomId);
    if (!latestRoom) return;
    const currentMembers = getOnlineMembersForRoom(roomId, latestRoom.host_id);
    if (currentMembers.some((m) => m.userId === latestRoom.host_id)) return;
    const nextHost = currentMembers.sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (!nextHost) return;
    setRoomHost(roomId, nextHost.userId);
    const nextUser = getUserById(nextHost.userId);
    if (nextUser) {
      const msg = insertMessage({
        roomId,
        userId: nextUser.id,
        username: nextUser.username,
        displayName: nextUser.display_name,
        avatarColor: nextUser.avatar_color,
        content: `${nextUser.display_name} is now the room host.`,
        kind: 'system',
      });
      broadcastToRoom(roomId, { type: 'chat:message', payload: msg });
    }
    broadcastRoomFullState(roomId);
  };

  if (immediate) {
    cancelPendingHostHandoff(roomId);
    executeHandoff();
    return;
  }

  if (!pendingHostHandoffTimers.has(roomId)) {
    // 8s grace window allows page refresh without losing host status
    const timer = setTimeout(executeHandoff, 8000);
    timer.unref();
    pendingHostHandoffTimers.set(roomId, timer);
  }
}

function detachConnectionFromRoom(conn: ClientConnection, explicitLeave: boolean): void {
  if (!conn.roomId) return;
  const roomId = conn.roomId;
  const conns = connectionsByRoom.get(roomId);
  if (conns) {
    conns.delete(conn);
  }
  conn.roomId = null;

  const room = getRoomById(roomId);
  if (!room) return;

  const stillConnectedInOtherTab = Array.from(conns ?? []).some((c) => c.userId === conn.userId);
  if (!stillConnectedInOtherTab) {
    if (conn.userId === room.host_id) {
      scheduleOrPerformHostHandoff(roomId, explicitLeave);
    }
    broadcastRoomFullState(roomId);
  }
}

function computeCurrentPositionSec(room: {
  is_playing: number;
  playback_position_sec: number;
  playback_updated_at_ms: number;
}): number {
  if (room.is_playing !== 1) return room.playback_position_sec;
  const elapsed = Math.max(0, (Date.now() - room.playback_updated_at_ms) / 1000);
  return room.playback_position_sec + elapsed;
}

function authenticateWsUpgrade(req: IncomingMessage): string | null {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const queryToken = url.searchParams.get('token');
    const cookies = parseCookieHeader(req.headers.cookie);
    const cookieToken = cookies[SESSION_COOKIE_NAME];
    const payload = verifyAuthToken(queryToken || cookieToken);
    return payload?.sub ?? null;
  } catch {
    return null;
  }
}

export function attachWebSocketServer(httpServer: HttpServer): void {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Heartbeat to prune dead sockets
  const heartbeat = setInterval(() => {
    for (const conn of connectionsById.values()) {
      if (!conn.isAlive) {
        conn.ws.terminate();
        continue;
      }
      conn.isAlive = false;
      conn.ws.ping();
    }
  }, 25_000);
  heartbeat.unref();

  // Authoritative track-end auto-advance ticker (runs every 1s for active rooms)
  const roomTicker = setInterval(() => {
    for (const [roomId, conns] of connectionsByRoom.entries()) {
      if (conns.size === 0) continue;
      const room = getRoomById(roomId);
      if (!room || room.is_playing !== 1 || !room.current_track_id) continue;
      const tracks = getRoomTracks(roomId);
      const current = tracks.find((t) => t.id === room.current_track_id);
      if (!current) continue;
      const pos = computeCurrentPositionSec(room);
      if (pos >= current.durationSec + 0.4) {
        if (room.repeat_track === 1) {
          setRoomPlaybackState(roomId, { isPlaying: true, positionSec: 0 });
          broadcastPlaybackOnly(roomId);
          continue;
        }
        const { nextTrackId } = advanceRoomTrack(roomId, 'played');
        if (!nextTrackId) {
          const host = getUserById(room.host_id);
          if (host) {
            const msg = insertMessage({
              roomId,
              userId: host.id,
              username: host.username,
              displayName: host.display_name,
              avatarColor: host.avatar_color,
              content: 'Queue finished. Add another track to keep listening.',
              kind: 'system',
            });
            broadcastToRoom(roomId, { type: 'chat:message', payload: msg });
          }
        }
        broadcastRoomFullState(roomId);
      }
    }
  }, 1000);
  roomTicker.unref();

  wss.on('connection', (ws, req) => {
    const userId = authenticateWsUpgrade(req);
    if (!userId) {
      ws.close(4001, 'Authentication required');
      return;
    }
    const user = getUserById(userId);
    if (!user) {
      ws.close(4001, 'Invalid user');
      return;
    }

    const conn: ClientConnection = {
      connId: crypto.randomUUID(),
      ws,
      userId: user.id,
      username: user.username,
      displayName: user.display_name,
      avatarColor: user.avatar_color,
      isGuest: user.is_guest === 1,
      roomId: null,
      joinedAt: Date.now(),
      lastChatText: '',
      lastChatAt: 0,
      isAlive: true,
    };
    connectionsById.set(conn.connId, conn);

    ws.on('pong', () => {
      conn.isAlive = true;
    });

    ws.on('message', (raw) => {
      let msg: { type?: string; payload?: Record<string, unknown> };
      try {
        msg = JSON.parse(raw.toString('utf8')) as {
          type?: string;
          payload?: Record<string, unknown>;
        };
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;
      const payload = msg.payload ?? {};

      // Refresh user snapshot in case profile changed
      const latestUser = getUserById(conn.userId);
      if (latestUser) {
        conn.displayName = latestUser.display_name;
        conn.avatarColor = latestUser.avatar_color;
        conn.isGuest = latestUser.is_guest === 1;
      }

      if (msg.type === 'sync:ping') {
        sendJson(ws, {
          type: 'sync:pong',
          payload: {
            clientSendMs: Number(payload.clientSendMs || Date.now()),
            serverNowMs: Date.now(),
          },
        });
        return;
      }

      if (msg.type === 'room:join') {
        const code = String(payload.code || '');
        const room = getRoomByCode(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', payload: { code: 'NOT_FOUND', message: 'Room not found.' } });
          return;
        }
        const memberState = recordRoomMember(room.id, conn.userId);
        if (memberState.banned) {
          sendJson(ws, {
            type: 'room:error',
            payload: { code: 'BANNED', message: 'You have been removed from this room by the host.' },
          });
          return;
        }
        if (room.is_locked === 1 && room.host_id !== conn.userId) {
          const alreadyMember = Array.from(getRoomConnections(room.id)).some(
            (c) => c.userId === conn.userId
          );
          if (!alreadyMember) {
            sendJson(ws, {
              type: 'room:error',
              payload: { code: 'LOCKED', message: 'This room is locked by the host.' },
            });
            return;
          }
        }

        if (conn.roomId && conn.roomId !== room.id) {
          detachConnectionFromRoom(conn, true);
        }

        const wasAlreadyInRoom = Array.from(getRoomConnections(room.id)).some(
          (c) => c.userId === conn.userId
        );

        conn.roomId = room.id;
        conn.joinedAt = Date.now();
        getRoomConnections(room.id).add(conn);

        if (room.host_id === conn.userId) {
          cancelPendingHostHandoff(room.id);
        }

        if (!wasAlreadyInRoom) {
          const sysMsg = insertMessage({
            roomId: room.id,
            userId: conn.userId,
            username: conn.username,
            displayName: conn.displayName,
            avatarColor: conn.avatarColor,
            content: `${conn.displayName} joined the room.`,
            kind: 'system',
          });
          broadcastToRoom(room.id, { type: 'chat:message', payload: sysMsg });
        }

        broadcastRoomFullState(room.id);
        return;
      }

      if (msg.type === 'room:leave') {
        detachConnectionFromRoom(conn, true);
        return;
      }

      if (!conn.roomId) return;
      const room = getRoomById(conn.roomId);
      if (!room) return;

      if (
        msg.type === 'playback:play' ||
        msg.type === 'playback:pause' ||
        msg.type === 'playback:seek' ||
        msg.type === 'playback:next' ||
        msg.type === 'playback:toggle_repeat'
      ) {
        const rate = controlWsLimiter.check(`${conn.userId}:${room.id}`);
        if (!rate.allowed) {
          sendJson(ws, {
            type: 'toast:error',
            payload: { message: 'Too many playback actions. Please wait a moment.' },
          });
          return;
        }
        if (room.playback_mode === 'host' && room.host_id !== conn.userId) {
          sendJson(ws, {
            type: 'toast:error',
            payload: { message: 'Only the host can control playback in this room.' },
          });
          return;
        }

        if (msg.type === 'playback:toggle_repeat') {
          const nextRepeat =
            typeof payload.repeatTrack === 'boolean'
              ? payload.repeatTrack
              : room.repeat_track !== 1;
          setRoomRepeatTrack(room.id, nextRepeat);
          broadcastRoomFullState(room.id);
          return;
        }

        if (!room.current_track_id) return;

        const tracks = getRoomTracks(room.id);
        const currentTrack = tracks.find((t) => t.id === room.current_track_id);
        const maxDur = currentTrack?.durationSec ?? 300;
        const currentLivePos = Math.min(maxDur, computeCurrentPositionSec(room));

        if (msg.type === 'playback:play') {
          const reqPos =
            typeof payload.positionSec === 'number' && Number.isFinite(payload.positionSec)
              ? Math.max(0, Math.min(maxDur, payload.positionSec))
              : currentLivePos;
          setRoomPlaybackState(room.id, { isPlaying: true, positionSec: reqPos });
          broadcastPlaybackOnly(room.id);
        } else if (msg.type === 'playback:pause') {
          const reqPos =
            typeof payload.positionSec === 'number' && Number.isFinite(payload.positionSec)
              ? Math.max(0, Math.min(maxDur, payload.positionSec))
              : currentLivePos;
          setRoomPlaybackState(room.id, { isPlaying: false, positionSec: reqPos });
          broadcastPlaybackOnly(room.id);
        } else if (msg.type === 'playback:seek') {
          const targetSec = Number(payload.positionSec);
          if (!Number.isFinite(targetSec)) return;
          const clamped = Math.max(0, Math.min(maxDur, targetSec));
          setRoomPlaybackState(room.id, {
            isPlaying: room.is_playing === 1,
            positionSec: clamped,
          });
          broadcastPlaybackOnly(room.id);
        } else if (msg.type === 'playback:next') {
          advanceRoomTrack(room.id, 'played');
          broadcastRoomFullState(room.id);
        }
        return;
      }

      if (msg.type === 'track:report_error') {
        const trackId = String(payload.trackId || '');
        if (!trackId || room.current_track_id !== trackId) return;
        if (reportedFailedTracks.has(trackId)) return;
        reportedFailedTracks.add(trackId);
        setTimeout(() => reportedFailedTracks.delete(trackId), 30_000).unref();

        const tracks = getRoomTracks(room.id);
        const failedTrack = tracks.find((t) => t.id === trackId);
        advanceRoomTrack(room.id, 'failed');
        const sysMsg = insertMessage({
          roomId: room.id,
          userId: conn.userId,
          username: conn.username,
          displayName: conn.displayName,
          avatarColor: conn.avatarColor,
          content: `Skipped "${failedTrack?.title ?? 'track'}" — audio source failed to load.`,
          kind: 'system',
        });
        broadcastToRoom(room.id, { type: 'chat:message', payload: sysMsg });
        broadcastRoomFullState(room.id);
        return;
      }

      if (msg.type === 'chat:send') {
        if (room.chat_muted === 1 && room.host_id !== conn.userId) {
          sendJson(ws, {
            type: 'toast:error',
            payload: { message: 'Chat is currently muted by the room host.' },
          });
          return;
        }
        const rate = chatWsLimiter.check(conn.userId);
        if (!rate.allowed) {
          sendJson(ws, {
            type: 'toast:error',
            payload: { message: `Slow down — you can send another message in ${rate.retryAfterSec}s.` },
          });
          return;
        }
        const content = String(payload.content || '').trim();
        if (!content || content.length > 400) {
          sendJson(ws, {
            type: 'toast:error',
            payload: { message: 'Message must be between 1 and 400 characters.' },
          });
          return;
        }
        const now = Date.now();
        if (content === conn.lastChatText && now - conn.lastChatAt < 10_000) {
          sendJson(ws, {
            type: 'toast:error',
            payload: { message: 'Please avoid sending duplicate messages back to back.' },
          });
          return;
        }
        conn.lastChatText = content;
        conn.lastChatAt = now;

        const saved = insertMessage({
          roomId: room.id,
          userId: conn.userId,
          username: conn.username,
          displayName: conn.displayName,
          avatarColor: conn.avatarColor,
          content,
          kind: 'chat',
        });
        broadcastToRoom(room.id, { type: 'chat:message', payload: saved });
        return;
      }

      if (msg.type === 'reaction:send') {
        const rate = reactionWsLimiter.check(conn.userId);
        if (!rate.allowed) return;
        const emoji = String(payload.emoji || '');
        if (!(REACTION_EMOJIS as readonly string[]).includes(emoji)) return;
        broadcastToRoom(room.id, {
          type: 'reaction:burst',
          payload: {
            id: crypto.randomUUID(),
            emoji,
            userId: conn.userId,
            displayName: conn.displayName,
            xPercent: 12 + Math.random() * 76,
            createdAt: Date.now(),
          },
        });
      }
    });

    ws.on('close', () => {
      connectionsById.delete(conn.connId);
      detachConnectionFromRoom(conn, false);
    });
  });
}
