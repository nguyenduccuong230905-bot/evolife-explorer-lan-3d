'use strict';
// ============================================================================
// Test: luật tính 1 hiệp sau khi tách ra battleRules.js cho kết quả Y HỆT code cũ.
// Mốc so sánh (tests/fixtures/battle_round_golden.json) được ghi bằng code cũ với
// 500 tình huống ngẫu nhiên có seed; mỗi tình huống dùng cùng seed cho xúc xắc.
// Chạy: npm test   (trong thư mục backend)
// ============================================================================

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { loadServerForTest, makeScenarios, runScenario, hashOutput } = require('./helpers/battleHarness');
const { computeQuestionApGain } = require('../lan/battleRules');

const golden = require(path.join(__dirname, 'fixtures', 'battle_round_golden.json'));

test('resolveBattleRound: 500 tình huống ra kết quả giống hệt trước khi tách hàm', () => {
  const server = loadServerForTest();
  const scenarios = makeScenarios(golden.count, golden.seed);
  assert.equal(scenarios.length, golden.hashes.length);

  scenarios.forEach((scenario, i) => {
    const output = runScenario(server, scenario);
    if (hashOutput(output) !== golden.hashes[i]) {
      if (golden.samples[i]) {
        assert.deepEqual(output, golden.samples[i], `Tình huống #${i} khác với mốc cũ`);
      }
      assert.fail(`Tình huống #${i} khác với mốc cũ: ${JSON.stringify(output).slice(0, 400)}`);
    }
  });
});

test('computeQuestionApGain: giống công thức AP cũ trong revealCurrentQuestion', () => {
  const oldFormula = (correct, accuracy, isFaster) => {
    if (correct === 0) return 1;
    let ap = accuracy >= 0.8 ? 4 : accuracy >= 0.5 ? 3 : 2;
    if (isFaster) ap += 1;
    return Math.min(5, ap);
  };
  for (let members = 1; members <= 8; members += 1) {
    for (let correct = 0; correct <= members; correct += 1) {
      for (const isFaster of [false, true]) {
        const accuracy = correct / members;
        assert.equal(
          computeQuestionApGain(correct, accuracy, isFaster),
          oldFormula(correct, accuracy, isFaster)
        );
      }
    }
  }
});
