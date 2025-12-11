/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Modern Gallery Palette
                oase: {
                    // New "Clean" base
                    canvas: '#FFFFFF',      // Main background
                    surface: '#FAFAF9',     // Secondary backgrounds (Stone-50)

                    // Typography
                    primary: '#2A2622',     // Deep Charcoal
                    secondary: '#57534E',   // Warm Granite (Stone-600)
                    tertiary: '#A8A29E',    // Stone-400

                    // Accents
                    clay: '#D97757',        // Muted Terracotta (Primary Accent)
                    sage: '#8A9A5B',        // Dried Sage (Success/Nature)
                    sand: '#E6E2DD',        // Warm Neutral (Borders/Separators)
                    mist: '#F2F0EF',        // Lightest gray for hovers
                },
                // Semantic overrides
                background: 'hsl(var(--background))',
                foreground: 'hsl(var(--foreground))',
                card: {
                    DEFAULT: 'hsl(var(--card))',
                    foreground: 'hsl(var(--card-foreground))',
                },
                // ... Keep shadcn mappings linked to CSS vars
                primary: {
                    DEFAULT: 'hsl(var(--primary))',
                    foreground: 'hsl(var(--primary-foreground))',
                },
                secondary: {
                    DEFAULT: 'hsl(var(--secondary))',
                    foreground: 'hsl(var(--secondary-foreground))',
                },
                muted: {
                    DEFAULT: 'hsl(var(--muted))',
                    foreground: 'hsl(var(--muted-foreground))',
                },
                accent: {
                    DEFAULT: 'hsl(var(--accent))',
                    foreground: 'hsl(var(--accent-foreground))',
                },
                destructive: {
                    DEFAULT: 'hsl(var(--destructive))',
                    foreground: 'hsl(var(--destructive-foreground))',
                },
                border: 'hsl(var(--border))',
                input: 'hsl(var(--input))',
                ring: 'hsl(var(--ring))',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            borderRadius: {
                lg: 'var(--radius)',
                md: 'calc(var(--radius) - 2px)',
                sm: 'calc(var(--radius) - 4px)',
            },
        },
    },
    plugins: [],
}
