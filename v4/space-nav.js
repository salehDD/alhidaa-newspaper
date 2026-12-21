// Add Space navigation without replacing the news navigation markup.
(() => {
  const nav = document.getElementById("categoryNav");
  const language = document.getElementById("language");
  if (!nav || !language) return;
  const link = document.createElement("a");
  link.dataset.ar = "المساحة";
  link.dataset.fr = "Espace";
  const sync = () => {
    const fr = document.documentElement.lang === "fr";
    link.textContent = fr ? link.dataset.fr : link.dataset.ar;
    link.href = "./space.html" + (fr ? "?lang=fr" : "");
  };
  nav.append(link);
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
