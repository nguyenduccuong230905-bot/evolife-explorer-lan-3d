'use strict';
// ============================================================================
// Ghi "kết quả mốc" của luật tính hiệp đấu vào tests/fixtures/battle_round_golden.json.
// File mốc này được tạo bằng code CŨ (trước khi tách luật ra battleRules.js),
// test battleRound.test.js sẽ so code MỚI với mốc này.
// Chỉ chạy lại khi cố ý đổi luật đấu:  node tests/helpers/make-golden.js
// ============================================================================

const fs = require('fs');
const path = require('path');
const { loadServerForTest, makeScenarios, runScenario, hashOutput } = require('./battleHarness');

const SEED = 2026;
const COUNT = 500;
const SAMPLE_COUNT = 20;

const server = loadServerForTest();
const scenarios = makeScenarios(COUNT, SEED);
const outputs = scenarios.map((s) => runScenario(server, s));

const golden = {
  note: 'Kết quả mốc của resolveBattleRound ghi bằng mã TRƯỚC khi tách luật ra battleRules.js (commit P4 d77b76a)',
  seed: SEED,
  count: COUNT,
  hashes: outputs.map(hashOutput),
  samples: outputs.slice(0, SAMPLE_COUNT)
};

const outFile = path.join(__dirname, '..', 'fixtures', 'battle_round_golden.json');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(golden), 'utf8');

const defeated = outputs.filter((o) => o.battle && o.battle.bossDefeated).length;
const knocked = outputs.filter(
  (o) => o.battle && (o.battle.teamA.knockedDownRecovered || o.battle.teamB.knockedDownRecovered)
).length;
const dice = outputs.filter((o) => o.battle && (o.battle.teamA.diceResult || o.battle.teamB.diceResult)).length;
console.log(
  `Đã ghi ${COUNT} tình huống vào ${path.relative(process.cwd(), outFile)} ` +
    `(hạ boss: ${defeated}, đội bị hạ gục: ${knocked}, có xúc xắc: ${dice})`
);
