const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all origins for simplicity in this demo, or configure specific URL
    methods: ["GET", "POST"]
  }
});

// In-memory store
let notes = [
  { id: 1, content: "Welcome to Sync Note! Start typing..." }
];

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Send initial notes to the newly connected client
  socket.emit('initial-notes', notes);

  // Handle note updates
  socket.on('update-note', (updatedNote) => {
    // Update the note in the store
    notes = notes.map(note => note.id === updatedNote.id ? updatedNote : note);
    
    // Broadcast to all OTHER clients (excluding sender)
    socket.broadcast.emit('note-updated', updatedNote);
  });

  // Handle new note creation
  socket.on('create-note', (newNote) => {
    notes.push(newNote);
    io.emit('note-created', newNote); // Broadcast to ALL clients including sender (or handle sender locally)
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
