import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateDeemedExport, resolveEffectiveClassification } from '../src/core/engine.js';

const REF_DATE = '2026-12-20T12:00:00.000Z';

test('Unclassified child ticket inherits ECCN 3E001 from parent Epic', () => {
  const { effectiveClassification, inheritedFrom, inheritanceChain } = resolveEffectiveClassification(
    null,
    [
      {
        sourceType: 'PARENT_EPIC',
        sourceKey: 'AERO-10',
        classification: { regime: 'EAR', controlCode: '3E001', title: '3nm Lithography Control' },
      },
    ],
    'AERO-12',
  );

  assert.equal(effectiveClassification.regime, 'EAR');
  assert.equal(effectiveClassification.controlCode, '3E001');
  assert.deepEqual(effectiveClassification.reasonForControl, ['NS1', 'AT1']);
  assert.equal(inheritedFrom.sourceType, 'PARENT_EPIC');
  assert.equal(inheritedFrom.sourceKey, 'AERO-10');
  assert.equal(inheritanceChain.length, 1);
});

test('EAR99 child ticket inherits stricter EAR 3E001 from parent Epic', () => {
  const { effectiveClassification, inheritedFrom } = resolveEffectiveClassification(
    { regime: 'EAR99', controlCode: 'EAR99' },
    [
      {
        sourceType: 'PARENT_EPIC',
        sourceKey: 'AERO-10',
        classification: { regime: 'EAR', controlCode: '3E001' },
      },
    ],
    'AERO-13',
  );

  assert.equal(effectiveClassification.regime, 'EAR');
  assert.equal(effectiveClassification.controlCode, '3E001');
  assert.equal(inheritedFrom.sourceKey, 'AERO-10');
});

test('Linked ITAR Confluence TCP spec overrides direct EAR ECCN 3E001 (ITAR > EAR)', () => {
  const { effectiveClassification, inheritedFrom } = resolveEffectiveClassification(
    { regime: 'EAR', controlCode: '3E001' },
    [
      {
        sourceType: 'CONFLUENCE_SPEC',
        sourceKey: 'TCP-04: Liquid Rocket Injector Spec',
        sourceUrl: 'https://example.atlassian.net/wiki/spaces/AERO/pages/101',
        classification: { regime: 'ITAR', controlCode: 'USML-IV' },
      },
    ],
    'AERO-14',
  );

  assert.equal(effectiveClassification.regime, 'ITAR');
  assert.equal(effectiveClassification.controlCode, 'USML-IV');
  assert.equal(inheritedFrom.sourceType, 'CONFLUENCE_SPEC');
});

test('Direct ITAR ticket NEVER downgrades when linked to EAR99 or Fundamental Research', () => {
  const { effectiveClassification, inheritedFrom } = resolveEffectiveClassification(
    { regime: 'ITAR', controlCode: 'USML-XV' },
    [
      {
        sourceType: 'LINKED_ISSUE',
        sourceKey: 'AERO-99',
        classification: { regime: 'EXCLUDED', controlCode: '734.8' },
      },
      {
        sourceType: 'PARENT_EPIC',
        sourceKey: 'AERO-1',
        classification: { regime: 'EAR99', controlCode: 'EAR99' },
      },
    ],
    'AERO-15',
  );

  assert.equal(effectiveClassification.regime, 'ITAR');
  assert.equal(effectiveClassification.controlCode, 'USML-XV');
  assert.equal(inheritedFrom, null);
});

test('Same-tier EAR classifications union reasonForControl arrays so strictness is never lost', () => {
  const { effectiveClassification, inheritedFrom } = resolveEffectiveClassification(
    { regime: 'EAR', controlCode: '3E991' }, // ['AT1']
    [
      {
        sourceType: 'TEAMWORK_GRAPH',
        sourceKey: 'AERO-50',
        classification: { regime: 'EAR', controlCode: '6E001' }, // ['NS1', 'MT1', 'RS1', 'AT1']
      },
    ],
    'AERO-51',
  );

  assert.equal(effectiveClassification.regime, 'EAR');
  assert.ok(effectiveClassification.reasonForControl.includes('AT1'));
  assert.ok(effectiveClassification.reasonForControl.includes('NS1'));
  assert.ok(effectiveClassification.reasonForControl.includes('MT1'));
  assert.ok(effectiveClassification.reasonForControl.includes('RS1'));
  assert.equal(inheritedFrom.sourceKey, 'AERO-50');
});

test('Union of EAR reasons actually enforces stricter column during evaluation', () => {
  // Germany has NS1=true, MT1=true, AT1=false. On 3E991 alone (AT1), DE would be CLEAR.
  // Once linked to 6E001 (NS1, MT1, RS1, AT1), merged effective classification MUST require BIS License!
  const { effectiveClassification, inheritedFrom, inheritanceChain } = resolveEffectiveClassification(
    { regime: 'EAR', controlCode: '3E991' },
    [
      {
        sourceType: 'LINKED_ISSUE',
        sourceKey: 'AERO-60',
        classification: { regime: 'EAR', controlCode: '6E001' },
      },
    ],
    'AERO-61',
  );

  const germanEng = {
    memberId: 'eng-de',
    displayName: 'Lukas Weber',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'DE',
    allCountries: ['DE'],
    authorizations: [],
    verifiedByEco: true,
  };

  const res = evaluateDeemedExport({
    issueKey: 'AERO-61',
    classification: effectiveClassification,
    inheritedFrom,
    inheritanceChain,
    assigneeAccountId: germanEng.memberId,
    assigneeProfile: germanEng,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'LICENSE_REQUIRED');
  assert.equal(res.allowed, false);
  assert.ok(res.ecoDetail.triggeredControlReasons.includes('NS1'));
  assert.ok(res.ecoDetail.triggeredControlReasons.includes('MT1'));
});

test('Unclassified ticket with no inherited controls resolves to UNCONTROLLED', () => {
  const { effectiveClassification, inheritedFrom, inheritanceChain } = resolveEffectiveClassification(null, [], 'AERO-70');
  assert.equal(effectiveClassification.regime, 'UNCONTROLLED');
  assert.equal(inheritedFrom, null);
  assert.deepEqual(inheritanceChain, []);
});
