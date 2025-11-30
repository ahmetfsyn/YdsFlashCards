# YDS Flashcards

A modern, Progressive Web Application for YDS exam preparation with intelligent flashcards and spaced repetition.

## Features

- 🎴 **Flashcard System**: Beautiful 3D flip animations with English-Turkish word pairs
- 🧠 **Spaced Repetition**: SM-2 algorithm for optimal learning
- 📊 **Progress Tracking**: Track your learning progress and statistics
- 📥 **Import/Export**: Easy JSON import/export for your word lists
- 🎨 **Modern UI**: Premium design with dark/light themes
- ⌨️ **Keyboard Shortcuts**: Efficient navigation and study
- 📱 **Responsive**: Works on desktop, tablet, and mobile
- 🔄 **Offline Support**: PWA with offline capabilities

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Usage

### Importing Words

1. Go to the "Decks" page
2. Click "Import"
3. Upload your JSON file or drag & drop
4. Your cards will be imported automatically

### JSON Format

```json
{
  "version": "1.0",
  "decks": [
    {
      "name": "Deck Name",
      "description": "Optional description",
      "color": "#6366f1",
      "cards": [
        {
          "english": "word",
          "turkish": "kelime",
          "examples": ["Example sentence"],
          "notes": "Optional notes"
        }
      ]
    }
  ]
}
```

### Studying

- **SRS Mode**: Study due cards with spaced repetition
- **Review Mode**: Quick review of all cards
- **Keyboard Shortcuts**:
  - `Space`: Flip card
  - `1-4`: Rate difficulty (SRS mode)
  - `←/→`: Navigate cards (Review mode)

## Technology Stack

- **Frontend**: React 18 + Vite
- **Routing**: React Router
- **State Management**: Zustand
- **Database**: IndexedDB (via Dexie.js)
- **Animations**: Framer Motion
- **PWA**: Vite PWA Plugin

## License

MIT
