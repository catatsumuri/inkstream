import type { Highlighter, ThemedToken } from 'shiki';

/**
 * Both themes are emitted per token as CSS variables (--shiki-light /
 * --shiki-dark) because defaultColor is disabled; the consumer's stylesheet
 * switches between them (typically via a `.dark` class on the root element).
 */
export const SHIKI_THEMES = {
    light: 'github-light',
    dark: 'github-dark',
} as const;

const SHIKI_LANGUAGES = [
    'bash',
    'blade',
    'c',
    'cpp',
    'csharp',
    'css',
    'dockerfile',
    'go',
    'graphql',
    'html',
    'ini',
    'java',
    'javascript',
    'json',
    'jsx',
    'makefile',
    'markdown',
    'nginx',
    'php',
    'powershell',
    'python',
    'ruby',
    'rust',
    'sql',
    'toml',
    'tsx',
    'typescript',
    'vue',
    'xml',
    'yaml',
] as const;

let highlighterPromise: Promise<Highlighter | null> | null = null;

/**
 * Lazily creates the app-wide highlighter singleton. Shiki is an optional
 * peer dependency loaded via dynamic import, so it stays out of the main
 * bundle, never runs during SSR module evaluation, and resolves to null
 * when shiki is not installed (callers render plain text instead).
 */
export function getHighlighter(): Promise<Highlighter | null> {
    if (!highlighterPromise) {
        highlighterPromise = import('shiki')
            .then(({ createHighlighter }) =>
                createHighlighter({
                    themes: [SHIKI_THEMES.light, SHIKI_THEMES.dark],
                    langs: [...SHIKI_LANGUAGES],
                }),
            )
            .catch(() => null);
    }

    return highlighterPromise;
}

type TokenizableLanguage = Parameters<Highlighter['codeToTokens']>[1]['lang'];

/**
 * Tokenizes code into per-line themed tokens, or null when the language is
 * not part of the loaded grammar set (callers render plain text instead).
 * Aliases registered by the grammars (js, ts, py, sh, yml, ...) resolve too.
 */
export function tokenizeLines(
    highlighter: Highlighter,
    code: string,
    language: string,
): ThemedToken[][] | null {
    if (!highlighter.getLoadedLanguages().includes(language)) {
        return null;
    }

    try {
        return highlighter.codeToTokens(code, {
            lang: language as TokenizableLanguage,
            themes: SHIKI_THEMES,
            defaultColor: false,
        }).tokens;
    } catch {
        return null;
    }
}
