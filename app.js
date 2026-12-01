// Вісім слотів кабінетів на плані: 0 = 100/200/300/400, 7 = 107/207/307/407.
// Перша цифра номера — поверх, остання — номер кабінету в ряду.
const SLOTS = [
  { door: 162,   center: 179.5 },
  { door: 254,   center: 273.5 },
  { door: 346,   center: 366   },
  { door: 437,   center: 458.5 },
  { door: 530,   center: 549.5 },
  { door: 622,   center: 640.5 },
  { door: 714,   center: 732.5 },
  { door: 804,   center: 823.5 }
];

const FLOORS = [1, 2, 3, 4];

// Лінія стіни коридору на плані: y = 178.07 + 0.01058·x
const WALL_BASE = 178.07;
const WALL_SLOPE = 0.01058;

const wallY = (x) => WALL_BASE + WALL_SLOPE * x;
const corrY = (x) => wallY(x) - 8;  // вісь коридору
const doorY = (x) => wallY(x) + 16; // точка входу в кабінет

const svg = document.getElementById('plan');
const fromSel = document.getElementById('from');
const toSel = document.getElementById('to');
const routeGroup = document.getElementById('routeGroup');
const route = document.getElementById('route');
const routeCase = document.getElementById('routeCase');
const dotStart = document.getElementById('dotStart');
const dotEnd = document.getElementById('dotEnd');
const hint = document.getElementById('hint');
const chipFrom = document.getElementById('chipFrom');
const chipTo = document.getElementById('chipTo');
const floorTitle = document.getElementById('floorTitle');
const floorRange = document.getElementById('floorRange');
const floorButtons = Array.from(document.querySelectorAll('.floor-btn'));

const state = {
  floor: 1,
  from: 0,
  to: 7,
  pickMode: 'from'
};

const roomId = (floor, slot) => floor * 100 + slot;

function syncSelects() {
  fromSel.value = String(state.from);
  toSel.value = String(state.to);
}

function renderOptions() {
  const options = SLOTS.map((_, slot) => {
    const id = roomId(state.floor, slot);
    return `<option value="${slot}">Кабінет ${id}</option>`;
  }).join('');

  fromSel.innerHTML = options;
  toSel.innerHTML = options;
  syncSelects();
}

function renderBadges() {
  svg.querySelectorAll('.badge').forEach((badge) => {
    const slot = Number(badge.dataset.slot);
    const id = roomId(state.floor, slot);
    const text = badge.querySelector('text');
    if (text) text.textContent = id;
    badge.setAttribute('aria-label', `Кабінет ${id}`);
  });
}

function renderFloorMeta() {
  const first = roomId(state.floor, 0);
  const last = roomId(state.floor, 7);

  floorTitle.textContent = state.floor;
  floorRange.textContent = `${first}–${last}`;
  document.title = `Маршрути ${state.floor}-го поверху — корпуси «А» і «Б»`;
  svg.setAttribute('aria-label', `План ${state.floor}-го поверху з кабінетами ${first}–${last}`);

  floorButtons.forEach((btn) => {
    const active = Number(btn.dataset.floor) === state.floor;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function setHint(text, isError = false) {
  hint.textContent = text;
  hint.classList.toggle('error', isError);
}

function clearHighlights() {
  svg.querySelectorAll('.room-hit, .badge').forEach((el) => {
    el.classList.remove('start', 'end');
  });
}

function highlight(slot, role) {
  svg.querySelectorAll(`[data-slot="${slot}"]`).forEach((el) => {
    el.classList.add(role);
  });
}

function drawRoute(animate = true) {
  const fromSlot = state.from;
  const toSlot = state.to;
  const fromRoom = roomId(state.floor, fromSlot);
  const toRoom = roomId(state.floor, toSlot);

  clearHighlights();
  chipFrom.textContent = fromRoom;
  chipTo.textContent = toRoom;

  if (fromSlot === toSlot) {
    routeGroup.classList.add('hidden');
    highlight(fromSlot, 'start');
    setHint(`Початковий і кінцевий кабінети збігаються (${fromRoom}) — оберіть інший кабінет.`, true);
    return;
  }

  const x1 = SLOTS[fromSlot].door;
  const x2 = SLOTS[toSlot].door;
  const r = (n) => Math.round(n * 10) / 10;
  const d = `M ${x1} ${r(doorY(x1))} V ${r(corrY(x1))} L ${x2} ${r(corrY(x2))} V ${r(doorY(x2))}`;

  route.setAttribute('d', d);
  routeCase.setAttribute('d', d);

  dotStart.setAttribute('cx', x1);
  dotStart.setAttribute('cy', r(doorY(x1)));
  dotEnd.setAttribute('cx', x2);
  dotEnd.setAttribute('cy', r(doorY(x2)));

  routeGroup.classList.remove('hidden');
  highlight(fromSlot, 'start');
  highlight(toSlot, 'end');
  setHint(`Маршрут: кабінет ${fromRoom} → кабінет ${toRoom}. Натисніть інший кабінет на плані, щоб змінити маршрут.`);

  if (animate) {
    [routeCase, route].forEach((el) => el.classList.remove('animate'));
    void route.getBBox();
    [routeCase, route].forEach((el) => el.classList.add('animate'));
  }
}

function setFloor(floor) {
  if (!FLOORS.includes(floor) || floor === state.floor) return;
  state.floor = floor;
  renderOptions();
  renderBadges();
  renderFloorMeta();
  drawRoute(false);
}

function swapEnds() {
  const tmp = state.from;
  state.from = state.to;
  state.to = tmp;
  syncSelects();
  drawRoute(false);
}

// Клік по кабінету або номеру на плані
svg.addEventListener('click', (e) => {
  const el = e.target.closest('[data-slot]');
  if (!el) return;
  const slot = Number(el.dataset.slot);

  if (state.pickMode === 'from') {
    if (slot === state.to) state.to = state.from;
    state.from = slot;
    state.pickMode = 'to';
  } else {
    if (slot === state.from) state.from = state.to;
    state.to = slot;
    state.pickMode = 'from';
  }

  syncSelects();
  drawRoute();
});

// Клавіатура: Enter / пробіл на номерах кабінетів
svg.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = e.target.closest('[data-slot]');
  if (!el) return;
  e.preventDefault();
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
});

fromSel.addEventListener('change', () => {
  state.from = Number(fromSel.value);
  drawRoute(false);
});

toSel.addEventListener('change', () => {
  state.to = Number(toSel.value);
  drawRoute(false);
});

floorButtons.forEach((btn) => {
  btn.addEventListener('click', () => setFloor(Number(btn.dataset.floor)));
});

document.getElementById('swap').addEventListener('click', swapEnds);
document.getElementById('go').addEventListener('click', () => drawRoute(true));

// Початковий стан: 1-й поверх, 100 → 107
renderOptions();
renderBadges();
renderFloorMeta();
drawRoute(false);
