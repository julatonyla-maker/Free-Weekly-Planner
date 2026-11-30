/* ==========================================================================
   WEEKLY PLANNER — APP
   --------------------------------------------------------------------------
   1.  Constants & small helpers
   2.  State, saving and loading
   3.  Themes
   4.  Weekly grid (7 day cards)
   5.  Habit tracker rows
   6.  Rendering progress
   7.  Header fields, Save and Clear
   8.  Decoration: hanging vines and falling leaves
   9.  Decoration: cats and pets
   10. Finance
   11. Backup, restore and storage notice
   12. Decoration: koi (Ocean)
   13. Decoration: owls (Black and white / Midnight)
   14. Decoration: music notes (Cozy room)
   15. Decoration: cherry blossom petals (Sakura)
   16. Self-growing text boxes
   ========================================================================== */


/* ==========================================================================
   1. CONSTANTS & SMALL HELPERS
   ========================================================================== */

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STORAGE_KEY = "weekly-planner-v1";
const THEME_KEY = "planner-theme";
const TASKS_PER_DAY = 10;   // text rows in each day card
const HABIT_ROWS = 8;       // fixed number of habit rows

const $ = (selector) => document.querySelector(selector);
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

/** ISO date of this week's Monday. */
function monday() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
}

const DEFAULT_HABITS = ["Water", "Workout", "Read", "Meditate", "Journal", "Sleep 8 hours", "Study", "Walk"];

/** A brand new, empty planner. */
function blank() {
  return {
    start: monday(),
    focus: "",
    reward: "",
    affirm: "",
    tasks: DAY_NAMES.map(() => Array.from({ length: TASKS_PER_DAY }, () => ({ t: "", c: false }))),
    habits: DEFAULT_HABITS.map((n) => ({ n, c: Array(7).fill(false) })),
    fin: { cur: "₱", income: 0, budget: 0, goal: 0, saved: 0, exp: [] }
  };
}


/* ==========================================================================
   2. STATE, SAVING AND LOADING
   ========================================================================== */

let S = blank();

try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.tasks && parsed.habits) S = parsed;
  }
} catch (e) {}

/** Write the whole planner to this device. `flash` shows the "Saved" note. */
function persist(flash) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
    const d = new Date();
    $("#stat").textContent = "Saved on this device at " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    if (flash) say("Saved");
  } catch (e) {
    $("#stat").textContent = "Can’t save here. Your browser is blocking storage. Use Backup to keep a copy.";
  }
}

/** Short message under the buttons that clears itself. */
let sayTimer;
function say(text) {
  $("#msg").textContent = text;
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => ($("#msg").textContent = ""), 2000);
}

/** Debounced save while typing. */
let saveTimer;
function auto() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => persist(false), 120);
}


/* ==========================================================================
   3. THEMES
   Each theme is a named pair: `skin` picks the palette in styles.css and
   `mode` picks light/dark. An empty mode means "follow the device".
   The wallpaper for each skin is backgrounds/<skin>.webp (see styles.css).
   ========================================================================== */

const THEMES = {
  forest:   { skin: "forest", mode: "" },       // follows the device
  cozy:     { skin: "cozy",   mode: "dark" },   // warm pink room
  mono:     { skin: "mono",   mode: "light" },  // black and white
  midnight: { skin: "mono",   mode: "dark" },   // black and white + night sky
  sakura:   { skin: "sakura", mode: "light" },  // pagoda and blossoms
  ocean:    { skin: "ocean",  mode: "light" }   // open water
};

/* Old saved planners used the id "night" for the Cozy room theme. */
const LEGACY_THEME_IDS = { night: "cozy" };

(function themes() {
  const root = document.documentElement;
  const select = $("#theme");

  function applyTheme(id, store) {
    id = LEGACY_THEME_IDS[id] || id;
    if (!THEMES[id]) id = "forest";

    const { skin, mode } = THEMES[id];
    root.dataset.skin = skin;
    if (mode) root.dataset.theme = mode;
    else delete root.dataset.theme;

    select.value = id;

    if (store) {
      try {
        localStorage.setItem(THEME_KEY, JSON.stringify({ id, skin, theme: mode }));
      } catch (e) {}
    }
  }

  let savedId = "forest";
  try {
    const saved = JSON.parse(localStorage.getItem(THEME_KEY) || "null");
    if (saved && saved.id) savedId = saved.id;
  } catch (e) {}

  applyTheme(savedId, false);
  select.addEventListener("change", () => applyTheme(select.value, true));
})();


/* ==========================================================================
   4. WEEKLY GRID (7 day cards, built once)
   ========================================================================== */

const daysEl = $("#days");

DAY_NAMES.forEach((name, d) => {
  const card = document.createElement("article");
  card.className = "day";
  card.innerHTML =
    `<div class="dh">
       <strong>${name}</strong>
       <small id="dd${d}"></small>
       <div class="donut" id="dp${d}"></div>
     </div>
     <div class="tasks" id="tk${d}"></div>
     <div class="ft"><span id="dn${d}"></span><span id="dl${d}"></span></div>`;
  daysEl.appendChild(card);

  const box = card.querySelector(".tasks");
  for (let i = 0; i < TASKS_PER_DAY; i++) {
    const row = document.createElement("div");
    row.className = "t";
    row.innerHTML = `<textarea class="ag sl" rows="1" aria-label="${name} task ${i + 1}"></textarea><input type="checkbox" aria-label="Done">`;

    const text = row.querySelector("textarea");
    const check = row.querySelector("input");

    text.addEventListener("input", () => {
      S.tasks[d][i].t = text.value;
      upd();
      auto();
    });
    check.addEventListener("change", () => {
      S.tasks[d][i].c = check.checked;
      upd();
      auto();
    });

    box.appendChild(row);
  }
});

/* Weekly bar chart skeleton (one bar per day). */
$("#lbls").innerHTML = DAY_NAMES.map((n) => `<span>${n.slice(0, 3)}</span>`).join("");
$("#bars").innerHTML = DAY_NAMES.map((n, d) => `<div class="bar"><i id="bl${d}"></i><b id="bd${d}"></b></div>`).join("");


/* ==========================================================================
   5. HABIT TRACKER ROWS
   ========================================================================== */

const habitsBody = $("#habits");

for (let h = 0; h < HABIT_ROWS; h++) {
  const tr = document.createElement("tr");
  tr.innerHTML =
    `<td><textarea class="ag sl" rows="1" aria-label="Habit ${h + 1}"></textarea></td>` +
    DAY_NAMES.map((n) => `<td><input type="checkbox" aria-label="${n}"></td>`).join("") +
    `<td class="pr"><span class="pb"><b></b></span><span class="pc"></span></td>`;

  tr.querySelector("textarea").addEventListener("input", (e) => {
    S.habits[h].n = e.target.value;
    auto();
  });

  tr.querySelectorAll("input[type=checkbox]").forEach((cb, d) =>
    cb.addEventListener("change", () => {
      S.habits[h].c[d] = cb.checked;
      upd();
      auto();
    })
  );

  habitsBody.appendChild(tr);
}


/* ==========================================================================
   6. RENDERING PROGRESS
   ========================================================================== */

/** Paint a donut ring: `--p` drives the conic gradient, `data-t` the label. */
function setDonut(el, percent) {
  el.style.setProperty("--p", percent);
  el.dataset.t = percent + "%";
}

/** Recalculate every donut, bar and counter from S.tasks / S.habits. */
function upd() {
  const base = new Date(S.start + "T00:00:00");
  let totalTasks = 0;
  let totalDone = 0;

  S.tasks.forEach((day, d) => {
    const filled = day.filter((x) => x.t.trim());
    const done = filled.filter((x) => x.c).length;
    const n = filled.length;
    totalTasks += n;
    totalDone += done;

    const percent = n ? Math.round((done / n) * 100) : 0;
    setDonut($("#dp" + d), percent);

    const date = new Date(base);
    date.setDate(base.getDate() + d);
    $("#dd" + d).textContent = isNaN(date)
      ? ""
      : pad(date.getDate()) + "/" + pad(date.getMonth() + 1) + "/" + date.getFullYear();

    $("#dn" + d).textContent = "Done " + done;
    $("#dl" + d).textContent = "Left " + (n - done);

    const max = Math.max(1, ...S.tasks.map((x) => x.filter((y) => y.t.trim()).length));
    $("#bd" + d).style.height = (done / max) * 100 + "%";
    $("#bl" + d).style.height = ((n - done) / max) * 100 + "%";

    [...$("#tk" + d).children].forEach((row, i) =>
      row.classList.toggle("done", day[i].c && !!day[i].t.trim())
    );
  });

  const overall = totalTasks ? Math.round((totalDone / totalTasks) * 100) : 0;
  setDonut($("#odonut"), overall);
  $("#ocount").textContent = totalDone + " / " + totalTasks + " completed";

  [...habitsBody.children].forEach((tr, h) => {
    const percent = Math.round((S.habits[h].c.filter(Boolean).length / 7) * 100);
    tr.querySelector(".pb b").style.width = percent + "%";
    tr.querySelector(".pc").textContent = percent + "%";
  });
}


/* ==========================================================================
   7. HEADER FIELDS, SAVE AND CLEAR
   ========================================================================== */

["focus", "reward", "affirm"].forEach((key) =>
  $("#" + key).addEventListener("input", (e) => {
    S[key] = e.target.value;
    auto();
  })
);

$("#start").addEventListener("change", (e) => {
  S.start = e.target.value || monday();
  upd();
  auto();
});

$("#save").addEventListener("click", () => persist(true));

/* Clearing needs two taps so it can't happen by accident. */
let clearArmed = false;
let clearTimer;

$("#clear").addEventListener("click", (e) => {
  if (!clearArmed) {
    clearArmed = true;
    e.target.textContent = "Tap again to clear";
    clearTimer = setTimeout(() => {
      clearArmed = false;
      e.target.textContent = "Clear";
    }, 3000);
    return;
  }
  clearTimeout(clearTimer);
  clearArmed = false;
  e.target.textContent = "Clear";
  S = blank();
  fill();
  persist(false);
  say("Cleared");
});

/** Push the current state into every input on the page. */
function fill() {
  $("#start").value = S.start;
  $("#focus").value = S.focus;
  $("#reward").value = S.reward;
  $("#affirm").value = S.affirm;

  S.tasks.forEach((day, d) => {
    [...$("#tk" + d).children].forEach((row, i) => {
      const text = row.querySelector("textarea");
      const check = row.querySelector("input");
      text.value = day[i].t;
      check.checked = day[i].c;
    });
  });

  [...habitsBody.children].forEach((tr, h) => {
    tr.querySelector("textarea").value = S.habits[h].n;
    tr.querySelectorAll("input[type=checkbox]").forEach((cb, d) => (cb.checked = S.habits[h].c[d]));
  });

  upd();
  if (window.growAll) growAll();
}

fill();


/* ==========================================================================
   8. DECORATION: HANGING VINES AND FALLING LEAVES
   ========================================================================== */

(function vines() {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const leafColours = ["#3f8f3a", "#6fb04a", "#2f7a4a", "#a6c95a"];
  const box = $("#vines");

  function make(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    return el;
  }

  /** One vine: a curved stem, leaves along it, blossoms every few leaves. */
  function vine(length, wobble, position, flip, withBlossoms) {
    const svg = make("svg", {
      viewBox: "0 0 120 " + length,
      class: "vine" + (flip ? " r" : "") + (withBlossoms ? " xv" : "")
    });
    if (flip) svg.style.right = position;
    else svg.style.left = position;

    const stem = make("path", {
      d: `M14 0 C ${34 + wobble} ${length * .25}, ${-6 - wobble} ${length * .5}, 18 ${length * .72} S 34 ${length * .92}, 22 ${length}`,
      fill: "none",
      stroke: "#2f6b3a",
      "stroke-width": 2.5,
      "stroke-linecap": "round"
    });
    svg.appendChild(stem);
    box.appendChild(svg);

    const total = stem.getTotalLength();

    for (let i = 1; i <= 16; i++) {
      const point = stem.getPointAtLength((total * i) / 16.5);
      const side = i % 2 ? 1 : -1;
      svg.appendChild(
        make("ellipse", {
          cx: point.x + side * 7,
          cy: point.y,
          rx: 9,
          ry: 4.5,
          fill: leafColours[i % 4],
          transform: `rotate(${side * 35 + (i % 3) * 10} ${point.x} ${point.y})`
        })
      );
    }

    for (const i of [3, 6, 9, 12, 15]) {
      const point = stem.getPointAtLength((total * i) / 16.5);
      const side = i % 2 ? -1 : 1;
      const group = make("g", { class: "bl", transform: `translate(${point.x + side * 10} ${point.y + 3})` });
      for (let k = 0; k < 5; k++) {
        group.appendChild(
          make("ellipse", {
            cx: 0,
            cy: -3.6,
            rx: 2.6,
            ry: 3.4,
            fill: k % 2 ? "#ffc4d8" : "#ffb0cb",
            transform: `rotate(${k * 72})`
          })
        );
      }
      group.appendChild(make("circle", { r: 1.3, fill: "#fff2a8" }));
      svg.appendChild(group);
    }
  }

  try {
    vine(210, 0, "0", false);
    vine(120, 10, "9%", false);
    vine(170, 6, "0", true);
    vine(105, 14, "9%", true);
    vine(150, 4, "17%", false, 1);
    vine(95, 12, "4%", false, 1);
    vine(185, 8, "13%", false, 1);
    vine(115, 2, "22%", false, 1);
    vine(140, 16, "17%", true, 1);
    vine(90, 6, "4%", true, 1);
    vine(175, 10, "13%", true, 1);
    vine(110, 14, "22%", true, 1);
  } catch (e) {}

  /* 14 falling leaves. */
  const fall = $("#fall");
  const colours = ["#e8604c", "#f2c94c", "#8fcf5a", "#4aa84a", "#e89a4c"];
  for (let i = 0; i < 14; i++) {
    const leaf = document.createElement("i");
    leaf.style.cssText =
      `left:${Math.random() * 100}%;` +
      `--s:${10 + Math.random() * 9}px;` +
      `--d:${14 + Math.random() * 12}s;` +
      `--dl:-${Math.random() * 20}s;` +
      `--x:${Math.random() * 160 - 80}px;` +
      `background:${colours[i % 5]}`;
    fall.appendChild(leaf);
  }
})();


/* ==========================================================================
   9. DECORATION: CATS AND PETS
   The cats stroll along the bottom and pounce on falling leaves.
   The same sprite holds a fox (Sakura) and a bunny (Cozy room), shown per theme.
   ========================================================================== */

(function pets() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;

  const box = $("#pets");
  const fall = $("#fall");
  const WIDTH = 56;
  const colours = ["#2b2233", "#d98a3f", "#8b8f99"];

  const CAT_SVG = '<svg viewBox="0 0 60 40" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><g class="fox tl"><path d="M14 28 C4 32 -0 22 3 13 C4.5 8 8 5 11.5 4 C10 10 12.5 15 15 18.5 C16.5 22 16 26 14 28Z"/><path d="M11.5 4 C8 5 5 8 3.3 12.8 C6.5 12 9.5 9.5 11 7Z" fill="#fffaf3"/></g><path class="tl ct" d="M11 21 C0 19 0 8 7 4" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><g class="lg b"><rect x="14" y="24" width="4" height="14" rx="2"/><rect x="38" y="24" width="4" height="14" rx="2"/></g><ellipse class="ct" cx="28" cy="20" rx="17" ry="9"/><g class="lg a"><rect x="20" y="24" width="4" height="14" rx="2"/><rect x="43" y="24" width="4" height="14" rx="2"/></g><circle class="ct" cx="47" cy="14" r="8"/><path class="ct" d="M41 9 L43 1 L47 7Z M47 7 L52 1 L54 10Z"/><circle class="ct" cx="50" cy="13" r="1.4" fill="#f2e98a"/><g class="fox"><ellipse cx="25" cy="24" rx="15.5" ry="10.5"/><ellipse cx="27" cy="30" rx="9" ry="4.2" fill="#fffaf3" opacity=".95"/><g class="hd"><path d="M36.5 12 L37 1.2 L45.5 7.6Z M47.5 7.6 L56 1.2 L56.5 12Z"/><path d="M38.7 9 L39 4.2 L43 7.4Z M50 7.4 L54 4.2 L54.3 9Z" fill="#ffb3c8"/><ellipse cx="46.5" cy="17" rx="11.2" ry="9.4"/><path d="M35.4 18.5 C37 22.5 41 26 46.5 26 C52 26 56 22.5 57.6 18.5 C55 20 51.5 20 49.5 18.4 C48.4 17.6 44.6 17.6 43.5 18.4 C41.5 20 38 20 35.4 18.5Z" fill="#fffaf3"/><g class="ey"><circle cx="41.6" cy="16" r="2.7" fill="#2b1520"/><circle cx="51.4" cy="16" r="2.7" fill="#2b1520"/><circle cx="40.7" cy="14.9" r="1" fill="#fff"/><circle cx="50.5" cy="14.9" r="1" fill="#fff"/><circle cx="42.4" cy="17" r=".5" fill="#fff" opacity=".8"/><circle cx="52.2" cy="17" r=".5" fill="#fff" opacity=".8"/></g><ellipse cx="37.8" cy="20.4" rx="2.2" ry="1.3" fill="#ff8fb3" opacity=".65"/><ellipse cx="55.2" cy="20.4" rx="2.2" ry="1.3" fill="#ff8fb3" opacity=".65"/><path d="M45.3 19.2 Q46.5 18.3 47.7 19.2 Q46.5 20.6 45.3 19.2Z" fill="#2b1520"/><path d="M43.6 21.3 Q46.5 23.8 49.4 21.3" fill="none" stroke="#2b1520" stroke-width="1" stroke-linecap="round"/></g></g><g class="bun"><g class="bd"><path class="tl" d="M12 31 C2 31 0 19 6 12" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/><g class="lg b"><rect x="15" y="31" width="5" height="8" rx="2.5"/><rect x="36" y="31" width="5" height="8" rx="2.5"/></g><ellipse cx="26" cy="28" rx="15.5" ry="8.8"/><path d="M20 20.8 Q21.2 24.5 20 27.8 M26 20 Q27.2 24 26 28 M32 20.8 Q33.2 24.5 32 27.8" stroke-width="2" stroke="#000" stroke-opacity=".14" fill="none" stroke-linecap="round"/><g class="lg a"><rect x="22" y="31" width="5" height="8" rx="2.5"/><rect x="41" y="31" width="5" height="8" rx="2.5"/></g><g class="hd"><g class="er"><path d="M39 16 L40 5 L46 11.2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M41 12.6 L41.3 8 L44.4 10.9Z" fill="#ffb3c8"/></g><g class="er e2"><path d="M48 11.2 L54 5 L55 16Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M49.6 10.9 L52.7 8 L53 12.6Z" fill="#ffb3c8"/></g><ellipse cx="47" cy="21.2" rx="10.6" ry="9"/><path d="M47 12.6 V15.8 M43.6 13.3 L44.5 16 M50.4 13.3 L49.5 16" stroke-width="1.5" stroke="#000" stroke-opacity=".14" fill="none" stroke-linecap="round"/><ellipse cx="47" cy="25.6" rx="4.7" ry="3.1" fill="#fffaf3"/><g class="ey"><circle cx="42.2" cy="20.4" r="3" fill="#2b1520"/><circle cx="51.8" cy="20.4" r="3" fill="#2b1520"/><circle cx="41.2" cy="19.3" r="1.1" fill="#fff"/><circle cx="50.8" cy="19.3" r="1.1" fill="#fff"/><circle cx="43.2" cy="21.6" r=".55" fill="#fff" opacity=".8"/><circle cx="52.8" cy="21.6" r=".55" fill="#fff" opacity=".8"/></g><ellipse cx="38.4" cy="24.4" rx="2.3" ry="1.3" fill="#ff8fb3" opacity=".7"/><ellipse cx="55.6" cy="24.4" rx="2.3" ry="1.3" fill="#ff8fb3" opacity=".7"/><path d="M45.8 23.7 Q47 22.8 48.2 23.7 Q47 25.1 45.8 23.7Z" fill="#ff7fa3"/><path d="M47 24.9 V25.7 M44.8 26 Q46 27.3 47 25.7 Q48 27.3 49.2 26" fill="none" stroke="#7a3f5f" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/><path d="M37.6 24.6 L32.8 23.6 M37.8 26.2 L33 27.6 M56.4 24.6 L59.6 23.8 M56.2 26.2 L59.6 27" fill="none" stroke="#7a3f5f" stroke-opacity=".55" stroke-width=".7" stroke-linecap="round"/><path d="M39.2 27.6 Q47 32.8 54.8 27.6" fill="none" stroke="#ff7aa6" stroke-width="2.2" stroke-linecap="round"/><circle cx="47" cy="31.2" r="1.9" fill="#ffd95a" stroke="#d9a520" stroke-width=".5"/></g></g></g></svg>';

  const rnd = (a, b) => a + Math.random() * (b - a);

  const cats = colours.map((colour, i) => {
    const wrap = document.createElement("div");
    wrap.className = "cat";
    wrap.style.color = colour;
    wrap.innerHTML = CAT_SVG;
    box.appendChild(wrap);

    return {
      wrap,
      sprite: wrap.firstElementChild,
      x: rnd(20, Math.max(40, innerWidth - 80)),
      targetX: 0,
      dir: 1,
      mode: "sit",
      timer: rnd(.2, 1.5),
      cooldown: 0,
      speed: 46 + i * 16
    };
  });

  /** Jump at a leaf and kick it off the screen. */
  function pounce(cat, leaf) {
    cat.mode = "pounce";
    cat.cooldown = 4;
    cat.wrap.classList.remove("walk");

    const dir = cat.dir;
    const facing = (extra) => `scaleX(${dir}) ${extra}`;
    cat.sprite
      .animate(
        [
          { transform: facing("translateY(0)") },
          { transform: facing("translateY(-56px) rotate(-14deg)"), offset: .45 },
          { transform: facing("translateY(0)") }
        ],
        { duration: 650, easing: "ease-out" }
      )
      .onfinish = () => {
        cat.mode = "sit";
        cat.timer = rnd(1, 2.5);
      };

    const rect = leaf.getBoundingClientRect();
    const kicked = leaf.cloneNode();
    kicked.style.animation = "none";
    kicked.style.left = rect.left + "px";
    kicked.style.top = rect.top + "px";
    fall.appendChild(kicked);

    kicked
      .animate(
        [
          { transform: "translate(0,0) rotate(0)" },
          { transform: `translate(${dir * 50}px,-90px) rotate(200deg)`, offset: .4 },
          { transform: `translate(${dir * 90}px,${innerHeight - rect.top + 30}px) rotate(420deg)` }
        ],
        { duration: 1400, easing: "ease-in-out" }
      )
      .onfinish = () => kicked.remove();

    leaf.style.visibility = "hidden";
    setTimeout(() => (leaf.style.visibility = ""), 1600);
  }

  let last = performance.now();

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;

    const leaves = [...fall.querySelectorAll("i")].filter(
      (l) => l.style.visibility !== "hidden" && l.style.animation !== "none"
    );

    cats.forEach((cat) => {
      /* Cats stay put on the Ocean and mono themes. */
      if (["ocean", "mono"].includes(document.documentElement.dataset.skin)) return;

      cat.cooldown -= dt;
      cat.timer -= dt;
      const centreX = cat.x + WIDTH / 2;

      if (cat.mode !== "pounce" && cat.cooldown <= 0) {
        let closest = null;
        let closestDistance = 420;

        leaves.forEach((leaf) => {
          const rect = leaf.getBoundingClientRect();
          if (rect.top > innerHeight - 200 && rect.top < innerHeight - 20) {
            const distance = Math.abs(rect.left - centreX);
            if (distance < closestDistance) {
              closestDistance = distance;
              closest = leaf;
            }
          }
        });

        if (closest) {
          const rect = closest.getBoundingClientRect();
          cat.mode = "chase";
          cat.targetX = rect.left - WIDTH / 2;
          if (Math.abs(rect.left - centreX) < 24 && rect.top > innerHeight - 115) {
            pounce(cat, closest);
            return;
          }
        } else if (cat.mode === "chase") {
          cat.mode = "sit";
          cat.timer = rnd(.5, 1.5);
        }
      }

      if (cat.mode === "sit" && cat.timer <= 0) {
        cat.mode = "walk";
        cat.targetX = rnd(10, Math.max(40, innerWidth - WIDTH - 10));
      }

      if (cat.mode === "walk" || cat.mode === "chase") {
        const dx = cat.targetX - cat.x;
        if (Math.abs(dx) > 4) {
          cat.dir = dx > 0 ? 1 : -1;
          cat.x += cat.dir * (cat.mode === "chase" ? cat.speed * 2.2 : cat.speed) * dt;
          cat.wrap.classList.add("walk");
        } else {
          cat.wrap.classList.remove("walk");
          if (cat.mode === "walk") {
            cat.mode = "sit";
            cat.timer = rnd(1, 3);
          }
        }
      }

      cat.x = Math.max(0, Math.min(innerWidth - WIDTH, cat.x));
      cat.wrap.style.transform = `translateX(${cat.x}px)`;
      if (cat.mode !== "pounce") cat.sprite.style.transform = `scaleX(${cat.dir})`;
    });

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();


/* ==========================================================================
   10. FINANCE
   Income, budget, savings goal and the dated expense list.
   ========================================================================== */

(function finance() {
  S.fin = S.fin || blank().fin;

  const CATEGORIES = ["Food", "Transport", "Bills", "Shopping", "Health", "Fun", "Other"];
  const ICONS = { Food: "🍽️", Transport: "🚌", Bills: "💡", Shopping: "🛍️", Health: "💊", Fun: "🎮", Other: "📦" };

  const fin = () => S.fin;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const money = (n) =>
    esc(fin().cur) + (+n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  $("#fcat").innerHTML = CATEGORIES.map((c) => `<option>${c}</option>`).join("");
  $("#fdate").value = iso(new Date());

  /* The five number/text fields all write straight into S.fin. */
  const FIELDS = [["fcur", "cur"], ["finc", "income"], ["fbud", "budget"], ["fgoal", "goal"], ["fsaved", "saved"]];
  FIELDS.forEach(([id, key]) =>
    $("#" + id).addEventListener("input", (e) => {
      fin()[key] = key === "cur" ? e.target.value : parseFloat(e.target.value) || 0;
      render();
      auto();
    })
  );

  function addExpense() {
    const amount = parseFloat($("#famt").value);
    const message = $("#fmsg");

    if (!(amount > 0)) {
      message.textContent = "Enter an amount above 0.";
      $("#famt").focus();
      return;
    }

    message.textContent = "";
    fin().exp.push({
      d: $("#fdate").value,
      n: $("#fnote").value.trim(),
      c: $("#fcat").value,
      a: amount
    });

    $("#famt").value = "";
    $("#fnote").value = "";
    render();
    auto();
    $("#fnote").focus();
  }

  $("#fadd").addEventListener("click", addExpense);
  ["fnote", "famt"].forEach((id) =>
    $("#" + id).addEventListener("keydown", (e) => {
      if (e.key === "Enter") addExpense();
    })
  );

  $("#flist").addEventListener("click", (e) => {
    const button = e.target.closest(".x");
    if (!button) return;
    fin().exp.splice(+button.dataset.i, 1);
    render();
    auto();
  });

  function fillFinanceFields() {
    FIELDS.forEach(([id, key]) => {
      $("#" + id).value = key === "cur" ? fin()[key] : fin()[key] || "";
    });
  }

  function dayLabel(value) {
    const date = new Date(value + "T00:00:00");
    if (isNaN(date)) return "No date";
    return (
      DAY_NAMES[(date.getDay() + 6) % 7] +
      " " +
      pad(date.getDate()) +
      "/" +
      pad(date.getMonth() + 1) +
      (value === iso(new Date()) ? " (today)" : "")
    );
  }

  function render() {
    const f = fin();
    const spent = f.exp.reduce((sum, e) => sum + e.a, 0);
    const left = f.budget - spent;

    $("#fstats").innerHTML =
      `<div><span>Money in</span><b>${money(f.income)}</b></div>` +
      `<div><span>Money spent</span><b>${money(spent)}</b></div>` +
      `<div><span>${left < 0 ? "Over budget by" : "Left to spend"}</span><b>${money(Math.abs(left))}</b></div>` +
      `<div><span>Money left from income</span><b>${money(f.income - spent)}</b></div>`;

    setDonut($("#fdonut"), f.budget > 0 ? Math.min(100, Math.round((spent / f.budget) * 100)) : 0);
    $("#fdc").textContent = f.budget > 0 ? "of budget spent" : "Set a weekly budget";

    const savings = f.goal > 0 ? Math.min(100, Math.round((f.saved / f.goal) * 100)) : 0;
    $("#fsb").style.width = savings + "%";
    $("#fsp").innerHTML = f.goal > 0 ? money(f.saved) + " of " + money(f.goal) + " (" + savings + "%)" : "Set a savings goal";

    const totals = CATEGORIES.map((c) => f.exp.filter((e) => e.c === c).reduce((sum, e) => sum + e.a, 0));
    const biggest = Math.max(...totals, 1);
    $("#fcats").innerHTML = CATEGORIES.map(
      (c, i) =>
        `<div class="cr"><span>${c}</span><span class="pb"><b style="width:${(totals[i] / biggest) * 100}%"></b></span><span class="pc">${money(totals[i])}</span></div>`
    ).join("");

    /* Expense list, grouped by day. */
    const list = $("#flist");
    if (!f.exp.length) {
      list.innerHTML = '<div class="msg">No expenses yet. Fill in the form above and press Add expense.</div>';
    } else {
      const groups = {};
      f.exp.forEach((e, i) => {
        const key = e.d || "";
        (groups[key] = groups[key] || []).push([e, i]);
      });

      list.innerHTML = Object.keys(groups)
        .sort()
        .reverse()
        .map((day) => {
          const rows = groups[day];
          const dayTotal = rows.reduce((sum, [e]) => sum + e.a, 0);
          return (
            `<div class="dg"><div class="dh2"><span>${esc(dayLabel(day))}</span><span>Total ${money(dayTotal)}</span></div>` +
            rows
              .map(
                ([e, i]) =>
                  `<div class="er"><span>${ICONS[e.c] || ""}</span><span class="en" data-i="${i}"></span><span class="ec">${esc(e.c)}</span><b>${money(e.a)}</b><button class="x" data-i="${i}" aria-label="Delete expense">✕</button></div>`
              )
              .join("") +
            `</div>`
          );
        })
        .join("");

      /* Notes are set as text so they can never inject markup. */
      list.querySelectorAll(".en").forEach((el) => (el.textContent = f.exp[+el.dataset.i].n || "No note"));
    }

    /* Daily allowance advice. */
    const start = new Date(S.start + "T00:00:00");
    const today = new Date(iso(new Date()) + "T00:00:00");
    const dayIndex = Math.floor((today - start) / 864e5);
    const daysLeft = dayIndex < 0 ? 7 : dayIndex > 6 ? 0 : 7 - dayIndex;

    let advice;
    let tone = "";
    if (!f.budget) {
      advice = "Set a weekly budget on the left and you’ll see how much you can spend each day.";
    } else if (left < 0) {
      advice = `You’re over budget by ${money(-left)}. Try to hold off on extra spending.`;
      tone = " bad";
    } else {
      advice =
        `You’ve spent ${money(spent)} of your ${money(f.budget)} budget. You can still spend ${money(left)}` +
        (daysLeft > 0 ? `, about ${money(left / daysLeft)} a day for the next ${daysLeft} day${daysLeft > 1 ? "s" : ""}.` : ".");
      tone = spent / f.budget > .8 ? " warn" : " ok";
    }
    $("#fsay").className = "say" + tone;
    $("#fsay").innerHTML = advice;
  }

  /* Wrap the shared fill() so a restore also refreshes the finance panel. */
  const fillBeforeFinance = fill;
  fill = function () {
    fillBeforeFinance();
    fillFinanceFields();
    render();
  };

  fillFinanceFields();
  render();
})();


/* ==========================================================================
   11. BACKUP, RESTORE AND STORAGE NOTICE
   ========================================================================== */

(function backup() {
  const status = $("#stat");

  try {
    localStorage.setItem("pl-test", "1");
    localStorage.removeItem("pl-test");
    status.textContent = localStorage.getItem(STORAGE_KEY)
      ? "Your saved week was loaded."
      : "Your entries save automatically on this device.";
  } catch (e) {
    status.textContent = "Can’t save here. Your browser is blocking storage. Use Backup to keep a copy.";
  }

  addEventListener("pagehide", () => persist(false));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) persist(false);
  });

  const box = $("#bkbox");
  const area = $("#bkt");

  $("#bk").addEventListener("click", () => {
    const opening = box.style.display === "none";
    box.style.display = opening ? "grid" : "none";
    if (opening) area.value = JSON.stringify({ v: 1, S });
  });

  $("#bkc").addEventListener("click", () => {
    area.value = JSON.stringify({ v: 1, S });
    area.select();
    (navigator.clipboard ? navigator.clipboard.writeText(area.value) : Promise.reject()).then(
      () => say("Backup copied"),
      () => {
        try {
          document.execCommand("copy");
          say("Backup copied");
        } catch (e) {
          say("Select the text and copy it");
        }
      }
    );
  });

  $("#bkr").addEventListener("click", () => {
    try {
      const parsed = JSON.parse(area.value);
      if (!parsed || !parsed.S || !parsed.S.tasks || !parsed.S.habits) throw 0;
      S = parsed.S;
      S.fin = S.fin || blank().fin;
      fill();
      persist(true);
      say("Restored");
    } catch (e) {
      say("That backup code isn’t valid");
    }
  });
})();


/* ==========================================================================
   12. DECORATION: KOI (Ocean)
   Fish swim along the bottom and pop the rising bubbles.
   ========================================================================== */

(function koi() {
  const root = document.documentElement;
  const fall = $("#fall");
  const layer = document.createElement("div");
  layer.className = "koi-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const KOI_SVG = '<svg viewBox="0 0 80 36" xmlns="http://www.w3.org/2000/svg"><g class="kt"><path d="M18 18 C8 8 2 6 0 3 C3 12 3 24 0 33 C2 30 8 28 18 18Z" fill="currentColor" opacity=".85"/></g><path d="M16 18 C22 6 40 4 56 9 C68 12 74 16 76 18 C74 20 68 25 56 27 C40 32 22 30 16 18Z" fill="currentColor"/><path d="M34 8 C38 1 46 1 50 8Z" fill="currentColor" opacity=".8"/><path d="M52 24 C50 33 44 34 42 31 C46 30 48 27 48 24Z" fill="currentColor" opacity=".8"/><path d="M26 12 C33 7 39 11 37 16 C32 19 26 17 26 12Z" fill="#fff" opacity=".92"/><path d="M44 20 C51 17 55 22 50 25 C46 27 42 24 44 20Z" fill="#fff" opacity=".92"/><circle cx="66" cy="15" r="1.9" fill="#1a1a1a"/></svg>';

  const rnd = (a, b) => a + Math.random() * (b - a);
  const colours = ["#ff7a3d", "#e23d3d", "#f2b33d"];

  const fish = colours.map((colour, i) => {
    const el = document.createElement("div");
    const width = 64 + i * 12;
    el.className = "koi";
    el.style.cssText = `color:${colour};width:${width}px;bottom:${6 + i * 20}px`;
    el.innerHTML = KOI_SVG;
    layer.appendChild(el);

    return {
      el,
      sprite: el.firstElementChild,
      width,
      x: rnd(0, Math.max(10, innerWidth - width)),
      dir: i % 2 ? -1 : 1,
      speed: rnd(26, 58),
      phase: rnd(0, 6),
      cooldown: 0
    };
  });

  /** Ring animation when a fish reaches a bubble. */
  function pop(bubble) {
    const rect = bubble.getBoundingClientRect();
    const ring = document.createElement("i");
    ring.style.cssText =
      `position:fixed;left:${rect.left}px;top:${rect.top}px;` +
      `width:${rect.width}px;height:${rect.height}px;` +
      `border:1.5px solid rgba(255,255,255,.9);border-radius:50%;pointer-events:none;z-index:8`;
    document.body.appendChild(ring);

    ring
      .animate(
        [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(2.4)", opacity: 0 }],
        { duration: 450 }
      )
      .onfinish = () => ring.remove();

    bubble.style.visibility = "hidden";
    setTimeout(() => (bubble.style.visibility = ""), 2500);
  }

  let last = performance.now();
  let clock = 0;

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    clock += dt;

    if (root.dataset.skin === "ocean") {
      const bubbles = [...fall.querySelectorAll("i")].filter((b) => b.style.visibility !== "hidden");

      fish.forEach((f) => {
        f.cooldown -= dt;
        f.x += f.dir * f.speed * dt;

        const maxX = Math.max(0, innerWidth - f.width);
        if (f.x > maxX) {
          f.x = maxX;
          f.dir = -1;
        } else if (f.x < 0) {
          f.x = 0;
          f.dir = 1;
        }
        if (Math.random() < dt * .12) f.dir *= -1;

        f.el.style.transform = `translate(${f.x}px,${Math.sin(clock * 1.4 + f.phase) * 6}px)`;
        f.sprite.style.transform = `scaleX(${f.dir})`;

        if (f.cooldown <= 0) {
          for (const bubble of bubbles) {
            const rect = bubble.getBoundingClientRect();
            if (
              Math.abs(rect.left - (f.x + f.width * .8)) < 40 &&
              rect.top > innerHeight - 120 &&
              rect.top < innerHeight - 10
            ) {
              pop(bubble);
              f.cooldown = 1.6;
              break;
            }
          }
        }
      });
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();


/* ==========================================================================
   13. DECORATION: OWLS (Black and white, Midnight)
   Owls perch at the bottom and occasionally fly across. In Midnight the
   owl is swapped for a spinning star.
   ========================================================================== */

(function owls() {
  const root = document.documentElement;
  const layer = document.createElement("div");
  layer.className = "owl-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const OWL_SVG = '<svg viewBox="0 0 48 56" xmlns="http://www.w3.org/2000/svg"><path class="wl" d="M9 22 C0 30 2 44 12 49 C10 40 12 30 15 24Z" fill="currentColor" opacity=".8"/><path class="wr" d="M39 22 C48 30 46 44 36 49 C38 40 36 30 33 24Z" fill="currentColor" opacity=".8"/><ellipse cx="24" cy="30" rx="16" ry="20" fill="currentColor"/><path d="M9 14 L11 1 L20 10Z M39 14 L37 1 L28 10Z" fill="currentColor"/><path d="M15 38 q9 7 18 0 M16 43 q8 6 16 0" fill="none" stroke-width="1.6" stroke-linecap="round" style="stroke:var(--solid)" opacity=".55"/><g class="eyes"><circle cx="17" cy="22" r="7.5" style="fill:var(--solid)"/><circle cx="31" cy="22" r="7.5" style="fill:var(--solid)"/><circle cx="17" cy="22" r="3.4" fill="currentColor"/><circle cx="31" cy="22" r="3.4" fill="currentColor"/></g><path d="M24 25 L20.5 31 L27.5 31Z" fill="#9a9a9a"/><path d="M18 49 v6 M23 49 v6 M28 49 v6 M33 49 v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  const STAR_SVG = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><polygon points="24,3 30,17.5 45.5,18.6 33.6,28.8 37.4,44 24,35.8 10.6,44 14.4,28.8 2.5,18.6 18,17.5" fill="#ffe27a" stroke="#fff6c8" stroke-width="2.4" stroke-linejoin="round"/></svg>';

  const rnd = (a, b) => a + Math.random() * (b - a);
  const WIDTH = 52;

  const owls = [0, 1, 2].map((i) => {
    const el = document.createElement("div");
    const x = rnd(10, Math.max(40, innerWidth - WIDTH - 10));
    el.className = "owl";
    el.style.setProperty("--dl", -i * 2.3 + "s");
    el.style.transform = `translate(${x}px,0)`;
    el.innerHTML = '<div class="bird">' + OWL_SVG + '</div><div class="star">' + STAR_SVG + '</div>';
    layer.appendChild(el);
    return { el, x, busy: false };
  });

  function fly(owl) {
    if (owl.busy) return;
    owl.busy = true;

    const from = owl.x;
    const to = rnd(0, Math.max(10, innerWidth - WIDTH));
    const height = rnd(110, 240);

    owl.el.classList.add("fly");
    owl.el
      .animate(
        [
          { transform: `translate(${from}px,0)` },
          { transform: `translate(${(from + to) / 2}px,${-height}px)`, offset: .5 },
          { transform: `translate(${to}px,0)` }
        ],
        { duration: rnd(2000, 3000), easing: "ease-in-out" }
      )
      .onfinish = () => {
        owl.x = to;
        owl.el.style.transform = `translate(${to}px,0)`;
        owl.el.classList.remove("fly");
        owl.busy = false;
      };
  }

  setInterval(() => {
    if (root.dataset.skin !== "mono" || document.hidden) return;
    if (Math.random() < .55) fly(owls[Math.floor(Math.random() * owls.length)]);
  }, 3500);
})();


/* ==========================================================================
   14. DECORATION: MUSIC NOTES (Cozy room)
   The leaf elements become floating notes.
   ========================================================================== */

(function musicNotes() {
  const notes = ["♪", "♫", "♩", "♬"];
  const palette = ["#ffc2e2", "#d9c2ff", "#bfe3ff", "#fff0a8", "#ffd1b8"];

  document.querySelectorAll("#fall i").forEach((leaf, i) => {
    leaf.textContent = notes[i % 4];
    leaf.style.color = palette[i % 5];
  });
})();


/* ==========================================================================
   15. DECORATION: CHERRY BLOSSOM PETALS (Sakura)
   An extra set of petals that only shows in the Sakura theme.
   ========================================================================== */

(function petals() {
  const fall = $("#fall");
  for (let i = 0; i < 28; i++) {
    const petal = document.createElement("i");
    petal.className = "x";
    petal.style.cssText =
      `left:${Math.random() * 100}%;` +
      `--s:${11 + Math.random() * 10}px;` +
      `--d:${12 + Math.random() * 12}s;` +
      `--dl:-${Math.random() * 20}s;` +
      `--x:${Math.random() * 220 - 110}px`;
    fall.appendChild(petal);
  }
})();


/* ==========================================================================
   16. SELF-GROWING TEXT BOXES
   Single-line boxes drop to a fixed height; every text box grows with its
   content. Enter in a single-line box jumps to the next one.
   ========================================================================== */

(function autoGrow() {
  function grow(textarea) {
    textarea.style.height = "auto";
    const height = textarea.scrollHeight;
    if (height) textarea.style.height = height + "px";
  }

  window.growAll = () => document.querySelectorAll("textarea.ag").forEach(grow);

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!el.matches || !el.matches("textarea.ag")) return;

    /* Single-line boxes never keep a line break. */
    if (el.classList.contains("sl") && /[\r\n]/.test(el.value)) {
      const caret = el.selectionStart;
      el.value = el.value.replace(/\s*[\r\n]+\s*/g, " ");
      try {
        el.setSelectionRange(caret, caret);
      } catch (_) {}
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }

    grow(el);
  });

  document.addEventListener("keydown", (e) => {
    const el = e.target;
    if (e.key !== "Enter" || e.shiftKey || e.isComposing || !el.matches || !el.matches("textarea.sl")) return;

    e.preventDefault();
    const row = el.closest(".t,tr");
    const nextRow = row && row.nextElementSibling;
    const nextBox = nextRow && nextRow.querySelector("textarea");
    if (nextBox) nextBox.focus();
    else el.blur();
  });

  let frameRequest;
  addEventListener("resize", () => {
    cancelAnimationFrame(frameRequest);
    frameRequest = requestAnimationFrame(growAll);
  });
  addEventListener("load", growAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(growAll);
  growAll();
})();
