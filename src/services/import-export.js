import { db, dbHelpers } from './db';
import { v4 as uuidv4 } from 'uuid';

/**
 * Import cards from JSON file
 * @param {File} file - JSON file to import
 * @param {string} deckId - Target deck ID (optional, will create new deck if not provided)
 * @returns {Promise<Object>} Import result with statistics
 */
export async function importFromJSON(file, deckId = null) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = async (e) => {
            try {
                const jsonData = JSON.parse(e.target.result);
                const result = await processImport(jsonData, deckId);
                resolve(result);
            } catch (error) {
                reject(new Error(`Failed to parse JSON: ${error.message}`));
            }
        };

        reader.onerror = () => {
            reject(new Error('Failed to read file'));
        };

        reader.readAsText(file);
    });
}

/**
 * Process imported JSON data
 * @param {Object|Array} data - Parsed JSON data
 * @param {string} deckId - Target deck ID
 * @returns {Promise<Object>} Import statistics
 */
async function processImport(data, deckId) {
    let importedCards = 0;
    let importedDecks = 0;
    let errors = [];

    // Handle user's MyWords format with "lists"
    if (data.lists && Array.isArray(data.lists)) {
        for (const listData of data.lists) {
            try {
                const newDeck = await dbHelpers.addDeck({
                    name: listData.name || 'Imported List',
                    description: `Imported from MyWords (${new Date(listData.createdAt).toLocaleDateString()})`,
                    color: '#6366f1'
                });
                importedDecks++;

                if (listData.words && Array.isArray(listData.words)) {
                    for (const wordData of listData.words) {
                        try {
                            await importWordFromMyWords(wordData, newDeck.id);
                            importedCards++;
                        } catch (error) {
                            errors.push(`Card import error: ${error.message}`);
                        }
                    }
                }
            } catch (error) {
                errors.push(`List import error: ${error.message}`);
            }
        }
    }
    // Handle standard format with "decks"
    else if (data.decks && Array.isArray(data.decks)) {
        for (const deckData of data.decks) {
            try {
                const newDeck = await dbHelpers.addDeck({
                    name: deckData.name || 'Imported Deck',
                    description: deckData.description || '',
                    color: deckData.color || '#6366f1'
                });
                importedDecks++;

                if (deckData.cards && Array.isArray(deckData.cards)) {
                    for (const cardData of deckData.cards) {
                        try {
                            await importCard(cardData, newDeck.id);
                            importedCards++;
                        } catch (error) {
                            errors.push(`Card import error: ${error.message}`);
                        }
                    }
                }
            } catch (error) {
                errors.push(`Deck import error: ${error.message}`);
            }
        }
    }
    // Simple array of cards
    else if (Array.isArray(data)) {
        const targetDeckId = deckId || (await createDefaultDeck()).id;

        for (const item of data) {
            try {
                await importCard(item, targetDeckId);
                importedCards++;
            } catch (error) {
                errors.push(`Card import error: ${error.message}`);
            }
        }
    }
    // Single card object
    else if (data.english && data.turkish) {
        const targetDeckId = deckId || (await createDefaultDeck()).id;
        await importCard(data, targetDeckId);
        importedCards = 1;
    } else {
        throw new Error('Unsupported JSON format');
    }

    return {
        success: true,
        importedCards,
        importedDecks,
        errors
    };
}

/**
 * Import a word from MyWords Chrome extension format
 * @param {Object} wordData - Word data with meanings array
 * @param {string} deckId - Target deck ID
 */
async function importWordFromMyWords(wordData, deckId) {
    const word = wordData.word || '';

    // Combine all Turkish meanings
    const turkishMeanings = wordData.meanings
        ? wordData.meanings.map(m => m.turkish).filter(Boolean).join(', ')
        : '';

    // Create examples from categories if available
    const examples = wordData.meanings
        ? wordData.meanings
            .filter(m => m.category && m.category !== 'General')
            .map(m => `[${m.category}] ${m.turkish}`)
        : [];

    const card = {
        deckId,
        english: word,
        turkish: turkishMeanings,
        examples: examples,
        notes: wordData.phonetic ? `Phonetic: ${wordData.phonetic}` : '',
        createdAt: Date.now(),

        // SRS defaults
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        dueDate: Date.now(),
        lastReviewed: null,

        totalReviews: 0,
        correctCount: 0,
        incorrectCount: 0
    };

    if (!card.english || !card.turkish) {
        throw new Error('Card must have both English and Turkish fields');
    }

    await dbHelpers.addCard(card);
}

/**
 * Import a single card
 * @param {Object} cardData - Card data
 * @param {string} deckId - Target deck ID
 */
async function importCard(cardData, deckId) {
    const card = {
        deckId,
        english: cardData.english || cardData.word || '',
        turkish: cardData.turkish || cardData.meaning || cardData.translation || '',
        examples: cardData.examples || [],
        notes: cardData.notes || cardData.note || '',
        createdAt: Date.now(),

        // Preserve SRS data if available
        easeFactor: cardData.easeFactor || 2.5,
        interval: cardData.interval || 0,
        repetitions: cardData.repetitions || 0,
        dueDate: cardData.dueDate || Date.now(),
        lastReviewed: cardData.lastReviewed || null,

        totalReviews: cardData.totalReviews || 0,
        correctCount: cardData.correctCount || 0,
        incorrectCount: cardData.incorrectCount || 0
    };

    if (!card.english || !card.turkish) {
        throw new Error('Card must have both English and Turkish fields');
    }

    await dbHelpers.addCard(card);
}

/**
 * Create a default deck for imports
 * @returns {Promise<Object>} Created deck
 */
async function createDefaultDeck() {
    const timestamp = new Date().toLocaleDateString();
    return await dbHelpers.addDeck({
        name: `Imported - ${timestamp}`,
        description: 'Automatically created from import',
        color: '#6366f1'
    });
}

/**
 * Export cards to JSON
 * @param {Object} options - Export options
 * @returns {Promise<string>} JSON string
 */
export async function exportToJSON(options = {}) {
    const {
        deckId = null,
        includeSRS = false,
        dueCardsOnly = false
    } = options;

    const decks = deckId
        ? [await db.decks.get(deckId)]
        : await db.decks.toArray();

    const exportData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        decks: []
    };

    for (const deck of decks) {
        if (!deck) continue;

        let cards = await dbHelpers.getCardsByDeck(deck.id);

        if (dueCardsOnly) {
            const now = Date.now();
            cards = cards.filter(card => card.dueDate <= now);
        }

        const exportedCards = cards.map(card => {
            const baseCard = {
                english: card.english,
                turkish: card.turkish,
                examples: card.examples,
                notes: card.notes
            };

            if (includeSRS) {
                return {
                    ...baseCard,
                    easeFactor: card.easeFactor,
                    interval: card.interval,
                    repetitions: card.repetitions,
                    dueDate: card.dueDate,
                    lastReviewed: card.lastReviewed,
                    totalReviews: card.totalReviews,
                    correctCount: card.correctCount,
                    incorrectCount: card.incorrectCount
                };
            }

            return baseCard;
        });

        exportData.decks.push({
            name: deck.name,
            description: deck.description,
            color: deck.color,
            cards: exportedCards
        });
    }

    return JSON.stringify(exportData, null, 2);
}

/**
 * Download JSON file
 * @param {string} jsonString - JSON data
 * @param {string} filename - File name
 */
export function downloadJSON(jsonString, filename = 'yds-flashcards-export.json') {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Validate JSON structure
 * @param {Object} data - Parsed JSON data
 * @returns {Object} Validation result
 */
export function validateJSON(data) {
    const errors = [];
    const warnings = [];

    if (!data) {
        errors.push('Empty or invalid JSON');
        return { valid: false, errors, warnings };
    }

    // Check for array format
    if (Array.isArray(data)) {
        if (data.length === 0) {
            warnings.push('Empty array');
        }

        data.forEach((item, index) => {
            if (!item.english && !item.word) {
                errors.push(`Item ${index}: Missing English field`);
            }
            if (!item.turkish && !item.meaning && !item.translation) {
                errors.push(`Item ${index}: Missing Turkish field`);
            }
        });
    }
    // Check for structured format
    else if (data.decks) {
        if (!Array.isArray(data.decks)) {
            errors.push('Decks must be an array');
        } else {
            data.decks.forEach((deck, deckIndex) => {
                if (!deck.name) {
                    warnings.push(`Deck ${deckIndex}: Missing name`);
                }
                if (deck.cards && !Array.isArray(deck.cards)) {
                    errors.push(`Deck ${deckIndex}: Cards must be an array`);
                }
            });
        }
    }
    // Check for single card
    else if (data.english || data.word) {
        if (!data.turkish && !data.meaning && !data.translation) {
            errors.push('Missing Turkish field');
        }
    } else {
        errors.push('Unrecognized JSON format');
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings
    };
}

export default {
    importFromJSON,
    exportToJSON,
    downloadJSON,
    validateJSON
};
