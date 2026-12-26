// ============================================================================
// === FILE: AdminAiPanel.jsx - TAB "AI BOSS" TRONG ADMIN DASHBOARD (P5) =====
// ============================================================================
// Cho thầy cô / người chấm thấy AI boss học thật:
// 1. Boss đã học bao nhiêu (trận thật, lượt quan sát, hiệp tự luyện, đoán đúng)
// 2. Biểu đồ "bài thi" sau mỗi 500 hiệp tự luyện (data/training_log.csv)
// 3. So sánh boss đánh bừa và boss đã học (data/training_eval.json)
// 4. Đoán nước đi: đoán bừa, cách cũ, chuỗi Markov mới
// 5. Bảng Q: 8 tình huống × 3 nước đi và nước tốt nhất boss tự tìm ra
// Số liệu lấy từ GET /api/admin/ai-stats (chỉ admin).
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { API_BASE } from '../config/api';

const ACTION_ORDER = ['NORMAL_STRIKE', 'FORTIFY_GUARD', 'BOSS_SPECIAL'];
const ACTION_LABELS = {
  NORMAL_STRIKE: 'Đánh thường',
  FORTIFY_GUARD: 'Bật khiên',
  BOSS_SPECIAL: 'Tuyệt kỹ boss'
};
const MOVE_ORDER = ['SPECIAL', 'ATTACK', 'DEFEND', 'GAMBLE'];
const MOVE_LABELS = { SPECIAL: 'Tuyệt kỹ', ATTACK: 'Đánh', DEFEND: 'Thủ', GAMBLE: 'Xúc xắc' };
const HABIT_CONTEXTS = [
  ['canSpecial', 'Đủ AP tung tuyệt kỹ'],
  ['lowHpNoAp', 'Yếu máu, chưa đủ AP'],
  ['normal', 'Bình thường']
];

// Màu biểu đồ trên nền tối (#338ced đã kiểm tra tương phản trên nền #0d1137)
const SERIES_COLOR = '#338ced';
const TEXT_PRIMARY = '#e5e7eb';
const TEXT_SECONDARY = '#9ca3af';
const GRID_COLOR = 'rgba(255,255,255,0.07)';
const SURFACE = '#0d1137';

const nf1 = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('vi-VN');
const fmt1 = (x) => (x === null || x === undefined ? '—' : nf1.format(x));
const fmtInt = (x) => nf0.format(x || 0);
const fmtPct = (x) => (x === null || x === undefined ? '—' : `${nf1.format(x * 100)}%`);
const fmtPct0 = (x) => (x === null || x === undefined ? '—' : `${nf0.format(Math.round(x * 100))}%`);

// ----------------------------------------------------------------------------
// Biểu đồ đường: điểm bài thi sau mỗi 500 hiệp luyện, đường đứt = boss đánh bừa
// ----------------------------------------------------------------------------
function TrainingChart({ log, randomReward }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || log.length === 0) return undefined;
    const points = log
      .filter((r) => r.test_reward !== null && r.test_reward !== undefined)
      .map((r) => ({ x: r.round, y: r.test_reward }));
    const maxRound = points.length ? points[points.length - 1].x : 0;
    const hasRef = typeof randomReward === 'number';

    // Đường dọc theo con trỏ (crosshair) + nhãn trực tiếp ở cuối đường
    const overlayPlugin = {
      id: 'evoTrainingOverlay',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea, scales } = chart;
        ctx.save();
        ctx.font = '12px Exo, system-ui, sans-serif';
        ctx.textBaseline = 'bottom';
        if (hasRef) {
          const y = scales.y.getPixelForValue(randomReward);
          ctx.fillStyle = TEXT_SECONDARY;
          ctx.textAlign = 'right';
          ctx.fillText(`Boss đánh bừa ${fmt1(randomReward)}`, chartArea.right - 4, y - 4);
        }
        const last = points[points.length - 1];
        if (last) {
          const x = scales.x.getPixelForValue(last.x);
          const y = scales.y.getPixelForValue(last.y);
          ctx.fillStyle = TEXT_PRIMARY;
          ctx.textAlign = 'right';
          ctx.fillText(`Sau khi luyện ${fmt1(last.y)}`, x - 8, y - 8);
        }
        const active = chart.tooltip && chart.tooltip.getActiveElements ? chart.tooltip.getActiveElements() : [];
        if (active.length) {
          const x = active[0].element.x;
          ctx.strokeStyle = 'rgba(255,255,255,0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, chartArea.top);
          ctx.lineTo(x, chartArea.bottom);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const chart = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        datasets: [
          {
            label: 'Điểm bài thi',
            data: points,
            borderColor: SERIES_COLOR,
            backgroundColor: SERIES_COLOR,
            borderWidth: 2,
            borderJoinStyle: 'round',
            borderCapStyle: 'round',
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBorderWidth: 2,
            pointHoverBorderColor: SURFACE,
            tension: 0
          },
          ...(hasRef
            ? [
                {
                  label: 'Boss đánh bừa',
                  data: [
                    { x: 0, y: randomReward },
                    { x: maxRound, y: randomReward }
                  ],
                  borderColor: TEXT_SECONDARY,
                  borderWidth: 1.5,
                  borderDash: [6, 4],
                  pointRadius: 0,
                  pointHoverRadius: 0
                }
              ]
            : [])
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'nearest', axis: 'x', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            filter: (item) => item.datasetIndex === 0,
            backgroundColor: '#0b1020',
            borderColor: 'rgba(255,255,255,0.15)',
            borderWidth: 1,
            titleColor: TEXT_SECONDARY,
            bodyColor: TEXT_PRIMARY,
            displayColors: false,
            callbacks: {
              title: (items) => `Sau ${fmtInt(items[0].parsed.x)} hiệp luyện`,
              label: (item) => {
                const lines = [`Điểm bài thi: ${fmt1(item.parsed.y)}`];
                if (hasRef) lines.push(`Boss đánh bừa: ${fmt1(randomReward)}`);
                return lines;
              }
            }
          }
        },
        scales: {
          x: {
            type: 'linear',
            min: 0,
            max: maxRound,
            ticks: { color: TEXT_SECONDARY, stepSize: 5000, callback: (v) => fmtInt(v) },
            grid: { color: GRID_COLOR },
            border: { color: GRID_COLOR },
            title: { display: true, text: 'Số hiệp đã tự luyện', color: TEXT_SECONDARY }
          },
          y: {
            beginAtZero: true,
            ticks: { color: TEXT_SECONDARY },
            grid: { color: GRID_COLOR },
            border: { color: GRID_COLOR },
            title: { display: true, text: 'Điểm thưởng trung bình mỗi hiệp', color: TEXT_SECONDARY }
          }
        }
      },
      plugins: [overlayPlugin]
    });
    return () => chart.destroy();
  }, [log, randomReward]);

  return (
    <div className="h-64">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Điểm bài thi của boss sau mỗi 500 hiệp tự luyện, so với boss đánh bừa"
      />
    </div>
  );
}

// ----------------------------------------------------------------------------
// Thanh ngang: tỉ lệ đoán đúng nước đi của người chơi (1 màu, nhãn số ở cuối thanh)
// ----------------------------------------------------------------------------
function AccuracyBars({ items }) {
  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-3" title={`${item.label}: ${fmtPct(item.value)}`}>
          <span className="w-44 shrink-0 text-xs font-exo text-gray-300">{item.label}</span>
          <div className="flex-1 h-5 flex items-center">
            <div
              className="h-5 rounded-r"
              style={{
                width: `${Math.max(1, item.value * 100)}%`,
                background: SERIES_COLOR,
                opacity: item.highlight ? 1 : 0.55
              }}
            />
            <span className="ml-2 text-xs font-exo font-semibold text-gray-100 tabular-nums whitespace-nowrap">
              {fmtPct(item.value)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

const Card = ({ title, children, note }) => (
  <div className="rounded-xl border border-cyan-500/20 bg-[#0d1137]/80 p-5">
    <h3 className="text-cyan-300 font-orbitron text-sm font-bold mb-3">{title}</h3>
    {children}
    {note ? <p className="mt-3 text-[11px] font-exo text-gray-400 leading-relaxed">{note}</p> : null}
  </div>
);

const AdminAiPanel = ({ headers }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/admin/ai-stats`, { headers })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Lỗi tải số liệu');
      });
    return () => {
      cancelled = true;
    };
    // headers được tạo lại mỗi lần render của Admin nên chỉ tải 1 lần khi mở tab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return <p className="text-rose-300 font-exo text-sm">Không tải được số liệu AI boss ({error}).</p>;
  }
  if (!data) {
    return <p className="text-gray-400 font-exo text-sm">Đang tải số liệu AI boss…</p>;
  }

  const { summary = {}, selfPlay, qTable = [], habits = {}, trainingLog = [], evaluation, params = {} } = data;
  const ps = summary.predictionStats || { correct: 0, total: 0 };
  const evalR = evaluation?.random;
  const evalL = evaluation?.learned;

  const summaryCards = [
    { label: 'Trận thật đã học', value: fmtInt(summary.matchesLearned) },
    { label: 'Lượt quan sát người thật', value: fmtInt(summary.totalObservations) },
    { label: 'Hiệp tự luyện', value: fmtInt(selfPlay?.rounds || 0) },
    {
      label: 'Đoán đúng trong trận thật',
      value: ps.total > 0 ? `${fmtInt(ps.correct)}/${fmtInt(ps.total)}` : 'Chưa có'
    }
  ];

  const compareRows = evalR && evalL
    ? [
        ['Chặn trúng tuyệt kỹ của người chơi', fmtPct(evalR.blockRate), fmtPct(evalL.blockRate)],
        ['Phần thưởng trung bình mỗi hiệp', fmt1(evalR.avgReward), fmt1(evalL.avgReward)],
        ['Sát thương boss gây ra mỗi hiệp', fmt1(evalR.bossDamagePerRound), fmt1(evalL.bossDamagePerRound)],
        ['Số lần hạ gục 1 đội / 100 hiệp', fmt1(evalR.knockdownsPer100Rounds), fmt1(evalL.knockdownsPer100Rounds)],
        ['Sát thương boss phải nhận mỗi hiệp', fmt1(evalR.bossDamageTakenPerRound), fmt1(evalL.bossDamageTakenPerRound)]
      ]
    : [];

  // Lời giải thích dưới bảng so sánh: lấy số từ kết quả đánh giá, chỉ nói điều số liệu cho thấy
  const takenAlmostSame =
    evalR && evalL && Math.abs(evalL.bossDamageTakenPerRound - evalR.bossDamageTakenPerRound) <= 0.1 * evalR.bossDamageTakenPerRound;
  const compareNote =
    evalR && evalL
      ? `Boss đã học bật khiên trúng ${fmtPct(evalL.blockRate)} số hiệp người chơi tung tuyệt kỹ (đánh bừa: ${fmtPct(evalR.blockRate)})` +
        (evalL.avgReward > evalR.avgReward ? ' và được thưởng trung bình cao hơn.' : '.') +
        (takenAlmostSame
          ? ' Sát thương phải nhận gần như không đổi: boss thủ nhiều nên hai đội ít bị ép phải phòng thủ, chuyển sang tấn công và gieo xúc xắc nhiều hơn (xúc xắc có thể xuyên thủng khiên).'
          : '')
      : '';

  const habitTotal = HABIT_CONTEXTS.reduce(
    (sum, [key]) => sum + MOVE_ORDER.reduce((s, m) => s + (habits[key]?.[m] || 0), 0),
    0
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
        🤖 AI Boss
      </h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4">
            <p className="text-gray-400 text-xs font-exo uppercase tracking-wider">{card.label}</p>
            <p className="text-2xl font-orbitron font-bold mt-2 text-cyan-300 tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      <Card
        title="Boss tự luyện: điểm bài thi sau mỗi 500 hiệp"
        note={
          evaluation
            ? `Cứ luyện 500 hiệp, boss làm 1 bài thi cố định ${fmtInt(evaluation.exam?.rounds)} hiệp (không thử ngẫu nhiên, không học). ` +
              `Chưa luyện: ${fmt1(evaluation.exam?.beforeTrainingReward)} điểm (chỉ biết đánh thường). ` +
              `Tỉ lệ thử ngẫu nhiên giảm từ ${fmtPct0(evaluation.epsilon?.start)} xuống ${fmtPct0(evaluation.epsilon?.end)}, ` +
              `tốc độ học giảm từ ${String(evaluation.alpha?.start).replace('.', ',')} xuống ${String(evaluation.alpha?.end).replace('.', ',')}. ` +
              `Đối thủ: 5 kiểu người chơi giả (${(evaluation.playerTypes || []).join(', ')}).`
            : 'Chưa có số liệu tự luyện. Chạy: npm run train-ai (trong thư mục backend, tắt server trước).'
        }
      >
        {trainingLog.length > 0 ? (
          <>
            <TrainingChart log={trainingLog} randomReward={evaluation?.exam?.randomReward} />
            <details className="mt-3 text-xs font-exo text-gray-300">
              <summary className="cursor-pointer text-cyan-300">Xem bảng số liệu</summary>
              <div className="mt-2 max-h-56 overflow-y-auto">
                <table className="w-full text-left tabular-nums">
                  <thead className="text-gray-400">
                    <tr>
                      <th className="py-1 pr-3 font-semibold">Hiệp đã luyện</th>
                      <th className="py-1 pr-3 font-semibold">Thử ngẫu nhiên</th>
                      <th className="py-1 pr-3 font-semibold">Điểm bài thi</th>
                      <th className="py-1 pr-3 font-semibold">Đoán đúng khi luyện</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trainingLog.map((r) => (
                      <tr key={r.round} className="border-t border-white/5">
                        <td className="py-1 pr-3">{fmtInt(r.round)}</td>
                        <td className="py-1 pr-3">{fmtPct0(r.epsilon)}</td>
                        <td className="py-1 pr-3">{fmt1(r.test_reward)}</td>
                        <td className="py-1 pr-3">{fmtPct(r.pred_accuracy)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        ) : (
          <p className="text-gray-400 text-sm font-exo">Chưa có tiến trình tự luyện.</p>
        )}
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card
          title={`Boss đánh bừa và boss đã học (mỗi bên ${fmtInt(evaluation?.evalRounds || 0)} hiệp)`}
          note={compareNote}
        >
          {compareRows.length > 0 ? (
            <table className="w-full text-xs font-exo">
              <thead className="text-gray-400">
                <tr>
                  <th className="text-left py-1.5 font-semibold">Chỉ số</th>
                  <th className="text-right py-1.5 font-semibold">Boss đánh bừa</th>
                  <th className="text-right py-1.5 font-semibold">Boss đã học</th>
                </tr>
              </thead>
              <tbody className="text-gray-200 tabular-nums">
                {compareRows.map(([label, a, b]) => (
                  <tr key={label} className="border-t border-white/5">
                    <td className="py-1.5 pr-2">{label}</td>
                    <td className="py-1.5 text-right">{a}</td>
                    <td className="py-1.5 text-right font-semibold text-white">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-gray-400 text-sm font-exo">Chưa có kết quả so sánh.</p>
          )}
        </Card>

        <Card
          title="Boss đoán đúng nước đi của người chơi"
          note="Chuỗi Markov đoán theo nước đi vừa rồi của từng đội và hoàn cảnh (đủ AP, yếu máu, bình thường), có làm mượt Laplace. Đo trên cùng các hiệp đánh giá."
        >
          {evalL ? (
            <AccuracyBars
              items={[
                { label: 'Đoán bừa', value: evalL.randomGuessAccuracy },
                { label: 'Cách đoán cũ (chỉ xét hoàn cảnh)', value: evalL.oldPredictionAccuracy },
                { label: 'Chuỗi Markov mới', value: evalL.predictionAccuracy, highlight: true }
              ]}
            />
          ) : (
            <p className="text-gray-400 text-sm font-exo">Chưa có số liệu.</p>
          )}
        </Card>
      </div>

      <Card
        title="Bảng Q: nước đi tốt nhất boss tự tìm ra ở 8 tình huống"
        note={`Điểm càng cao thì nước đi đó càng có lợi về lâu dài. Ô "—": boss chưa đủ nộ nên không được tung tuyệt kỹ. Công thức: Q ← Q + α·(thưởng + γ·Q tốt nhất của hiệp sau − Q), α = ${String(params.alpha ?? 0.32).replace('.', ',')}, γ = ${String(params.gamma ?? 0.75).replace('.', ',')}.`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-exo">
            <thead className="text-gray-400">
              <tr>
                <th className="text-left py-1.5 font-semibold">Tình huống</th>
                {ACTION_ORDER.map((a) => (
                  <th key={a} className="text-right py-1.5 px-2 font-semibold whitespace-nowrap">
                    {ACTION_LABELS[a]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums text-gray-300">
              {qTable.map((row) => (
                <tr key={row.stateKey} className="border-t border-white/5">
                  <td className="py-1.5 pr-2 text-gray-200">{row.stateLabel}</td>
                  {ACTION_ORDER.map((a) => {
                    const v = row.values?.[a];
                    const best = row.best === a;
                    return (
                      <td key={a} className="py-1.5 px-2 text-right whitespace-nowrap">
                        {v === null || v === undefined ? (
                          <span className="text-gray-600">—</span>
                        ) : best ? (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-bold">
                            {fmt1(v)} · tốt nhất
                          </span>
                        ) : (
                          fmt1(v)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Thói quen của người chơi thật (dùng làm điểm xuất phát khi đoán)"
        note={`Đếm từ các trận thật (${fmtInt(habitTotal)} lần, gồm cả vài lần đếm sẵn ban đầu). Khi đoán, thói quen chung chỉ được tính như ${params.priorWeight ?? 4} lần quan sát, nên sau vài hiệp boss nghiêng theo lớp đang chơi.`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-exo">
            <thead className="text-gray-400">
              <tr>
                <th className="text-left py-1.5 font-semibold">Hoàn cảnh</th>
                {MOVE_ORDER.map((m) => (
                  <th key={m} className="text-right py-1.5 px-2 font-semibold">
                    {MOVE_LABELS[m]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums text-gray-300">
              {HABIT_CONTEXTS.map(([key, label]) => (
                <tr key={key} className="border-t border-white/5">
                  <td className="py-1.5 pr-2 text-gray-200">{label}</td>
                  {MOVE_ORDER.map((m) => (
                    <td key={m} className="py-1.5 px-2 text-right">
                      {fmtInt(habits[key]?.[m] || 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminAiPanel;
