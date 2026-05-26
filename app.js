const storageKey = "moneyplan.entries.v1";
const templateStorageKey = "moneyplan.templates.v1";
const cycleStartDay = 25;
const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const categoryConfig = {
  "จำเป็น": { budget: 18000, className: "need", tag: "other", note: "บ้าน ค่าน้ำไฟ และค่าใช้จ่ายหลัก" },
  "อาหาร": { budget: 9000, className: "need", tag: "food", note: "อาหาร เครื่องดื่ม และของใช้ประจำวัน" },
  "เดินทาง": { budget: 4500, className: "fun", tag: "travel", note: "รถไฟฟ้า น้ำมัน แท็กซี่ หรือเดินทาง" },
  "ความสุข": { budget: 6000, className: "fun", tag: "food", note: "กาแฟ หนัง ช้อปปิ้ง และรางวัลชีวิต" },
  "หนี้": { budget: 8000, className: "debt", tag: "debt", note: "บัตร ผ่อนชำระ หรือหนี้สิน" },
  "ออม": { budget: 13000, className: "save", tag: "saving-tag", note: "เงินออม เงินฉุกเฉิน และลงทุน" },
  "อื่นๆ": { budget: 5000, className: "debt", tag: "other", note: "รายการอื่นๆ ที่ยังไม่เข้าหมวด" }
};

const sampleEntries = [
  { id: crypto.randomUUID(), type: "income", category: "รายรับ", name: "เงินเดือน", amount: 52000, date: today() },
  { id: crypto.randomUUID(), type: "saving", category: "ออม", name: "ออมประจำเดือน", amount: 12000, date: today() },
  { id: crypto.randomUUID(), type: "expense", category: "อาหาร", name: "มื้อกลางวัน", amount: 120, date: today() },
  { id: crypto.randomUUID(), type: "expense", category: "เดินทาง", name: "รถไฟฟ้า", amount: 48, date: today() },
  { id: crypto.randomUUID(), type: "expense", category: "จำเป็น", name: "ค่าเช่าบ้าน", amount: 12000, date: today() },
  { id: crypto.randomUUID(), type: "expense", category: "ความสุข", name: "กาแฟและของว่าง", amount: 220, date: today() }
];

const state = {
  entries: loadEntries(),
  templates: loadTemplates()
};

const form = document.querySelector("[data-entry-form]");
const templateForm = document.querySelector("[data-template-form]");
const transactionList = document.querySelector("[data-transaction-list]");
const templateList = document.querySelector("[data-template-list]");
const budgetList = document.querySelector("[data-budget-list]");
const forecastChart = document.querySelector("[data-forecast-chart]");
const assistantOutput = document.querySelector("[data-assistant-output]");
const questionInput = document.querySelector("[data-question]");

init();

function init() {
  form.date.value = today();
  form.addEventListener("submit", addEntry);
  templateForm.addEventListener("submit", addTemplate);
  document.querySelector("[data-clear-all]").addEventListener("click", clearEntries);
  document.querySelector("[data-clear-templates]").addEventListener("click", clearTemplates);
  document.querySelector("[data-reset]").addEventListener("click", resetSampleData);
  document.querySelector("[data-export]").addEventListener("click", exportData);
  document.querySelector("[data-recalculate]").addEventListener("click", render);
  document.querySelector("[data-ask-ai]").addEventListener("click", answerCustomQuestion);

  document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => answerPrompt(button.dataset.prompt));
  });

  document.querySelectorAll("[data-scroll-target]").forEach((button) => {
    button.addEventListener("click", () => {
      document.getElementById(button.dataset.scrollTarget)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  render();
}

function loadEntries() {
  const stored = localStorage.getItem(storageKey);
  if (!stored) return sampleEntries;

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : sampleEntries;
  } catch {
    return sampleEntries;
  }
}

function loadTemplates() {
  const stored = localStorage.getItem(templateStorageKey);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(storageKey, JSON.stringify(state.entries));
  document.querySelector("[data-save-status]").textContent = "บันทึกแล้ว";
  setTimeout(() => {
    document.querySelector("[data-save-status]").textContent = "บันทึกอัตโนมัติ";
  }, 900);
}

function saveTemplates() {
  localStorage.setItem(templateStorageKey, JSON.stringify(state.templates));
}

function addEntry(event) {
  event.preventDefault();
  const data = new FormData(form);
  const amount = Number(data.get("amount"));

  if (!amount || amount <= 0) return;

  state.entries.unshift({
    id: crypto.randomUUID(),
    type: data.get("type"),
    category: data.get("category"),
    name: data.get("name").trim(),
    amount,
    date: data.get("date")
  });

  form.reset();
  form.date.value = today();
  saveEntries();
  render();
}

function addTemplate(event) {
  event.preventDefault();
  const data = new FormData(templateForm);
  const amount = Number(data.get("amount"));

  if (!amount || amount <= 0) return;

  state.templates.unshift({
    id: crypto.randomUUID(),
    name: data.get("name").trim(),
    category: data.get("category"),
    amount,
    startDate: data.get("startDate"),
    endDate: data.get("endDate")
  });

  templateForm.reset();
  saveTemplates();
  renderTemplates();
}

function deleteEntry(id) {
  state.entries = state.entries.filter((entry) => entry.id !== id);
  saveEntries();
  render();
}

function deleteTemplate(id) {
  state.templates = state.templates.filter((template) => template.id !== id);
  saveTemplates();
  renderTemplates();
}

function clearEntries() {
  state.entries = [];
  saveEntries();
  render();
}

function clearTemplates() {
  state.templates = [];
  saveTemplates();
  renderTemplates();
}

function resetSampleData() {
  state.entries = sampleEntries.map((entry) => ({ ...entry, id: crypto.randomUUID(), date: today() }));
  saveEntries();
  render();
}

function render() {
  const totals = getTotals();
  renderSummary(totals);
  renderBudgets();
  renderTransactions();
  renderForecast(totals);
  renderTemplates();
  renderGoal(totals);
  renderAdvice(totals);
}

function getTotals() {
  const entries = getCurrentCycleEntries();
  const income = sumByType("income", entries);
  const expense = sumByType("expense", entries);
  const saving = sumByType("saving", entries);
  const balance = income - expense - saving;

  return { income, expense, saving, balance };
}

function sumByType(type, entries = state.entries) {
  return entries
    .filter((entry) => entry.type === type)
    .reduce((total, entry) => total + Number(entry.amount), 0);
}

function renderSummary({ income, expense, saving, balance }) {
  document.querySelector("[data-total-income]").textContent = baht.format(income);
  document.querySelector("[data-total-expense]").textContent = baht.format(expense);
  document.querySelector("[data-total-saving]").textContent = baht.format(saving);
  document.querySelector("[data-balance]").textContent = baht.format(balance);

  const expenseRate = income ? Math.round((expense / income) * 100) : 0;
  const savingRate = income ? Math.round((saving / income) * 100) : 0;
  document.querySelector("[data-expense-note]").textContent = `ใช้ไป ${expenseRate}% ของรายรับ`;
  document.querySelector("[data-saving-note]").textContent = `ออมแล้ว ${savingRate}% ของรายรับ`;
  document.querySelector("[data-balance-note]").textContent = balance >= 0 ? "ยังมีเงินเหลือให้จัดสรร" : "ติดลบ ต้องลดรายจ่ายหรือเพิ่มรายรับ";

  document.querySelector("[data-month-label]").textContent = getCycleLabel();

  const healthTitle = document.querySelector("[data-health-title]");
  const healthNote = document.querySelector("[data-health-note]");
  if (!income) {
    healthTitle.textContent = "รอข้อมูลรายรับ";
    healthNote.textContent = "เพิ่มรายรับก่อนเพื่อให้คำนวณแผนได้แม่นขึ้น";
  } else if (balance < 0) {
    healthTitle.textContent = "ต้องระวัง";
    healthNote.textContent = "ยอดคงเหลือติดลบ ลองดูหมวดที่ใช้เกินงบ";
  } else if (savingRate >= 20) {
    healthTitle.textContent = "คุมงบได้ดี";
    healthNote.textContent = `ออมได้ ${savingRate}% และยังเหลือ ${baht.format(balance)}`;
  } else {
    healthTitle.textContent = "ยังปรับได้";
    healthNote.textContent = "ลองกันเงินออมเพิ่มก่อนใช้จ่ายหมวดไม่จำเป็น";
  }
}

function renderBudgets() {
  const expenseEntries = getCurrentCycleEntries().filter((entry) => entry.type === "expense" || entry.type === "saving");
  const rows = Object.entries(categoryConfig).map(([category, config]) => {
    const spent = expenseEntries
      .filter((entry) => entry.category === category)
      .reduce((total, entry) => total + Number(entry.amount), 0);
    return { category, ...config, spent };
  }).filter((row) => row.spent > 0 || ["จำเป็น", "อาหาร", "ออม", "ความสุข"].includes(row.category));

  budgetList.innerHTML = rows.map((row) => {
    const percent = row.budget ? Math.min(Math.round((row.spent / row.budget) * 100), 100) : 0;
    return `
      <div class="budget-row">
        <div>
          <strong>${row.category}</strong>
          <span>${row.note}</span>
        </div>
        <div class="bar-wrap" aria-label="ใช้ไป ${percent} เปอร์เซ็นต์">
          <span class="bar ${row.className}" style="width: ${percent}%"></span>
        </div>
        <b>${baht.format(row.spent)}</b>
      </div>
    `;
  }).join("");
}

function renderTransactions() {
  const entries = getCurrentCycleEntries();

  if (!entries.length) {
    transactionList.innerHTML = `<p class="empty-state">ยังไม่มีรายการ ลองเพิ่มรายรับหรือรายจ่ายรายการแรกได้เลย</p>`;
    return;
  }

  transactionList.innerHTML = entries.slice(0, 12).map((entry) => {
    const sign = entry.type === "income" ? "+" : "-";
    const tagClass = tagClassFor(entry);
    return `
      <div class="transaction">
        <span class="tag ${tagClass}">${entry.category}</span>
        <strong>${entry.name}<span class="meta">${formatDate(entry.date)}</span></strong>
        <b>${sign}${baht.format(entry.amount)}</b>
        <button class="delete-button" type="button" title="ลบรายการ" aria-label="ลบ ${entry.name}" data-delete="${entry.id}">×</button>
      </div>
    `;
  }).join("");

  transactionList.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteEntry(button.dataset.delete));
  });
}

function renderTemplates() {
  const total = state.templates.reduce((sum, template) => sum + Number(template.amount), 0);
  document.querySelector("[data-template-total]").textContent = `รวม ${baht.format(total)}`;

  if (!state.templates.length) {
    templateList.innerHTML = `<p class="empty-state">ยังไม่มีเทมเพลตเดือนถัดไป เพิ่มค่าใช้จ่ายที่รู้แน่นอน เช่น ค่าเช่า ค่างวด หรือบิลประจำ</p>`;
    return;
  }

  templateList.innerHTML = state.templates.map((template) => {
    const tagClass = categoryConfig[template.category]?.tag || "other";
    return `
      <div class="transaction template-item">
        <span class="tag ${tagClass}">${template.category}</span>
        <strong>${template.name}<span class="meta">${formatTemplatePeriod(template)}</span></strong>
        <label class="template-amount">
          <span>จำนวนเงิน</span>
          <input type="number" min="0.01" step="0.01" inputmode="decimal" value="${Number(template.amount).toFixed(2)}" data-template-amount="${template.id}">
        </label>
        <div class="template-actions">
          <button class="ghost-button" type="button" data-apply-template-current="${template.id}">เข้ารอบนี้</button>
          <button class="ghost-button" type="button" data-apply-template-next="${template.id}">เข้ารอบหน้า</button>
        </div>
        <button class="delete-button" type="button" title="ลบเทมเพลต" aria-label="ลบ ${template.name}" data-delete-template="${template.id}">×</button>
      </div>
    `;
  }).join("");

  templateList.querySelectorAll("[data-template-amount]").forEach((input) => {
    input.addEventListener("change", () => updateTemplateAmount(input.dataset.templateAmount, input.value));
  });

  templateList.querySelectorAll("[data-apply-template-current]").forEach((button) => {
    button.addEventListener("click", () => applyTemplate(button.dataset.applyTemplateCurrent, "current"));
  });

  templateList.querySelectorAll("[data-apply-template-next]").forEach((button) => {
    button.addEventListener("click", () => applyTemplate(button.dataset.applyTemplateNext, "next"));
  });

  templateList.querySelectorAll("[data-delete-template]").forEach((button) => {
    button.addEventListener("click", () => deleteTemplate(button.dataset.deleteTemplate));
  });
}

function updateTemplateAmount(id, value) {
  const amount = Number(value);
  if (!amount || amount <= 0) {
    renderTemplates();
    return;
  }

  const template = state.templates.find((item) => item.id === id);
  if (!template) return;

  template.amount = amount;
  saveTemplates();
  renderTemplates();
}

function applyTemplate(id, targetCycle) {
  const template = state.templates.find((item) => item.id === id);
  if (!template) return;

  const amountInput = templateList.querySelector(`[data-template-amount="${id}"]`);
  const amount = Number(amountInput?.value || template.amount);
  if (!amount || amount <= 0) return;

  template.amount = amount;
  state.entries.unshift({
    id: crypto.randomUUID(),
    type: template.category === "ออม" ? "saving" : "expense",
    category: template.category,
    name: template.name,
    amount,
    date: targetCycle === "next" ? formatInputDate(getCurrentCycle().end) : today(),
    templateStartDate: template.startDate || "",
    templateEndDate: template.endDate || ""
  });

  saveTemplates();
  saveEntries();
  render();
}

function renderForecast({ balance }) {
  const months = getForecastMonths();
  const monthlyBalance = Math.max(balance, 0);
  const values = months.map((_, index) => monthlyBalance * (index + 1));
  const max = Math.max(...values, 1);

  forecastChart.innerHTML = months.map((month, index) => {
    const value = values[index];
    const height = Math.max(Math.round((value / max) * 84), 18);
    return `<div style="--h: ${height}%"><b>${shortBaht(value)}</b><span>${month}</span></div>`;
  }).join("");
}

function renderGoal({ expense, saving }) {
  const target = Math.max(expense * 3, 1);
  const percent = Math.min(Math.round((saving / target) * 100), 100);
  document.querySelector("[data-emergency-percent]").textContent = `${percent}%`;
  document.querySelector("[data-emergency-bar]").style.width = `${percent}%`;
  document.querySelector("[data-emergency-note]").textContent = `เป้าหมาย ${baht.format(target)} ตอนนี้มี ${baht.format(saving)} ในหมวดออม`;
}

function renderAdvice(totals) {
  assistantOutput.textContent = buildAdvice(totals);
}

function answerPrompt(type) {
  const totals = getTotals();
  const messages = {
    reduce: buildReduceAdvice(),
    forecast: `ถ้ารักษายอดคงเหลือเดือนละ ${baht.format(Math.max(totals.balance, 0))} อีก 6 เดือนจะมีเงินเพิ่มประมาณ ${baht.format(Math.max(totals.balance, 0) * 6)} หลังหักรายจ่ายและเงินออมประจำ`,
    split: buildSplitAdvice(totals)
  };
  questionInput.value = document.querySelector(`[data-prompt="${type}"]`).textContent.trim();
  assistantOutput.textContent = messages[type];
}

function answerCustomQuestion() {
  const question = questionInput.value.trim();
  const totals = getTotals();

  if (!question) {
    assistantOutput.textContent = "พิมพ์คำถามก่อนครับ เช่น อยากเก็บเงินเท่าไหร่ ภายในกี่เดือน หรืออยากลดรายจ่ายหมวดไหน";
    return;
  }

  const targetMatch = question.match(/(\d[\d,]*)/g);
  if (targetMatch?.length >= 2) {
    const target = Number(targetMatch[0].replace(/,/g, ""));
    const months = Number(targetMatch[1].replace(/,/g, ""));
    const monthly = months ? Math.ceil(target / months) : 0;
    assistantOutput.textContent = `ถ้าเป้าหมายคือ ${baht.format(target)} ใน ${months} เดือน ต้องออมประมาณ ${baht.format(monthly)} ต่อเดือน ตอนนี้คุณออมอยู่ ${baht.format(totals.saving)} และคงเหลือ ${baht.format(totals.balance)} จึง${totals.saving + Math.max(totals.balance, 0) >= monthly ? "พอมีโอกาสทำได้" : "ควรลดรายจ่ายหรือเพิ่มรายรับอีกเล็กน้อย"}`;
    return;
  }

  assistantOutput.textContent = buildAdvice(totals);
}

function buildAdvice({ income, expense, saving, balance }) {
  if (!income) return "เริ่มจากเพิ่มรายรับประจำก่อน แล้วค่อยใส่รายจ่าย เพื่อให้แอปคำนวณสัดส่วนการเงินได้";

  const savingRate = Math.round((saving / income) * 100);
  if (balance < 0) return `ตอนนี้ยอดคงเหลือติดลบ ${baht.format(Math.abs(balance))} แนะนำลดหมวดที่เกินงบก่อน และกันเงินออมหลังจากยอดกลับมาเป็นบวก`;
  if (savingRate < 15) return `ตอนนี้ออม ${savingRate}% ของรายรับ แนะนำตั้งโอนออมอัตโนมัติเพิ่มทีละ 5% ก่อนใช้จ่ายหมวดความสุข`;
  return `ภาพรวมดีครับ รายรับ ${baht.format(income)} รายจ่าย ${baht.format(expense)} ออม ${baht.format(saving)} และยังเหลือ ${baht.format(balance)} สำหรับแผนสิ้นเดือน`;
}

function buildReduceAdvice() {
  const expenses = getCurrentCycleEntries().filter((entry) => entry.type === "expense");
  if (!expenses.length) return "ยังไม่มีรายจ่ายให้วิเคราะห์ ลองเพิ่มรายการรายจ่ายก่อนครับ";

  const byCategory = expenses.reduce((map, entry) => {
    map[entry.category] = (map[entry.category] || 0) + Number(entry.amount);
    return map;
  }, {});
  const [category, amount] = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  return `หมวดที่ใช้เยอะสุดคือ ${category} รวม ${baht.format(amount)} ลองตั้งเพดานรายสัปดาห์หรือเลื่อนรายจ่ายไม่จำเป็นออกไปก่อน`;
}

function buildSplitAdvice({ income }) {
  if (!income) return "เพิ่มรายรับก่อน แล้วผู้ช่วยจะคำนวณสัดส่วนให้จากตัวเลขจริง";
  return `จากรายรับ ${baht.format(income)} สูตรเริ่มต้นคือ จำเป็น ${baht.format(income * 0.5)}, ออม ${baht.format(income * 0.25)}, ความสุข ${baht.format(income * 0.15)} และหนี้ ${baht.format(income * 0.1)}`;
}

function exportData() {
  const content = JSON.stringify(state.entries, null, 2);
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "moneyplan-data.json";
  link.click();
  URL.revokeObjectURL(url);
}

function today() {
  return formatInputDate(new Date());
}

function formatInputDate(value) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCurrentCycleEntries() {
  const { start, end } = getCurrentCycle();
  return state.entries
    .filter((entry) => {
      const date = parseEntryDate(entry.date);
      return date >= start && date < end;
    })
    .sort((a, b) => parseEntryDate(b.date) - parseEntryDate(a.date));
}

function getCurrentCycle(reference = new Date()) {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const startMonth = reference.getDate() >= cycleStartDay ? month : month - 1;
  const start = new Date(year, startMonth, cycleStartDay);
  const end = new Date(year, startMonth + 1, cycleStartDay);
  return { start, end };
}

function getCycleLabel() {
  const { start, end } = getCurrentCycle();
  return `รอบ ${formatCycleDate(start)} - ${formatCycleDate(end)}`;
}

function getForecastMonths() {
  const { end } = getCurrentCycle();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(end.getFullYear(), end.getMonth() + index, cycleStartDay);
    return new Intl.DateTimeFormat("th-TH", { month: "short" }).format(date);
  });
}

function parseEntryDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatCycleDate(value) {
  return new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short" }).format(value);
}

function formatTemplatePeriod(template) {
  if (template.startDate && template.endDate) {
    return `${formatDate(template.startDate)} - ${formatDate(template.endDate)}`;
  }

  if (template.startDate) return `เริ่ม ${formatDate(template.startDate)}`;
  if (template.endDate) return `ถึง ${formatDate(template.endDate)}`;
  return "รอบถัดไป";
}

function formatDate(value) {
  return new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short" }).format(parseEntryDate(value));
}

function shortBaht(value) {
  if (value >= 1000000) return `฿${Math.round(value / 1000000)}M`;
  if (value >= 1000) return `฿${Math.round(value / 1000)}k`;
  return baht.format(value);
}

function tagClassFor(entry) {
  if (entry.type === "income") return "income-tag";
  if (entry.type === "saving") return "saving-tag";
  return categoryConfig[entry.category]?.tag || "other";
}
