const screens = [
  "welcome",
  "library",
  "arcade",
  "recordStore",
  "bakery",
  "order",
  "size",
  "name",
  "settings",
  "focus",
  "reward"
];
let current = "welcome";
let chosenDrink = "matcha";
let chosenTreat = "croissant";
let chosenMinutes = 25;
let chosenBooks = 1;
let sessionType = "cafe";
let remaining = 25 * 60;
let timerInterval = null;
let paused = false;
let musicEnabled = false;
let audioContext = null;
let musicOscillators = [];
let orderNo = Math.floor(
  100 + Math.random() * 900
);
const defaultProfile = {
  name: "your café",
  favoriteDrink: "matcha",
  vibe: "calm",
  streetTheme: "light"
};
const streetThemes = ["light", "vibrant", "dark", "pink", "green", "blue"];
let cafeProfile = {
  ...defaultProfile
};
const calendarEventsKey = "focusCafeCalendarEvents";
let calendarEvents = {};
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedCalendarDate = new Date();
const drinkEmoji = {
  yakult: "yakult",
  matcha: "matcha",
  latte: "latte",
  mocha: "coffee jelly",
  "black tea": "boba",
  boba: "boba",
  "coffee jelly": "coffee jelly"
};
const drinkImages = {
  yakult: "yakult.png",
  matcha: "matcha.png",
  latte: "latte.png",
  mocha: "coffeejelly.png",
  "coffee jelly": "coffeejelly.png",
  "black tea": "boba.png",
  boba: "boba.png"
};
const bakeryTreats = {
  croissant: "🥐",
  cookie: "🍪",
  muffin: "🧁",
  donut: "🍩",
  brownie: "🍫",
  cake: "🍰"
};
function createDrinkAsset(drinkName) {
  const key = drinkName || "matcha";
  const icon = drinkEmoji[key] || drinkEmoji.matcha;
  const imagePath = drinkImages[key] || drinkImages.matcha;
  if (drinkImages[key] || drinkImages[drinkEmoji[key]]) {
    const image = document.createElement("img");
    image.src = imagePath;
    image.alt = key;
    image.className = "drink-asset";
    return image;
  }
  return document.createTextNode(icon);
}
function createTreatAsset(treatName) {
  return document.createTextNode(bakeryTreats[treatName] || bakeryTreats.croissant);
}
function getSelectionScreen() {
  return sessionType === "bakery" ? "bakery" : "order";
}
const profileKey = "focusCafeProfile";
function getCalendarDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}
function loadCalendarEvents() {
  try {
    const saved = JSON.parse(localStorage.getItem(calendarEventsKey) || "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      calendarEvents = Object.entries(saved).reduce((eventsByDate, [date, events]) => {
        const parsedDate = new Date(`${date}T00:00:00`);
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          getCalendarDateKey(parsedDate) !== date ||
          !Array.isArray(events)
        ) {
          return eventsByDate;
        }
        const validEvents = events
          .filter(event => event && typeof event.text === "string" && event.text.trim())
          .map(event => ({
            text: event.text.trim().slice(0, 100),
            completed: event.completed === true
          }));
        if (validEvents.length) {
          eventsByDate[date] = validEvents;
        }
        return eventsByDate;
      }, {});
    }
  } catch (error) {
    console.warn("Calendar events load failed", error);
  }
}
function saveCalendarEvents() {
  try {
    localStorage.setItem(calendarEventsKey, JSON.stringify(calendarEvents));
  } catch (error) {
    console.warn("Calendar events save failed", error);
  }
}
function renderSelectedCalendarDay(date) {
  const key = getCalendarDateKey(date);
  document.getElementById("calendarSelectedDate").textContent =
    date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric"
    });

  const events = calendarEvents[key] || [];
  renderTaskRecords(date, events);
}
function renderTaskRecords(date, events) {
  const grid = document.getElementById("taskRecordGrid");
  const note = document.getElementById("recordCrateNote");
  const dateLabel = date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric"
  });
  grid.replaceChildren();
  document.getElementById("recordCollectionDate").textContent = dateLabel;
  grid.setAttribute("aria-label", `Task records for ${dateLabel}`);
  if (!events.length) {
    note.textContent = "No tasks on this date yet. Add one to press a record.";
    return;
  }
  note.textContent = `${events.length} ${events.length === 1 ? "task" : "tasks"} on record`;
  events.forEach((event, index) => {
    const sleeve = document.createElement("article");
    sleeve.className = `record-sleeve record-sleeve-task record-task-tone-${index % 4}`;
    sleeve.classList.toggle("completed", event.completed);
    sleeve.setAttribute("aria-label", `${event.text}${event.completed ? ", completed" : ""}`);
    const disc = document.createElement("span");
    disc.className = "record-disc";
    disc.setAttribute("aria-hidden", "true");
    const label = document.createElement("div");
    label.className = "record-sleeve-label";
    const side = document.createElement("small");
    side.textContent = `task ${index + 1} · ${event.completed ? "complete" : "side a"}`;
    const title = document.createElement("strong");
    title.textContent = event.text;
    label.append(side, title);
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "record-complete-checkbox";
    checkbox.checked = event.completed;
    checkbox.setAttribute(
      "aria-label",
      `Mark ${event.text} ${event.completed ? "incomplete" : "complete"}`
    );
    checkbox.addEventListener("change", () => {
      event.completed = checkbox.checked;
      saveCalendarEvents();
      renderSelectedCalendarDay(date);
    });
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "record-remove-button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Remove ${event.text}`);
    removeButton.addEventListener("click", () => {
      events.splice(index, 1);
      const key = getCalendarDateKey(date);
      if (!events.length) {
        delete calendarEvents[key];
      }
      saveCalendarEvents();
      renderRecordCalendar();
    });
    sleeve.append(disc, label, checkbox, removeButton);
    grid.append(sleeve);
  });
}
function renderRecordCalendar() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = getCalendarDateKey(new Date());
  const daysGrid = document.getElementById("recordCalendarDays");
  daysGrid.replaceChildren();
  document.getElementById("recordCalendarMonth").textContent =
    calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  for (let blank = 0; blank < firstWeekday; blank++) {
    const emptyDay = document.createElement("span");
    emptyDay.className = "calendar-empty";
    emptyDay.setAttribute("aria-hidden", "true");
    daysGrid.append(emptyDay);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const key = getCalendarDateKey(date);
    const eventCount = (calendarEvents[key] || []).length;
    const button = document.createElement("button");
    button.className = "calendar-day";
    button.type = "button";
    const dayNumber = document.createElement("span");
    dayNumber.className = "calendar-day-number";
    dayNumber.textContent = day;
    button.append(dayNumber);
    button.classList.toggle("is-today", key === todayKey);
    button.classList.toggle("has-events", eventCount > 0);
    button.classList.toggle("is-selected", key === getCalendarDateKey(selectedCalendarDate));
    button.setAttribute(
      "aria-label",
      `${date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}${eventCount ? `, ${eventCount} scheduled ${eventCount === 1 ? "item" : "items"}` : ""}`
    );
    if (eventCount) {
      const recordIcon = document.createElement("span");
      recordIcon.className = "calendar-record-icon";
      recordIcon.setAttribute("aria-hidden", "true");
      button.append(recordIcon);
    }
    button.addEventListener("click", () => {
      selectedCalendarDate = date;
      renderRecordCalendar();
    });
    daysGrid.append(button);
  }
  renderSelectedCalendarDay(selectedCalendarDate);
}
function openRecordStoreCalendar() {
  const today = new Date();
  calendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedCalendarDate = today;
  renderRecordCalendar();
}
function loadProfile() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(profileKey) || "null"
    );
    if (saved && typeof saved === "object") {
      cafeProfile = {
        ...defaultProfile,
        ...saved
      };
      if (typeof cafeProfile.name !== "string") {
        cafeProfile.name = defaultProfile.name;
      }
      if (!streetThemes.includes(cafeProfile.streetTheme)) {
        cafeProfile.streetTheme = defaultProfile.streetTheme;
      }
    }
  } catch (error) {
    console.warn("Profile load failed", error);
  }
}
function saveProfile() {
  localStorage.setItem(
    profileKey,
    JSON.stringify(cafeProfile)
  );
}
function applyProfileToUI() {
  const welcomeName = document.getElementById("welcomeCafeName");
  if (welcomeName) {
    welcomeName.textContent = cafeProfile.name;
  }
}
function getSavedName() {
  const name = cafeProfile.name.trim();
  return name === defaultProfile.name ? "" : name;
}
function applyStreetTheme() {
  const theme = streetThemes.includes(cafeProfile.streetTheme)
    ? cafeProfile.streetTheme
    : defaultProfile.streetTheme;
  document.body.dataset.streetTheme = theme;
}
function applyTimeOfDayTheme() {
  const hour = new Date().getHours();
  let time = "morning";
  if (hour >= 6 && hour < 12) {
    time = "morning";
  } else if (hour >= 12 && hour < 17) {
    time = "afternoon";
  } else if (hour >= 17 && hour < 21) {
    time = "evening";
  } else {
    time = "night";
  }
  document.body.dataset.timeOfDay = time;
}
function syncDrinkDisplay() {
  const asset = sessionType === "bakery"
    ? createTreatAsset(chosenTreat)
    : createDrinkAsset(chosenDrink);
  const focusDrink = document.getElementById("focusDrink");
  if (focusDrink) {
    focusDrink.replaceChildren(asset);
  }
}
function syncFocusTableDisplay() {
  const focusDrink = document.getElementById("focusDrink");
  const focusScreen = document.getElementById("focus");
  if (!focusDrink || !focusScreen) {
    return;
  }
  const isLibrarySession = sessionType === "library";
  focusScreen.classList.toggle("library-session", isLibrarySession);
  focusDrink.classList.toggle("books-display", isLibrarySession);
  focusDrink.classList.toggle("bakery-display", sessionType === "bakery");
  focusDrink.replaceChildren();
  if (isLibrarySession) {
    for (let index = 0; index < chosenBooks; index++) {
      const book = document.createElement("span");
      book.className = "focus-book";
      book.setAttribute("aria-hidden", "true");
      focusDrink.append(book);
    }
    focusDrink.setAttribute(
      "aria-label",
      `${chosenBooks} book${chosenBooks === 1 ? "" : "s"}`
    );
    return;
  }
  if (sessionType === "bakery") {
    focusDrink.replaceChildren(createTreatAsset(chosenTreat));
    focusDrink.setAttribute("aria-label", `${chosenTreat} treat`);
    return;
  }
  focusDrink.replaceChildren(createDrinkAsset(chosenDrink));
  focusDrink.setAttribute("aria-label", `${chosenDrink} drink`);
}
function setDrink(drink) {
  chosenDrink = drink;
  document
    .querySelectorAll("#drinkGrid .drink")
    .forEach(button => {
      const selected = button.dataset.drink === drink;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
  syncDrinkDisplay();
  const drinkNext = document.getElementById("drinkNext");
  if (drinkNext) {
    drinkNext.disabled = false;
    drinkNext.textContent = "next";
  }
}
function setTreat(treat) {
  chosenTreat = treat;
  document.querySelectorAll(".bakery-treat").forEach(button => {
    button.classList.toggle("selected", button.dataset.treat === treat);
  });
  syncDrinkDisplay();
}
function updateTime() {
  const m = Math.floor(
    remaining / 60
  ).toString().padStart(2, "0");
  const s = (
    remaining % 60
  ).toString().padStart(2, "0");
  const timer = document.getElementById("timer");
  if (timer) {
    timer.textContent = `${m}:${s}`;
  }
}
function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}
function finishSession() {
  stopTimer();
  document.getElementById("timer").textContent = "00:00";
  show("reward");
}
function startTimer() {
  stopTimer();
  paused = false;
  const pauseBtn = document.getElementById("pauseBtn");
  if (pauseBtn) {
    pauseBtn.textContent = "ll";
  }
  if (chosenMinutes === 0) {
    return;
  }
  timerInterval = setInterval(() => {
    if (!paused && remaining > 0) {
      remaining--;
      updateTime();
    }
    if (remaining <= 0) {
      finishSession();
    }
  }, 1000);
}
function show(id) {
  if (id === "name") {
    const nameInput = document.getElementById("nameInput");
    if (nameInput) {
      nameInput.value = getSavedName();
    }
  }
  const streetMapBtn = document.getElementById("streetMapBtn");
  if (streetMapBtn) {
    streetMapBtn.classList.toggle("hidden", id === "welcome");
  }
  screens.forEach(screen => {
    const el = document.getElementById(screen);
    if (el) {
      el.classList.toggle("hidden", screen !== id);
    }
  });
  if (id === "recordStore") {
    openRecordStoreCalendar();
  }
  current = id;
}
function getMainTask() {
  return document.getElementById("taskMainInput")?.value.trim() || "finish the draft";
}
function updateTaskDisplay() {
  const goalInput = document.getElementById("goalInput");
  if (goalInput) {
    goalInput.value = getMainTask();
  }
}
function ensureAudioContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
    const gainNode = audioContext.createGain();
    gainNode.gain.value = 0.02;
    gainNode.connect(audioContext.destination);
    musicOscillators = [
      { type: "sine", frequency: 196, gain: 0.016 },
      { type: "triangle", frequency: 261.63, gain: 0.012 }
    ].map(({ type, frequency, gain }) => {
      const osc = audioContext.createOscillator();
      const oscGain = audioContext.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      oscGain.gain.value = gain;
      osc.connect(oscGain);
      oscGain.connect(gainNode);
      osc.start();
      return { osc, oscGain };
    });
  }
  return audioContext;
}
function toggleMusic() {
  const musicButton = document.getElementById("musicToggle");
  const context = ensureAudioContext();
  if (!context) {
    musicButton.textContent = "audio unavailable";
    return;
  }
  musicEnabled = !musicEnabled;
  if (musicEnabled) {
    context.resume();
    musicButton.textContent = "music on";
  } else {
    context.suspend();
    musicButton.textContent = "audio-free experience";
  }
}
function resetSessionFlow() {
  chosenDrink = cafeProfile.favoriteDrink || "matcha";
  chosenMinutes = 25;
  chosenBooks = 1;
  remaining = 25 * 60;
  paused = false;
  document.querySelectorAll(".size-option").forEach(option => {
    option.classList.toggle("selected", Number(option.dataset.minutes) === 25);
    option.setAttribute("aria-expanded", "false");
  });
  document.getElementById("cafeCustomTime").hidden = true;
  document.getElementById("cafeCustomMinutes").value = "30";
  document.querySelectorAll(".book-option").forEach((option, index) => {
    option.classList.toggle("selected", index === 0);
    option.setAttribute("aria-expanded", "false");
  });
  document.getElementById("librarySummary").textContent =
    "1 book = 15 minutes of focused reading";
  document.getElementById("libraryNext").disabled = false;
  const drinkButtons = document.querySelectorAll("#drinkGrid .drink");
  drinkButtons.forEach(button => {
    button.classList.toggle("selected", button.dataset.drink === chosenDrink);
  });
  document.querySelectorAll(".bakery-treat").forEach(button => {
    button.classList.toggle("selected", button.dataset.treat === chosenTreat);
  });
  const drinkNext = document.getElementById("drinkNext");
  if (drinkNext) {
    drinkNext.disabled = false;
    drinkNext.textContent = "next";
  }
  syncDrinkDisplay();
  if (document.getElementById("goalInput")) {
    document.getElementById("goalInput").value = "write your goal";
  }
  updateTime();
}
function openShop(shopName) {
  const destinations = {
    cafe: "order",
    library: "library",
    arcade: "arcade",
    bakery: "bakery",
    recordStore: "recordStore"
  };
  if (shopName === "cafe") {
    sessionType = "cafe";
    document.getElementById("sizeBack").dataset.back = "order";
  } else if (shopName === "bakery") {
    sessionType = "bakery";
    document.getElementById("sizeBack").dataset.back = "bakery";
    setTreat(chosenTreat);
  }
  const target = destinations[shopName] || "welcome";
  show(target);
}
function goToStreetMap() {
  show("welcome");
  const streetScene = document.getElementById("streetScroll");
  if (streetScene) {
    streetScene.scrollTo({ left: 0, behavior: "smooth" });
  }
}
const streetShops = document.querySelectorAll(".shop");
if (streetShops.length) {
  streetShops.forEach(shop => {
    shop.addEventListener("click", () => {
      openShop(shop.dataset.shop);
    });
    shop.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openShop(shop.dataset.shop);
      }
    });
  });
}
const streetMapBtn = document.getElementById("streetMapBtn");
if (streetMapBtn) {
  streetMapBtn.addEventListener("click", goToStreetMap);
}
document.getElementById("recordCalendarPrev").addEventListener("click", () => {
  calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1);
  selectedCalendarDate = calendarMonth;
  renderRecordCalendar();
});
document.getElementById("recordCalendarNext").addEventListener("click", () => {
  calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1);
  selectedCalendarDate = calendarMonth;
  renderRecordCalendar();
});
document.getElementById("calendarEventForm").addEventListener("submit", event => {
  event.preventDefault();
  const input = document.getElementById("calendarEventInput");
  const text = input.value.trim();
  if (!text) {
    input.value = "";
    input.reportValidity();
    return;
  }
  const key = getCalendarDateKey(selectedCalendarDate);
  if (!calendarEvents[key]) {
    calendarEvents[key] = [];
  }
  calendarEvents[key].push({ text, completed: false });
  saveCalendarEvents();
  renderRecordCalendar();
  input.value = "";
  input.focus();
});
const openSettingsBtn = document.getElementById("openSettingsBtn");
if (openSettingsBtn) {
  openSettingsBtn.addEventListener("click", () => {
    document.getElementById("settingsNameInput").value = getSavedName();
    document.getElementById("streetThemeSelect").value = streetThemes.includes(cafeProfile.streetTheme)
      ? cafeProfile.streetTheme
      : defaultProfile.streetTheme;
    show("settings");
  });
}
const musicToggle = document.getElementById("musicToggle");
if (musicToggle) {
  musicToggle.addEventListener("click", toggleMusic);
}
const librarySummary = document.getElementById("librarySummary");
const libraryButtons = document.querySelectorAll(".book-option");
function updateLibrarySelection(button) {
  if (!button) {
    return;
  }
  const books = Number(button.dataset.books);
  const minutes = Number(button.dataset.minutes);
  libraryButtons.forEach(option => {
    option.classList.toggle("selected", option === button);
    option.setAttribute("aria-expanded", "false");
  });
  chosenMinutes = minutes;
  chosenBooks = books;
  remaining = minutes * 60;
  updateTime();
  if (librarySummary) {
    librarySummary.textContent = `${books} book${books > 1 ? "s" : ""} = ${minutes} minutes of focused reading`;
  }
}
function isValidCustomMinutes(input) {
  const minutes = Number(input.value);
  return input.value.trim() !== "" &&
    Number.isInteger(minutes) &&
    minutes >= Number(input.min) &&
    minutes <= Number(input.max);
}
if (libraryButtons.length) {
  libraryButtons.forEach(button => {
    button.addEventListener("click", () => {
      libraryNext.disabled = false;
      libraryButtons.forEach(option => option.setAttribute("aria-expanded", "false"));
      updateLibrarySelection(button);
    });
  });
}
const libraryNext = document.getElementById("libraryNext");
if (libraryNext) {
  libraryNext.addEventListener("click", () => {
    const selectedBooks = document.querySelector(".book-option.selected");
    const books = Number(selectedBooks?.dataset.books || 1);
    const minutes = Number(selectedBooks?.dataset.minutes || 15);
    chosenMinutes = minutes;
    chosenBooks = books;
    sessionType = "library";
    remaining = minutes * 60;
    updateTime();
    document.getElementById("receiptDrink").textContent =
      `${books} BOOK${books > 1 ? "S" : ""}`;
    document.getElementById("receiptHeading").textContent = "READING FOR";
    document.getElementById("orderNumber").textContent = orderNo;
    show("name");
  });
}
document
  .querySelectorAll("#drinkGrid .drink")
  .forEach(button => {
    button.addEventListener("click", () => {
      setDrink(button.dataset.drink);
    });
  });
document.querySelectorAll(".bakery-treat").forEach(button => {
  button.addEventListener("click", () => {
    setTreat(button.dataset.treat);
  });
});
const drinkNext = document.getElementById("drinkNext");
if (drinkNext) {
  drinkNext.addEventListener("click", () => {
    if (!chosenDrink) {
      return;
    }
    sessionType = "cafe";
    show("size");
  });
}
const bakeryNext = document.getElementById("bakeryNext");
if (bakeryNext) {
  bakeryNext.addEventListener("click", () => {
    sessionType = "bakery";
    document.getElementById("sizeBack").dataset.back = "bakery";
    show("size");
  });
}
document
  .querySelectorAll(".size-option")
  .forEach(button => {
    button.addEventListener("click", () => {
      const isCustom = button.dataset.custom === "true";
      document
        .querySelectorAll(".size-option")
        .forEach(option => {
          option.classList.toggle("selected", option === button);
          option.setAttribute("aria-expanded", String(option === button && isCustom));
        });
      document.getElementById("cafeCustomTime").hidden = !isCustom;
      if (isCustom) {
        updateCafeCustomTime();
        document.getElementById("cafeCustomMinutes").focus();
      } else {
        chosenMinutes = Number(button.dataset.minutes);
        document.getElementById("sizeNext").disabled = false;
      }
    });
  });
function updateCafeCustomTime() {
  const input = document.getElementById("cafeCustomMinutes");
  const valid = isValidCustomMinutes(input);
  document.getElementById("sizeNext").disabled = !valid;
  if (valid) {
    chosenMinutes = Number(input.value);
  }
}
document.getElementById("cafeCustomMinutes").addEventListener("input", () => {
  if (document.querySelector('.size-option[data-custom="true"]').classList.contains("selected")) {
    updateCafeCustomTime();
  }
});
const sizeNext = document.getElementById("sizeNext");
if (sizeNext) {
  sizeNext.addEventListener("click", () => {
    const customSizeSelected = document.querySelector('.size-option[data-custom="true"]').classList.contains("selected");
    if (customSizeSelected && !isValidCustomMinutes(document.getElementById("cafeCustomMinutes"))) {
      document.getElementById("cafeCustomMinutes").focus();
      return;
    }
    let sizeName;
    if (chosenMinutes === 25) {
      sizeName = "TALL";
    } else if (chosenMinutes === 45) {
      sizeName = "GRANDE";
    } else if (chosenMinutes === 60) {
      sizeName = "VENTI";
    } else if (customSizeSelected) {
      sizeName = `YOUR OWN CUP · ${chosenMinutes} MIN`;
    } else {
      sizeName = "UNLIMITED";
    }
    document.getElementById("receiptHeading").textContent =
      sessionType === "bakery" ? "TREAT FOR" : "DRINK FOR";
    document.getElementById("receiptDrink").textContent = sessionType === "bakery"
      ? `${chosenTreat.toUpperCase()} · ${sizeName}`
      : `1X ${sizeName} ${chosenDrink.toUpperCase()}`;
    document.getElementById("orderNumber").textContent = orderNo;
    show("name");
  });
}
document
  .querySelectorAll(".back-link")
  .forEach(button => {
    button.addEventListener("click", () => {
      show(button.dataset.back);
    });
  });
const settingsForm = document.getElementById("settingsForm");
if (settingsForm) {
  settingsForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = document.getElementById("settingsNameInput").value.trim();
    const streetTheme = document.getElementById("streetThemeSelect").value;
    cafeProfile = {
      ...cafeProfile,
      name,
      streetTheme
    };
    saveProfile();
    applyProfileToUI();
    applyStreetTheme();
    show("welcome");
  });
}
const startBtn = document.getElementById("startBtn");
if (startBtn) {
  startBtn.addEventListener("click", () => {
    const enteredName = document.getElementById("nameInput").value.trim();
    const name = enteredName || getSavedName() || "friend";
    if (enteredName) {
      cafeProfile.name = enteredName;
      saveProfile();
    }
    document.getElementById("goalName").value = name;
    syncFocusTableDisplay();
    updateTaskDisplay();
    remaining = chosenMinutes === 0 ? 0 : chosenMinutes * 60;
    updateTime();
    show("focus");
    startTimer();
    if (chosenMinutes === 0) {
      document.getElementById("timer").textContent = "∞";
    }
  });
}
const pauseBtn = document.getElementById("pauseBtn");
if (pauseBtn) {
  pauseBtn.addEventListener("click", () => {
    if (chosenMinutes === 0) {
      return;
    }
    paused = !paused;
    pauseBtn.textContent = paused ? "▶" : "Ⅱ";
  });
}
const resetBtn = document.getElementById("resetBtn");
if (resetBtn) {
  resetBtn.addEventListener("click", () => {
    remaining = chosenMinutes * 60;
    updateTime();
    if (chosenMinutes === 0) {
      document.getElementById("timer").textContent = "∞";
    }
  });
}
const focusMode = document.getElementById("focusMode");
if (focusMode) {
  focusMode.addEventListener("click", () => {
    const goalInput = document.getElementById("goalInput");
    if (goalInput) {
      goalInput.focus();
    }
  });
}
const rewardBack = document.getElementById("rewardBack");
if (rewardBack) {
  rewardBack.addEventListener("click", () => {
    resetSessionFlow();
    show(getSelectionScreen());
  });
}
document.querySelectorAll(".reward-option").forEach(button => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    const chosen = action === "stretch"
      ? "stretch"
      : action === "walk"
        ? "walk"
        : "tea refill";
    button.textContent = `${chosen} ✓`;
    setTimeout(() => {
      resetSessionFlow();
      show(getSelectionScreen());
    }, 300);
  });
});
function createTicTacToeGame() {
  const cells = [...document.querySelectorAll(".ttt-cell")];
  const status = document.getElementById("tttStatus");
  let board = Array(9).fill("");
  let isFinished = false;
  let isComputerTurn = false;
  let computerMoveTimeout = null;
  const moveOrder = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  const winningLines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  function updateBoard() {
    cells.forEach((cell, index) => {
      cell.textContent = board[index];
      cell.disabled = !!board[index] || isFinished || isComputerTurn;
    });
  }
  function getWinner() {
    for (const [a, b, c] of winningLines) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return board[a];
      }
    }
    return "";
  }
  function checkWinner() {
    const winner = getWinner();
    if (winner) {
      isFinished = true;
      status.textContent = winner === "X" ? "you win!" : "computer wins!";
      updateBoard();
      return true;
    }
    if (board.every(Boolean)) {
      isFinished = true;
      status.textContent = "draw game";
      updateBoard();
      return true;
    }
    return false;
  }
  function minimax(turn, alpha, beta) {
    const winner = getWinner();
    if (winner === "O") return 1;
    if (winner === "X") return -1;
    if (board.every(Boolean)) return 0;

    if (turn === "O") {
      let bestScore = -Infinity;
      for (const index of moveOrder) {
        if (board[index]) continue;
        board[index] = "O";
        bestScore = Math.max(bestScore, minimax("X", alpha, beta));
        board[index] = "";
        alpha = Math.max(alpha, bestScore);
        if (beta <= alpha) break;
      }
      return bestScore;
    }

    let bestScore = Infinity;
    for (const index of moveOrder) {
      if (board[index]) continue;
      board[index] = "X";
      bestScore = Math.min(bestScore, minimax("O", alpha, beta));
      board[index] = "";
      beta = Math.min(beta, bestScore);
      if (beta <= alpha) break;
    }
    return bestScore;
  }
  function findComputerMove() {
    let bestScore = -Infinity;
    let bestMove = -1;
    for (const index of moveOrder) {
      if (board[index]) continue;
      board[index] = "O";
      const score = minimax("X", -Infinity, Infinity);
      board[index] = "";
      if (score > bestScore) {
        bestScore = score;
        bestMove = index;
      }
    }
    return bestMove;
  }
  function handleCellClick(event) {
    const index = Number(event.currentTarget.dataset.index);
    if (board[index] || isFinished || isComputerTurn) {
      return;
    }
    board[index] = "X";
    updateBoard();
    if (checkWinner()) {
      return;
    }
    isComputerTurn = true;
    status.textContent = "computer's turn";
    updateBoard();
    computerMoveTimeout = setTimeout(() => {
      computerMoveTimeout = null;
      board[findComputerMove()] = "O";
      isComputerTurn = false;
      updateBoard();
      if (!checkWinner()) {
        status.textContent = "your turn";
      }
    }, 300);
  }
  cells.forEach(cell => {
    cell.addEventListener("click", handleCellClick);
  });
  function reset() {
    clearTimeout(computerMoveTimeout);
    computerMoveTimeout = null;
    board = Array(9).fill("");
    isFinished = false;
    isComputerTurn = false;
    status.textContent = "your turn";
    updateBoard();
  }
  document.querySelector('[data-game="ttt"]').addEventListener("click", reset);
  updateBoard();
}
function createMemoryGame() {
  const board = document.getElementById("memoryBoard");
  const status = document.getElementById("memoryStatus");
  const symbols = ["☕", "📚", "🎮", "🎧", "🧠", "✨", "🌙", "🍵"];
  let deck = [];
  let flipped = [];
  let matched = 0;
  let lockBoard = false;
  function shuffle(array) {
    return [...array].sort(() => Math.random() - 0.5);
  }
  function reset() {
    deck = shuffle([...symbols, ...symbols]);
    flipped = [];
    matched = 0;
    lockBoard = false;
    board.innerHTML = "";
    deck.forEach((symbol, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "memory-card";
      button.dataset.symbol = symbol;
      button.dataset.index = String(index);
      button.textContent = "?";
      button.addEventListener("click", () => {
        if (lockBoard || button.classList.contains("matched") || flipped.includes(index)) {
          return;
        }
        button.textContent = symbol;
        button.classList.add("revealed");
        flipped.push(index);
        if (flipped.length === 2) {
          const [firstIndex, secondIndex] = flipped;
          const firstCard = board.querySelectorAll(".memory-card")[firstIndex];
          const secondCard = board.querySelectorAll(".memory-card")[secondIndex];
          if (firstCard.dataset.symbol === secondCard.dataset.symbol) {
            firstCard.classList.add("matched");
            secondCard.classList.add("matched");
            matched += 2;
            status.textContent = "nice match!";
            flipped = [];
            if (matched === deck.length) {
              status.textContent = "all pairs found!";
            }
          } else {
            lockBoard = true;
            status.textContent = "try again";
            setTimeout(() => {
              firstCard.textContent = "?";
              secondCard.textContent = "?";
              firstCard.classList.remove("revealed");
              secondCard.classList.remove("revealed");
              flipped = [];
              lockBoard = false;
              status.textContent = "find all the pairs";
            }, 650);
          }
        }
      });
      board.appendChild(button);
    });
  }
  document.querySelector('[data-game="memory"]').addEventListener("click", reset);
  reset();
}
function createBlockBlastGame() {
  const boardElement = document.getElementById("blockBoard");
  const trayElement = document.getElementById("blockTray");
  const status = document.getElementById("blockStatus");
  const scoreElement = document.getElementById("blockScore");
  const boardSize = 8;
  const colors = ["#e9a23b", "#57b6c1", "#9580d0", "#e77991"];
  const shapeTemplates = [
    { name: "single block", cells: [[0, 0]] },
    { name: "two-block line", cells: [[0, 0], [0, 1]] },
    { name: "vertical three-block line", cells: [[0, 0], [1, 0], [2, 0]] },
    { name: "horizontal three-block line", cells: [[0, 0], [0, 1], [0, 2]] },
    { name: "square", cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
    { name: "corner", cells: [[0, 0], [1, 0], [1, 1]] },
    { name: "long corner", cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
    { name: "tee", cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
    { name: "zigzag", cells: [[0, 0], [0, 1], [1, 1], [1, 2]] },
    { name: "four-block line", cells: [[0, 0], [0, 1], [0, 2], [0, 3]] }
  ];
  let board;
  let pieces;
  let selectedPieceIndex;
  let score;
  let gameOver;
  let statusMessage;
  let activePointerId;
  let dragGhost;

  function makePieces() {
    return Array.from({ length: 3 }, () => {
      const template = shapeTemplates[Math.floor(Math.random() * shapeTemplates.length)];
      const color = colors[Math.floor(Math.random() * colors.length)];
      return { ...template, color };
    });
  }
  function canPlace(piece, row, column) {
    return piece.cells.every(([rowOffset, columnOffset]) => {
      const targetRow = row + rowOffset;
      const targetColumn = column + columnOffset;
      return targetRow >= 0 &&
        targetRow < boardSize &&
        targetColumn >= 0 &&
        targetColumn < boardSize &&
        board[targetRow][targetColumn] === null;
    });
  }
  function hasAvailablePlacement(piece) {
    for (let row = 0; row < boardSize; row += 1) {
      for (let column = 0; column < boardSize; column += 1) {
        if (canPlace(piece, row, column)) {
          return true;
        }
      }
    }
    return false;
  }
  function renderBoard() {
    boardElement.replaceChildren();
    board.forEach((row, rowIndex) => {
      row.forEach((color, columnIndex) => {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "block-cell";
        cell.disabled = gameOver;
        cell.dataset.row = String(rowIndex);
        cell.dataset.column = String(columnIndex);
        cell.classList.toggle("filled", color !== null);
        cell.setAttribute(
          "aria-label",
          `${color === null ? "Empty" : "Filled"} square, row ${rowIndex + 1}, column ${columnIndex + 1}`
        );
        if (color !== null) {
          cell.style.backgroundColor = color;
        }
        cell.addEventListener("click", event => {
          if (event.detail === 0 && selectedPieceIndex !== undefined) {
            placePiece(rowIndex, columnIndex);
          }
        });
        boardElement.appendChild(cell);
      });
    });
  }
  function selectPiece(index, keyboard = false) {
    selectedPieceIndex = index;
    statusMessage = keyboard
      ? `selected ${pieces[index].name}; press Enter on a square to place`
      : `drag ${pieces[index].name} onto the board`;
    status.textContent = statusMessage;
    trayElement.querySelectorAll(".block-piece").forEach((button, buttonIndex) => {
      button.setAttribute("aria-pressed", String(buttonIndex === index));
    });
  }
  function clearDropPreview() {
    boardElement.querySelectorAll(".drop-preview, .drop-preview-invalid").forEach(cell => {
      cell.classList.remove("drop-preview", "drop-preview-invalid");
    });
  }
  function showDropPreview(event, piece) {
    clearDropPreview();
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const cell = target && target.closest(".block-cell");
    if (!cell || !boardElement.contains(cell)) {
      return;
    }
    const row = Number(cell.dataset.row);
    const column = Number(cell.dataset.column);
    const isValid = canPlace(piece, row, column);
    piece.cells.forEach(([rowOffset, columnOffset]) => {
      const targetRow = row + rowOffset;
      const targetColumn = column + columnOffset;
      if (targetRow < 0 || targetRow >= boardSize || targetColumn < 0 || targetColumn >= boardSize) {
        return;
      }
      const previewCell = boardElement.children[targetRow * boardSize + targetColumn];
      previewCell.classList.add(isValid ? "drop-preview" : "drop-preview-invalid");
    });
  }
  function moveDragGhost(event) {
    if (!dragGhost) {
      return;
    }
    dragGhost.style.left = `${event.clientX - 6}px`;
    dragGhost.style.top = `${event.clientY - 6}px`;
  }
  function clearDrag() {
    document.removeEventListener("pointermove", handlePointerMove);
    document.removeEventListener("pointerup", handlePointerUp);
    document.removeEventListener("pointercancel", handlePointerCancel);
    if (dragGhost) {
      dragGhost.remove();
      dragGhost = null;
    }
    activePointerId = undefined;
    clearDropPreview();
  }
  function handlePointerMove(event) {
    if (event.pointerId !== activePointerId) {
      return;
    }
    event.preventDefault();
    moveDragGhost(event);
    showDropPreview(event, pieces[selectedPieceIndex]);
  }
  function handlePointerUp(event) {
    if (event.pointerId !== activePointerId) {
      return;
    }
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const cell = target && target.closest(".block-cell");
    const isBoardCell = cell && boardElement.contains(cell);
    const row = isBoardCell ? Number(cell.dataset.row) : -1;
    const column = isBoardCell ? Number(cell.dataset.column) : -1;
    clearDrag();
    if (isBoardCell) {
      placePiece(row, column);
      return;
    }
    selectedPieceIndex = undefined;
    statusMessage = "drop the shape on the board";
    renderTray();
    status.textContent = statusMessage;
  }
  function handlePointerCancel(event) {
    if (event.pointerId !== activePointerId) {
      return;
    }
    clearDrag();
    selectedPieceIndex = undefined;
    statusMessage = "drag a shape onto the board";
    renderTray();
    status.textContent = statusMessage;
  }
  function renderTray() {
    trayElement.replaceChildren();
    pieces.forEach((piece, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "block-piece";
      button.draggable = false;
      button.disabled = gameOver || piece === null;
      button.setAttribute("aria-pressed", String(index === selectedPieceIndex));
      button.setAttribute("aria-label", piece ? `Select ${piece.name}` : "Piece used");
      if (piece) {
        button.addEventListener("pointerdown", event => {
          if (gameOver || event.button !== 0 || activePointerId !== undefined) {
            return;
          }
          event.preventDefault();
          selectPiece(index);
          activePointerId = event.pointerId;
          dragGhost = button.querySelector(".block-piece-preview").cloneNode(true);
          dragGhost.className = "block-drag-ghost";
          dragGhost.setAttribute("aria-hidden", "true");
          document.body.appendChild(dragGhost);
          moveDragGhost(event);
          document.addEventListener("pointermove", handlePointerMove);
          document.addEventListener("pointerup", handlePointerUp);
          document.addEventListener("pointercancel", handlePointerCancel);
        });
        button.addEventListener("click", event => {
          if (!gameOver && event.detail === 0) {
            selectPiece(index, true);
          }
        });
      }
      const preview = document.createElement("span");
      preview.className = "block-piece-preview";
      preview.setAttribute("aria-hidden", "true");
      for (let row = 0; row < 4; row += 1) {
        for (let column = 0; column < 4; column += 1) {
          const block = document.createElement("span");
          block.className = "block-piece-cell";
          const isFilled = piece && piece.cells.some(
            ([rowOffset, columnOffset]) => rowOffset === row && columnOffset === column
          );
          if (isFilled) {
            block.classList.add("filled");
            block.style.backgroundColor = piece.color;
          }
          preview.appendChild(block);
        }
      }
      button.appendChild(preview);
      trayElement.appendChild(button);
    });
  }
  function render() {
    renderBoard();
    renderTray();
    scoreElement.textContent = String(score);
    status.textContent = statusMessage;
  }
  function placePiece(row, column) {
    if (gameOver) {
      return;
    }
    if (selectedPieceIndex === undefined) {
      statusMessage = "choose a shape first";
      render();
      return;
    }
    const piece = pieces[selectedPieceIndex];
    if (!piece || !canPlace(piece, row, column)) {
      statusMessage = "that shape won't fit there — try another spot";
      render();
      return;
    }
    piece.cells.forEach(([rowOffset, columnOffset]) => {
      board[row + rowOffset][column + columnOffset] = piece.color;
    });
    pieces[selectedPieceIndex] = null;
    selectedPieceIndex = undefined;

    const fullRows = board
      .map((cells, index) => cells.every(color => color !== null) ? index : -1)
      .filter(index => index !== -1);
    const fullColumns = Array.from({ length: boardSize }, (_, columnIndex) =>
      board.every(rowCells => rowCells[columnIndex] !== null) ? columnIndex : -1
    ).filter(index => index !== -1);
    fullRows.forEach(rowIndex => {
      board[rowIndex].fill(null);
    });
    fullColumns.forEach(columnIndex => {
      board.forEach(rowCells => {
        rowCells[columnIndex] = null;
      });
    });

    const clearedLines = fullRows.length + fullColumns.length;
    score += piece.cells.length + clearedLines * 10;
    statusMessage = clearedLines
      ? `cleared ${clearedLines} line${clearedLines === 1 ? "" : "s"}!`
      : "nice placement";

    if (pieces.every(availablePiece => availablePiece === null)) {
      pieces = makePieces();
    }
    if (!pieces.some(availablePiece => availablePiece && hasAvailablePlacement(availablePiece))) {
      gameOver = true;
      statusMessage = `no moves left — final score ${score}; reset to play again`;
    }
    render();
  }
  function reset() {
    board = Array.from({ length: boardSize }, () => Array(boardSize).fill(null));
    pieces = makePieces();
    selectedPieceIndex = undefined;
    score = 0;
    gameOver = false;
    statusMessage = "drag a shape onto the board";
    render();
  }

  document.querySelector('[data-game="blockblast"]').addEventListener("click", reset);
  reset();
}
createTicTacToeGame();
createMemoryGame();
createBlockBlastGame();
loadCalendarEvents();
loadProfile();
applyProfileToUI();
applyTimeOfDayTheme();
applyStreetTheme();
resetSessionFlow();
updateTaskDisplay();
if (localStorage.getItem(profileKey) === null) {
  saveProfile();
}