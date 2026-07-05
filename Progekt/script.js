const apiBaseUrl =
  window.location.protocol === "file:" ? "http://127.0.0.1:8000/api" : "/api";

const availablePrograms = [
  {
    id: "notes",
    title: "Нотатки",
    description: "Швидкі записи, ідеї та важлива інформація.",
    accent: "#21a66b",
    icon: "./assets/programs/notes.png",
    shortName: "Но",
  },
  {
    id: "files",
    title: "Файли",
    description: "Матеріали, вкладення та робочі файли.",
    accent: "#22a6b3",
    icon: "./assets/programs/files.png",
    shortName: "Фа",
  },
  {
    id: "documents",
    title: "Документи",
    description: "PDF, скани й важливі офіційні папери.",
    accent: "#2f80ed",
    icon: "./assets/programs/documents.png",
    shortName: "До",
  },
  {
    id: "links",
    title: "Посилання",
    description: "Збережені сторінки та матеріали для читання.",
    accent: "#8b5cf6",
    icon: "./assets/programs/links.png",
    shortName: "По",
  },
  {
    id: "reminders",
    title: "Нагадування",
    description: "Події, дедлайни й речі, які не можна забути.",
    accent: "#f97316",
    icon: "./assets/programs/reminders.png",
    shortName: "На",
  },
  {
    id: "calendar",
    title: "Календар",
    description: "Дії, прив'язані до дат і збережених об'єктів.",
    accent: "#d9a300",
    icon: "./assets/programs/calendar.png",
    shortName: "Ка",
  },
];

const storageKey = "ordely.programs";

let programs = [];
let selectedProgramId = null;
let toastTimeoutId;

const programsBoard = document.querySelector("#programsBoard");
const addProgramButton = document.querySelector(".add-program-button");
const settingsButton = document.querySelector(".settings-button");
const programModal = document.querySelector("#programModal");
const programOptions = document.querySelector("#programOptions");
const cancelProgramButton = document.querySelector("#cancelProgramButton");
const confirmProgramButton = document.querySelector("#confirmProgramButton");
const todayDate = document.querySelector("#todayDate");
const todayTime = document.querySelector("#todayTime");
const toast = document.querySelector("#toast");

const programsApi = {
  async list() {
    const response = await fetch(`${apiBaseUrl}/programs`);

    if (!response.ok) {
      throw new Error("Не вдалося отримати програми");
    }

    const data = await response.json();
    return Array.isArray(data.programs) ? data.programs : [];
  },

  async add(program) {
    const response = await fetch(`${apiBaseUrl}/programs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(program),
    });

    if (!response.ok) {
      throw new Error("Не вдалося додати програму");
    }

    return response.json();
  },
};

function showToast(message) {
  window.clearTimeout(toastTimeoutId);
  toast.textContent = message;
  toast.classList.add("is-visible");

  toastTimeoutId = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 1800);
}

function formatDate(date) {
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(date) {
  return new Intl.DateTimeFormat("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function updateToday() {
  const now = new Date();
  todayDate.textContent = formatDate(now);
  todayTime.textContent = formatTime(now);
}

function saveProgramsLocally(nextPrograms) {
  localStorage.setItem(storageKey, JSON.stringify(nextPrograms));
}

function loadProgramsLocally() {
  try {
    const savedPrograms = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(savedPrograms) ? savedPrograms : [];
  } catch {
    return [];
  }
}

function normalizeProgram(program) {
  const baseProgram = availablePrograms.find((item) => item.id === program.id);

  return {
    ...baseProgram,
    ...program,
  };
}

function createEmptyState() {
  const emptyState = document.createElement("article");
  emptyState.className = "empty-state";

  emptyState.innerHTML = `
    <div class="empty-icon" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <path d="M14 27h10l5 7h6l5-7h10" />
        <path d="M12 27 18 14h28l6 13v18a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V27Z" />
        <path d="M22 22h20" />
      </svg>
    </div>
    <h2>Немає даних для відображення</h2>
    <p>Ваші програми з'являться тут</p>
  `;

  return emptyState;
}

function createProgramCard(program) {
  const card = document.createElement("button");
  card.className = "program-card";
  card.type = "button";
  card.style.setProperty("--program-accent", program.accent);

  card.innerHTML = `
    <span class="program-icon" aria-hidden="true">
      <img src="${program.icon}" alt="" />
    </span>
    <span class="program-card-text">
      <strong>${program.title}</strong>
      <small>Додано на головний екран</small>
    </span>
    <span class="program-arrow" aria-hidden="true">›</span>
  `;

  card.addEventListener("click", () => {
    showToast(`Програма "${program.title}" вже на головному екрані`);
  });

  return card;
}

function renderProgramsBoard() {
  if (programs.length === 0) {
    programsBoard.replaceChildren(createEmptyState());
    return;
  }

  const grid = document.createElement("div");
  grid.className = "programs-grid";
  grid.replaceChildren(...programs.map(createProgramCard));
  programsBoard.replaceChildren(grid);
}

function createProgramOption(program) {
  const option = document.createElement("button");
  option.className = "program-option";
  option.type = "button";
  option.dataset.programId = program.id;
  option.style.setProperty("--program-accent", program.accent);

  option.innerHTML = `
    <span class="program-icon" aria-hidden="true">
      <img src="${program.icon}" alt="" />
    </span>
    <span class="program-option-text">
      <strong>${program.title}</strong>
      <small>${program.description}</small>
    </span>
  `;

  option.addEventListener("click", () => {
    selectProgram(program.id);
  });

  return option;
}

function renderProgramOptions() {
  const options = availablePrograms.map(createProgramOption);
  programOptions.replaceChildren(...options);
}

function selectProgram(programId) {
  selectedProgramId = programId;
  confirmProgramButton.disabled = false;

  programOptions.querySelectorAll(".program-option").forEach((option) => {
    const isSelected = option.dataset.programId === programId;
    option.classList.toggle("is-selected", isSelected);
    option.setAttribute("aria-pressed", String(isSelected));
  });
}

function openProgramModal() {
  selectedProgramId = null;
  confirmProgramButton.disabled = true;
  renderProgramOptions();
  programModal.hidden = false;
  document.body.classList.add("modal-open");
}

function closeProgramModal() {
  programModal.hidden = true;
  document.body.classList.remove("modal-open");
}

function isProgramAdded(programId) {
  return programs.some((program) => program.id === programId);
}

async function addSelectedProgram() {
  const selectedProgram = availablePrograms.find(
    (program) => program.id === selectedProgramId,
  );

  if (!selectedProgram) {
    showToast("Оберіть програму");
    return;
  }

  if (isProgramAdded(selectedProgram.id)) {
    showToast("Ця програма вже є на головному екрані");
    closeProgramModal();
    return;
  }

  const programToAdd = {
    id: selectedProgram.id,
    title: selectedProgram.title,
    description: selectedProgram.description,
    accent: selectedProgram.accent,
    icon: selectedProgram.icon,
    shortName: selectedProgram.shortName,
  };

  try {
    const savedProgram = await programsApi.add(programToAdd);
    programs = [...programs, normalizeProgram(savedProgram)];
    saveProgramsLocally(programs);
    showToast(`Додано: ${selectedProgram.title}`);
  } catch {
    programs = [...programs, programToAdd];
    saveProgramsLocally(programs);
    showToast(`Додано локально: ${selectedProgram.title}`);
  }

  renderProgramsBoard();
  closeProgramModal();
}

async function loadPrograms() {
  try {
    const backendPrograms = await programsApi.list();
    programs = backendPrograms.map(normalizeProgram);
    saveProgramsLocally(programs);
  } catch {
    programs = loadProgramsLocally().map(normalizeProgram);
  }

  renderProgramsBoard();
}

updateToday();
renderProgramsBoard();
loadPrograms();
window.setInterval(updateToday, 30000);

addProgramButton.addEventListener("click", openProgramModal);
cancelProgramButton.addEventListener("click", closeProgramModal);
confirmProgramButton.addEventListener("click", addSelectedProgram);

programModal.addEventListener("click", (event) => {
  if (event.target === programModal) {
    closeProgramModal();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !programModal.hidden) {
    closeProgramModal();
  }
});

settingsButton.addEventListener("click", () => {
  showToast("Налаштування з'являться пізніше");
});
