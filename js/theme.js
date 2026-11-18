import { ref } from 'vue';

/**
 * Light / dark / follow-the-system appearance, shared by every CSC RO VIII
 * system. The choice is remembered in this browser (localStorage, under the
 * app's own key) and applied as `data-theme` on <html>, which is all the
 * dark theme in tokens.css needs. Light is the default.
 *
 * Each app also inlines THEME_BOOT_SCRIPT (below) in its <head>, so the saved
 * theme applies before first paint and the page never flashes the wrong one.
 *
 *     // resources/js/Composables/useTheme.js
 *     import { createTheme } from '@cscro8/ui/theme';
 *     export const useTheme = createTheme('proctad-theme');
 */
export const THEMES = ['light', 'dark', 'system'];

const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

const isDark = (value) => value === 'dark' || (value === 'system' && systemQuery().matches);

export function applyTheme(value) {
    document.documentElement.setAttribute('data-theme', isDark(value) ? 'dark' : 'light');
}

export function createTheme(storageKey) {
    const read = () => {
        try {
            const stored = window.localStorage.getItem(storageKey);

            return THEMES.includes(stored) ? stored : 'light';
        } catch {
            return 'light';
        }
    };

    const theme = ref(typeof window === 'undefined' ? 'light' : read());

    if (typeof window !== 'undefined') {
        // "System" follows the OS setting live.
        systemQuery().addEventListener('change', () => {
            if (theme.value === 'system') applyTheme('system');
        });
    }

    const setTheme = (value) => {
        if (!THEMES.includes(value)) return;

        theme.value = value;
        applyTheme(value);

        try {
            window.localStorage.setItem(storageKey, value);
        } catch {
            // Storage blocked: the choice still applies until the page reloads.
        }
    };

    return function useTheme() {
        return { theme, themes: THEMES, setTheme };
    };
}

/**
 * The before-first-paint script, for an app's <head> (inline, before any CSS
 * that depends on the theme). Mirrors applyTheme; keep the two in step.
 */
export const themeBootScript = (storageKey) =>
    `(function(){try{var t=localStorage.getItem(${JSON.stringify(storageKey)});`
    + `var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);`
    + `document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();`;
