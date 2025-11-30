import Dexie from 'dexie';

export const db = new Dexie('YDSFlashcardsDB');

// Define database schema
db.version(1).stores({
    cards: '++id, deckId, english, turkish, dueDate, lastReviewed',
    decks: '++id, name, createdAt',
    reviews: '++id, cardId, timestamp'
});

// Card model
export class Card {
    constructor(data) {
        this.id = data.id;
        this.deckId = data.deckId;
        this.english = data.english || '';
        this.turkish = data.turkish || '';
        this.examples = data.examples || [];
        this.notes = data.notes || '';
        this.createdAt = data.createdAt || Date.now();

        // SRS fields
        this.easeFactor = data.easeFactor || 2.5;
        this.interval = data.interval || 0;
        this.repetitions = data.repetitions || 0;
        this.dueDate = data.dueDate || Date.now();
        this.lastReviewed = data.lastReviewed || null;

        // Statistics
        this.totalReviews = data.totalReviews || 0;
        this.correctCount = data.correctCount || 0;
        this.incorrectCount = data.incorrectCount || 0;
    }
}

// Deck model
export class Deck {
    constructor(data) {
        this.id = data.id;
        this.name = data.name || 'Untitled Deck';
        this.description = data.description || '';
        this.color = data.color || '#6366f1';
        this.createdAt = data.createdAt || Date.now();
    }
}

// Review model
export class Review {
    constructor(data) {
        this.id = data.id;
        this.cardId = data.cardId;
        this.rating = data.rating; // 0: Again, 1: Hard, 2: Good, 3: Easy
        this.timestamp = data.timestamp || Date.now();
        this.timeSpent = data.timeSpent || 0; // seconds
    }
}

// Database helper functions
export const dbHelpers = {
    // Get all cards from a deck
    async getCardsByDeck(deckId) {
        return await db.cards.where('deckId').equals(deckId).toArray();
    },

    // Get due cards (cards that need review)
    async getDueCards(deckId = null) {
        const now = Date.now();
        let query = db.cards.where('dueDate').belowOrEqual(now);

        if (deckId) {
            const cards = await query.toArray();
            return cards.filter(card => card.deckId === deckId);
        }

        return await query.toArray();
    },

    // Get all decks with card counts
    async getDecksWithCounts() {
        const decks = await db.decks.toArray();
        const now = Date.now();

        const decksWithCounts = await Promise.all(
            decks.map(async (deck) => {
                const cards = await db.cards.where('deckId').equals(deck.id).toArray();
                const dueCards = cards.filter(card => card.dueDate <= now);

                return {
                    ...deck,
                    cardCount: cards.length,
                    dueCount: dueCards.length
                };
            })
        );

        return decksWithCounts;
    },

    // Add a new card
    async addCard(cardData) {
        const card = new Card(cardData);
        const id = await db.cards.add(card);
        return { ...card, id };
    },

    // Update a card
    async updateCard(id, updates) {
        await db.cards.update(id, updates);
        return await db.cards.get(id);
    },

    // Delete a card
    async deleteCard(id) {
        await db.cards.delete(id);
    },

    // Add a new deck
    async addDeck(deckData) {
        const deck = new Deck(deckData);
        const id = await db.decks.add(deck);
        return { ...deck, id };
    },

    // Update a deck
    async updateDeck(id, updates) {
        await db.decks.update(id, updates);
        return await db.decks.get(id);
    },

    // Delete a deck and all its cards
    async deleteDeck(id) {
        await db.cards.where('deckId').equals(id).delete();
        await db.decks.delete(id);
    },

    // Add a review record
    async addReview(reviewData) {
        const review = new Review(reviewData);
        const id = await db.reviews.add(review);
        return { ...review, id };
    },

    // Get review history for a card
    async getCardReviews(cardId) {
        return await db.reviews.where('cardId').equals(cardId).toArray();
    },

    // Get all reviews in a date range
    async getReviewsByDateRange(startDate, endDate) {
        return await db.reviews
            .where('timestamp')
            .between(startDate, endDate)
            .toArray();
    },

    // Clear all data (for testing)
    async clearAll() {
        await db.cards.clear();
        await db.decks.clear();
        await db.reviews.clear();
    }
};

export default db;
