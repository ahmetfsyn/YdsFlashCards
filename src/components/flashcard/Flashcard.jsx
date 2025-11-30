import React, { useState } from 'react';
import { motion } from 'framer-motion';
import './Flashcard.css';

const Flashcard = ({ card, isFlipped, onFlip, showExamples = true }) => {
    const handleClick = () => {
        if (onFlip) onFlip();
    };

    const handleKeyPress = (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (onFlip) onFlip();
        }
    };

    return (
        <div className="flashcard-container" onClick={handleClick} tabIndex={0} onKeyPress={handleKeyPress}>
            <motion.div
                className="flashcard"
                initial={false}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.6, type: 'spring', stiffness: 100 }}
            >
                {/* Front Side */}
                <div className="flashcard-face flashcard-front">
                    <div className="flashcard-content">
                        <div className="flashcard-label">English</div>
                        <h2 className="flashcard-word">{card.english}</h2>
                        <div className="flashcard-hint">Click or press Space to flip</div>
                    </div>
                </div>

                {/* Back Side */}
                <div className="flashcard-face flashcard-back">
                    <div className="flashcard-content">
                        <div className="flashcard-label">Turkish</div>
                        <h2 className="flashcard-word">{card.turkish}</h2>

                        {showExamples && card.examples && card.examples.length > 0 && (
                            <div className="flashcard-examples">
                                <div className="examples-label">Examples:</div>
                                {card.examples.map((example, index) => (
                                    <p key={index} className="example-text">{example}</p>
                                ))}
                            </div>
                        )}

                        {card.notes && (
                            <div className="flashcard-notes">
                                <div className="notes-label">Notes:</div>
                                <p className="notes-text">{card.notes}</p>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default Flashcard;
