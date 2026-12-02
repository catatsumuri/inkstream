import assert from 'node:assert/strict';
import test from 'node:test';
import { getHighlighter, tokenizeLines } from '../src/react/shiki.js';

test('common configuration and programming languages produce themed tokens', async () => {
    const highlighter = await getHighlighter();
    assert.ok(highlighter, 'all configured grammars must initialize successfully');
    const samples = [
        ['ini', '[server]\nhost = localhost'],
        ['toml', '[server]\nport = 8080'],
        ['xml', '<server port="8080" />'],
        ['dockerfile', 'FROM node:22\nRUN npm ci'],
        ['nginx', 'server { listen 8080; }'],
        ['go', 'package main\nfunc main() {}'],
        ['rust', 'fn main() { let value = 42; }'],
        ['java', 'class Main { int value = 42; }'],
        ['c', 'int main(void) { return 0; }'],
        ['cpp', '#include <iostream>\nint main() { return 0; }'],
        ['csharp', 'class Main { int value = 42; }'],
        ['ruby', 'def hello\n  puts "hello"\nend'],
        ['powershell', 'Write-Host "hello"'],
        ['makefile', 'build:\n\tnpm run build'],
        ['graphql', 'query { user(id: "1") { name } }'],
        ['typescript', 'const value: number = 42;'],
        ['vue', '<script setup lang="ts">\nconst value: number = 42;\n</script>\n<template><p v-if="value">{{ value }}</p></template>'],
    ];
    for (const [language, source] of samples) {
        const lines = tokenizeLines(highlighter, source, language);
        assert.ok(lines, `${language} must be loaded`);
        assert.equal(lines.map(line => line.map(token => token.content).join('')).join('\n'), source);
        assert.ok(lines.flat().some(token => token.htmlStyle
            && '--shiki-light' in token.htmlStyle
            && '--shiki-dark' in token.htmlStyle), `${language} must have themed tokens`);
    }
    for (const [alias, language] of [['docker', 'dockerfile'], ['cs', 'csharp'], ['ps1', 'powershell']]) {
        const source = samples.find(sample => sample[0] === language)![1];
        assert.deepEqual(tokenizeLines(highlighter, source, alias), tokenizeLines(highlighter, source, language));
    }
    assert.equal(tokenizeLines(highlighter, 'plain code', 'unknown-inkstream-language'), null);
});
