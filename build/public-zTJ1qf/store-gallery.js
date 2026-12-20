(() => {
  const all = document.querySelector("[data-all-store-galleries]");
  if (all) {
    for (const [id, branch] of Object.entries(branches)) {
      const section = document.createElement("section");
      section.className = "store-gallery-branch";
      const heading = document.createElement("h2");
      heading.id = "branch-" + id;
      heading.textContent = branch.name;
      section.setAttribute("aria-labelledby", heading.id);
      section.append(heading);
      renderBranch(section, branch, id + "-");
      all.append(section);
    }
    return;
  }

  const branchId = new URLSearchParams(location.search).get("branch");
  if (!Object.hasOwn(branches, branchId)) return;
  const branch = branches[branchId];
  document.title = branch.name + " Gallery · Selvan Steel House";
  const main = document.querySelector(".store-gallery");
  main.setAttribute("aria-label", branch.name + " gallery");
  renderBranch(main, branch);

  function photoGrid(items) {
    const grid = document.createElement("ul");
    grid.className = "store-photo-grid";
    grid.setAttribute("role", "list");

    for (const [filename, description] of items) {
      const item = document.createElement("li");
      const image = document.createElement("img");
      image.src = storeImageFolder + encodeURIComponent(filename);
      image.alt = description;
      image.loading = "lazy";
      image.decoding = "async";
      item.append(image);
      grid.append(item);
    }
    return grid;
  }

  function renderBranch(target, { name, photos = [], floors = [] }, prefix = "") {
    if (!floors.length) {
      if (!photos.length) return;
      if (!prefix) {
        const heading = document.createElement("h1");
        heading.textContent = name + " Gallery";
        target.append(heading);
      }
      target.append(photoGrid(photos));
      return;
    }

    const floorId = code => prefix + "floor-" + code.toLowerCase();
    const nav = document.createElement("nav");
    nav.className = "store-floor-nav";
    nav.setAttribute("aria-label", "Explore More Floors at " + name);
    const navTitle = document.createElement("p");
    navTitle.textContent = "Explore More Floors";
    const links = document.createElement("div");
    links.className = "store-floor-links";
    for (const floor of floors) {
      const link = document.createElement("a");
      link.href = "#" + floorId(floor.code);
      link.textContent = floor.code;
      link.setAttribute("aria-label", floor.name);
      links.append(link);
    }
    nav.append(navTitle, links);
    target.append(nav);

    const firstFloor = floors.find(floor => floor.code === "G") ?? floors[0];
    for (const floor of [firstFloor, ...floors.filter(floor => floor !== firstFloor)]) {
      const section = document.createElement("section");
      section.className = "store-floor";
      section.id = floorId(floor.code);
      section.tabIndex = -1;
      const heading = document.createElement(prefix ? "h3" : floor === firstFloor ? "h1" : "h2");
      heading.id = section.id + "-title";
      heading.textContent = floor.name;
      section.setAttribute("aria-labelledby", heading.id);
      section.append(heading);
      if (floor.photos?.length) section.append(photoGrid(floor.photos));
      target.append(section);
    }
  }
})();
