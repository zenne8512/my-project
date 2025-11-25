import { useState, useEffect } from 'react';
import io from 'socket.io-client';
import './index.css';

// Connect to the backend
const socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:3001');

function App() {
  const [notes, setNotes] = useState([]);
  const [activeNoteId, setActiveNoteId] = useState(null);

  useEffect(() => {
    // Listen for initial notes
    socket.on('initial-notes', (initialNotes) => {
      setNotes(initialNotes);
      if (initialNotes.length > 0 && !activeNoteId) {
        setActiveNoteId(initialNotes[0].id);
      }
    });

    // Listen for updates from other clients
    socket.on('note-updated', (updatedNote) => {
      setNotes((prevNotes) =>
        prevNotes.map((note) => (note.id === updatedNote.id ? updatedNote : note))
      );
    });

    // Listen for new notes
    socket.on('note-created', (newNote) => {
      setNotes((prevNotes) => [...prevNotes, newNote]);
    });

    return () => {
      socket.off('initial-notes');
      socket.off('note-updated');
      socket.off('note-created');
    };
  }, [activeNoteId]);

  const handleNoteChange = (e) => {
    const updatedContent = e.target.value;
    const updatedNote = { id: activeNoteId, content: updatedContent };

    // Update local state immediately for responsiveness
    setNotes((prevNotes) =>
      prevNotes.map((note) => (note.id === activeNoteId ? updatedNote : note))
    );

    // Emit update to server
    socket.emit('update-note', updatedNote);
  };

  const createNote = () => {
    const newNote = {
      id: Date.now(),
      content: 'New Note'
    };
    // Optimistic update
    setNotes((prev) => [...prev, newNote]);
    setActiveNoteId(newNote.id);

    socket.emit('create-note', newNote);
  };

  const activeNote = notes.find((n) => n.id === activeNoteId);

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>My Notes</h2>
          <button onClick={createNote} className="add-btn">+</button>
        </div>
        <ul className="note-list">
          {notes.map((note) => (
            <li
              key={note.id}
              className={`note-item ${note.id === activeNoteId ? 'active' : ''}`}
              onClick={() => setActiveNoteId(note.id)}
            >
              {note.content.substring(0, 20) || 'Empty Note'}...
            </li>
          ))}
        </ul>
      </div>
      <div className="editor-container">
        {activeNote ? (
          <textarea
            className="editor"
            value={activeNote.content}
            onChange={handleNoteChange}
            placeholder="Start typing..."
          />
        ) : (
          <div className="no-active-note">Select a note to start editing</div>
        )}
      </div>
    </div>
  );
}

export default App;
