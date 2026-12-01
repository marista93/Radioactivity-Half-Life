const atomsGrid = document.getElementById("atomsGrid");
const initialAtomsInput = document.getElementById("initialAtoms");
const initialAtomsValue = document.getElementById("initialAtomsValue");
const isotopeSelect = document.getElementById("isotopeSelect");
const halfLifeButton = document.getElementById("halfLifeButton");
const halfLifeLabel = document.getElementById("halfLifeLabel");
const liveCount = document.getElementById("liveCount");
const decayedCount = document.getElementById("decayedCount");
const liveLabel = document.getElementById("liveLabel");
const decayedLabel = document.getElementById("decayedLabel");
const decayPath = document.getElementById("decayPath");
const decayArea = document.getElementById("decayArea");
const discreteBars = document.getElementById("discreteBars");
const chartGrid = document.getElementById("chartGrid");
const chartTicks = document.getElementById("chartTicks");
const timeDisplay = document.getElementById("timeDisplay");
const atomsDisplay = document.getElementById("atomsDisplay");
const timeAxisLabel = document.getElementById("timeAxisLabel");
const chartTooltip = document.getElementById("chartTooltip");
const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const stopBtn = document.getElementById("stopBtn");
const backBtn = document.getElementById("backBtn");
const nextBtn = document.getElementById("nextBtn");

const isotopes = {
  "F-18": {
    halfLife: 110,
    unit: "λεπτά",
    axisUnit: "λεπτά",
    radioactiveLabel: "Ραδιενεργοί πυρήνες (Φθόριο-18)",
    decayedLabel: "Σταθερότεροι πυρήνες που απομένουν (Οξυγόνο-18)",
  },
  "Tc-99m": {
    halfLife: 6,
    unit: "ώρες",
    axisUnit: "ώρες",
    radioactiveLabel: "Ραδιενεργοί πυρήνες (Τεχνήτιο-99m)",
    decayedLabel: "Σταθεροί πυρήνες που απομένουν (Τεχνήτιο-99)",
  },
  "I-131": {
    halfLife: 8,
    unit: "ημέρες",
    axisUnit: "ημέρες",
    radioactiveLabel: "Ραδιενεργοί πυρήνες (Ιώδιο-131)",
    decayedLabel: "Σταθερότεροι πυρήνες που απομένουν (Ξένο-131)",
  },
  "C-14": {
    halfLife: 5730,
    unit: "χρόνια",
    axisUnit: "χρόνια",
    radioactiveLabel: "Ραδιενεργοί πυρήνες (Άνθρακας-14)",
    decayedLabel: "Σταθερότεροι πυρήνες που απομένουν (Άζωτο-14)",
  },
  "N-16": {
    halfLife: 7.13,
    unit: "δευτερόλεπτα",
    axisUnit: "δευτερόλεπτα",
    radioactiveLabel: "Ραδιενεργοί πυρήνες (Άζωτο-16)",
    decayedLabel: "Σταθερότεροι πυρήνες που απομένουν (Οξυγόνο-16)",
  },
  "U-235": {
    halfLife: 704,
    unit: "εκατ. χρόνια",
    axisUnit: "εκατ. χρόνια",
    radioactiveLabel: "Ραδιενεργοί πυρήνες (Ουράνιο-235)",
    decayedLabel: "Σταθερότεροι πυρήνες που απομένουν (Θόριο-231)",
  },
  "U-238": {
    halfLife: 4.47,
    unit: "δισ. χρόνια",
    axisUnit: "δισ. χρόνια",
    radioactiveLabel: "Ραδιενεργοί πυρήνες (Ουράνιο-238)",
    decayedLabel: "Σταθερότεροι πυρήνες που απομένουν (Θόριο-234)",
  },
};

const chartBounds = {
  left: 88,
  right: 748,
  top: 36,
  bottom: 448,
};

let simulationFrame = null;
let simulationStartedAt = null;
let elapsedTime = 0;
let isPlaying = false;
let decayOrder = [];
let currentXAxisDuration = 0;

function getSelectedIsotope() {
  const isotopeKey = isotopeSelect ? isotopeSelect.value : "F-18";
  return isotopes[isotopeKey] || isotopes["F-18"];
}

function updateAtomLabels() {
  const isotope = getSelectedIsotope();

  if (liveLabel) {
    liveLabel.textContent = isotope.radioactiveLabel;
  }

  if (decayedLabel) {
    decayedLabel.textContent = isotope.decayedLabel;
  }
}

function getInitialAtomCount() {
  return Number(initialAtomsInput ? initialAtomsInput.value : 500);
}

function getSimulationEndTime() {
  const initialAtoms = getInitialAtomCount();
  const { halfLife } = getSelectedIsotope();
  return halfLife * Math.log2(initialAtoms * 2);
}

function getStepSize() {
  return getSelectedIsotope().halfLife / 10;
}

function getYAxisMax() {
  return getInitialAtomCount();
}

function getBaseXAxisDuration() {
  return getSelectedIsotope().halfLife * 5;
}

function getVisibleXAxisDuration(time = elapsedTime) {
  const { halfLife } = getSelectedIsotope();
  const baseDuration = getBaseXAxisDuration();
  const requiredDuration = Math.ceil(Math.max(time, 0) / halfLife) * halfLife;
  return Math.max(baseDuration, requiredDuration || baseDuration);
}

function formatTimeValue(value, unit) {
  if (value === 0) {
    return `0 ${unit}`;
  }

  if (value >= 1000) {
    return `${value.toLocaleString("el-GR", { maximumFractionDigits: 1 })} ${unit}`;
  }

  return `${value.toLocaleString("el-GR", { maximumFractionDigits: 2 })} ${unit}`;
}

function formatTimeTickValue(value) {
  return value.toLocaleString("el-GR", { maximumFractionDigits: value >= 100 ? 0 : 2 });
}

function showChartTooltip(event, time, atoms) {
  if (!chartTooltip) {
    return;
  }

  const { axisUnit } = getSelectedIsotope();
  chartTooltip.hidden = false;
  chartTooltip.innerHTML = `Χρόνος: ${formatTimeValue(time, axisUnit)}<br>Πυρήνες: ${atoms}`;
  chartTooltip.style.left = `${event.offsetX + 16}px`;
  chartTooltip.style.top = `${event.offsetY - 16}px`;
}

function hideChartTooltip() {
  if (!chartTooltip) {
    return;
  }

  chartTooltip.hidden = true;
}

function getRemainingAtomsAtTime(time) {
  const initialAtoms = getInitialAtomCount();
  const { halfLife } = getSelectedIsotope();

  if (time >= getSimulationEndTime()) {
    return 0;
  }

  return initialAtoms * Math.pow(0.5, time / halfLife);
}

function buildDecayOrder(totalAtoms) {
  const order = Array.from({ length: totalAtoms }, (_, index) => index);

  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
  }

  return order;
}

function drawChartFrame(progressTime) {
  if (!decayPath || !decayArea || !discreteBars || !timeDisplay || !atomsDisplay || !timeAxisLabel) {
    return;
  }

  const initialAtoms = getInitialAtomCount();
  const { axisUnit } = getSelectedIsotope();
  const totalEndTime = getSimulationEndTime();
  const visibleDuration = getVisibleXAxisDuration(progressTime);
  const yAxisMax = getYAxisMax();
  const clampedTime = Math.max(0, Math.min(progressTime, totalEndTime));
  const currentAtoms = getRemainingAtomsAtTime(clampedTime);

  timeDisplay.textContent = `t = ${formatTimeValue(clampedTime, axisUnit)}`;
  atomsDisplay.textContent = `N(t) = ${Math.round(currentAtoms)}`;
  timeAxisLabel.textContent = `Χρόνος (${axisUnit})`;

  if (clampedTime === 0) {
    discreteBars.innerHTML = "";
    hideChartTooltip();
    decayPath.setAttribute("d", "");
    decayArea.setAttribute("d", "");
    return;
  }

  const sampleCount = Math.max(2, Math.ceil((clampedTime / visibleDuration) * 120));
  const points = [];

  for (let index = 0; index < sampleCount; index += 1) {
    const time = (clampedTime * index) / (sampleCount - 1);
    const atoms = getRemainingAtomsAtTime(time);
    const x = chartBounds.left + (time / visibleDuration) * (chartBounds.right - chartBounds.left);
    const y = chartBounds.bottom - (atoms / yAxisMax) * (chartBounds.bottom - chartBounds.top);
    points.push({ x, y });
  }

  const pathData = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(" ");

  const areaData = [
    pathData,
    `L ${points[points.length - 1].x.toFixed(2)} ${chartBounds.bottom}`,
    `L ${chartBounds.left} ${chartBounds.bottom}`,
    "Z",
  ].join(" ");

  decayPath.setAttribute("d", pathData);
  decayArea.setAttribute("d", areaData);
  drawDiscreteBars(clampedTime, visibleDuration, yAxisMax);
}

function drawDiscreteBars(clampedTime, visibleDuration, yAxisMax) {
  if (!discreteBars) {
    return;
  }

  discreteBars.innerHTML = "";

  const stepSize = getStepSize();
  const unitWidth = (chartBounds.right - chartBounds.left) / visibleDuration;
  const barWidth = Math.max(2, Math.min(14, stepSize * unitWidth * 0.68));
  const barTimes = [];

  for (let time = 0; time < clampedTime; time += stepSize) {
    barTimes.push(time);
  }

  if (barTimes.length === 0 || barTimes[barTimes.length - 1] !== clampedTime) {
    barTimes.push(clampedTime);
  }

  for (const time of barTimes) {
    const roundedAtoms = Math.round(getRemainingAtomsAtTime(time));
    const xCenter = chartBounds.left + (time / visibleDuration) * (chartBounds.right - chartBounds.left);
    const barHeight = (roundedAtoms / yAxisMax) * (chartBounds.bottom - chartBounds.top);
    const y = chartBounds.bottom - barHeight;

    const bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bar.setAttribute("class", "chart-bar");
    bar.setAttribute("x", (xCenter - barWidth / 2).toFixed(2));
    bar.setAttribute("y", y.toFixed(2));
    bar.setAttribute("width", barWidth.toFixed(2));
    bar.setAttribute("height", Math.max(0, barHeight).toFixed(2));
    bar.addEventListener("mousemove", (event) => {
      showChartTooltip(event, time, roundedAtoms);
    });
    bar.addEventListener("mouseleave", hideChartTooltip);
    discreteBars.appendChild(bar);
  }
}

function drawChartScaffold(progressTime = elapsedTime) {
  if (!chartGrid || !chartTicks) {
    return;
  }

  chartGrid.innerHTML = "";
  chartTicks.innerHTML = "";

  const { axisUnit } = getSelectedIsotope();
  const duration = getVisibleXAxisDuration(progressTime);
  const yAxisMax = getYAxisMax();

  for (let row = 0; row <= 5; row += 1) {
    const y = chartBounds.top + ((chartBounds.bottom - chartBounds.top) / 5) * row;
    const gridLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    gridLine.setAttribute("class", "chart-grid-line");
    gridLine.setAttribute("x1", chartBounds.left);
    gridLine.setAttribute("y1", y);
    gridLine.setAttribute("x2", chartBounds.right);
    gridLine.setAttribute("y2", y);
    chartGrid.appendChild(gridLine);

    const atomsValue = Math.round(yAxisMax - (yAxisMax / 5) * row);
    const tickText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    tickText.setAttribute("class", "chart-tick-text");
    tickText.setAttribute("x", "48");
    tickText.setAttribute("y", String(y + 5));
    tickText.textContent = String(atomsValue);
    chartTicks.appendChild(tickText);
  }

  for (let column = 0; column <= 5; column += 1) {
    const x = chartBounds.left + ((chartBounds.right - chartBounds.left) / 5) * column;
    const tickLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    tickLine.setAttribute("class", "chart-tick-line");
    tickLine.setAttribute("x1", x);
    tickLine.setAttribute("y1", chartBounds.bottom);
    tickLine.setAttribute("x2", x);
    tickLine.setAttribute("y2", chartBounds.bottom + 8);
    chartTicks.appendChild(tickLine);

    const tickText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    tickText.setAttribute("class", "chart-tick-text");
    tickText.setAttribute("x", String(x));
    tickText.setAttribute("y", "478");
    tickText.setAttribute("text-anchor", "middle");
    tickText.textContent = formatTimeTickValue((duration / 5) * column);
    chartTicks.appendChild(tickText);
  }
}

function renderAtoms(totalAtoms, decayedAtoms) {
  if (!atomsGrid) {
    return;
  }

  if (decayOrder.length !== totalAtoms) {
    decayOrder = buildDecayOrder(totalAtoms);
  }

  atomsGrid.innerHTML = "";
  updateAtomLayout(totalAtoms);
  const decayedSet = new Set(decayOrder.slice(0, decayedAtoms));

  for (let i = 0; i < totalAtoms; i += 1) {
    const atom = document.createElement("div");
    atom.className = decayedSet.has(i) ? "atom decayed" : "atom";
    atomsGrid.appendChild(atom);
  }
}

function updateAtomLayout(totalAtoms) {
  if (!atomsGrid) {
    return;
  }

  const computedStyle = window.getComputedStyle(atomsGrid);
  const paddingX = parseFloat(computedStyle.paddingLeft) + parseFloat(computedStyle.paddingRight);
  const paddingY = parseFloat(computedStyle.paddingTop) + parseFloat(computedStyle.paddingBottom);
  const gap = totalAtoms > 400 ? 3 : totalAtoms > 200 ? 4 : 6;
  const availableWidth = atomsGrid.clientWidth - paddingX;
  const availableHeight = atomsGrid.clientHeight - paddingY;

  if (availableWidth <= 0 || availableHeight <= 0) {
    return;
  }

  let bestColumns = 1;
  let bestSize = 4;

  for (let columns = 1; columns <= totalAtoms; columns += 1) {
    const rows = Math.ceil(totalAtoms / columns);
    const widthLimited = (availableWidth - gap * (columns - 1)) / columns;
    const heightLimited = (availableHeight - gap * (rows - 1)) / rows;
    const atomSize = Math.floor(Math.min(widthLimited, heightLimited));

    if (atomSize >= bestSize) {
      bestSize = atomSize;
      bestColumns = columns;
    }
  }

  const finalSize = Math.max(3, bestSize);
  atomsGrid.style.setProperty("--atom-columns", String(bestColumns));
  atomsGrid.style.setProperty("--atom-size", `${finalSize}px`);
  atomsGrid.style.setProperty("--atom-gap", `${gap}px`);
}

function updateCounts(totalAtoms) {
  const decayedAtoms = Math.round(totalAtoms * 0.2);
  const activeAtoms = totalAtoms - decayedAtoms;

  if (liveCount) {
    liveCount.textContent = String(activeAtoms);
  }

  if (decayedCount) {
    decayedCount.textContent = String(decayedAtoms);
  }

  renderAtoms(totalAtoms, decayedAtoms);
}

function syncAtomsWithTime(time) {
  const initialAtoms = getInitialAtomCount();
  const remainingAtoms = Math.round(getRemainingAtomsAtTime(time));
  const decayedAtoms = initialAtoms - remainingAtoms;

  if (liveCount) {
    liveCount.textContent = String(remainingAtoms);
  }

  if (decayedCount) {
    decayedCount.textContent = String(decayedAtoms);
  }

  renderAtoms(initialAtoms, decayedAtoms);
}

function cancelSimulationFrame() {
  if (simulationFrame) {
    cancelAnimationFrame(simulationFrame);
    simulationFrame = null;
  }
}

function animateSimulation(timestamp) {
  if (!isPlaying) {
    return;
  }

  const totalEndTime = getSimulationEndTime();
  const animationDurationMs = 32000;

  if (simulationStartedAt === null) {
    simulationStartedAt = timestamp - (elapsedTime / totalEndTime) * animationDurationMs;
  }

  const progress = Math.min((timestamp - simulationStartedAt) / animationDurationMs, 1);

  elapsedTime = progress * totalEndTime;
  const nextXAxisDuration = getVisibleXAxisDuration(elapsedTime);

  if (nextXAxisDuration !== currentXAxisDuration) {
    currentXAxisDuration = nextXAxisDuration;
    drawChartScaffold(elapsedTime);
  }

  drawChartFrame(elapsedTime);
  syncAtomsWithTime(elapsedTime);

  if (progress < 1) {
    simulationFrame = requestAnimationFrame(animateSimulation);
    return;
  }

  isPlaying = false;
  simulationFrame = null;
}

function resetSimulation() {
  cancelSimulationFrame();
  isPlaying = false;
  simulationStartedAt = null;
  elapsedTime = 0;
  decayOrder = buildDecayOrder(getInitialAtomCount());
  currentXAxisDuration = getVisibleXAxisDuration(0);
  updateAtomLabels();
  drawChartScaffold(0);
  drawChartFrame(0);
  syncAtomsWithTime(0);
}

function startSimulation() {
  cancelSimulationFrame();
  isPlaying = true;
  simulationStartedAt = null;
  simulationFrame = requestAnimationFrame(animateSimulation);
}

function pauseSimulation() {
  isPlaying = false;
  cancelSimulationFrame();
  simulationStartedAt = null;
}

function stepSimulation() {
  pauseSimulation();
  const totalEndTime = getSimulationEndTime();
  elapsedTime = Math.min(totalEndTime, elapsedTime + getStepSize());
  currentXAxisDuration = getVisibleXAxisDuration(elapsedTime);
  drawChartScaffold(elapsedTime);
  drawChartFrame(elapsedTime);
  syncAtomsWithTime(elapsedTime);
}

function stepBackSimulation() {
  pauseSimulation();
  elapsedTime = Math.max(0, elapsedTime - getStepSize());
  currentXAxisDuration = getVisibleXAxisDuration(elapsedTime);
  drawChartScaffold(elapsedTime);
  drawChartFrame(elapsedTime);
  syncAtomsWithTime(elapsedTime);
}

if (initialAtomsInput && initialAtomsValue) {
  initialAtomsInput.addEventListener("input", () => {
    initialAtomsValue.textContent = `N = ${initialAtomsInput.value}`;
    resetSimulation();
  });
}

function updateHalfLifeLabel() {
  const isExpanded = halfLifeButton.getAttribute("aria-expanded") === "true";
  const { halfLife, unit } = getSelectedIsotope();
  halfLifeLabel.textContent = isExpanded
    ? `Χρόνος ημιζωής: ${formatTimeValue(halfLife, unit)}`
    : "";
}

if (halfLifeButton && halfLifeLabel) {
  halfLifeButton.addEventListener("click", () => {
    const isExpanded = halfLifeButton.getAttribute("aria-expanded") === "true";
    halfLifeButton.setAttribute("aria-expanded", String(!isExpanded));
    updateHalfLifeLabel();
  });
}

if (isotopeSelect) {
  isotopeSelect.addEventListener("change", () => {
    if (halfLifeButton && halfLifeLabel) {
      updateHalfLifeLabel();
    }
    resetSimulation();
  });
}

if (playBtn) {
  playBtn.addEventListener("click", startSimulation);
}

if (pauseBtn) {
  pauseBtn.addEventListener("click", pauseSimulation);
}

if (stopBtn) {
  stopBtn.addEventListener("click", resetSimulation);
}

if (backBtn) {
  backBtn.addEventListener("click", stepBackSimulation);
}

if (nextBtn) {
  nextBtn.addEventListener("click", stepSimulation);
}

window.addEventListener("resize", () => {
  drawChartScaffold(elapsedTime);
  drawChartFrame(elapsedTime);
  syncAtomsWithTime(elapsedTime);
});

resetSimulation();
