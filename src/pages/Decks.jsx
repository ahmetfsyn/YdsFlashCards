import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dbHelpers } from '../services/db';
import { importFromJSON, exportToJSON, downloadJSON } from '../services/import-export';
import './Decks.css';

const Decks = () => {
    const navigate = useNavigate();
    const [decks, setDecks] = useState([]);
    const [showImportModal, setShowImportModal] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDecks();
    }, []);

    const loadDecks = async () => {
        try {
            const decksData = await dbHelpers.getDecksWithCounts();
            setDecks(decksData);
        } catch (error) {
            console.error('Failed to load decks:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleImport = async (file) => {
        try {
            const result = await importFromJSON(file);
            alert(`Successfully imported ${result.importedCards} cards in ${result.importedDecks} deck(s)`);
            setShowImportModal(false);
            loadDecks();
        } catch (error) {
            alert(`Import failed: ${error.message}`);
        }
    };

    const handleExport = async (options) => {
        try {
            const jsonData = await exportToJSON(options);
            downloadJSON(jsonData);
            setShowExportModal(false);
        } catch (error) {
            alert(`Export failed: ${error.message}`);
        }
    };

    const handleCreateDeck = async (name, description, color) => {
        try {
            await dbHelpers.addDeck({ name, description, color });
            setShowCreateModal(false);
            loadDecks();
        } catch (error) {
            alert(`Failed to create deck: ${error.message}`);
        }
    };

    const handleDeleteDeck = async (deckId) => {
        if (!confirm('Are you sure you want to delete this deck and all its cards?')) return;

        try {
            await dbHelpers.deleteDeck(deckId);
            loadDecks();
        } catch (error) {
            alert(`Failed to delete deck: ${error.message}`);
        }
    };

    if (loading) {
        return <div className="decks-container"><div className="loading">Loading...</div></div>;
    }

    return (
        <div className="decks-container">
            <div className="decks-header">
                <h1>My Decks</h1>
                <div className="header-actions">
                    <button className="btn btn-secondary" onClick={() => setShowImportModal(true)}>
                        📥 Import
                    </button>
                    <button className="btn btn-secondary" onClick={() => setShowExportModal(true)}>
                        📤 Export
                    </button>
                    <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                        ➕ New Deck
                    </button>
                </div>
            </div>

            {decks.length === 0 ? (
                <div className="empty-state">
                    <h2>No Decks Yet</h2>
                    <p>Create your first deck or import cards from JSON</p>
                    <div className="empty-actions">
                        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                            Create Deck
                        </button>
                        <button className="btn btn-secondary" onClick={() => setShowImportModal(true)}>
                            Import Cards
                        </button>
                    </div>
                </div>
            ) : (
                <div className="decks-grid">
                    {decks.map(deck => (
                        <div key={deck.id} className="deck-item">
                            <div className="deck-color-bar" style={{ backgroundColor: deck.color }}></div>
                            <div className="deck-info">
                                <h3>{deck.name}</h3>
                                <p>{deck.description || 'No description'}</p>
                                <div className="deck-meta">
                                    <span className="meta-item">{deck.cardCount} cards</span>
                                    {deck.dueCount > 0 && (
                                        <span className="badge badge-primary">{deck.dueCount} due</span>
                                    )}
                                </div>
                            </div>
                            <div className="deck-actions">
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => navigate(`/study?deck=${deck.id}`)}
                                    disabled={deck.cardCount === 0}
                                >
                                    Study
                                </button>
                                <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => handleDeleteDeck(deck.id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Import Modal */}
            {showImportModal && (
                <ImportModal
                    onClose={() => setShowImportModal(false)}
                    onImport={handleImport}
                />
            )}

            {/* Export Modal */}
            {showExportModal && (
                <ExportModal
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    decks={decks}
                />
            )}

            {/* Create Deck Modal */}
            {showCreateModal && (
                <CreateDeckModal
                    onClose={() => setShowCreateModal(false)}
                    onCreate={handleCreateDeck}
                />
            )}
        </div>
    );
};

// Import Modal Component
const ImportModal = ({ onClose, onImport }) => {
    const [file, setFile] = useState(null);
    const [dragActive, setDragActive] = useState(false);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = () => {
        if (file) {
            onImport(file);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2>Import Cards</h2>
                <div
                    className={`drop-zone ${dragActive ? 'active' : ''}`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        type="file"
                        accept=".json"
                        onChange={handleChange}
                        style={{ display: 'none' }}
                        id="file-input"
                    />
                    <label htmlFor="file-input" className="file-label">
                        {file ? (
                            <div>
                                <div className="file-icon">📄</div>
                                <div className="file-name">{file.name}</div>
                            </div>
                        ) : (
                            <div>
                                <div className="upload-icon">📥</div>
                                <p>Drag & drop JSON file here</p>
                                <p className="text-sm text-secondary">or click to browse</p>
                            </div>
                        )}
                    </label>
                </div>
                <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleSubmit} disabled={!file}>
                        Import
                    </button>
                </div>
            </div>
        </div>
    );
};

// Export Modal Component
const ExportModal = ({ onClose, onExport, decks }) => {
    const [selectedDeck, setSelectedDeck] = useState('all');
    const [includeSRS, setIncludeSRS] = useState(false);
    const [dueOnly, setDueOnly] = useState(false);

    const handleExport = () => {
        const options = {
            deckId: selectedDeck === 'all' ? null : selectedDeck,
            includeSRS,
            dueCardsOnly: dueOnly,
        };
        onExport(options);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2>Export Cards</h2>
                <div className="form-group">
                    <label>Select Deck</label>
                    <select
                        className="input"
                        value={selectedDeck}
                        onChange={(e) => setSelectedDeck(e.target.value)}
                    >
                        <option value="all">All Decks</option>
                        {decks.map(deck => (
                            <option key={deck.id} value={deck.id}>{deck.name}</option>
                        ))}
                    </select>
                </div>
                <div className="form-group">
                    <label className="checkbox-label">
                        <input
                            type="checkbox"
                            checked={includeSRS}
                            onChange={(e) => setIncludeSRS(e.target.checked)}
                        />
                        Include SRS data (progress, intervals, etc.)
                    </label>
                </div>
                <div className="form-group">
                    <label className="checkbox-label">
                        <input
                            type="checkbox"
                            checked={dueOnly}
                            onChange={(e) => setDueOnly(e.target.checked)}
                        />
                        Export only due cards
                    </label>
                </div>
                <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleExport}>
                        Export
                    </button>
                </div>
            </div>
        </div>
    );
};

// Create Deck Modal Component
const CreateDeckModal = ({ onClose, onCreate }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [color, setColor] = useState('#6366f1');

    const colors = [
        '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
        '#f59e0b', '#10b981', '#06b6d4', '#3b82f6'
    ];

    const handleSubmit = (e) => {
        e.preventDefault();
        if (name.trim()) {
            onCreate(name, description, color);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2>Create New Deck</h2>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Deck Name *</label>
                        <input
                            type="text"
                            className="input"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., YDS Vocabulary"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            className="input"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Optional description"
                            rows="3"
                        />
                    </div>
                    <div className="form-group">
                        <label>Color</label>
                        <div className="color-picker">
                            {colors.map(c => (
                                <div
                                    key={c}
                                    className={`color-option ${color === c ? 'selected' : ''}`}
                                    style={{ backgroundColor: c }}
                                    onClick={() => setColor(c)}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Create Deck
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Decks;
