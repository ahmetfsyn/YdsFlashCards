import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { dbHelpers } from '../services/db';
import { calculateNextReview } from '../services/srs';
import { useStudyStore } from '../store/useStudyStore';
import { useAppStore } from '../store/useAppStore';
import Flashcard from '../components/flashcard/Flashcard';
import DifficultyButtons from '../components/flashcard/DifficultyButtons';
import './Study.css';

const Study = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const mode = searchParams.get('mode') || 'srs';

    const {
        isStudying,
        currentIndex,
        currentCards,
        isFlipped,
        sessionStats,
        startSession,
        endSession,
        nextCard,
        previousCard,
        flipCard,
        recordAnswer,
        getCurrentCard,
        getProgress,
    } = useStudyStore();

    const { settings } = useAppStore();
    const [loading, setLoading] = useState(true);
    const [showResults, setShowResults] = useState(false);

    useEffect(() => {
        initializeStudy();
    }, []);

    useEffect(() => {
        // Keyboard shortcuts
        const handleKeyPress = (e) => {
            if (!isStudying || showResults) return;

            switch (e.key) {
                case ' ':
                    e.preventDefault();
                    if (!isFlipped) {
                        flipCard();
                    }
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    previousCard();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    if (isFlipped && mode === 'review') {
                        handleNext();
                    }
                    break;
                case '1':
                    if (isFlipped && mode === 'srs') handleRate(0);
                    break;
                case '2':
                    if (isFlipped && mode === 'srs') handleRate(1);
                    break;
                case '3':
                    if (isFlipped && mode === 'srs') handleRate(2);
                    break;
                case '4':
                    if (isFlipped && mode === 'srs') handleRate(3);
                    break;
                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [isStudying, isFlipped, showResults, mode]);

    const initializeStudy = async () => {
        try {
            let cards;
            if (mode === 'srs') {
                cards = await dbHelpers.getDueCards();
            } else {
                // Review mode - all cards
                const decks = await dbHelpers.getDecksWithCounts();
                const allCardsPromises = decks.map(deck => dbHelpers.getCardsByDeck(deck.id));
                const allCardsArrays = await Promise.all(allCardsPromises);
                cards = allCardsArrays.flat();
            }

            if (cards.length === 0) {
                navigate('/');
                return;
            }

            startSession(cards, mode);
        } catch (error) {
            console.error('Failed to load cards:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRate = async (rating) => {
        const card = getCurrentCard();
        if (!card) return;

        try {
            // Calculate next review
            const srsUpdate = calculateNextReview(card, rating);

            // Update card in database
            await dbHelpers.updateCard(card.id, {
                ...srsUpdate,
                lastReviewed: Date.now(),
                totalReviews: (card.totalReviews || 0) + 1,
                correctCount: rating >= 2 ? (card.correctCount || 0) + 1 : card.correctCount,
                incorrectCount: rating < 2 ? (card.incorrectCount || 0) + 1 : card.incorrectCount,
            });

            // Add review record
            await dbHelpers.addReview({
                cardId: card.id,
                rating,
                timestamp: Date.now(),
                timeSpent: 0,
            });

            // Record answer in session
            recordAnswer(rating >= 2);

            // Move to next card
            const progress = getProgress();
            if (progress.current >= progress.total) {
                setShowResults(true);
                endSession();
            } else {
                nextCard();
            }
        } catch (error) {
            console.error('Failed to update card:', error);
        }
    };

    const handleNext = () => {
        const progress = getProgress();
        if (progress.current >= progress.total) {
            setShowResults(true);
            endSession();
        } else {
            nextCard();
        }
    };

    const handleFinish = () => {
        navigate('/');
    };

    if (loading) {
        return (
            <div className="study-container">
                <div className="loading">Loading cards...</div>
            </div>
        );
    }

    if (showResults) {
        const duration = sessionStats.endTime - sessionStats.startTime;
        const minutes = Math.floor(duration / 60000);
        const accuracy = sessionStats.cardsStudied > 0
            ? Math.round((sessionStats.correct / sessionStats.cardsStudied) * 100)
            : 0;

        return (
            <div className="study-container">
                <div className="results-card">
                    <h1>Session Complete! 🎉</h1>
                    <div className="results-stats">
                        <div className="result-stat">
                            <div className="result-value">{sessionStats.cardsStudied}</div>
                            <div className="result-label">Cards Studied</div>
                        </div>
                        <div className="result-stat">
                            <div className="result-value">{accuracy}%</div>
                            <div className="result-label">Accuracy</div>
                        </div>
                        <div className="result-stat">
                            <div className="result-value">{minutes}m</div>
                            <div className="result-label">Time Spent</div>
                        </div>
                    </div>
                    <div className="results-breakdown">
                        <div className="breakdown-item">
                            <span className="breakdown-label">Correct:</span>
                            <span className="breakdown-value success">{sessionStats.correct}</span>
                        </div>
                        <div className="breakdown-item">
                            <span className="breakdown-label">Incorrect:</span>
                            <span className="breakdown-value error">{sessionStats.incorrect}</span>
                        </div>
                    </div>
                    <div className="results-actions">
                        <button className="btn btn-primary btn-lg" onClick={handleFinish}>
                            Back to Home
                        </button>
                        <button className="btn btn-secondary btn-lg" onClick={() => window.location.reload()}>
                            Study Again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const currentCard = getCurrentCard();
    const progress = getProgress();

    if (!currentCard) {
        return (
            <div className="study-container">
                <div className="empty-state">No cards available</div>
            </div>
        );
    }

    return (
        <div className="study-container">
            <div className="study-header">
                <button className="btn btn-ghost" onClick={() => navigate('/')}>
                    ← Back
                </button>
                <div className="progress-info">
                    <span className="progress-text">
                        {progress.current} / {progress.total}
                    </span>
                    <div className="progress-bar">
                        <div
                            className="progress-fill"
                            style={{ width: `${progress.percentage}%` }}
                        ></div>
                    </div>
                </div>
                <div className="study-mode-badge">
                    {mode === 'srs' ? 'SRS Mode' : 'Review Mode'}
                </div>
            </div>

            <div className="study-content">
                <Flashcard
                    card={currentCard}
                    isFlipped={isFlipped}
                    onFlip={flipCard}
                    showExamples={settings.showExamples}
                />

                {isFlipped && (
                    <div className="study-controls animate-slideUp">
                        {mode === 'srs' ? (
                            <DifficultyButtons onRate={handleRate} />
                        ) : (
                            <div className="review-controls">
                                <button className="btn btn-secondary" onClick={previousCard} disabled={currentIndex === 0}>
                                    ← Previous
                                </button>
                                <button className="btn btn-primary" onClick={handleNext}>
                                    Next →
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {!isFlipped && (
                    <div className="study-hint animate-fadeIn">
                        Press <kbd>Space</kbd> to flip the card
                    </div>
                )}
            </div>

            <div className="keyboard-shortcuts">
                <div className="shortcut-item">
                    <kbd>Space</kbd> Flip card
                </div>
                {mode === 'srs' && isFlipped && (
                    <>
                        <div className="shortcut-item">
                            <kbd>1-4</kbd> Rate difficulty
                        </div>
                    </>
                )}
                {mode === 'review' && (
                    <>
                        <div className="shortcut-item">
                            <kbd>←</kbd> Previous
                        </div>
                        <div className="shortcut-item">
                            <kbd>→</kbd> Next
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Study;
