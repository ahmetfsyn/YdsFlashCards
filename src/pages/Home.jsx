import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dbHelpers } from '../services/db';
import './Home.css';

const Home = () => {
    const navigate = useNavigate();
    const [decks, setDecks] = useState([]);
    const [stats, setStats] = useState({
        totalCards: 0,
        dueCards: 0,
        reviewsToday: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const decksData = await dbHelpers.getDecksWithCounts();
            setDecks(decksData);

            const allCards = await Promise.all(
                decksData.map(deck => dbHelpers.getCardsByDeck(deck.id))
            );
            const flatCards = allCards.flat();
            const dueCards = await dbHelpers.getDueCards();

            setStats({
                totalCards: flatCards.length,
                dueCards: dueCards.length,
                reviewsToday: 0, // Will be calculated from reviews
            });
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleStartStudy = () => {
        if (stats.dueCards > 0) {
            navigate('/study');
        }
    };

    const handleQuickReview = () => {
        navigate('/study?mode=review');
    };

    if (loading) {
        return (
            <div className="home-container">
                <div className="loading">Loading...</div>
            </div>
        );
    }

    return (
        <div className="home-container">
            <div className="home-header">
                <h1>Welcome to YDS Flashcards</h1>
                <p className="home-subtitle">Master your vocabulary with intelligent spaced repetition</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{stats.totalCards}</div>
                    <div className="stat-label">Total Cards</div>
                </div>
                <div className="stat-card stat-card-primary">
                    <div className="stat-value">{stats.dueCards}</div>
                    <div className="stat-label">Due Today</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{stats.reviewsToday}</div>
                    <div className="stat-label">Reviewed Today</div>
                </div>
            </div>

            <div className="action-buttons">
                <button
                    className="btn btn-primary btn-lg"
                    onClick={handleStartStudy}
                    disabled={stats.dueCards === 0}
                >
                    {stats.dueCards > 0 ? `Study ${stats.dueCards} Cards` : 'No Cards Due'}
                </button>
                <button
                    className="btn btn-secondary btn-lg"
                    onClick={handleQuickReview}
                    disabled={stats.totalCards === 0}
                >
                    Quick Review
                </button>
                <button
                    className="btn btn-secondary btn-lg"
                    onClick={() => navigate('/decks')}
                >
                    Manage Decks
                </button>
            </div>

            {decks.length === 0 && (
                <div className="empty-state">
                    <h3>No Decks Yet</h3>
                    <p>Get started by importing your word list or creating a new deck</p>
                    <button
                        className="btn btn-primary"
                        onClick={() => navigate('/decks')}
                    >
                        Create Your First Deck
                    </button>
                </div>
            )}

            {decks.length > 0 && (
                <div className="decks-preview">
                    <h2>Your Decks</h2>
                    <div className="decks-grid">
                        {decks.slice(0, 4).map(deck => (
                            <div
                                key={deck.id}
                                className="deck-card"
                                onClick={() => navigate(`/decks/${deck.id}`)}
                            >
                                <div className="deck-color" style={{ backgroundColor: deck.color }}></div>
                                <h3>{deck.name}</h3>
                                <div className="deck-stats">
                                    <span>{deck.cardCount} cards</span>
                                    {deck.dueCount > 0 && (
                                        <span className="badge badge-primary">{deck.dueCount} due</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                    {decks.length > 4 && (
                        <button
                            className="btn btn-ghost"
                            onClick={() => navigate('/decks')}
                        >
                            View All Decks →
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default Home;
