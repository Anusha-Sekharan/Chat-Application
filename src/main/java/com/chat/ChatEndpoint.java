package com.chat;

import java.io.IOException;
import java.util.Set;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.Random;
import java.util.Arrays;
import java.util.List;
import javax.websocket.EncodeException;
import javax.websocket.OnClose;
import javax.websocket.OnError;
import javax.websocket.OnMessage;
import javax.websocket.OnOpen;
import javax.websocket.Session;
import javax.websocket.server.ServerEndpoint;
import javax.websocket.server.PathParam;

@ServerEndpoint(value = "/chat/{roomId}", encoders = MessageEncoder.class, decoders = MessageDecoder.class)
public class ChatEndpoint {

    // Map: RoomId -> Set of Sessions
    private static final Map<String, Set<Session>> roomSessions = new ConcurrentHashMap<>();

    private static final ExecutorService broadcaster = Executors.newCachedThreadPool();
    private static final ScheduledExecutorService botScheduler = Executors.newScheduledThreadPool(1);
    private static boolean botsStarted = false;

    @OnOpen
    public void onOpen(Session session, @PathParam("roomId") String roomId) {
        // Create room set if not exists
        roomSessions.computeIfAbsent(roomId, k -> new CopyOnWriteArraySet<>()).add(session);

        System.out.println("New connection: " + session.getId() + " in Room: " + roomId);

        // Start bots globally if not started
        synchronized (ChatEndpoint.class) {
            if (!botsStarted) {
                startBots();
                botsStarted = true;
            }
        }
    }

    @OnMessage
    public void onMessage(Session session, Message message, @PathParam("roomId") String roomId) {
        try {
            // Ensure sender name is set
            if (message.getSender() == null || message.getSender().isEmpty()) {
                String id = session.getId();
                String shortId = getSafeShortId(id);
                message.setSender("User-" + shortId);
            }

            // Broadcast ONLY to this room
            broadcastToRoom(roomId, message);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @OnClose
    public void onClose(Session session, @PathParam("roomId") String roomId) {
        Set<Session> room = roomSessions.get(roomId);
        if (room != null) {
            room.remove(session);
        }

        Message leaveMessage = new Message();
        leaveMessage.setType(Message.MessageType.LEAVE);
        String shortId = getSafeShortId(session.getId());
        leaveMessage.setSender("User-" + shortId);
        leaveMessage.setContent("Left the chat.");

        broadcastToRoom(roomId, leaveMessage);
    }

    @OnError
    public void onError(Session session, Throwable throwable) {
        // We might not know the roomId easily here without tracking it in session user
        // properties,
        // but session.close() usually triggers onClose where we have the path param.
        // Just log and ensure cleanup.
        System.err.println(
                "Error on session " + (session != null ? session.getId() : "null") + ": " + throwable.getMessage());
    }

    private String getSafeShortId(String id) {
        if (id == null)
            return "unknown";
        return (id.length() > 5) ? id.substring(0, 5) : id;
    }

    private void broadcastToRoom(String roomId, Message message) {
        Set<Session> sessions = roomSessions.get(roomId);
        if (sessions == null)
            return;

        broadcaster.submit(() -> {
            for (Session s : sessions) {
                if (s.isOpen()) {
                    try {
                        synchronized (s) {
                            s.getBasicRemote().sendObject(message);
                        }
                    } catch (Exception e) {
                        System.err.println("Broadcast error: " + e.getMessage());
                    }
                }
            }
        });
    }

    private void startBots() {
        String[] botNames = { "Alex", "Bella", "Charlie" };
        List<String> conversationStarters = Arrays.asList(
                "Hey everyone! How's the room logic working?",
                "I love this multi-server architecture.",
                "Can someone check Server 2?",
                "Java is great for real-time apps.",
                "Anyone want to switch rooms?",
                "Hello from the bot side!",
                "I'm present in all rooms simultaneously. Magic.",
                "Coffee break?",
                "Is it loud in here or is it just me?",
                "Concurrency is fun.");
        Random random = new Random();

        botScheduler.scheduleAtFixedRate(() -> {
            try {
                // Bots speak in ALL active rooms
                if (roomSessions.isEmpty())
                    return;

                String botName = botNames[random.nextInt(botNames.length)];
                String content = conversationStarters.get(random.nextInt(conversationStarters.size()));

                Message botMsg = new Message();
                botMsg.setSender(botName);
                botMsg.setContent(content);
                botMsg.setType(Message.MessageType.CHAT);

                // Broadcast to every active room
                for (String roomId : roomSessions.keySet()) {
                    // 50% chance to talk in any given room to avoid spam
                    if (random.nextBoolean()) {
                        broadcastToRoom(roomId, botMsg);
                    }
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        }, 4, 6, TimeUnit.SECONDS);
    }
}
