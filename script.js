const STORAGE_KEY = "rin_chili_garden_v1";

const DEFAULT_CROPS = [
  { id: "durian", name: "ทุเรียน", emoji: "🌳", lastWatered: null, lastFertilized: null, note: "" },
  { id: "banana", name: "กล้วย", emoji: "🍌", lastWatered: null, lastFertilized: null, note: "" },
  { id: "loofah", name: "บวบ", emoji: "🥒", lastWatered: null, lastFertilized: null, note: "" },
  { id: "okra", name: "กระเจี๊ยบ", emoji: "🌿", lastWatered: null, lastFertilized: null, note: "" }
];

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatThaiDate(dateStr) {
  if (!dateStr) return "ยังไม่เคยบันทึก";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });
}

function calcDaysElapsed(startDateStr) {
  if (!startDateStr) return null;
  const [y, m, d] = startDateStr.split("-").map(Number);
  const start = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today - start;
  return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1);
}

function getGrowthStage(days) {
  if (days === null) {
    return {
      label: "รอเริ่มนับวัน",
      isAlert: false,
      stageKey: "pending",
      desc: "สร้างล็อตไว้แล้ว กด 'เริ่มนับวันเพาะวันนี้' เมื่อลงมือหยอดเมล็ดจริงได้เลย"
    };
  }
  if (days <= 6) {
    return {
      label: `วันที่ ${days} • บ่ม/รอเมล็ดงอก`,
      isAlert: false,
      stageKey: "sprouting",
      desc: "รักษาความชื้นในวัสดุเพาะให้สม่ำเสมอ อย่าให้น้ำขังแฉะจนเมล็ดเน่า"
    };
  }
  if (days <= 14) {
    return {
      label: `วันที่ ${days} • ช่วงงอก/ใบเลี้ยง`,
      isAlert: true,
      stageKey: "cotyledon",
      desc: "ครบกำหนดช่วงงอกแล้ว! เช็กถาดเพาะและอัปเดตจำนวนต้นที่งอกได้เลย"
    };
  }
  if (days <= 25) {
    return {
      label: `วันที่ ${days} • ใบจริง & เริ่มให้ปุ๋ย`,
      isAlert: true,
      stageKey: "fertilize",
      desc: "ต้นกล้าเริ่มมีใบจริงแล้ว สามารถเริ่มให้ปุ๋ยเจือจางเพื่อบำรุงต้นและใบได้"
    };
  }
  return {
    label: `วันที่ ${days} • พร้อมย้ายลงแปลง`,
    isAlert: true,
    stageKey: "transplant",
    desc: "ต้นกล้าแข็งแรงดีแล้ว เตรียมคัดต้นสมบูรณ์ย้ายลงแปลงปลูกได้ค่ะ"
  };
}

function buildCareAdvice(maxDays, sunCondition) {
  let fertilizerText = "";
  if (maxDays === null) {
    fertilizerText = "ยังไม่มีล็อตที่เริ่มนับวัน (ช่วง 0–14 วันหลังเพาะยังไม่ใส่ปุ๋ย รอให้มีใบจริงอายุ ~15 วันขึ้นไปค่อยเริ่มบำรุง)";
  } else if (maxDays < 15) {
    fertilizerText = `อายุกล้าสูงสุดตอนนี้ ${maxDays} วัน — <strong>ยังไม่แนะนำให้ใส่ปุ๋ย</strong> เพราะต้นกล้ายังบอบบางและใช้อาหารจากใบเลี้ยง/วัสดุเพาะอยู่ค่ะ`;
  } else {
    fertilizerText = `อายุกล้าสูงสุด ${maxDays} วัน — แนะนำ<strong>ปุ๋ยสูตรเสมอเจือจาง (เช่น 15-15-15 หรือปุ๋ยยูเรีย 46-0-0 / น้ำหมักชีวภาพเจือจาง)</strong> อัตราประมาณ <strong>1/2 – 1 ช้อนชา ต่อน้ำ 5 ลิตร</strong> รดทางดินทุก 7–10 วัน (เลี่ยงโดนใบสดตอนแดดร้อน)`;
  }

  let sunText = "";
  if (sunCondition === "strong") {
    sunText =
      maxDays !== null && maxDays >= 15
        ? "วันนี้ <strong>แดดจัด</strong>: ให้รับแดดช่วงเช้าประมาณ <strong>3–4 ชม.</strong> (เช่น 07:30–11:00 น.) แล้วขยับเข้าที่ร่มรำไรช่วงบ่ายจัด กันใบไหม้"
        : "วันนี้ <strong>แดดจัด</strong>: กล้ายังเล็ก ให้รับแดดอ่อนช่วงเช้า <strong>1.5–2.5 ชม.</strong> ก่อน 10:00 น. แล้วเก็บเข้าที่ร่มรำไรทันทีค่ะ";
  } else if (sunCondition === "mild") {
    sunText =
      "วันนี้ <strong>แดดรำไร/มีเมฆ</strong>: วางไว้จุดรับแสงรำไรได้เกือบทั้งวัน (ประมาณ <strong>4–6 ชม.</strong>) แต่คอยสังเกตอย่าให้วัสดุเพาะแห้งเกินไป";
  } else {
    sunText =
      "วันนี้ <strong>ครึ้มฟ้าครึ้มฝน</strong>: วางในที่โปร่งมีลมระบาย ระวังน้ำฝนตกกระแทกถาดเพาะแรงจนเมล็ด/ต้นกล้าล้ม และระวังเชื้อราจากความชื้นสูงค่ะ";
  }

  return `
    <div class="advice-row">🧪 <strong>ปุ๋ย &amp; อัตราผสม:</strong> ${fertilizerText}</div>
    <div class="advice-row">🌤️ <strong>ชั่วโมงตากแดด:</strong> ${sunText}</div>
  `;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        batches: [],
        crops: DEFAULT_CROPS.map((c) => ({ ...c })),
        sunCondition: "strong"
      };
    }
    const parsed = JSON.parse(raw);
    return {
      batches: Array.isArray(parsed.batches) ? parsed.batches : [],
      crops: Array.isArray(parsed.crops) && parsed.crops.length ? parsed.crops : DEFAULT_CROPS.map((c) => ({ ...c })),
      sunCondition: parsed.sunCondition || "strong"
    };
  } catch (err) {
    console.error("Load error:", err);
    return {
      batches: [],
      crops: DEFAULT_CROPS.map((c) => ({ ...c })),
      sunCondition: "strong"
    };
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderBanner() {
  const today = getTodayStr();
  const activeBatches = state.batches.filter((b) => b.startDate);
  const summaryEl = document.getElementById("todaySummary");

  if (!activeBatches.length) {
    summaryEl.textContent = `วันนี้ (${formatThaiDate(today)}) • ยังไม่มีล็อตที่เริ่มนับวันเพาะ — พร้อมเมื่อไหร่กดเริ่มได้เลยค่ะ`;
    return;
  }

  let doneMorning = 0;
  let doneEvening = 0;
  activeBatches.forEach((b) => {
    const w = b.watering?.[today] || {};
    if (w.morning) doneMorning++;
    if (w.evening) doneEvening++;
  });

  summaryEl.textContent = `วันนี้ (${formatThaiDate(today)}) • รดน้ำเช้า ${doneMorning}/${activeBatches.length} ล็อต • รดน้ำเย็น ${doneEvening}/${activeBatches.length} ล็อต`;
}

function renderCareGuide() {
  document.querySelectorAll(".sun-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.sun === state.sunCondition);
  });

  const activeDays = state.batches
    .map((b) => calcDaysElapsed(b.startDate))
    .filter((d) => d !== null);
  const maxDays = activeDays.length ? Math.max(...activeDays) : null;

  document.getElementById("careAdviceBox").innerHTML = buildCareAdvice(maxDays, state.sunCondition);
}

function renderBatches() {
  const listEl = document.getElementById("batchList");
  const today = getTodayStr();

  if (!state.batches.length) {
    listEl.innerHTML = `
      <div class="empty-state">
        🌶️ ยังไม่มีล็อตเพาะพริกเลยค่ะ ลองกรอกฟอร์มด้านบนเพื่อสร้างล็อตแรกเตรียมไว้ได้เลย
      </div>
    `;
    return;
  }

  listEl.innerHTML = state.batches
    .map((b) => {
      const days = calcDaysElapsed(b.startDate);
      const stage = getGrowthStage(days);
      const seeds = Math.max(1, Number(b.seedsCount) || 1);
      const sprouted = Math.max(0, Number(b.sproutedCount) || 0);
      const survived = Math.max(0, Number(b.survivedCount) || 0);

      const sproutPct = ((sprouted / seeds) * 100).toFixed(1);
      const survivePct = ((survived / seeds) * 100).toFixed(1);

      const w = b.watering?.[today] || { morning: false, evening: false };

      return `
        <article class="batch-card" data-id="${b.id}">
          <div class="batch-top">
            <div>
              <h3 class="batch-title">🌶️ ${escapeHtml(b.name)}</h3>
              <div class="batch-variety">
                พันธุ์: <strong>${escapeHtml(b.variety || "พริก (ยังไม่ระบุพันธุ์)")}</strong>
                • เริ่มนับ: ${b.startDate ? formatThaiDate(b.startDate) : "ยังไม่เริ่ม"}
              </div>
            </div>
            <span class="stage-pill ${stage.isAlert ? "alert" : ""}">${stage.label}</span>
          </div>

          <p class="helper-text">${stage.desc}</p>

          <div class="stats-strip">
            <div class="stat-box">
              <div class="stat-num">${seeds}</div>
              <div class="stat-label">เมล็ดที่หยอด</div>
            </div>
            <div class="stat-box">
              <div class="stat-num">${sprouted} (${sproutPct}%)</div>
              <div class="stat-label">งอกแล้ว</div>
            </div>
            <div class="stat-box">
              <div class="stat-num">${survived} (${survivePct}%)</div>
              <div class="stat-label">รอดปัจจุบัน (% รอด)</div>
            </div>
          </div>

          <div class="water-box">
            <button type="button" class="water-btn ${w.morning ? "done" : ""}" data-action="water" data-period="morning">
              ${w.morning ? "✅ รดน้ำเช้าแล้ว" : "☀️ รดน้ำรอบเช้า"}
            </button>
            <button type="button" class="water-btn ${w.evening ? "done" : ""}" data-action="water" data-period="evening">
              ${w.evening ? "✅ รดน้ำเย็นแล้ว" : "🌙 รดน้ำรอบเย็น"}
            </button>
          </div>

          <div class="inline-edit-grid">
            <label class="field">
              <span>งอกแล้ว (ต้น)</span>
              <input type="number" min="0" class="edit-sprouted" value="${sprouted}" />
            </label>
            <label class="field">
              <span>รอดจริง (ต้น)</span>
              <input type="number" min="0" class="edit-survived" value="${survived}" />
            </label>
            <label class="field">
              <span>อัปเดตพันธุ์</span>
              <input type="text" class="edit-variety" value="${escapeHtml(b.variety || "")}" />
            </label>
            <div class="field" style="justify-content: flex-end;">
              <button type="button" class="btn-secondary" data-action="save-stats">บันทึกยอด</button>
            </div>
          </div>

          <div class="batch-actions-footer">
            ${
              !b.startDate
                ? `<button type="button" class="btn-primary" data-action="start-now">🌱 เริ่มนับวันเพาะวันนี้</button>`
                : `<span class="mini-tag">กำลังนับวันต่อเนื่องอัตโนมัติ</span>`
            }
            <button type="button" class="btn-danger-soft" data-action="delete-batch">ลบล็อต</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderMainCrops() {
  const grid = document.getElementById("mainCropsGrid");
  grid.innerHTML = state.crops
    .map(
      (crop) => `
      <div class="crop-card" data-crop-id="${crop.id}">
        <div class="crop-header">
          <span class="crop-name">${crop.emoji} ${escapeHtml(crop.name)}</span>
          <span class="mini-tag">แปลงใหญ่</span>
        </div>
        <div class="crop-meta">
          💧 รดน้ำล่าสุด: <strong>${formatThaiDate(crop.lastWatered)}</strong><br/>
          🌱 ใส่ปุ๋ยล่าสุด: <strong>${formatThaiDate(crop.lastFertilized)}</strong>
        </div>
        <div class="crop-btns">
          <button type="button" class="btn-secondary" data-crop-action="water">💧 รดน้ำวันนี้</button>
          <button type="button" class="btn-outline" data-crop-action="fertilize">🌱 ใส่ปุ๋ยวันนี้</button>
        </div>
        <input
          type="text"
          class="note-input"
          placeholder="โน้ตสั้นๆ เช่น ตัดแต่งกิ่ง / สังเกตใบ..."
          value="${escapeHtml(crop.note || "")}"
        />
      </div>
    `
    )
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderAll() {
  renderBanner();
  renderCareGuide();
  renderBatches();
  renderMainCrops();
}

// Event Listeners
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
  });
});

document.getElementById("createBatchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const nameInput = document.getElementById("batchName");
  const varietyInput = document.getElementById("batchVariety");
  const seedsInput = document.getElementById("batchSeeds");

  const newBatch = {
    id: `batch_${Date.now()}`,
    name: nameInput.value.trim() || "ล็อตพริก",
    variety: varietyInput.value.trim() || "พริก (ยังไม่ระบุพันธุ์)",
    seedsCount: Math.max(1, Number(seedsInput.value) || 1),
    sproutedCount: 0,
    survivedCount: 0,
    startDate: null,
    watering: {}
  };

  state.batches.unshift(newBatch);
  saveState();
  renderAll();

  nameInput.value = "";
  varietyInput.value = "พริก (ยังไม่ระบุพันธุ์)";
  seedsInput.value = "50";
});

document.getElementById("sunConditionGroup").addEventListener("click", (e) => {
  const pill = e.target.closest(".sun-pill");
  if (!pill) return;
  state.sunCondition = pill.dataset.sun;
  saveState();
  renderCareGuide();
});

document.getElementById("batchList").addEventListener("click", (e) => {
  const card = e.target.closest(".batch-card");
  if (!card) return;
  const batch = state.batches.find((b) => b.id === card.dataset.id);
  if (!batch) return;

  const actionEl = e.target.closest("[data-action]");
  if (!actionEl) return;
  const action = actionEl.dataset.action;
  const today = getTodayStr();

  if (action === "start-now") {
    batch.startDate = today;
    saveState();
    renderAll();
  } else if (action === "water") {
    const period = actionEl.dataset.period;
    if (!batch.watering[today]) {
      batch.watering[today] = { morning: false, evening: false };
    }
    batch.watering[today][period] = !batch.watering[today][period];
    saveState();
    renderAll();
  } else if (action === "save-stats") {
    const sproutedVal = Math.max(0, Number(card.querySelector(".edit-sprouted").value) || 0);
    const survivedVal = Math.max(0, Number(card.querySelector(".edit-survived").value) || 0);
    const varietyVal = card.querySelector(".edit-variety").value.trim();

    batch.sproutedCount = sproutedVal;
    batch.survivedCount = survivedVal;
    batch.variety = varietyVal || "พริก (ยังไม่ระบุพันธุ์)";
    saveState();
    renderAll();
  } else if (action === "delete-batch") {
    state.batches = state.batches.filter((b) => b.id !== batch.id);
    saveState();
    renderAll();
  }
});

document.getElementById("mainCropsGrid").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-crop-action]");
  if (!btn) return;
  const card = e.target.closest(".crop-card");
  const crop = state.crops.find((c) => c.id === card.dataset.cropId);
  if (!crop) return;

  const today = getTodayStr();
  if (btn.dataset.cropAction === "water") {
    crop.lastWatered = today;
  } else if (btn.dataset.cropAction === "fertilize") {
    crop.lastFertilized = today;
  }
  saveState();
  renderMainCrops();
});

document.getElementById("mainCropsGrid").addEventListener("input", (e) => {
  if (!e.target.classList.contains("note-input")) return;
  const card = e.target.closest(".crop-card");
  const crop = state.crops.find((c) => c.id === card.dataset.cropId);
  if (!crop) return;
  crop.note = e.target.value;
  saveState();
});

// Export / Import JSON
document.getElementById("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rin-garden-backup-${getTodayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  document.getElementById("backupStatus").textContent = "✅ ดาวน์โหลดไฟล์สำรองเรียบร้อยแล้วค่ะ";
});

document.getElementById("importFile").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(String(reader.result));
      if (!imported || typeof imported !== "object") throw new Error("Invalid format");
      state = {
        batches: Array.isArray(imported.batches) ? imported.batches : [],
        crops: Array.isArray(imported.crops) && imported.crops.length ? imported.crops : DEFAULT_CROPS.map((c) => ({ ...c })),
        sunCondition: imported.sunCondition || "strong"
      };
      saveState();
      renderAll();
      document.getElementById("backupStatus").textContent = "✅ นำเข้าข้อมูลสำรองสำเร็จแล้วค่ะ";
    } catch {
      document.getElementById("backupStatus").textContent = "⚠️ ไฟล์ไม่ถูกต้อง ลองเลือกไฟล์ .json ที่สำรองไว้ใหม่อีกครั้งนะคะ";
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// เริ่มต้นแสดงผล
renderAll();