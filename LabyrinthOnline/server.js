const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const rooms = {};

io.on("connection", (socket) => {
  socket.on("joinRoom", (room) => {
    if (!room || typeof room !== "string") return;

    room = room.trim().toUpperCase().slice(0, 12);
    if (!room) return;

    if (!rooms[room]) rooms[room] = [];

    if (rooms[room].length >= 2) {
      socket.emit("roomFull");
      return;
    }

    rooms[room].push(socket.id);
    socket.join(room);

    socket.data.room = room;

    socket.emit("joined", {
      room,
      playerNumber: rooms[room].length
    });

    io.to(room).emit("players", rooms[room].length);
  });

  socket.on("playerMove", (position) => {
    const room = socket.data.room;
    if (!room || !rooms[room]) return;

    socket.to(room).emit("playerMoved", {
      id: socket.id,
      position
    });
  });

  socket.on("disconnect", () => {
    const room = socket.data.room;
    if (!room || !rooms[room]) return;

    rooms[room] = rooms[room].filter(id => id !== socket.id);

    io.to(room).emit("players", rooms[room].length);

    if (rooms[room].length === 0) delete rooms[room];
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log("Лабиринт запущен на порту " + PORT);
});