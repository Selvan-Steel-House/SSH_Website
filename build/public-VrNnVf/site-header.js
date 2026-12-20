(() => {
  const ribbon = document.querySelector(".utility-strip");
  const track = ribbon?.querySelector(".announcement-track");
  const toggle = ribbon?.querySelector(".announcement-toggle");
  if (track?.children.length === 2 && toggle) {
    const firstCopy = track.firstElementChild.cloneNode(true);
    firstCopy.setAttribute("aria-hidden", "true");
    firstCopy.classList.add("announcement-copy");
    track.append(firstCopy);
    ribbon.classList.add("is-rotating");
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      const paused = ribbon.classList.toggle("is-paused");
      toggle.setAttribute("aria-pressed", String(paused));
      toggle.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
    });
  }
  const topLink = document.querySelector(".site-footer-to-top");
  if (topLink) {
    const updateTopLink = () => { topLink.hidden = window.scrollY < 180; };
    window.addEventListener("scroll", updateTopLink, { passive: true });
    window.addEventListener("pageshow", updateTopLink);
    updateTopLink();
  }
  const nav = document.getElementById("navigation");
  const menu = document.querySelector(".header .menu");
  if (!nav || !menu) return;
  const setOpen = open => {
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
  };
  menu.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setOpen(false)));
  nav.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      menu.focus();
    }
  });
})();
