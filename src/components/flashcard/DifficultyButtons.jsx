import React from 'react';
import './DifficultyButtons.css';

const DifficultyButtons = ({ onRate, disabled = false }) => {
    const buttons = [
        { rating: 0, label: 'Again', color: 'error', shortcut: '1' },
        { rating: 1, label: 'Hard', color: 'warning', shortcut: '2' },
        { rating: 2, label: 'Good', color: 'success', shortcut: '3' },
        { rating: 3, label: 'Easy', color: 'info', shortcut: '4' },
    ];

    return (
        <div className="difficulty-buttons">
            {buttons.map(({ rating, label, color, shortcut }) => (
                <button
                    key={rating}
                    className={`difficulty-btn difficulty-btn-${color}`}
                    onClick={() => onRate(rating)}
                    disabled={disabled}
                >
                    <span className="difficulty-label">{label}</span>
                    <span className="difficulty-shortcut">{shortcut}</span>
                </button>
            ))}
        </div>
    );
};

export default DifficultyButtons;
