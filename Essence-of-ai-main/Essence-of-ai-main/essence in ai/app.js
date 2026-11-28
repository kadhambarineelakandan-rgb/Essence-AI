// Portfolio profile presets
const PROFILES = {
  Conservative: {
    cagr: 9.5,
    summary: "Conservative AI-IAP Core: 30% Large-Cap Core, 10% Mid-Cap Growth, 20% Index ETFs, 40% Debt & Gold.",
    weights: [30, 10, 20, 40]
  },
  Balanced: {
    cagr: 13.0,
    summary: "Balanced AI-IAP Core: 45% Large-Cap Core, 25% Mid-Cap Growth, 15% Index ETFs, 15% Debt & Gold.",
    weights: [45, 25, 15, 15]
  },
  Growth: {
    cagr: 15.5,
    summary: "Growth AI-IAP Core: 40% Large-Cap Core, 35% Mid-Cap Growth, 15% Index ETFs, 10% Debt & Gold.",
    weights: [40, 35, 15, 10]
  },
  Aggressive: {
    cagr: 17.5,
    summary: "Aggressive AI-IAP Core: 35% Large-Cap Core, 45% Mid-Cap Growth, 15% Index ETFs, 5% Debt & Gold.",
    weights: [35, 45, 15, 5]
  }
};

const ASSET_LABELS = [
  { name: "Large-Cap Core", color: "#0b1b36" },
  { name: "Mid-Cap Growth", color: "#f59e0b" },
  { name: "Index ETFs", color: "#3b82f6" },
  { name: "Debt & Gold", color: "#10b981" }
];

// Application state
const state = {
  sip: 25000,
  years: 15,
  cagr: 13,
  stepUp: 10,
  profile: "Balanced",
  tickerRunning: true
};

// Format rupee figures in Lakhs or Crores
function formatIndianCurrency(amount) {
  const lakhs = amount / 100000;
  if (lakhs >= 100) {
    return "₹" + (lakhs / 100).toFixed(2) + " Cr";
  }
  return "₹" + lakhs.toFixed(2) + " L";
}

function formatNumber(num) {
  return num.toLocaleString("en-IN");
}

// Compute year-by-year compounding arrays
function calculateSIPSeries() {
  const monthlyRate = state.cagr / 12 / 100;
  const flatSeries = [];
  const stepSeries = [];

  let flatCorpus = 0;
  let stepCorpus = 0;
  let currentStepSip = state.sip;
  let totalStepInvested = 0;

  for (let yr = 1; yr <= state.years; yr++) {
    for (let m = 1; m <= 12; m++) {
      flatCorpus = (flatCorpus + state.sip) * (1 + monthlyRate);
      stepCorpus = (stepCorpus + currentStepSip) * (1 + monthlyRate);
      totalStepInvested += currentStepSip;
    }
    flatSeries.push(flatCorpus);
    stepSeries.push(stepCorpus);

    // Apply annual step-up at the end of each year
    currentStepSip = currentStepSip * (1 + state.stepUp / 100);
  }

  return {
    flatSeries,
    stepSeries,
    totalInvested: totalStepInvested,
    finalStepCorpus: stepSeries[stepSeries.length - 1],
    finalFlatCorpus: flatSeries[flatSeries.length - 1]
  };
}

// Render line chart on HTML5 canvas
function drawCompoundingChart(flatSeries, stepSeries) {
  const canvas = document.getElementById("compoundingChart");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  const padLeft = 58;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 32;
  const plotW = w - padLeft - padRight;
  const plotH = h - padTop - padBottom;

  const maxVal = Math.max(...stepSeries, ...flatSeries) * 1.08;
  const steps = 5;

  // Horizontal grid lines and Y-axis labels
  ctx.font = "11px sans-serif";
  ctx.fillStyle = "#64748b";
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;

  for (let i = 0; i <= steps; i++) {
    const val = (maxVal / steps) * i;
    const y = padTop + plotH - (i / steps) * plotH;

    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(w - padRight, y);
    ctx.stroke();

    const labelLakhs = Math.round(val / 100000);
    ctx.fillText("₹" + labelLakhs + "L", 8, y + 4);
  }

  // X-axis year labels
  const count = stepSeries.length;
  for (let i = 0; i < count; i++) {
    const x = padLeft + (i / Math.max(count - 1, 1)) * plotW;
    if (count <= 15 || i % 2 === 0 || i === count - 1) {
      ctx.fillText("Yr " + (i + 1), x - 12, h - 10);
    }
  }

  // Helper to plot a data line
  function plotCurve(data, strokeColor, dashed) {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    if (dashed) ctx.setLineDash([5, 5]);

    ctx.beginPath();
    data.forEach((val, idx) => {
      const x = padLeft + (idx / Math.max(count - 1, 1)) * plotW;
      const y = padTop + plotH - (val / maxVal) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Draw data points
    data.forEach((val, idx) => {
      const x = padLeft + (idx / Math.max(count - 1, 1)) * plotW;
      const y = padTop + plotH - (val / maxVal) * plotH;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();
    });
  }

  plotCurve(flatSeries, "#f59e0b", true);
  plotCurve(stepSeries, "#0b1b36", false);
}

// Render donut chart for asset allocation
function drawAllocationChart(weights) {
  const canvas = document.getElementById("allocationChart");
  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = 68;
  const innerRadius = 40;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  let startAngle = -Math.PI / 2;
  weights.forEach((pct, i) => {
    const sliceAngle = (pct / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
    ctx.arc(cx, cy, innerRadius, startAngle + sliceAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = ASSET_LABELS[i].color;
    ctx.fill();
    startAngle += sliceAngle;
  });

  // Update legend list
  const list = document.getElementById("allocLegendList");
  list.innerHTML = "";
  weights.forEach((pct, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span><i class="swatch" style="background:${ASSET_LABELS[i].color}"></i>${ASSET_LABELS[i].name}</span><strong>${pct}%</strong>`;
    list.appendChild(li);
  });
}

// Master UI refresh
function updateDashboard() {
  document.getElementById("labSipVal").textContent = "₹" + formatNumber(state.sip);
  document.getElementById("labSipSlider").value = state.sip;
  document.getElementById("labYearsVal").textContent = state.years + " Years";
  document.getElementById("labCagrVal").textContent = state.cagr + "% p.a.";
  document.getElementById("labCagrSlider").value = state.cagr;
  document.getElementById("legendStepText").textContent = state.stepUp;

  const results = calculateSIPSeries();
  const estGain = results.finalStepCorpus - results.totalInvested;
  const advantage = results.finalStepCorpus - results.finalFlatCorpus;

  document.getElementById("totalInvestedOut").textContent = formatIndianCurrency(results.totalInvested);
  document.getElementById("estGainOut").textContent = formatIndianCurrency(estGain);
  document.getElementById("aiProjectedOut").textContent = formatIndianCurrency(results.finalStepCorpus);
  document.getElementById("advantageBadge").textContent = "AI Step-Up Advantage: +" + formatIndianCurrency(advantage);

  drawCompoundingChart(results.flatSeries, results.stepSeries);

  const profileData = PROFILES[state.profile];
  document.getElementById("allocationSubtitle").textContent = state.profile + " QGLP Portfolio Mix";
  drawAllocationChart(profileData.weights);

  // Sync active buttons in Lab
  document.querySelectorAll("#labProfileGroup .toggle-opt").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.profile === state.profile);
  });
  document.querySelectorAll("#stepUpGroup .toggle-opt").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.step) === state.stepUp);
  });
}

// Hero Blueprint Interactions
let heroSelectedProfile = "Balanced";

document.getElementById("heroSipSlider").addEventListener("input", (e) => {
  const val = Number(e.target.value);
  document.getElementById("heroSipDisplay").textContent = "₹" + formatNumber(val) + " / mo";
});

document.querySelectorAll("#heroRiskGroup .toggle-opt").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#heroRiskGroup .toggle-opt").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    heroSelectedProfile = btn.dataset.profile;

    const pData = PROFILES[heroSelectedProfile];
    document.getElementById("heroRateBadge").textContent = "Est. " + pData.cagr + "% p.a.";
    document.getElementById("heroMixSummary").textContent = pData.summary;
  });
});

document.getElementById("syncBlueprintBtn").addEventListener("click", () => {
  state.sip = Number(document.getElementById("heroSipSlider").value);
  state.profile = heroSelectedProfile;
  state.cagr = PROFILES[heroSelectedProfile].cagr;
  updateDashboard();
  document.getElementById("sipLabSection").scrollIntoView({ behavior: "smooth" });
});

// Lab Controls Event Listeners
document.getElementById("labSipSlider").addEventListener("input", (e) => {
  state.sip = Number(e.target.value);
  updateDashboard();
});

document.getElementById("labYearsSlider").addEventListener("input", (e) => {
  state.years = Number(e.target.value);
  updateDashboard();
});

document.getElementById("labCagrSlider").addEventListener("input", (e) => {
  state.cagr = Number(e.target.value);
  updateDashboard();
});

document.querySelectorAll("#stepUpGroup .toggle-opt").forEach(btn => {
  btn.addEventListener("click", () => {
    state.stepUp = Number(btn.dataset.step);
    updateDashboard();
  });
});

document.querySelectorAll("#labProfileGroup .toggle-opt").forEach(btn => {
  btn.addEventListener("click", () => {
    state.profile = btn.dataset.profile;
    state.cagr = PROFILES[state.profile].cagr;
    updateDashboard();
  });
});

// Navigation & Smooth Scrolling
document.querySelectorAll("[data-target], [data-jump]").forEach(el => {
  el.addEventListener("click", () => {
    const id = el.dataset.target || el.dataset.jump;
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  });
});

// Simulated Market Ticker Updates
const indices = [
  { name: "NIFTY 50", val: 25754.55, chg: 1.60 },
  { name: "SENSEX", val: 83780.43, chg: 1.63 },
  { name: "BANK NIFTY", val: 63040.90, chg: -0.78 },
  { name: "INDIA VIX", val: 16.55, chg: -1.72 },
  { name: "NASDAQ 100", val: 26613.90, chg: 2.18 }
];

setInterval(() => {
  if (!state.tickerRunning) return;
  const container = document.getElementById("tickerContainer");
  container.innerHTML = indices.map(idx => {
    const delta = (Math.random() - 0.48) * 12;
    idx.val = Math.max(1, idx.val + delta);
    const cls = idx.chg >= 0 ? "pos" : "neg";
    const sign = idx.chg >= 0 ? "+" : "";
    return `<span>${idx.name} <strong>${idx.val.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> <em class="${cls}">(${sign}${idx.chg.toFixed(2)}%)</em></span>`;
  }).join("");
}, 3000);

document.getElementById("tickerToggleBtn").addEventListener("click", (e) => {
  state.tickerRunning = !state.tickerRunning;
  e.target.textContent = state.tickerRunning ? "Pause" : "Resume";
});

// Copilot Modal Logic
const modal = document.getElementById("copilotModal");
const chatBody = document.getElementById("chatBody");

function openModal() { modal.classList.remove("hidden"); }
function closeModal() { modal.classList.add("hidden"); }

document.getElementById("openCopilotBtn").addEventListener("click", openModal);
document.getElementById("copilotCard").addEventListener("click", openModal);
document.getElementById("closeCopilotBtn").addEventListener("click", closeModal);

function appendMessage(text, sender) {
  const div = document.createElement("div");
  div.className = "msg " + sender;
  div.textContent = text;
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}

function handleUserQuestion(q) {
  appendMessage(q, "user");
  const lower = q.toLowerCase();
  const res = calculateSIPSeries();
  const adv = formatIndianCurrency(res.finalStepCorpus - res.finalFlatCorpus);

  let reply = `With a ₹${formatNumber(state.sip)}/mo SIP at ${state.cagr}% CAGR over ${state.years} years, your projected corpus is ${formatIndianCurrency(res.finalStepCorpus)}.`;
  if (lower.includes("step")) {
    reply = `Increasing your SIP by ${state.stepUp}% every year boosts your final corpus by ${adv} compared to a flat SIP.`;
  } else if (lower.includes("qglp")) {
    reply = "QGLP stands for Quality, Growth, Longevity, and Price—a framework used to filter fundamentally strong companies at reasonable valuations.";
  }
  setTimeout(() => appendMessage(reply, "bot"), 250);
}

document.getElementById("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("chatInput");
  if (!input.value.trim()) return;
  handleUserQuestion(input.value.trim());
  input.value = "";
});

document.querySelectorAll(".quick-q").forEach(btn => {
  btn.addEventListener("click", () => handleUserQuestion(btn.dataset.q));
});

// Initialize on load
updateDashboard();