// Muse backup commenter role (Junerie, 2026-12-16): when Zara/Dex are down,
// Muse posts engagement comments/replies signed ~Muse, with law-based
// fact-checking on technical/legal questions and duplicate checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('Muse persona includes backup commenter role with ~Muse signature', () => {
    assert.match(worker, /Producer & Editor-in-Chief, Backup Commenter/);
    assert.match(worker, /kapag down sina Zara at Dex/);
    assert.match(worker, /pirmado ng ~Muse sa sariling huling linya/);
    assert.match(worker, /law-based fact-check muna sa technical\/legal na tanong/);
    assert.match(worker, /walang duplicate at walang double reply kung nakasagot na si Zara o Dex/);
});

test('README documents Muse backup commenter protocol', () => {
    assert.match(readme, /backup commenter/i);
    assert.match(readme, /~Muse/);
    assert.match(readme, /walang double reply kung nakasagot na si Zara o Dex/);
    assert.match(readme, /DOLE Labor Advisory/);
});
