// The page itself: draws what is in the store and reacts to clicks.
// Every button carries a data-do attribute; the matching function is in ACTIONS.

const $ = (selector) => document.querySelector(selector);
const pressed = (on) => `aria-pressed="${Boolean(on)}"`;
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/* ---------- Small pieces ---------- */

const ICONS = {
  play: "M8 5v14l11-7Z",
  pause: "M8 5v14M16 5v14",
  next: "M6 5l9 7-9 7ZM19 5v14",
  back: "M18 5l-9 7 9 7ZM5 5v14",
  music: "M9 18V6l10-2v11M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0ZM19 15a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Z",
  voice: "M5 10v4h3l5 4V6l-5 4ZM16 9c1.5 1.7 1.5 4.3 0 6M18.5 6.5c3 3 3 8 0 11",
  full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  close: "M6 6l12 12M18 6L6 18",
  down: "M5 9l7 7 7-7",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  check: "M5 13l4 4L19 7",
};

function icon(name) {
  const solid = ["play", "next", "back"].includes(name) ? " solid" : "";
  return `<svg class="icon${solid}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
}

const iconLabel = (name, label) => `${icon(name)}<span class="sr">${escapeHtml(label)}</span>`;

const WAVE = "M-400 0q50-16 100 0" + "t100 0".repeat(15) + "V340H-400Z";
let waterCount = 0;

/** Giant digits that fill like a glass of water. `level` runs from 0 to 1. */
const numberWidth = (text) => [...text].reduce((w, c) => w + (c === ":" ? 80 : c === "1" ? 130 : 176), 24);

function waterNumber(value, level) {
  const id = "water" + ++waterCount;
  const text = String(value);
  const width = numberWidth(text);
  const digits = `x="${width / 2}" y="214" text-anchor="middle"`;
  return `
    <svg class="water" viewBox="0 0 ${width} 222" aria-hidden="true">
      <clipPath id="${id}"><text ${digits}>${text}</text></clipPath>
      <text class="glass" ${digits}>${text}</text>
      <g clip-path="url(#${id})">
        <g class="level" style="transform: translateY(${waterDrop(level)}px)">
          <g class="rise"><path class="wave slow" d="${WAVE}"/><path class="wave" d="${WAVE}"/></g>
        </g>
      </g>
    </svg>`;
}

const waterDrop = (level) => 222 - Math.min(1, Math.max(0, level)) * 222;

/** Changes a number in place, so the water keeps moving instead of pouring in again. */
function pour(box, value, level) {
  const svg = box.querySelector(".water");
  const text = String(value);
  if (!svg) {
    box.innerHTML = waterNumber(text, level);
    return;
  }
  const width = numberWidth(text);
  svg.setAttribute("viewBox", `0 0 ${width} 222`);
  svg.querySelectorAll("text").forEach((t) => {
    t.textContent = text;
    t.setAttribute("x", width / 2);
  });
  svg.querySelector(".level").style.transform = `translateY(${waterDrop(level)}px)`;
}

/** Fills a data-slot, keeping keyboard focus on the button that was used. */
function fill(slot, html) {
  const box = typeof slot === "string" ? $(`[data-slot="${slot}"]`) : slot;
  if (box.lastHtml === html) return;
  const active = document.activeElement;
  const key = box.contains(active) && active !== box ? active.dataset.key : null;
  box.innerHTML = html;
  box.lastHtml = html;
  if (key) box.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
}

/** Attributes for a button: what it does, and a value to do it with. */
const act = (name, value = "") => `data-do="${name}" data-value="${escapeHtml(value)}" data-key="${name}:${escapeHtml(value)}"`;

const photo = (id, cutout) => `<img src="${posePhoto(id, cutout)}" alt="" loading="lazy" draggable="false">`;
const todayKey = () => dayRange(0, 1)[0];
const todaySession = () => {
  const { feeling, minutes, sore } = store.get();
  return buildSession(feeling, minutes, sore);
};

/* ---------- Today ---------- */

function soundButtons(tracks) {
  const { voice, track } = store.get();
  return `
    <button class="round" ${pressed(sound.playing())} ${act("music")} title="Music">${iconLabel("music", "Music")}</button>
    <button class="round" ${pressed(voice)} ${act("voice")} title="Voice guide">${iconLabel("voice", "Voice guide")}</button>
    ${tracks ? `<select class="select" aria-label="Music track" data-change="track" data-key="track">
      ${TRACKS.map((t, i) => `<option value="${i}" ${i === track ? "selected" : ""}>${t.name}</option>`).join("")}
    </select>` : ""}`;
}

function drawToday() {
  const state = store.get();
  const { feeling, minutes, sore } = state;
  const { cover, reason } = getFeeling(feeling);
  const session = todaySession();
  const coverId = session.items.some((i) => i.poseId === cover) ? cover : session.items[0].poseId;

  fill("feelings", FEELINGS.map((f) =>
    `<button class="feeling tone" data-feeling="${f.id}" ${pressed(f.id === feeling)} ${act("feeling", f.id)}>${f.label}</button>`).join(""));
  fill("minutes", MINUTES.map((m) => `<button class="chip" ${pressed(m === minutes)} ${act("minutes", m)}>${m}</button>`).join(""));
  fill("sore", SORE.map((s) => `<button class="chip" ${pressed(sore.includes(s.id))} ${act("sore", s.id)}>${s.label}</button>`).join(""));

  $("#stage").dataset.feeling = feeling;
  pour($('[data-slot="stage-number"]'), minutes, 0.3 + minutes / 60);
  fill("stage-photo", `<img src="${posePhoto(coverId, true)}" alt="${escapeHtml(getPose(coverId).name)} pose">`);
  $("#session-title").textContent = `${session.name}, ${minutes} minutes`;
  $("#session-reason").textContent = reason;

  fill("session-list", session.items.map((item) => `
    <li>
      ${photo(item.poseId)}
      <span><b>${getPose(item.poseId).name}</b>${item.insteadOf ? `<small>Instead of ${getPose(item.insteadOf).name.toLowerCase()}</small>` : ""}</span>
      <span class="count">${holdLabel(item.seconds)}</span>
    </li>`).join(""));

  const planned = plannedSession(state, state.plan[todayKey()]);
  fill("planned", planned ? `
    <section class="planned">
      <p><b>In your plan today:</b> ${escapeHtml(planned.name)}, ${Math.round(sessionSeconds(planned.items) / 60)} minutes</p>
      <button class="button quiet" ${act("start-day", todayKey())}>${icon("play")}Start this one</button>
    </section>` : "");
}

/* ---------- Breathing ---------- */

const breath = { kind: 0, started: 0, timer: 0, label: "", step: -1 };

function drawBreathing() {
  const running = breath.timer !== 0;
  const isFull = $("#breath").classList.contains("is-full");
  fill("breaths", BREATHS.map((b, i) => `<button class="chip" ${pressed(i === breath.kind)} ${act("breath-kind", i)}>${b.label}</button>`).join(""));
  $("#breath-note").textContent = BREATHS[breath.kind].note;
  fill("breath-buttons", `
    <button class="button" ${act("breath")}>${icon(running ? "pause" : "play")}${running ? "Stop" : "Start breathing"}</button>
    <button class="round" ${act("breath-full")} title="Full screen">${isFull ? iconLabel("close", "Leave full screen") : iconLabel("full", "Full screen")}</button>`);
  if (!running) {
    $("#lung").dataset.open = false;
    $("#lung i").style.transitionDuration = "1s";
    $("#breath-step").innerHTML = "<b>Ready</b>";
    $("#breath-round").textContent = "";
  }
}

function breathe() {
  const { steps } = BREATHS[breath.kind];
  const length = steps.reduce((sum, s) => sum + s[1], 0);
  const second = Math.floor((Date.now() - breath.started) / 1000);
  let at = second % length;
  let step = 0;
  while (at >= steps[step][1]) at -= steps[step++][1];
  const [label, count] = steps[step];

  $("#breath-step").innerHTML = `<b>${label}</b><span>${count - at}</span>`;
  $("#breath-round").textContent = "Round " + (Math.floor(second / length) + 1);
  if (step === breath.step) return;
  breath.step = step;
  // Lungs are full after "in" and during the hold that follows it.
  $("#lung i").style.transitionDuration = count + "s";
  $("#lung").dataset.open = label === "Breathe in" || (label === "Hold" && steps[step - 1][0] === "Breathe in");
  if (store.get().voice) sound.speak(label);
}

function stopBreathing() {
  if (!breath.timer) return;
  clearInterval(breath.timer);
  breath.timer = 0;
  sound.hush();
}

function setBreathFull(on) {
  const box = $("#breath");
  if (box.classList.contains("is-full") === on) return;
  box.classList.toggle("is-full", on);
  drawBreathing();
}

/* ---------- Poses ---------- */

let pickedArea = null;

function bodyFigure(shapes) {
  const paths = shapes.map((s) => {
    const part = `<path d="${s.d}" ${s.area ? `class="part${s.area === pickedArea ? " on" : ""}" data-do="area" data-value="${s.area}"` : 'class="limb"'}`;
    return `${part}/>${s.pair ? `${part} transform="translate(120 0) scale(-1 1)"/>` : ""}`;
  });
  return `<svg viewBox="0 0 120 262">${paths.join("")}</svg>`;
}

function drawPoses() {
  const { sore, feeling } = store.get();
  const shown = POSES.filter((p) => !pickedArea || p.helps.includes(pickedArea));
  fill("body", bodyFigure(BODY_FRONT) + bodyFigure(BODY_BACK));
  fill("areas", AREAS.map((a) => `<button class="chip" ${pressed(a.id === pickedArea)} ${act("area", a.id)}>${a.label}</button>`).join(""));
  fill("poses-bar", pickedArea
    ? `<h2>${shown.length} poses for your ${areaLabel(pickedArea).toLowerCase()}</h2><button class="link" ${act("area", pickedArea)}>Show all</button>`
    : `<h2>All ${shown.length} poses</h2>`);
  fill("poses-grid", shown.map((p) => `
    <button class="pose" ${act("pose", p.id)}>
      <span class="tile tone" data-feeling="${feeling}">${photo(p.id, true)}</span>
      <b>${p.name}</b>
      <small>${isSafe(p, sore) ? p.helps.slice(0, 2).map(areaLabel).join(", ") : "Loads a sore spot"}</small>
    </button>`).join(""));
}

function openPose(id) {
  const p = getPose(id);
  const loads = p.loads.map((l) => SORE.find((s) => s.id === l).label).join(", ");
  $("#sheet").innerHTML = `
    <div class="sheet-body">
      <div class="tile tone" data-feeling="${store.get().feeling}"><img src="${posePhoto(id, true)}" alt="${escapeHtml(p.name)} pose"></div>
      <div>
        <h2 id="pose-title">${p.name}</h2>
        <p class="note">${p.sanskrit}</p>
        <ol class="steps">${p.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
        <p class="care"><b>Take care</b>${p.care}</p>
        <dl class="facts">
          <dt>Hold</dt><dd>${holdLabel(p.hold)}${p.sides ? ", both sides together" : ""}</dd>
          <dt>Helps</dt><dd>${p.helps.map(areaLabel).join(", ")}</dd>
          <dt>Loads</dt><dd>${loads || "None of the parts you can mark as sore"}</dd>
        </dl>
        <button class="button" ${act("add-from-sheet", id)}>${icon("plus")}Add to Build</button>
      </div>
    </div>
    <button class="round sheet-close" ${act("close-sheet")}>${iconLabel("close", "Close")}</button>`;
  $("#sheet").showModal();
}

/* ---------- Build ---------- */

function setDraftItems(items) {
  store.set({ draft: { ...store.get().draft, items } });
}

function insertPose(id, at = store.get().draft.items.length) {
  const list = [...store.get().draft.items];
  list.splice(at, 0, { poseId: id, seconds: getPose(id).hold });
  setDraftItems(list);
  $("#build-status").textContent = getPose(id).name + " added";
}

function drawBuild() {
  const { draft, saved, sore } = store.get();
  const { items } = draft;
  const total = sessionSeconds(items);
  const off = items.length ? "" : "disabled";

  fill("build-total", waterNumberStill(Math.round(total / 60), total / 1800) + `<span>${total ? clock(total) + " min" : "minutes"}</span>`);

  fill($("#row"), items.length ? items.map((item, i) => {
    const p = getPose(item.poseId);
    return `
      <li class="slot" data-item="${i}">
        ${photo(p.id)}
        <span class="grip">${icon("grip")}</span>
        <button class="round tiny remove" ${act("remove", i)}>${iconLabel("close", "Remove " + p.name)}</button>
        <b>${p.name}</b>
        ${isSafe(p, sore) ? "" : '<small class="warn">Loads a sore spot</small>'}
        <div class="stepper">
          <button ${act("shorter", i)}>${iconLabel("minus", "Shorter " + p.name)}</button>
          <span class="count">${holdLabel(item.seconds)}</span>
          <button ${act("longer", i)}>${iconLabel("plus", "Longer " + p.name)}</button>
        </div>
        <div class="stepper">
          <button ${i === 0 ? "disabled" : ""} ${act("earlier", i)}>${iconLabel("left", `Move ${p.name} earlier`)}</button>
          <button ${i === items.length - 1 ? "disabled" : ""} ${act("later", i)}>${iconLabel("right", `Move ${p.name} later`)}</button>
        </div>
      </li>`;
  }).join("") : '<li class="empty">Drop your first pose here</li>');

  const name = $("#session-name");
  if (name.value !== draft.name) name.value = draft.name;
  fill("build-buttons", `
    <button class="button" ${off} data-key="save">${draft.id ? "Save changes" : "Save session"}</button>
    <button type="button" class="button quiet" ${off} ${act("start-draft")}>${icon("play")}Start</button>
    ${items.length ? `<button type="button" class="link" ${act("clear-draft")}>Clear</button>` : ""}`);

  $("#saved").hidden = !saved.length;
  fill("saved", saved.map((s) => `
    <li>
      <div class="stack">${s.items.slice(0, 4).map((i) => photo(i.poseId)).join("")}</div>
      <div><b>${escapeHtml(s.name)}</b><small>${s.items.length} poses, ${clock(sessionSeconds(s.items))} min</small></div>
      <button class="round" ${act("start-saved", s.id)}>${iconLabel("play", "Start " + s.name)}</button>
      <button class="link" ${act("edit-saved", s.id)}>Edit</button>
      <button class="link" ${act("delete-saved", s.id)}>Delete</button>
    </li>`).join(""));

  fill("library", POSES.map((p) => `
    <div class="lib" data-pose="${p.id}">
      ${photo(p.id)}
      <span class="grip">${icon("grip")}</span>
      <span><b>${p.name}</b>${isSafe(p, sore) ? `<small>${holdLabel(p.hold)}</small>` : '<small class="warn">Loads a sore spot</small>'}</span>
      <button class="round tiny" ${act("add", p.id)}>${iconLabel("plus", "Add " + p.name)}</button>
    </div>`).join(""));
}

/** Same number, same markup: lets fill() skip drawing it again. */
const stillNumbers = new Map();
function waterNumberStill(value, level) {
  const key = value + "/" + Math.round(level * 1000);
  if (!stillNumbers.has(key)) stillNumbers.set(key, waterNumber(value, level));
  return stillNumbers.get(key);
}

document.addEventListener("pointerdown", (e) => {
  const card = e.target.closest(".lib, .slot");
  if (!card) return;
  // On touch screens only the grip starts a drag, so the page can still scroll.
  const canDrag = e.target.closest(".grip") || (e.pointerType === "mouse" && !e.target.closest("button, input"));
  if (!canDrag) return;
  startDrag(e, {
    card,
    row: $("#row"),
    onDrop: (to) => {
      if (card.dataset.pose) insertPose(card.dataset.pose, to);
      else setDraftItems(moveItem(store.get().draft.items, Number(card.dataset.item), to));
    },
  });
});

/* ---------- Plan ---------- */

const planWeek = () => {
  const state = store.get();
  return dayRange(0, 7).map((day) => {
    const plan = state.plan[day] ?? { ref: "rest", minutes: 15, time: "07:30" };
    return { day, plan, session: plannedSession(state, plan) };
  });
};

const calendarItems = () => planWeek().filter((d) => d.session).map((d) => ({ day: d.day, time: d.plan.time, session: d.session }));

function drawPlan() {
  const { saved } = store.get();
  const option = (value, label, chosen) => `<option value="${escapeHtml(value)}" ${value === chosen ? "selected" : ""}>${escapeHtml(label)}</option>`;
  const busy = calendarItems();
  const total = Math.round(busy.reduce((s, d) => s + sessionSeconds(d.session.items), 0) / 60);
  fill("plan-total", waterNumberStill(total, total / 210));
  $("#save-week").disabled = !busy.length;

  fill("week", planWeek().map(({ day, plan, session }, i) => {
    const feeling = plan.ref.startsWith("feeling:") ? getFeeling(plan.ref.slice(8)) : null;
    const cover = feeling?.cover ?? session?.items[0].poseId;
    const label = dayName(day);
    return `
      <li class="day ${session ? "tone" : "off"}" data-feeling="${feeling?.id ?? "good"}">
        <h2>${i === 0 ? "Today" : label}<small>${dayDate(day)}</small></h2>
        <div class="day-photo">${session ? photo(cover, true) : "<span>Rest day</span>"}</div>
        <select class="select" aria-label="Session on ${label}" data-change="plan-ref" data-day="${day}" data-key="ref:${day}">
          ${option("rest", "Rest day", plan.ref)}
          <optgroup label="By feeling">${FEELINGS.map((f) => option("feeling:" + f.id, f.title, plan.ref)).join("")}</optgroup>
          ${saved.length ? `<optgroup label="My sessions">${saved.map((s) => option("saved:" + s.id, s.name, plan.ref)).join("")}</optgroup>` : ""}
        </select>
        ${session ? `
          <div class="day-row">
            <input class="select" type="time" required aria-label="Time on ${label}" value="${escapeHtml(plan.time)}" data-change="plan-time" data-day="${day}" data-key="time:${day}">
            ${feeling
              ? `<select class="select" aria-label="Minutes on ${label}" data-change="plan-minutes" data-day="${day}" data-key="minutes:${day}">
                  ${MINUTES.map((m) => `<option value="${m}" ${m === plan.minutes ? "selected" : ""}>${m} min</option>`).join("")}
                </select>`
              : `<span>${Math.round(sessionSeconds(session.items) / 60)} min</span>`}
            <button class="round tiny" ${act("start-day", day)}>${iconLabel("play", "Start the session for " + label)}</button>
          </div>` : ""}
      </li>`;
  }).join(""));
}

/* ---------- Progress ---------- */

function daysChart(data) {
  const top = Math.max(30, Math.ceil((data.best?.minutes ?? 0) / 10) * 10);
  const y = (m) => 180 - (m / top) * 150;
  const grid = [0, top / 2, top].map((m) => `
    <line class="gridline" x1="34" x2="720" y1="${y(m)}" y2="${y(m)}"/><text class="tick" x="26" y="${y(m) + 4}" text-anchor="end">${m}</text>`);
  const bars = data.days.map((d, i) => {
    const x = 38 + i * 22.7;
    const h = 180 - y(d.minutes);
    const r = Math.min(4, h);
    const best = d.day === data.best?.day;
    const tick = i === 29
      ? '<text class="tick" x="718" y="200" text-anchor="end">Today</text>'
      : i % 7 === 1 ? `<text class="tick" x="${x + 8}" y="200" text-anchor="middle">${dayDate(d.day)}</text>` : "";
    return `
      <g class="bar-hit" data-text="${escapeHtml(`${dayName(d.day)} ${dayDate(d.day)}: ${d.minutes ? d.minutes + " min, " + d.names.join(" and ") : "no practice"}`)}">
        <rect x="${x - 2}" y="20" width="22.7" height="162" fill="transparent"/>
        ${d.minutes ? `<path class="bar-mark${best ? " best" : ""}" d="M${x} 180v${r - h}q0-${r} ${r}-${r}h${17 - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z"/>` : ""}
        ${best ? `<text class="best-label" x="${Math.min(680, Math.max(66, x + 8))}" y="${y(d.minutes) - 8}" text-anchor="middle">Best day</text>` : ""}
        ${tick}
      </g>`;
  });
  const rows = data.days.filter((d) => d.minutes).map((d) => `<tr><td>${dayDate(d.day)}</td><td>${d.minutes}</td><td>${escapeHtml(d.names.join(", "))}</td></tr>`);
  return `
    <div class="chart" id="days-chart">
      <p class="readout" aria-hidden="true">Point at or tap a day for details</p>
      <svg viewBox="0 0 720 210" role="img" aria-label="Minutes per day over thirty days. ${data.total} minutes in total.">${grid.join("")}${bars.join("")}</svg>
      <details><summary>Show as a table</summary>
        <table><thead><tr><th>Day</th><th>Minutes</th><th>Session</th></tr></thead><tbody>${rows.join("")}</tbody></table>
      </details>
    </div>`;
}

function readDay(e) {
  const chart = $("#days-chart");
  if (!chart) return;
  const bar = e.target.closest?.(".bar-hit");
  chart.querySelectorAll(".bar-hit.on").forEach((b) => b.classList.remove("on"));
  bar?.classList.add("on");
  chart.querySelector(".readout").textContent = bar?.dataset.text ?? "Point at or tap a day for details";
}
document.addEventListener("pointerover", readDay);
document.addEventListener("pointerdown", readDay);

function drawProgress() {
  const { log, goal } = store.get();
  const data = summarise(log, AREAS.map((a) => a.id));
  const most = Math.max(1, ...data.areas.map((a) => a.minutes));
  const least = data.areas[0];
  const fix = POSES.filter((p) => p.helps.includes(least.id)).slice(0, 2).map((p) => p.name.toLowerCase());
  const answers = data.after.better + data.after.same + data.after.worse;
  const kinds = [["better", "Better"], ["same", "The same"], ["worse", "Worse"]];

  fill("sample", log.some((e) => e.sample) ? `
    <p class="sample">This includes made-up sample days so you can see how it looks.
      <button class="link" ${act("clear-sample")}>Remove sample data</button></p>` : "");

  fill("goal", `
    ${waterNumberStill(data.total, data.total / goal)}
    <h2>${data.total >= goal ? "Goal reached" : `${goal - data.total} minutes to go`}</h2>
    <div class="stepper wide">
      <button ${act("goal", -30)}>${iconLabel("minus", "Lower goal")}</button>
      <span>Goal: ${goal} min in 30 days</span>
      <button ${act("goal", 30)}>${iconLabel("plus", "Raise goal")}</button>
    </div>`);

  fill("days", `
    <h2>${data.best ? `Your best day was ${dayName(data.best.day)} ${dayDate(data.best.day)}, with ${data.best.minutes} minutes` : "No practice yet"}</h2>
    ${daysChart(data)}`);

  fill("areas-chart", `
    <h2>${data.total ? `Your ${areaLabel(least.id).toLowerCase()} got the least time` : "Time per part of the body"}</h2>
    <p>${data.total ? `Try ${fix.join(" or ")}.` : "Finish a session to see which parts you work and which you miss."}</p>
    <ul class="areas">${data.areas.map((a) => `
      <li><span>${areaLabel(a.id)}</span><i><b style="width:${(a.minutes / most) * 100}%"></b></i><span class="count">${a.minutes} min</span></li>`).join("")}</ul>
    <p class="note">One pose can work several parts, so these add up to more than your total.</p>`);

  fill("after-chart", `
    <h2>${answers ? `You felt better after ${data.after.better} of ${answers} sessions` : "How you felt afterwards"}</h2>
    <p>${answers ? "From the question at the end of each session." : "Answer the question at the end of a session and it shows up here."}</p>
    ${answers ? `
      <div class="split" aria-hidden="true">${kinds.map(([id]) => (data.after[id] ? `<i data-after-kind="${id}" style="flex-grow:${data.after[id]}"></i>` : "")).join("")}</div>
      <ul class="legend">${kinds.map(([id, label]) => `<li><i data-after-kind="${id}"></i>${label}<b>${data.after[id]}</b></li>`).join("")}</ul>` : ""}`);
}

/* ---------- Player ---------- */

let playerView = "";
let focusBefore = null;

function drawPlayer() {
  const box = $("#player");
  const { session, index, left, status, small } = player.get();
  const { feeling } = store.get();
  const covered = status !== "idle" && !small;
  const wasCovered = $("#app").inert;
  $("#app").inert = covered;
  if (covered && !wasCovered) focusBefore = document.activeElement;
  if (!covered && wasCovered) focusBefore?.focus();

  // The frame is only redrawn when the pose or view changes; the clock is updated in place.
  const view = session ? [status === "done", small, index, session.id].join() : "";
  if (view !== playerView) {
    playerView = view;
    if (!session) box.innerHTML = "";
    else if (status === "done") box.innerHTML = finishView(feeling);
    else box.innerHTML = small ? miniView(session, index, feeling) : poseView(session, index, feeling);
    if (covered && !box.contains(document.activeElement)) box.firstElementChild.focus();
  }
  if (!session || status === "done") return;

  const item = session.items[index];
  const running = status === "running";
  box.querySelectorAll('[data-part="toggle"]').forEach((b) => {
    if (b.dataset.running === String(running)) return;
    b.dataset.running = running;
    b.innerHTML = iconLabel(running ? "pause" : "play", running ? "Pause" : "Continue");
  });
  box.querySelector(".count").textContent = clock(left);
  if (small) return;
  pour(box.querySelector('[data-part="number"]'), clock(left), 1 - left / item.seconds);
  fill(box.querySelector('[data-part="sound"]'), soundButtons(true));
  box.querySelectorAll(".track b").forEach((b, i) => {
    b.style.width = (i < index ? 100 : i > index ? 0 : 100 - (left / item.seconds) * 100) + "%";
  });
}

function poseView(session, index, feeling) {
  const pose = getPose(session.items[index].poseId);
  const next = session.items[index + 1];
  return `
    <div class="player tone" data-feeling="${feeling}" role="dialog" aria-modal="true" aria-label="${escapeHtml(session.name)}" tabindex="-1">
      <div class="player-top">
        <button class="round" ${act("shrink")} title="Keep going in the background">${iconLabel("down", "Shrink and keep going")}</button>
        <p>${escapeHtml(session.name)}<span>Pose ${index + 1} of ${session.items.length}, <span class="count"></span> left</span></p>
        <div class="tools">
          <span class="tools" data-part="sound"></span>
          <button class="round" ${act("full")} title="Full screen">${iconLabel("full", "Full screen")}</button>
        </div>
      </div>
      <div class="figure">
        <span data-part="number"></span>
        <img src="${posePhoto(pose.id, true)}" alt="${escapeHtml(pose.name)} pose">
      </div>
      <div class="player-foot">
        <div class="player-text" aria-live="polite"><h2>${pose.name}</h2><p>${pose.cue}</p></div>
        <div class="controls">
          <button class="round" ${act("back")}>${iconLabel("back", "Previous pose")}</button>
          <button class="round big" data-part="toggle" ${act("toggle")}></button>
          <button class="round" ${act("next")}>${iconLabel("next", "Next pose")}</button>
        </div>
        <p class="player-next">${next ? "Next: " + getPose(next.poseId).name : "Last pose"}<button class="link" ${act("end")}>End session</button></p>
      </div>
      <div class="track" aria-hidden="true">${session.items.map((i) => `<i style="flex-grow:${i.seconds}"><b></b></i>`).join("")}</div>
    </div>`;
}

function miniView(session, index, feeling) {
  const pose = getPose(session.items[index].poseId);
  return `
    <div class="mini tone" data-feeling="${feeling}" role="region" aria-label="Session in progress">
      <button class="mini-open" ${act("grow")}>${photo(pose.id)}<span><b>${pose.name}</b><span class="count"></span></span><span class="sr">Open session</span></button>
      <button class="round big" data-part="toggle" ${act("toggle")}></button>
    </div>`;
}

function finishView(feeling) {
  const minutes = Math.round(sessionSeconds(player.practised()) / 60);
  return `
    <div class="player tone finish" data-feeling="${feeling}" role="dialog" aria-modal="true" aria-label="Practice complete" tabindex="-1">
      ${waterNumber(minutes, 1)}
      <h2>${minutes === 1 ? "1 minute" : minutes + " minutes"} done. How do you feel now?</h2>
      <div class="answers">
        <button class="button" ${act("after", "better")}>Better</button>
        <button class="button" ${act("after", "same")}>The same</button>
        <button class="button" ${act("after", "worse")}>Worse</button>
      </div>
      <button class="link" ${act("after")}>Save without answering</button>
    </div>`;
}

/* ---------- What every button does ---------- */

const changeItem = (i, by) =>
  setDraftItems(store.get().draft.items.map((it, n) => (n === i ? { ...it, seconds: Math.min(900, Math.max(15, it.seconds + by)) } : it)));
const savedById = (id) => store.get().saved.find((s) => s.id === id);

const ACTIONS = {
  theme() {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    store.set({ theme: root.dataset.theme });
  },
  music: toggleMusic,
  voice: toggleVoice,
  feeling: (id) => store.set({ feeling: id }),
  minutes: (m) => store.set({ minutes: Number(m) }),
  sore(id) {
    const { sore } = store.get();
    store.set({ sore: sore.includes(id) ? sore.filter((s) => s !== id) : [...sore, id] });
  },
  "start-today": () => startSession(todaySession()),
  "edit-today"() {
    const { name, items } = todaySession();
    store.set({ draft: { id: null, name, items: items.map(({ poseId, seconds }) => ({ poseId, seconds })) } });
    location.hash = "build";
  },
  "start-day": (day) => startSession(plannedSession(store.get(), store.get().plan[day])),
  "breath-kind"(i) {
    stopBreathing();
    breath.kind = Number(i);
    drawBreathing();
  },
  breath() {
    if (breath.timer) stopBreathing();
    else {
      breath.started = Date.now();
      breath.step = -1;
      breath.timer = setInterval(breathe, 200);
      breathe();
    }
    drawBreathing();
  },
  "breath-full"() {
    const on = !$("#breath").classList.contains("is-full");
    // Phones without full screen support still get the page-filling version.
    if (on) $("#breath").requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
    setBreathFull(on);
  },
  area(id) {
    pickedArea = pickedArea === id ? null : id;
    drawPoses();
  },
  pose: openPose,
  "close-sheet": () => $("#sheet").close(),
  "add-from-sheet"(id, button) {
    insertPose(id);
    button.disabled = true;
    button.innerHTML = icon("check") + "Added to Build";
  },
  add: (id) => insertPose(id),
  remove: (i) => setDraftItems(store.get().draft.items.filter((_, n) => n !== Number(i))),
  shorter: (i) => changeItem(Number(i), -15),
  longer: (i) => changeItem(Number(i), 15),
  earlier: (i) => setDraftItems(moveItem(store.get().draft.items, Number(i), Number(i) - 1)),
  later: (i) => setDraftItems(moveItem(store.get().draft.items, Number(i), Number(i) + 2)),
  "start-draft"() {
    const { name, items } = store.get().draft;
    startSession({ id: "draft", name: name || "My session", items });
  },
  "clear-draft": () => store.set({ draft: BLANK.draft }),
  "start-saved": (id) => startSession(savedById(id)),
  "edit-saved"(id) {
    store.set({ draft: { ...savedById(id) } });
    window.scrollTo({ top: 0 });
  },
  "delete-saved": (id) => confirm(`Delete "${savedById(id).name}"?`) && deleteSaved(id),
  "save-week": () => downloadWeek(calendarItems()),
  "clear-sample": () => store.set({ log: store.get().log.filter((e) => !e.sample) }),
  goal: (by) => store.set({ goal: Math.min(3000, Math.max(30, store.get().goal + Number(by))) }),
  shrink: () => player.shrink(true),
  grow: () => player.shrink(false),
  toggle: () => player.toggle(),
  next: () => player.next(),
  back: () => player.back(),
  end: () => player.end(),
  full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  },
  after(answer) {
    logPractice(player.get().session.name, player.practised(), answer || undefined);
    if (document.fullscreenElement) document.exitFullscreen();
    player.close();
  },
};

const CHANGES = {
  track: (el) => chooseTrack(Number(el.value)),
  "plan-ref": (el) => changePlan(el, { ref: el.value }),
  "plan-time": (el) => el.value && changePlan(el, { time: el.value }),
  "plan-minutes": (el) => changePlan(el, { minutes: Number(el.value) }),
};

function changePlan(el, change) {
  const { plan } = store.get();
  store.set({ plan: { ...plan, [el.dataset.day]: { ...plan[el.dataset.day], ...change } } });
}

document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-do]");
  if (button) ACTIONS[button.dataset.do](button.dataset.value, button);
  else if (e.target === $("#sheet")) $("#sheet").close();
});
document.addEventListener("change", (e) => CHANGES[e.target.dataset.change]?.(e.target));
$("#session-name").addEventListener("input", (e) => store.set({ draft: { ...store.get().draft, name: e.target.value } }));
$("#save").addEventListener("submit", (e) => {
  e.preventDefault();
  if (saveDraft()) $("#build-status").textContent = "Session saved";
});
document.addEventListener("fullscreenchange", () => !document.fullscreenElement && setBreathFull(false));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setBreathFull(false);
  const { status, small } = player.get();
  if (status === "idle" || small || e.target.closest?.("button, select")) return;
  if (e.key === " ") {
    e.preventDefault();
    player.toggle();
  }
  if (e.key === "ArrowRight") player.next();
  if (e.key === "ArrowLeft") player.back();
});

/* ---------- Pages ---------- */

const PAGES = { today: drawToday, poses: drawPoses, build: drawBuild, plan: drawPlan, progress: drawProgress };
let page = "today";

function draw() {
  fill("sound", soundButtons(false));
  PAGES[page]();
  drawPlayer();
}

function openPage() {
  const wanted = location.hash.slice(1);
  if (wanted && !PAGES[wanted]) return; // "Skip to content"
  page = wanted || "today";
  if (page !== "today") {
    stopBreathing();
    drawBreathing();
  }
  document.querySelectorAll("[data-page]").forEach((el) => (el.hidden = el.dataset.page !== page));
  document.querySelectorAll(".tabs a").forEach((a) => {
    if (a.hash === "#" + page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.title = (page === "today" ? "" : page[0].toUpperCase() + page.slice(1) + " | ") + "Yoga Planner";
  window.scrollTo(0, 0);
  draw();
}

window.addEventListener("hashchange", openPage);
store.subscribe(draw);
sound.subscribe(draw);
player.subscribe(drawPlayer);
drawBreathing();
openPage();
runClock();
