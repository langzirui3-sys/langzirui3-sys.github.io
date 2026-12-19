const root = document.documentElement;
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeIcon = themeToggle.querySelector("[data-theme-icon]");
const themeKey = "zirui-site-theme";

function setTheme(theme) {
  root.dataset.theme = theme;
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeIcon.textContent = isDark ? "☀" : "☾";
}

let savedTheme;
try {
  savedTheme = localStorage.getItem(themeKey);
} catch {
  // The switch still works when this browser disables storage.
}
setTheme(savedTheme === "dark" || (!savedTheme && matchMedia("(prefers-color-scheme: dark)").matches)
  ? "dark" : "light");
themeToggle.hidden = false;
themeToggle.addEventListener("click", () => {
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    // The current page already has the requested theme.
  }
});

for (const trigger of document.querySelectorAll("[data-dialog]")) {
  const dialog = document.getElementById(trigger.dataset.dialog);
  if (typeof dialog.showModal !== "function") continue;
  trigger.hidden = false;
  trigger.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    dialog.querySelector("video")?.play().catch(() => {});
  });
}

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("close", () => dialog.querySelector("video")?.pause());
}

for (const link of document.querySelectorAll('.news-list a[href^="#paper-"]')) {
  link.addEventListener("click", () => {
    link.closest("dialog")?.close();
  });
}

const links = [...document.querySelectorAll(".floating-nav a")];
const locations = links.map((link) => document.getElementById(link.hash.slice(1)));
const progress = document.querySelector(".reading-progress");
const backTop = document.querySelector(".back-top");
let scrollFrame;

function updateScroll() {
  const scrollable = root.scrollHeight - window.innerHeight;
  progress.style.transform = "scaleX(" + (scrollable > 0 ? Math.min(1, scrollY / scrollable) : 0) + ")";
  backTop.hidden = scrollY < 500;
  let current = 0;
  const threshold = Math.min(240, window.innerHeight / 3);
  for (const [index, section] of locations.entries()) {
    if (section.getBoundingClientRect().top <= threshold) current = index;
  }
  if (scrollable > 0 && scrollY >= scrollable - 4) current = links.length - 1;
  for (const [index, link] of links.entries()) {
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  scrollFrame = undefined;
}

function scheduleScrollUpdate() {
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(updateScroll);
}

addEventListener("scroll", scheduleScrollUpdate, { passive: true });
addEventListener("resize", scheduleScrollUpdate);
addEventListener("hashchange", scheduleScrollUpdate);
updateScroll();

async function loadStars() {
  for (const counter of document.querySelectorAll(".repo-stars")) {
    try {
      const response = await fetch("https://api.github.com/repos/" + counter.dataset.repo, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) continue;
      const repository = await response.json();
      if (!Number.isInteger(repository.stargazers_count)) continue;
      counter.textContent = "☆ " + repository.stargazers_count.toLocaleString(root.lang);
      counter.setAttribute("aria-label", repository.stargazers_count + (root.lang === "en" ? " GitHub stars" : " 个 GitHub 星标"));
      counter.hidden = false;
    } catch {
      // Repository links work independently of the GitHub API.
    }
  }
}

const projects = document.getElementById("projects");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      void loadStars();
    }
  });
  observer.observe(projects);
}
