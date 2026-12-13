import { ENGINES } from "./data.js";
const $ = (id) => document.getElementById(id),
  grid = $("grid"),
  q = $("q"),
  sheet = $("engines"),
  scanner = $("scanner"),
  key = "menav-flat-order-v1",
  links = [...grid.children];
let toastTimer;
function toast(s) {
  clearTimeout(toastTimer);
  $("toast").textContent = s;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2300);
}
function read(k) {
  try {
    return localStorage.getItem(k);
  } catch {}
}
function save(k, s) {
  try {
    localStorage.setItem(k, s);
  } catch {
    toast("当前浏览器仅能临时保存");
  }
}
let dark =
  read("menav-dark") ??
  String(+matchMedia("(prefers-color-scheme:dark)").matches);
function theme() {
  document.documentElement.classList.toggle("dark", dark === "1");
  $("theme").setAttribute("aria-pressed", String(dark === "1"));
}
theme();
$("theme").onclick = () => {
  dark = dark === "1" ? "0" : "1";
  theme();
  save("menav-dark", dark);
};
let timer;
function clock() {
  clearTimeout(timer);
  if (document.hidden) return;
  const d = new Date(),
    h = d.getHours();
  $("time").textContent = d.toTimeString().slice(0, 5);
  $("hello").textContent =
    h < 6 || h >= 23
      ? "夜深了，注意休息"
      : h < 9
        ? "早上好"
        : h < 12
          ? "上午好"
          : h < 14
            ? "中午好"
            : h < 18
              ? "下午好"
              : "晚上好";
  $("date").textContent =
    `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · 周${"日一二三四五六"[d.getDay()]}`;
  timer = setTimeout(clock, 60010 - (Date.now() % 60000));
}
clock();
document.addEventListener("visibilitychange", clock);
const url = (a) => a.getAttribute("href"),
  index = links.map((a) =>
    (a.textContent + " " + a.title + " " + url(a)).toLowerCase(),
  );
try {
  const saved = JSON.parse(read(key));
  if (Array.isArray(saved)) {
    const map = new Map(links.map((a) => [url(a), a]));
    grid.append(
      ...new Set([...saved.map((u) => map.get(u)).filter(Boolean), ...links]),
    );
  }
} catch {}
function filter() {
  let n = 0;
  const s = q.value.trim().toLowerCase();
  links.forEach((a, i) => {
    const hit = index[i].includes(s);
    if (a.hidden === hit) a.hidden = !hit;
    if (hit) n++;
  });
  $("count").textContent = n;
  $("empty").hidden = n !== 0;
}
q.oninput = filter;
filter();
let engine = ENGINES.find((x) => x.code === read("menav-engine")) || ENGINES[1];
$("current").textContent = engine.name;
for (const d of [sheet, scanner]) {
  d.querySelector("button").onclick = () => d.close();
  d.onclick = (e) => {
    if (
      (e.target === d && e.clientX < d.getBoundingClientRect().left) ||
      (e.target === d && !d.matches(":hover"))
    )
      d.close();
  };
}
$("engine").onclick = () => {
  const list = $("choices");
  list.replaceChildren();
  for (const x of ENGINES) {
    const b = document.createElement("button"),
      code = document.createElement("small");
    b.textContent = x.name;
    code.textContent = x.code;
    b.append(code);
    b.classList.toggle("sel", x === engine);
    b.onclick = () => {
      engine = x;
      save("menav-engine", x.code);
      $("current").textContent = x.name;
      sheet.close();
      q.focus();
    };
    list.append(b);
  }
  sheet.showModal();
};
$("search").onsubmit = (e) => {
  e.preventDefault();
  let s = q.value.trim();
  if (!s) {
    q.focus();
    return;
  }
  const m = s.match(/^([a-z]{2})\s+(.+)$/i),
    x = m && ENGINES.find((x) => x.code === m[1].toLowerCase());
  window.open(
    (x || engine).url + encodeURIComponent(x ? m[2] : s),
    "_blank",
    "noopener,noreferrer",
  );
};
let editing = false,
  selected,
  drag,
  target,
  hold;
function clear() {
  selected?.classList.remove("selected");
  selected = null;
  target?.classList.remove("over");
  drag = target = null;
}
function edit(on) {
  clear();
  editing = on;
  document.body.classList.toggle("editing", on);
  $("tools").hidden = !on;
  $("label").textContent = on ? "完成" : "整理";
  q.value = "";
  q.disabled = on;
  filter();
}
$("edit").onclick = () => edit(!editing);
$("clock").onpointerdown = () => (hold = setTimeout(() => edit(true), 600));
for (const ev of ["pointerup", "pointercancel", "pointerleave"])
  $("clock").addEventListener(ev, () => clearTimeout(hold));
function persist() {
  save(key, JSON.stringify([...grid.children].map(url)));
  clear();
}
function choose(a) {
  if (!a) return;
  if (!selected) {
    selected = a;
    a.classList.add("selected");
    return;
  }
  if (a !== selected) {
    const arr = [...grid.children],
      i = arr.indexOf(selected),
      j = arr.indexOf(a);
    [arr[i], arr[j]] = [a, selected];
    grid.append(...arr);
    persist();
    a.focus({ preventScroll: true });
  } else clear();
}
grid.onclick = (e) => {
  if (editing) {
    e.preventDefault();
    if (e.detail === 0) choose(e.target.closest("a"));
  }
};
grid.onpointerdown = (e) => {
  const a = e.target.closest("a");
  if (!editing || !a || !e.isPrimary || e.button) return;
  e.preventDefault();
  grid.setPointerCapture(e.pointerId);
  drag = a;
};
grid.onpointermove = (e) => {
  if (!drag || !e.isPrimary) return;
  const a = document.elementFromPoint(e.clientX, e.clientY)?.closest("a");
  if (a !== target) {
    target?.classList.remove("over");
    target = a;
    target?.classList.add("over");
  }
};
grid.onpointerup = (e) => {
  if (!drag || !e.isPrimary) return;
  const a = document.elementFromPoint(e.clientX, e.clientY)?.closest("a");
  if (a && a !== drag) {
    let arr = [...grid.children],
      to = arr.indexOf(a);
    arr.splice(arr.indexOf(drag), 1);
    arr.splice(to, 0, drag);
    grid.append(...arr);
    persist();
  } else {
    const from = drag;
    target?.classList.remove("over");
    target = drag = null;
    if (a) choose(from);
  }
};
grid.onpointercancel = clear;
$("reset").onclick = () => {
  if (confirm("恢复默认网站顺序？")) {
    grid.append(...links);
    persist();
  }
};
async function copy(s) {
  try {
    await navigator.clipboard.writeText(s);
    toast("已复制");
  } catch {
    prompt("请复制内容", s);
  }
}
$("sync").onclick = () =>
  copy(
    "导航顺序同步：\n" +
      [...grid.children].map((a, i) => `${i + 1}. ${a.textContent}`).join("\n"),
  );
document.onkeydown = (e) => {
  if (
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.isComposing ||
    scanner.open ||
    sheet.open ||
    e.repeat
  )
    return;
  if (e.key === "Escape") {
    edit(false);
    q.blur();
  } else if (e.target !== q) {
    if (e.key === "/") {
      e.preventDefault();
      edit(false);
      q.focus();
    }
    if (e.key.toLowerCase() === "e") edit(!editing);
  }
};
let modulePromise;
$("scan").onclick = async () => {
  scanner.showModal();
  $("status").textContent = "正在准备扫码…";
  try {
    modulePromise ??= import("./scanner.js");
    const m = await modulePromise;
    if (scanner.open) m.start();
  } catch {
    $("status").textContent = "扫码组件加载失败，请刷新后重试。";
  }
};
