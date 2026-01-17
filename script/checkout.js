// === Конфигурация API ===
const API_BASE = "https://edu.std-900.ist.mospolytech.ru/labs/api";
const API_KEY = "3663b9d0-84a0-4d30-98e7-9bef5974e786";

let dishes = [];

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

// === Загрузка блюд ===
async function loadDishes() {
  try {
    const res = await fetch(`${API_BASE}/dishes?api_key=${API_KEY}`);
    if (!res.ok) throw new Error("Ошибка загрузки блюд");

    dishes = await res.json();
    renderOrder();
  } catch (err) {
    console.error(err);
    showNotify("Ошибка загрузки блюд: " + err.message);
  }
}

// === Доставка (из ТЗ экзамена) ===
function calculateDeliveryCost() {
  const now = new Date();
  let deliveryCost = 200; // базовая стоимость

  const day = now.getDay(); // 0 - воскресенье, 6 - суббота
  const hour = now.getHours();

  // выходные
  if (day === 0 || day === 6) {
    deliveryCost += 300;
  } else {
    // будни вечером после 18:00
    if (hour >= 18) deliveryCost += 200;
  }

  return deliveryCost;
}

// === Получить блюдо по категории (slot) ===
function getDishByCategory(cat) {
  const saved = JSON.parse(localStorage.getItem("comboOrder") || "{}");
  const keyword = saved[cat];
  return dishes.find((d) => d.keyword === keyword) || null;
}

// === Отрисовка выбранных блюд ===
function renderOrder() {
  const orderList = document.getElementById("order-list");
  const saved = JSON.parse(localStorage.getItem("comboOrder") || "{}");

  orderList.innerHTML = "";

  // если пусто
  if (Object.keys(saved).length === 0) {
    orderList.innerHTML = `Ничего не выбрано. <a href="index.html">Собрать ланч</a>`;
    document.getElementById("price").textContent = 0;
    return;
  }

  let total = 0;

  for (let [type, keyword] of Object.entries(saved)) {
    const dish = dishes.find((d) => d.keyword === keyword);
    if (!dish) continue;

    total += dish.price;

    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <img src="${dish.image}" alt="${dish.name}">
      <h3>${dish.name}</h3>
      <p>${dish.price} ₽</p>
      <button type="button">Удалить</button>
    `;

    // удаление
    card.querySelector("button").addEventListener("click", () => {
      delete saved[type];
      localStorage.setItem("comboOrder", JSON.stringify(saved));
      renderOrder();
    });

    orderList.append(card);
  }

  // + доставка
  const delivery = calculateDeliveryCost();
  const totalWithDelivery = total + delivery;

  document.getElementById("price").textContent = totalWithDelivery;
}

// === Отправка заказа (POST) ===
document.getElementById("order-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const saved = JSON.parse(localStorage.getItem("comboOrder") || "{}");

  // если пусто
  if (!Object.keys(saved).length) {
    showNotify("Выберите блюда перед оформлением заказа!");
    return;
  }

  // собираем данные для API
  const data = {
    full_name: e.target.username.value,
    phone: e.target.phone.value,
    email: e.target.email?.value || "noemail@example.com",
    delivery_address: e.target.address?.value || "г. Москва",
    delivery_type: "now",
    comment: "Заказ с сайта",

    soup_id: getDishByCategory("soup")?.id || null,
    main_course_id: getDishByCategory("main")?.id || null,
    salad_id: getDishByCategory("starter")?.id || null,
    dessert_id: getDishByCategory("dessert")?.id || null,
    drink_id: getDishByCategory("drink")?.id || null,
  };

  console.log("Отправляем заказ:", data);

  try {
    const res = await fetch(`${API_BASE}/orders?api_key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (!res.ok) throw new Error(result.error || "Ошибка оформления");

    showNotify("✅ Заказ успешно оформлен!");
    localStorage.removeItem("comboOrder");

    // редирект в историю заказов
    setTimeout(() => (window.location = "orders.html"), 1500);
  } catch (err) {
    showNotify("❌ Не удалось оформить заказ: " + err.message);
  }
});

// === Запуск ===
loadDishes();
