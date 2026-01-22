# 💬 Real-Time Chat Application using Java WebSockets & Multithreading

A modern, real-time chat application built using **Java WebSockets** and **multithreading**, designed with a **clean and minimal UI/UX**.  
The system supports multiple concurrent users communicating seamlessly through a full-duplex WebSocket connection.

---

## 📌 Project Overview

This project demonstrates how real-time communication systems work by combining:
- **WebSocket protocol** for instant message exchange
- **Multithreading** for handling multiple clients simultaneously
- **Clean UI/UX principles** inspired by modern chat applications

The application is suitable for **academic submissions, demos, and portfolio showcases**.

---

## ✨ Features

- 🔄 Real-time bi-directional messaging
- 👥 Supports multiple concurrent users
- 🧵 Multithreaded message handling
- 🔐 Thread-safe client management
- 🎨 Clean, minimal, and responsive UI
- ⚡ Low-latency communication using WebSockets

---

## 🛠️ Technologies Used

### Backend
- Java
- Java WebSocket API (`javax.websocket`)
- Multithreading (`ExecutorService`)
- Apache Tomcat Server

### Frontend
- HTML5
- CSS3 (modern, minimal styling)
- JavaScript (WebSocket client)

---


- Each client establishes a persistent WebSocket connection
- Messages are processed asynchronously using a thread pool
- Messages are broadcast to all connected clients safely

---

## 🧵 Multithreading Implementation

- Uses `ExecutorService` with a fixed thread pool
- Each incoming message is processed in a separate thread
- Prevents blocking of other users
- Thread-safe collections (`CopyOnWriteArraySet`) ensure safe concurrent access

---

## 🎨 UI/UX Design Principles

- Minimal and clutter-free interface
- Rounded chat bubbles for readability
- Soft color palette for reduced eye strain
- Fixed input bar at the bottom
- Clear visual hierarchy
- Responsive layout for different screen sizes
- Smooth message rendering for better user experience

---





