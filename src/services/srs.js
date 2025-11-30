/**
 * Spaced Repetition System (SRS) using SM-2 Algorithm
 * Based on SuperMemo 2 algorithm
 *
 * Rating scale:
 * 0 - Again: Complete blackout, incorrect response
 * 1 - Hard: Correct response recalled with serious difficulty
 * 2 - Good: Correct response after some hesitation
 * 3 - Easy: Perfect response, immediate recall
 */

const MIN_EASE_FACTOR = 1.3;
const INITIAL_EASE_FACTOR = 2.5;

/**
 * Calculate the next review schedule for a card based on user rating
 * @param {Object} card - The flashcard object
 * @param {number} rating - User rating (0-3)
 * @returns {Object} Updated SRS values
 */
export function calculateNextReview(card, rating) {
    let { easeFactor, interval, repetitions } = card;

    // Ensure we have valid initial values
    easeFactor = easeFactor || INITIAL_EASE_FACTOR;
    interval = interval || 0;
    repetitions = repetitions || 0;

    // Rating 0 (Again) - Reset the card
    if (rating === 0) {
        return {
            easeFactor: Math.max(easeFactor - 0.2, MIN_EASE_FACTOR),
            interval: 0,
            repetitions: 0,
            dueDate: Date.now() + (10 * 60 * 1000) // 10 minutes
        };
    }

    // Update ease factor based on rating
    const qualityFactor = rating; // 1, 2, or 3
    easeFactor = easeFactor + (0.1 - (3 - qualityFactor) * (0.08 + (3 - qualityFactor) * 0.02));
    easeFactor = Math.max(easeFactor, MIN_EASE_FACTOR);

    // Calculate new interval
    let newInterval;

    if (repetitions === 0) {
        // First review
        newInterval = 1; // 1 day
    } else if (repetitions === 1) {
        // Second review
        newInterval = 6; // 6 days
    } else {
        // Subsequent reviews
        newInterval = Math.round(interval * easeFactor);
    }

    // Adjust interval based on rating
    if (rating === 1) {
        // Hard: reduce interval by 50%
        newInterval = Math.max(1, Math.round(newInterval * 0.5));
    } else if (rating === 3) {
        // Easy: increase interval by 30%
        newInterval = Math.round(newInterval * 1.3);
    }

    // Calculate due date
    const dueDate = Date.now() + (newInterval * 24 * 60 * 60 * 1000);

    return {
        easeFactor,
        interval: newInterval,
        repetitions: repetitions + 1,
        dueDate
    };
}

/**
 * Get cards that are due for review
 * @param {Array} cards - Array of card objects
 * @returns {Array} Cards that are due
 */
export function getDueCards(cards) {
    const now = Date.now();
    return cards.filter(card => (card.dueDate || 0) <= now);
}

/**
 * Get cards by maturity level
 * @param {Array} cards - Array of card objects
 * @returns {Object} Cards grouped by maturity
 */
export function getCardsByMaturity(cards) {
    const now = Date.now();

    return cards.reduce((acc, card) => {
        const reps = card.repetitions || 0;
        const interval = card.interval || 0;

        if (reps === 0) {
            acc.new.push(card);
        } else if (interval < 21) {
            acc.learning.push(card);
        } else {
            acc.mature.push(card);
        }

        return acc;
    }, { new: [], learning: [], mature: [] });
}

/**
 * Calculate study statistics
 * @param {Array} cards - Array of card objects
 * @param {Array} reviews - Array of review objects
 * @returns {Object} Statistics object
 */
export function calculateStats(cards, reviews) {
    const now = Date.now();
    const today = new Date().setHours(0, 0, 0, 0);
    const weekAgo = today - (7 * 24 * 60 * 60 * 1000);
    const monthAgo = today - (30 * 24 * 60 * 60 * 1000);

    // Card statistics
    const dueCards = cards.filter(card => (card.dueDate || 0) <= now);
    const maturity = getCardsByMaturity(cards);

    // Review statistics
    const todayReviews = reviews.filter(r => r.timestamp >= today);
    const weekReviews = reviews.filter(r => r.timestamp >= weekAgo);
    const monthReviews = reviews.filter(r => r.timestamp >= monthAgo);

    // Accuracy calculation
    const totalCorrect = cards.reduce((sum, card) => sum + (card.correctCount || 0), 0);
    const totalIncorrect = cards.reduce((sum, card) => sum + (card.incorrectCount || 0), 0);
    const totalAttempts = totalCorrect + totalIncorrect;
    const accuracy = totalAttempts > 0 ? (totalCorrect / totalAttempts) * 100 : 0;

    // Calculate streak
    const streak = calculateStreak(reviews);

    return {
        totalCards: cards.length,
        dueCards: dueCards.length,
        newCards: maturity.new.length,
        learningCards: maturity.learning.length,
        matureCards: maturity.mature.length,
        reviewsToday: todayReviews.length,
        reviewsThisWeek: weekReviews.length,
        reviewsThisMonth: monthReviews.length,
        accuracy: Math.round(accuracy),
        totalCorrect,
        totalIncorrect,
        currentStreak: streak
    };
}

/**
 * Calculate current study streak (consecutive days)
 * @param {Array} reviews - Array of review objects
 * @returns {number} Streak in days
 */
function calculateStreak(reviews) {
    if (reviews.length === 0) return 0;

    // Sort reviews by date (newest first)
    const sortedReviews = [...reviews].sort((a, b) => b.timestamp - a.timestamp);

    // Get unique days with reviews
    const reviewDays = new Set();
    sortedReviews.forEach(review => {
        const day = new Date(review.timestamp).setHours(0, 0, 0, 0);
        reviewDays.add(day);
    });

    const uniqueDays = Array.from(reviewDays).sort((a, b) => b - a);

    // Check if today has reviews
    const today = new Date().setHours(0, 0, 0, 0);
    let streak = 0;
    let currentDay = today;

    for (const day of uniqueDays) {
        if (day === currentDay) {
            streak++;
            currentDay -= 24 * 60 * 60 * 1000; // Go back one day
        } else if (day < currentDay) {
            // Gap in streak
            break;
        }
    }

    return streak;
}

/**
 * Shuffle array using Fisher-Yates algorithm
 * @param {Array} array - Array to shuffle
 * @returns {Array} Shuffled array
 */
export function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

export default {
    calculateNextReview,
    getDueCards,
    getCardsByMaturity,
    calculateStats,
    shuffleArray
};
