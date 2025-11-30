import { create } from 'zustand';

export const useAppStore = create((set, get) => ({
    // Theme
    theme: 'dark',
    toggleTheme: () => set((state) => ({
        theme: state.theme === 'light' ? 'dark' : 'light'
    })),
    setTheme: (theme) => set({ theme }),

    // Current deck
    currentDeckId: null,
    setCurrentDeck: (deckId) => set({ currentDeckId: deckId }),

    // Settings
    settings: {
        dailyGoal: 20,
        autoPlayAudio: false,
        showExamples: true,
        cardFlipDelay: 0,
    },
    updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
    })),

    // UI State
    sidebarOpen: true,
    toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    setSidebarOpen: (open) => set({ sidebarOpen: open }),

    // Onboarding
    hasCompletedOnboarding: false,
    completeOnboarding: () => set({ hasCompletedOnboarding: true }),
}));
