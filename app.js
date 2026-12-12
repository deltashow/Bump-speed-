const historyData = [];

const batteryVoltageInput = document.getElementById("batteryVoltageInput");
const batteryChargeInput = document.getElementById("batteryChargeInput");
const battToBumpInput = document.getElementById("battToBumpInput");
const bumpVoltageInput = document.getElementById("bumpVoltageInput");
const polesCountSelect = document.getElementById("polesCountSelect");
const efficiencyInput = document.getElementById("efficiencyInput");
const motionTypeSelect = document.getElementById("motionTypeSelect");

const analyzeBtn = document.getElementById("analyzeBtn");
const resetBtn = document.getElementById("resetBtn");
const presetPresentationBtn = document.getElementById("presetPresentationBtn");
const presetManualBtn = document.getElementById("presetManualBtn");
const exportPdfBtn = document.getElementById("exportPdfBtn");

const kpiBattV = document.getElementById("kpiBattV");
const kpiBattPct = document.getElementById("kpiBattPct");
const kpiBattToBump = document.getElementById("kpiBattToBump");
const kpiBumpIn = document.getElementById("kpiBumpIn");
const kpiPowerMw = document.getElementById("kpiPowerMw");
const kpiTotalOut = document.getElementById("kpiTotalOut");
const kpiPerPoleAvg = document.getElementById("kpiPerPoleAvg");

const polesGrid = document.getElementById("polesGrid");
const logBody = document.getElementById("logBody");

const statCount = document.getElementById("statCount");
const statAvgBump = document.getElementById("statAvgBump");
const statMinMaxBump = document.getElementById("statMinMaxBump");
const statAvgOut = document.getElementById("statAvgOut");
const statAvgBatt = document.getElementById("statAvgBatt");
const statAvgBattBump = document.getElementById("statAvgBattBump");

function runAnalysis() {
  const battV = Math.max(0, parseFloat(batteryVoltageInput.value) || 0);
  const battPct = Math.min(100, Math.max(0, parseFloat(batteryChargeInput.value) || 0));
  const battToBumpV = Math.max(0, parseFloat(battToBumpInput.value) || 0);
  const bumpInV = Math.max(0, parseFloat(bumpVoltageInput.value) || 0);
  const polesCount = Math.max(1, parseInt(polesCountSelect.value, 10) || 4);
  const eff = Math.min(1, Math.max(0, parseFloat(efficiencyInput.value) || 0.85));
  const motion = motionTypeSelect.value;

  const totalOutV = +(bumpInV * eff).toFixed(2);
  const eachPoleV = +(totalOutV / polesCount).toFixed(2);
  const estimatedMw = +(bumpInV * 10).toFixed(1);
  const now = new Date().toTimeString().slice(0, 8);

  kpiBattV.textContent = `${battV.toFixed(2)} V`;
  kpiBattPct.textContent = `الشحن: ${battPct.toFixed(0)}%`;
  kpiBattToBump.textContent = `${battToBumpV.toFixed(2)} V`;
  kpiBumpIn.textContent = `${bumpInV.toFixed(2)} V`;
  kpiPowerMw.textContent = `مؤشر قدرة: ${estimatedMw} mW (مرجع العرض: 85 mW)`;
  kpiTotalOut.textContent = `${totalOutV.toFixed(2)} V`;
  kpiPerPoleAvg.textContent = `نصيب العمود: ${eachPoleV.toFixed(2)} V`;

  polesGrid.innerHTML = "";
  for (let i = 1; i <= polesCount; i++) {
    const statusText =
      eachPoleV >= 1.5
        ? "إضاءة نشطة (PWM مرتفع)"
        : eachPoleV > 0
        ? "إضاءة خافتة / توفير (PWM 15%)"
        : "0.00 V";

    const card = document.createElement("div");
    card.className = "pole-card";
    card.innerHTML = `
      <div class="pole-name">عمود نور #${i}</div>
      <div class="pole-volt">${eachPoleV.toFixed(2)} V</div>
      <div class="pole-status">${statusText}</div>
    `;
    polesGrid.appendChild(card);
  }

  const poleSummary = Array.from(
    { length: polesCount },
    (_, idx) => `ع${idx + 1}: ${eachPoleV.toFixed(2)}V`
  ).join(" | ");

  historyData.unshift({
    index: historyData.length + 1,
    time: now,
    motion,
    battV,
    battPct,
    battToBumpV,
    bumpInV,
    totalOutV,
    poleSummary
  });

  renderAnalyticsAndLog();
}

function renderAnalyticsAndLog() {
  const n = historyData.length;
  statCount.textContent = String(n);

  if (n === 0) {
    statAvgBump.textContent = "0.00 V";
    statMinMaxBump.textContent = "0.00 V / 0.00 V";
    statAvgOut.textContent = "0.00 V";
    statAvgBatt.textContent = "0.00 V";
    statAvgBattBump.textContent = "0.00 V";
    logBody.innerHTML = "";
    return;
  }

  const sumBump = historyData.reduce((acc, r) => acc + r.bumpInV, 0);
  const sumOut = historyData.reduce((acc, r) => acc + r.totalOutV, 0);
  const sumBatt = historyData.reduce((acc, r) => acc + r.battV, 0);
  const sumBattBump = historyData.reduce((acc, r) => acc + r.battToBumpV, 0);

  const maxBump = Math.max(...historyData.map((r) => r.bumpInV));
  const minBump = Math.min(...historyData.map((r) => r.bumpInV));

  statAvgBump.textContent = `${(sumBump / n).toFixed(2)} V`;
  statMinMaxBump.textContent = `${maxBump.toFixed(2)} V / ${minBump.toFixed(2)} V`;
  statAvgOut.textContent = `${(sumOut / n).toFixed(2)} V`;
  statAvgBatt.textContent = `${(sumBatt / n).toFixed(2)} V`;
  statAvgBattBump.textContent = `${(sumBattBump / n).toFixed(2)} V`;

  logBody.innerHTML = historyData
    .map(
      (row) => `
      <tr>
        <td>${row.index}</td>
        <td>${row.time}</td>
        <td>${row.motion}</td>
        <td>${row.battV.toFixed(2)} V (${row.battPct.toFixed(0)}%)</td>
        <td>${row.battToBumpV.toFixed(2)} V</td>
        <td>${row.bumpInV.toFixed(2)} V</td>
        <td>${row.totalOutV.toFixed(2)} V</td>
        <td>${row.poleSummary}</td>
      </tr>
    `
    )
    .join("");
}

function exportReportAsPdf() {
  const originalTitle = document.title;
  const dateStamp = new Date().toISOString().slice(0, 10);
  document.title = `Smart_Sustainable_Road_Report_${dateStamp}`;
  window.print();
  setTimeout(() => {
    document.title = originalTitle;
  }, 500);
}

presetPresentationBtn.addEventListener("click", () => {
  batteryVoltageInput.value = "7.4";
  batteryChargeInput.value = "82";
  battToBumpInput.value = "3.7";
  bumpVoltageInput.value = "8.5";
  polesCountSelect.value = "3";
  efficiencyInput.value = "0.85";
  motionTypeSelect.value = "حركة مرورية (PWM 100%)";
  runAnalysis();
});

presetManualBtn.addEventListener("click", () => {
  batteryVoltageInput.value = "9.0";
  batteryChargeInput.value = "75";
  battToBumpInput.value = "5.0";
  bumpVoltageInput.value = "9.0";
  polesCountSelect.value = "4";
  efficiencyInput.value = "0.85";
  motionTypeSelect.value = "ضغط يدوي";
  runAnalysis();
});

exportPdfBtn.addEventListener("click", exportReportAsPdf);
analyzeBtn.addEventListener("click", runAnalysis);
resetBtn.addEventListener("click", () => {
  historyData.length = 0;
  renderAnalyticsAndLog();
});

runAnalysis();
