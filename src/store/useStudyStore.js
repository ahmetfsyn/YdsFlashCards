import { create } from 'zustand';
import { shuffleArray } from '../services/srs';

export const useStudyStore = create((set, get) => ({
    // Study session state
    isStudying: false,
    studyMode: 'srs', // 'srs', 'review', 'test'
    currentCards: [],
    currentIndex: 0,
    isFlipped: false,
    sessionStats: {
        cardsStudied: 0,
        correct: 0,
        incorrect: 0,
        startTime: null,
        endTime: null,
    },

    // Start a study session
    startSession: (cards, mode = 'srs') => {
        const shuffled = shuffleArray(cards);
        set({
            isStudying: true,
            studyMode: mode,
            currentCards: shuffled,
            currentIndex: 0,
            isFlipped: false,
            sessionStats: {
                cardsStudied: 0,
                correct: 0,
                incorrect: 0,
                startTime: Date.now(),
                endTime: null,
            },
        });
    },

    // End study session
    endSession: () => {
        set((state) => ({
            isStudying: false,
            sessionStats: {
                ...state.sessionStats,
                endTime: Date.now(),
            },
        }));
    },

    // Navigate cards
    nextCard: () => {
        set((state) => {
            const nextIndex = state.currentIndex + 1;
            if (nextIndex >= state.currentCards.length) {
                return {
                    isStudying: false,
                    sessionStats: {
                        ...state.sessionStats,
                        endTime: Date.now(),
                    },
                };
            }
            return {
                currentIndex: nextIndex,
                isFlipped: false,
            };
        });
    },

    previousCard: () => {
        set((state) => ({
            currentIndex: Math.max(0, state.currentIndex - 1),
            isFlipped: false,
        }));
    },

    // Flip card
    flipCard: () => {
        set((state) => ({ isFlipped: !state.isFlipped }));
    },

    // Record answer
    recordAnswer: (isCorrect) => {
        set((state) => ({
            sessionStats: {
                ...state.sessionStats,
                cardsStudied: state.sessionStats.cardsStudied + 1,
                correct: isCorrect ? state.sessionStats.correct + 1 : state.sessionStats.correct,
                incorrect: !isCorrect ? state.sessionStats.incorrect + 1 : state.sessionStats.incorrect,
            },
        }));
    },

    // Get current card
    getCurrentCard: () => {
        const state = get();
        return state.currentCards[state.currentIndex] || null;
    },

    // Get progress
    getProgress: () => {
        const state = get();
        return {
            current: state.currentIndex + 1,
            total: state.currentCards.length,
            percentage: state.currentCards.length > 0
                ? Math.round(((state.currentIndex + 1) / state.currentCards.length) * 100)
                : 0,
        };
    },

    // Reset session
    resetSession: () => {
        set({
            isStudying: false,
            currentCards: [],
            currentIndex: 0,
            isFlipped: false,
            sessionStats: {
                cardsStudied: 0,
                correct: 0,
                incorrect: 0,
                startTime: null,
                endTime: null,
            },
        });
    },
}));
