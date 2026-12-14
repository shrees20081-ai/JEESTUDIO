import test from 'node:test';
import assert from 'node:assert/strict';
import { formatBatchRefillProgress, formatElapsedDuration } from './batchRefillProgress.ts';

test('formatBatchRefillProgress handles running state with stage labels and remaining counts', () => {
  const formatted = formatBatchRefillProgress({
    jobId: 'job-1',
    status: 'running',
    scope: 'all',
    total: 8,
    processed: 3,
    updated: 3,
    skipped: 0,
    failed: 0,
    currentStage: 'retrying_rate_limit',
    currentStepMessage: 'Rate limit reached — retrying Electrostatics in 5s...',
  });

  assert.equal(formatted.percentage, 38);
  assert.equal(formatted.remaining, 5);
  assert.equal(formatted.stageLabel, 'Rate-Limit Cooldown');
  assert.match(formatted.headline, /3 of 8/);
  assert.match(formatted.statusMessage, /retrying Electrostatics/);
});

test('formatBatchRefillProgress handles zero-item completed state cleanly', () => {
  const formatted = formatBatchRefillProgress({
    jobId: 'job-2',
    status: 'completed',
    scope: 'incomplete',
    total: 0,
    processed: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
  });

  assert.equal(formatted.percentage, 100);
  assert.equal(formatted.remaining, 0);
  assert.equal(formatted.stageLabel, 'Finished');
});

test('formatElapsedDuration formats seconds and minutes predictably', () => {
  assert.equal(formatElapsedDuration(1000, 14500), '13s');
  assert.equal(formatElapsedDuration(1000, 76000), '1m 15s');
  assert.equal(formatElapsedDuration(undefined, undefined), '0s');
});
