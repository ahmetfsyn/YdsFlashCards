import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/layout/Header';
import Home from './pages/Home';
import Study from './pages/Study';
import Decks from './pages/Decks';
import './index.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Header />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/study" element={<Study />} />
            <Route path="/decks" element={<Decks />} />
            <Route path="/statistics" element={<div className="container" style={{ padding: '2rem', textAlign: 'center' }}>
              <h1>Statistics</h1>
              <p>Statistics page coming soon!</p>
            </div>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
