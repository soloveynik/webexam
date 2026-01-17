// === Конфигурация API ===
const API_BASE = "https://edu.std-900.ist.mospolytech.ru/labs/api";
const API_KEY = "3663b9d0-84a0-4d30-98e7-9bef5974e786";

// === Элементы страницы ===
const menuEl = document.getElementById("menu");
const navBtns = document.querySelectorAll("#nav button");
const slots = document.querySelectorAll(".slot");
const priceEl = document.getElementById("price");

let activeSlot = null;
let dishes = [];

// === Словарь категорий ===
const categoryMap = {
  "main-course": "main",
  salad: "starter",
  soup: "soup",
  drink: "drink",
  dessert: "dessert",
};

// === Уведомление ===
function showNotify(message) {
  const notify = document.getElementById("notify");
  const text = document.getElementById("notify-text");
  const ok = document.getElementById("notify-ok");
  text.textContent = message;
  notify.classList.remove("hidden");
  const close = () => {
    notify.classList.add("hidden");
    ok.removeEventListener("click", close);
  };
  ok.addEventListener("click", close);
}

// === Загрузка блюд с сервера ===
async function loadDishes() {
  try {
    const res = await fetch(`${API_BASE}/dishes?api_key=${API_KEY}`);
    if (!res.ok) throw new Error("Ошибка загрузки данных с сервера");
    dishes = await res.json();
    dishes.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    renderMenu();
    restoreCombo();
  } catch (err) {
    console.error(err);
    showNotify("Не удалось загрузить блюда с сервера!");
  }
}

// === Сохранение выбора в localStorage ===
function saveToLocalStorage() {
  const order = {};
  slots.forEach((slot) => {
    if (slot.dataset.item) order[slot.dataset.type] = slot.dataset.item;
  });
  localStorage.setItem("comboOrder", JSON.stringify(order));
}

// === Восстановление выбора из localStorage ===
function restoreCombo() {
  const saved = JSON.parse(localStorage.getItem("comboOrder") || "{}");
  Object.entries(saved).forEach(([type, keyword]) => {
    const dish = dishes.find((d) => d.keyword === keyword);
    const slot = [...slots].find((s) => s.dataset.type === type);
    if (dish && slot) {
      slot.dataset.item = dish.keyword;
      slot.textContent = dish.name;
      slot.classList.add("filled");
    }
  });
  updatePrice();
}

// === Создание карточки блюда ===
function createCard(dish) {
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = `
    <img src="${dish.image}" alt="${dish.name}">
    <h3>${dish.name}</h3>
    <p>${dish.price} ₽</p>
    <button>Выбрать</button>
  `;

  card.querySelector("button").addEventListener("click", () => {
    if (!activeSlot) {
      showNotify("Сначала выберите слот в комбо!");
      return;
    }

    const catFromAPI = categoryMap[dish.category];
    if (activeSlot.dataset.type !== catFromAPI) {
      showNotify("Это блюдо нельзя поместить в этот раздел!");
      return;
    }

    activeSlot.dataset.item = dish.keyword;
    activeSlot.textContent = dish.name;
    activeSlot.classList.add("filled");

    saveToLocalStorage();
    updatePrice();
  });

  return card;
}
// === Отрисовка меню ===
function renderMenu() {
  menuEl.innerHTML = "";
  const cats = ["soup", "main", "starter", "dessert", "drink"];

  cats.forEach((cat) => {
    const section = document.createElement("section");
    section.className = "menu-section";
    section.dataset.cat = cat;
    if (cat !== "soup") section.classList.add("hidden");

    const row = document.createElement("div");
    row.className = "cards-row";

    dishes
      .filter((d) => categoryMap[d.category] === cat)
      .forEach((d) => row.append(createCard(d)));

    section.append(row);
    menuEl.append(section);
  });
}

// === Навигация между категориями ===
navBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    navBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const cat = btn.dataset.cat;
    document.querySelectorAll(".menu-section").forEach((sec) => {
      sec.classList.toggle("hidden", sec.dataset.cat !== cat);
    });
  });
});

// === Выбор слота для блюда ===
slots.forEach((slot) => {
  slot.addEventListener("click", () => {
    slots.forEach((s) => s.classList.remove("selected"));
    slot.classList.add("selected");
    activeSlot = slot;
  });
});

// === Пересчёт общей стоимости ===
function updatePrice() {
  const saved = JSON.parse(localStorage.getItem("comboOrder") || "{}");
  let total = 0;
  for (let key in saved) {
    const dish = dishes.find((d) => d.keyword === saved[key]);
    if (dish) total += dish.price;
  }
  priceEl.textContent = total;

  const checkoutPanel = document.getElementById("checkout-panel");
  if (checkoutPanel) checkoutPanel.style.display = total ? "block" : "none";
}

// === Фильтрация блюд ===
function applyFilters() {
  const min = parseFloat(document.getElementById("price-min")?.value) || 0;
  const max =
    parseFloat(document.getElementById("price-max")?.value) || Infinity;
  const discountOnly = document.getElementById("discount")?.checked || false;

  const checkedCategories = Array.from(
    document.querySelectorAll("#filters-form input[name=category]:checked"),
  ).map((cb) => cb.value);

  const filtered = dishes.filter((dish) => {
    const cat = categoryMap[dish.category];
    const inCategory =
      !checkedCategories.length || checkedCategories.includes(cat);
    const inPrice = dish.price >= min && dish.price <= max;
    const discountOk = !discountOnly || dish.old_price;
    return inCategory && inPrice && discountOk;
  });

  renderFilteredMenu(filtered);
}

function renderFilteredMenu(filtered) {
  menuEl.innerHTML = "";
  filtered.forEach((d) => menuEl.append(createCard(d)));
}

document.getElementById("filters-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  applyFilters();
});

// === Инициализация ===
loadDishes();
