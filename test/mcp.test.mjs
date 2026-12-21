import assert from 'node:assert/strict';
import test from 'node:test';
import { mcpExplainRegimeRule } from '../src/handlers/mcpActions.js';

test('MCP explain-regime-rule shows EAR CLEAR vs ITAR PROHIBITED divergence for CA + prior CN', async () => {
  const res = await mcpExplainRegimeRule({
    controlCode: 'USML-IV',
    mostRecentCountry: 'CA',
    priorCountriesCsv: 'CN',
  });

  assert.equal(res.tool, 'explain-regime-rule');
  assert.equal(res.regime, 'ITAR');
  assert.equal(res.outcome.verdict, 'PROHIBITED');
  assert.equal(res.outcome.allowed, false);
  assert.equal(res.outcome.statutoryPenaltyMaxUsd, 1271078);
  assert.deepEqual(res.outcome.triggeringCountries, ['CN']);
  assert.equal(res.statutoryContrast.ear3E001Verdict, 'CLEAR');
  assert.equal(res.statutoryContrast.itarUsmlIvVerdict, 'PROHIBITED');
  assert.equal(res.statutoryContrast.hasDualNationalDivergence, true);
});

test('MCP explain-regime-rule evaluates EAR 3E001 as CLEAR (NLR) for CA + prior CN', async () => {
  const res = await mcpExplainRegimeRule({
    controlCode: '3E001',
    mostRecentCountry: 'CA',
    priorCountriesCsv: 'CN',
  });

  assert.equal(res.outcome.verdict, 'CLEAR');
  assert.equal(res.outcome.allowed, true);
  assert.equal(res.outcome.statutoryPenaltyMaxUsd, 0);
  assert.deepEqual(res.outcome.countriesEvaluated, ['CA']);
});

test('MCP explain-regime-rule supports Forge nested inputs payload shape', async () => {
  const res = await mcpExplainRegimeRule({
    inputs: {
      controlCode: '3E001',
      mostRecentCountry: 'IN',
    },
  });

  assert.equal(res.outcome.verdict, 'LICENSE_REQUIRED');
  assert.equal(res.outcome.allowed, false);
  assert.equal(res.outcome.statutoryPenaltyMaxUsd, 374474);
});
