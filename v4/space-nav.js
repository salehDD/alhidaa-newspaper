// Add Space navigation without replacing the news navigation markup.
(() => {
  const nav = document.getElementById("categoryNav");
  const language = document.getElementById("language");
  if (!nav || !language) return;
  const link = document.getElementById("spaceNavLink");
  if (!link) return;
  const sync = () => {
    const fr = document.documentElement.lang === "fr";
    const label = link.querySelector("[data-ar]") || link;
    label.textContent = fr ? label.dataset.fr : label.dataset.ar;
    link.href = "./space.html" + (fr ? "?lang=fr" : "");
  };
  if (new URLSearchParams(location.search).get("lang") === "fr" && document.documentElement.lang !== "fr") {
    language.click();
  }
  sync();
  language.addEventListener("click", sync);
  window.addEventListener("pageshow", () => {
    sync();
    // A back/forward-cache restoration does not always emit a storage event.
    try {
      const day = localStorage.getItem("alhidaa_theme") !== "night";
      if (document.body.classList.contains("day") !== day) {
        document.getElementById("theme")?.click();
      }
    } catch {}
  });
})();
