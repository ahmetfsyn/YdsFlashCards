import React, { useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore';
import './Header.css';

const Header = () => {
    const { theme, toggleTheme } = useAppStore();

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);

    return (
        <header className="app-header">
            <div className="header-content">
                <div className="logo">
                    <h1>YDS Flashcards</h1>
                </div>
                <nav className="nav-menu">
                    <a href="/" className="nav-link">Home</a>
                    <a href="/decks" className="nav-link">Decks</a>
                    <a href="/statistics" className="nav-link">Statistics</a>
                </nav>
                <button
                    className="theme-toggle"
                    onClick={toggleTheme}
                    aria-label="Toggle theme"
                >
                    {theme === 'light' ? '🌙' : '☀️'}
                </button>
            </div>
        </header>
    );
};

export default Header;
