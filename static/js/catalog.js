(() => {
  "use strict";

  const apiUrl = "/api/items/";
  const pageSize = 8;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  });
  const stored = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const state = {
    allItems: [], items: [], page: 1,
    view: localStorage.getItem("verde-view") || "grid",
    favorites: new Set(stored("verde-favorites", []).map(Number)),
    compare: new Set(stored("verde-compare", []).map(Number)),
    spotlight: null
  };
  const grid = $("#product-grid");
  const pagination = $("#pagination");
  const summary = $("#result-summary");
  const filterForm = $("#filter-form");
  const feedback = $("#filter-feedback");
  const toastRegion = $("#toast-region");
  let focusBeforeOverlay = null;
  let toastTimer = null;
  let searchTimer = null;
  let filterRequest = null;

  function getItem(id) {
    return state.allItems.find((item) => item.id === Number(id));
  }
  function visualClass(item) {
    return "product-visual-" + ((item.id % 6) + 1);
  }
  function originalPrice(item) {
    return item.discount_percentage ? Math.round(Number(item.price) / (1 - Number(item.discount_percentage) / 100)) : null;
  }
  function persist(key, collection) {
    localStorage.setItem(key, JSON.stringify([...collection]));
  }
  function toast(message, success = false) {
    clearTimeout(toastTimer);
    toastRegion.innerHTML = '<div class="toast ' + (success ? "toast-success" : "") + '"><span aria-hidden="true">' + (success ? "✦" : "◌") + '</span><p>' + escapeHtml(message) + '</p><button type="button" aria-label="Dismiss notification">×</button></div>';
    const element = $(".toast", toastRegion);
    $("button", element).addEventListener("click", () => element.remove());
    toastTimer = setTimeout(() => element?.remove(), 4200);
  }
  function fillSelect(selector, property, label) {
    const select = $(selector);
    const current = select.value;
    const values = [...new Set(state.allItems.map((item) => item[property]))].sort((a, b) => a.localeCompare(b));
    select.innerHTML = '<option value="">All ' + label + "</option>" + values.map((value) => '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + "</option>").join("");
    select.value = current;
  }
  function populateDiscovery() {
    const categories = [...new Set(state.allItems.map((item) => item.category))].sort();
    fillSelect("#filter-category", "category", "categories");
    fillSelect("#filter-brand", "brand", "brands");
    $("#item-count").textContent = state.allItems.length;
    $("#category-count").textContent = categories.length;
    $("#category-rail").innerHTML = '<button class="category-chip active" type="button" data-category="">All the good things <span>' + state.allItems.length + "</span></button>" + categories.map((category) => {
      const count = state.allItems.filter((item) => item.category === category).length;
      return '<button class="category-chip" type="button" data-category="' + escapeHtml(category) + '">' + escapeHtml(category) + " <span>" + count + "</span></button>";
    }).join("");
  }
  function saveButton(item, compact = false) {
    const saved = state.favorites.has(item.id);
    return '<button class="card-icon-button favorite-toggle ' + (saved ? "is-saved" : "") + '" type="button" data-action="favorite" data-id="' + item.id + '" aria-label="' + (saved ? "Remove" : "Save") + " " + escapeHtml(item.name) + '" aria-pressed="' + saved + '">' + (saved ? "♥" : "♡") + (compact ? "" : "<span>Save</span>") + "</button>";
  }
  function compareButton(item, compact = false) {
    const added = state.compare.has(item.id);
    return '<button class="card-icon-button compare-toggle ' + (added ? "is-compared" : "") + '" type="button" data-action="compare" data-id="' + item.id + '" aria-pressed="' + added + '">' + (added ? "✓" : "＋") + (compact ? "" : "<span>" + (added ? "Added" : "Compare") + "</span>") + "</button>";
  }
  function card(item) {
    const unavailable = !item.is_available || item.stock_quantity === 0;
    const crossed = originalPrice(item);
    return '<article class="product-card ' + (unavailable ? "is-unavailable" : "") + '" data-card-id="' + item.id + '">' +
      '<div class="product-visual ' + visualClass(item) + '">' +
      (item.discount_percentage ? '<span class="offer-badge">' + item.discount_percentage + "% off</span>" : "") +
      '<span class="product-monogram">' + escapeHtml(item.category.slice(0, 1)) + '</span><span class="product-shape shape-' + ((item.id % 4) + 1) + '"></span>' +
      '<div class="card-actions">' + saveButton(item, true) + compareButton(item, true) + "</div>" +
      '<button type="button" class="quick-view-button" data-action="quick" data-id="' + item.id + '">Quick view <span aria-hidden="true">→</span></button></div>' +
      '<div class="product-details"><div class="product-overline"><span>' + escapeHtml(item.brand) + '</span><span class="rating">★ ' + Number(item.rating).toFixed(1) + "</span></div>" +
      "<h3>" + escapeHtml(item.name) + "</h3><p class=\"product-description\">" + escapeHtml(item.description) + '</p><div class="product-bottom"><div class="price">' + money.format(Number(item.price)) + (crossed ? "<s>" + money.format(crossed) + "</s>" : "") + '</div><span class="stock ' + (unavailable ? "out" : "") + '">' + (unavailable ? "Unavailable" : item.stock_quantity + " in stock") + "</span></div>" +
      '<div class="list-actions">' + saveButton(item) + compareButton(item) + '<button class="text-button" type="button" data-action="quick" data-id="' + item.id + '">Details <span aria-hidden="true">→</span></button></div></div></article>';
  }
  function filters() {
    const data = new FormData(filterForm);
    const result = {};
    const numeric = ["min_price", "max_price", "min_rating", "min_discount"];
    ["name", "category", "brand", ...numeric].forEach((key) => {
      const value = String(data.get(key) || "").trim();
      if (value) result[key] = numeric.includes(key) ? Number(value) : value;
    });
    ["in_stock", "is_available"].forEach((key) => {
      const value = data.get(key);
      if (value !== "") result[key] = value === "true";
    });
    return result;
  }
  function sorted() {
    const items = [...state.items];
    switch ($("#sort-by").value) {
      case "rating": return items.sort((a, b) => Number(b.rating) - Number(a.rating));
      case "price-low": return items.sort((a, b) => Number(a.price) - Number(b.price));
      case "price-high": return items.sort((a, b) => Number(b.price) - Number(a.price));
      case "discount": return items.sort((a, b) => b.discount_percentage - a.discount_percentage || Number(b.rating) - Number(a.rating));
      case "newest": return items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      default: return items.sort((a, b) => Number(b.is_available && b.stock_quantity > 0) - Number(a.is_available && a.stock_quantity > 0) || Number(b.rating) - Number(a.rating));
    }
  }
  function renderActiveFilters() {
    const labels = { name: "Search", category: "Category", brand: "Brand", min_price: "From", max_price: "Up to", min_rating: "Rating", min_discount: "Offer", in_stock: "Stock", is_available: "Status" };
    const selected = filters();
    $("#active-filters").innerHTML = Object.entries(selected).map(([key, value]) => {
      let display = value;
      if (key === "min_price" || key === "max_price") display = money.format(Number(value));
      if (key === "min_rating") display = value + "+";
      if (key === "min_discount") display = value + "%+";
      if (key === "in_stock") display = value ? "In stock" : "Out of stock";
      if (key === "is_available") display = value ? "Available now" : "Unavailable";
      return "<span>" + labels[key] + ": <b>" + escapeHtml(display) + "</b></span>";
    }).join("");
    $$(".category-chip").forEach((chip) => chip.classList.toggle("active", chip.dataset.category === (selected.category || "")));
  }
  function renderPagination(pages) {
    if (pages <= 1) { pagination.innerHTML = ""; return; }
    let markup = '<button type="button" class="page-arrow" data-page="' + (state.page - 1) + '" ' + (state.page === 1 ? "disabled" : "") + ' aria-label="Previous page">←</button>';
    for (let page = 1; page <= pages; page += 1) markup += '<button type="button" class="page-number ' + (page === state.page ? "active" : "") + '" data-page="' + page + '" ' + (page === state.page ? 'aria-current="page"' : "") + ">" + page + "</button>";
    pagination.innerHTML = markup + '<button type="button" class="page-arrow" data-page="' + (state.page + 1) + '" ' + (state.page === pages ? "disabled" : "") + ' aria-label="Next page">→</button>';
  }
  function renderCatalog() {
    const items = sorted();
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * pageSize;
    grid.classList.toggle("list-view", state.view === "list");
    grid.setAttribute("aria-busy", "false");
    renderActiveFilters();
    if (!total) {
      grid.innerHTML = '<div class="empty-state"><span aria-hidden="true">⌕</span><h3>Nothing in this edit yet.</h3><p>Try broadening the filters or return to the full collection.</p><button type="button" class="primary-button" data-empty-reset>Clear filters <span aria-hidden="true">→</span></button></div>';
      summary.textContent = "0 pieces found";
      pagination.innerHTML = "";
      return;
    }
    grid.innerHTML = items.slice(start, start + pageSize).map(card).join("");
    requestAnimationFrame(() => $$(".product-card", grid).forEach((element, index) => {
      element.style.setProperty("--stagger", index * 45 + "ms");
      element.classList.add("is-visible");
    }));
    const end = Math.min(start + pageSize, total);
    summary.textContent = "Showing " + (start + 1) + "–" + end + " of " + total + " " + (total === 1 ? "piece" : "pieces");
    renderPagination(pages);
  }
  function renderSpotlight() {
    state.spotlight = [...state.allItems].sort((a, b) => Number(b.rating) - Number(a.rating) || b.discount_percentage - a.discount_percentage)[0];
    if (!state.spotlight) return;
    const item = state.spotlight;
    $("#hero-find").textContent = item.name;
    $("#spotlight-card").innerHTML = '<div class="spotlight-shape"></div><div class="spotlight-content"><span class="eyebrow">' + escapeHtml(item.category) + " · " + escapeHtml(item.brand) + "</span><h3>" + escapeHtml(item.name) + "</h3><p>" + escapeHtml(item.description) + "</p><div><strong>" + money.format(Number(item.price)) + '</strong><span>★ ' + Number(item.rating).toFixed(1) + ' rating</span></div><button class="mini-button" type="button" data-action="quick" data-id="' + item.id + '">See why it shines <span aria-hidden="true">→</span></button></div>';
  }
  function resetFilters() {
    if (filterRequest) {
      filterRequest.abort();
      filterRequest = null;
    }
    clearTimeout(searchTimer);
    filterForm.reset();
    feedback.textContent = "";
    feedback.classList.remove("visible");
    state.items = [...state.allItems];
    state.page = 1;
    renderCatalog();
  }
  function validateFilters(selected) {
    if (selected.min_price !== undefined && selected.max_price !== undefined && selected.min_price > selected.max_price) {
      return "Minimum price cannot be greater than maximum price.";
    }
    return null;
  }
  async function applyFilters() {
    const selected = filters();
    const validationMessage = validateFilters(selected);
    feedback.textContent = "";
    feedback.classList.remove("visible");
    if (validationMessage) {
      feedback.textContent = validationMessage;
      feedback.classList.add("visible");
      return;
    }
    grid.setAttribute("aria-busy", "true");
    summary.textContent = "Reworking your edit…";
    if (filterRequest) filterRequest.abort();
    const controller = new AbortController();
    filterRequest = controller;
    try {
      const response = await fetch(apiUrl, { method: "QUERY", headers: { "Content-Type": "application/json" }, body: JSON.stringify(selected), signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Object.values(data).flat()[0] || "Please check the filters and try again.");
      state.items = data.items;
      state.page = 1;
      renderCatalog();
    } catch (error) {
      if (error.name === "AbortError") return;
      grid.setAttribute("aria-busy", "false");
      summary.textContent = "Could not update the collection.";
      feedback.textContent = error.message || "Unable to reach the catalog.";
      feedback.classList.add("visible");
    } finally {
      if (filterRequest === controller) filterRequest = null;
    }
  }
  function renderSaved() {
    const saved = state.allItems.filter((item) => state.favorites.has(item.id));
    $("#saved-count").textContent = state.favorites.size;
    $("#saved-list").innerHTML = saved.length ? saved.map((item) => '<article class="saved-item"><div class="saved-swatch ' + visualClass(item) + '"><span>' + escapeHtml(item.category.slice(0, 1)) + "</span></div><div><p>" + escapeHtml(item.brand) + "</p><h3>" + escapeHtml(item.name) + "</h3><strong>" + money.format(Number(item.price)) + '</strong><div><button class="drawer-link" type="button" data-action="quick" data-id="' + item.id + '">Details</button><button class="drawer-link remove" type="button" data-action="favorite" data-id="' + item.id + '">Remove</button></div></div></article>').join("") : '<div class="drawer-empty"><span aria-hidden="true">♡</span><h3>Your edit is waiting.</h3><p>Save pieces as you explore, then return here whenever you need inspiration.</p></div>';
  }
  function renderCompareTray() {
    const items = state.allItems.filter((item) => state.compare.has(item.id));
    const tray = $("#compare-tray");
    tray.classList.toggle("is-open", Boolean(items.length));
    tray.setAttribute("aria-hidden", String(!items.length));
    $("#compare-items").innerHTML = items.map((item) => "<span>" + escapeHtml(item.name) + '<button type="button" data-action="compare" data-id="' + item.id + '" aria-label="Remove ' + escapeHtml(item.name) + ' from comparison">×</button></span>').join("");
  }
  function toggleFavorite(id) {
    const item = getItem(id);
    if (!item) return;
    if (state.favorites.has(item.id)) { state.favorites.delete(item.id); toast(item.name + " removed from saved pieces."); }
    else { state.favorites.add(item.id); toast(item.name + " saved to your personal edit.", true); }
    persist("verde-favorites", state.favorites);
    renderSaved();
    renderCatalog();
    refreshQuickViewControls(item.id);
  }
  function toggleCompare(id) {
    const item = getItem(id);
    if (!item) return;
    if (state.compare.has(item.id)) { state.compare.delete(item.id); toast(item.name + " removed from comparison."); }
    else if (state.compare.size >= 3) { toast("Compare up to three pieces at a time."); return; }
    else { state.compare.add(item.id); toast(item.name + " added to your side-by-side.", true); }
    persist("verde-compare", state.compare);
    renderCompareTray();
    renderCatalog();
    refreshQuickViewControls(item.id);
  }
  function refreshQuickViewControls(id) {
    const content = $("#quick-view-content");
    const item = getItem(id);
    if (!item || !$("#quick-view-modal").classList.contains("is-open")) return;
    const favorite = $("[data-action=\"favorite\"][data-id=\"" + id + "\"]", content);
    const compare = $("[data-action=\"compare\"][data-id=\"" + id + "\"]", content);
    if (favorite) favorite.innerHTML = (state.favorites.has(item.id) ? "Saved to your edit" : "Save this piece") + ' <span aria-hidden="true">' + (state.favorites.has(item.id) ? "♥" : "♡") + "</span>";
    if (compare) compare.textContent = state.compare.has(item.id) ? "Added to compare" : "Add to compare";
  }
  function openOverlay(element) {
    focusBeforeOverlay = document.activeElement;
    element.classList.add("is-open");
    element.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    $(".modal-close", element)?.focus();
  }
  function closeOverlay(element) {
    element.classList.remove("is-open");
    element.setAttribute("aria-hidden", "true");
    if (!$(".modal.is-open, .side-drawer.is-open")) document.body.classList.remove("modal-open");
    focusBeforeOverlay?.focus?.();
  }
  async function quickView(id) {
    const modal = $("#quick-view-modal");
    const content = $("#quick-view-content");
    content.innerHTML = '<div class="quick-loading"><span></span><p>Opening this piece…</p></div>';
    openOverlay(modal);
    try {
      const response = await fetch(apiUrl + id + "/", { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("That piece could not be opened.");
      const item = await response.json();
      const unavailable = !item.is_available || item.stock_quantity === 0;
      content.innerHTML = '<div class="quick-view-layout"><div class="quick-visual ' + visualClass(item) + '"><span class="product-monogram">' + escapeHtml(item.category.slice(0, 1)) + '</span><span class="product-shape shape-' + ((item.id % 4) + 1) + '"></span>' + (item.discount_percentage ? '<span class="offer-badge">' + item.discount_percentage + "% off</span>" : "") + '</div><div class="quick-details"><p class="eyebrow">' + escapeHtml(item.category) + " · " + escapeHtml(item.brand) + '</p><h2 id="quick-view-title">' + escapeHtml(item.name) + '</h2><p class="quick-rating">★ ' + Number(item.rating).toFixed(1) + ' <span>Thoughtfully rated</span></p><p class="quick-description">' + escapeHtml(item.description) + '</p><div class="quick-price">' + money.format(Number(item.price)) + (item.discount_percentage ? "<span>" + item.discount_percentage + "% savings</span>" : "") + '</div><p class="quick-stock ' + (unavailable ? "out" : "") + '">' + (unavailable ? "Currently unavailable" : item.stock_quantity + " ready to find a home") + '</p><div class="quick-actions"><button class="primary-button" type="button" data-action="favorite" data-id="' + item.id + '">' + (state.favorites.has(item.id) ? "Saved to your edit" : "Save this piece") + ' <span aria-hidden="true">' + (state.favorites.has(item.id) ? "♥" : "♡") + '</span></button><button class="outline-button" type="button" data-action="compare" data-id="' + item.id + '">' + (state.compare.has(item.id) ? "Added to compare" : "Add to compare") + '</button></div><button class="share-button" type="button" data-action="share" data-id="' + item.id + '"><span aria-hidden="true">↗</span> Share this find</button><dl class="quick-facts"><div><dt>Category</dt><dd>' + escapeHtml(item.category) + "</dd></div><div><dt>Availability</dt><dd>" + (item.is_available ? "Available" : "Not available") + "</dd></div><div><dt>Offer</dt><dd>" + (item.discount_percentage ? item.discount_percentage + "% off" : "No current offer") + "</dd></div></dl></div></div>";
    } catch (error) {
      content.innerHTML = '<div class="quick-error"><span aria-hidden="true">!</span><h2 id="quick-view-title">This piece slipped away.</h2><p>' + escapeHtml(error.message) + "</p></div>";
    }
  }
  async function share(id) {
    const item = getItem(id);
    if (!item) return;
    const data = { title: item.name + " — Verde", text: "A lovely find from Verde: " + item.name + ".", url: location.origin + "/#catalog" };
    try {
      if (navigator.share) { await navigator.share(data); toast("The find is ready to share.", true); }
      else if (navigator.clipboard) { await navigator.clipboard.writeText(data.url); toast("A link to Verde has been copied."); }
      else toast("Use your browser’s share menu to send this find.");
    } catch (error) {
      if (error.name !== "AbortError") toast("Sharing is not available in this browser.");
    }
  }
  function showCompare() {
    const items = state.allItems.filter((item) => state.compare.has(item.id));
    if (!items.length) return;
    const rows = [
      ["Brand", (item) => item.brand], ["Category", (item) => item.category], ["Price", (item) => money.format(Number(item.price))],
      ["Rating", (item) => "★ " + Number(item.rating).toFixed(1)], ["Offer", (item) => item.discount_percentage ? item.discount_percentage + "% off" : "—"],
      ["Stock", (item) => item.stock_quantity ? item.stock_quantity + " in stock" : "Out of stock"], ["Status", (item) => item.is_available ? "Available" : "Not available"]
    ];
    $("#comparison-table").innerHTML = '<div class="comparison-scroll"><table><thead><tr><th>At a glance</th>' + items.map((item) => '<th><span class="compare-dot ' + visualClass(item) + '"></span>' + escapeHtml(item.name) + '<button type="button" data-action="compare" data-id="' + item.id + '" aria-label="Remove ' + escapeHtml(item.name) + '">×</button></th>').join("") + "</tr></thead><tbody>" + rows.map(([label, format]) => "<tr><th>" + label + "</th>" + items.map((item) => "<td>" + escapeHtml(format(item)) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
    openOverlay($("#compare-modal"));
  }
  function surprise() {
    const available = state.allItems.filter((item) => item.is_available && item.stock_quantity > 0);
    const item = available[Math.floor(Math.random() * available.length)] || state.allItems[0];
    if (!item) return;
    $("#hero-find").textContent = item.name;
    toast("Your surprise: " + item.name + ".", true);
    quickView(item.id);
  }
  function action(event) {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const id = target.dataset.id;
    if (target.dataset.action === "favorite") toggleFavorite(id);
    if (target.dataset.action === "compare") toggleCompare(id);
    if (target.dataset.action === "quick") quickView(id);
    if (target.dataset.action === "share") share(id);
  }
  function registerForm() {
    const form = $("#registration-form");
    const status = $("#registration-status");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      $$(".field-error", form).forEach((element) => { element.textContent = ""; });
      status.textContent = "";
      status.className = "registration-status";
      if (!form.reportValidity()) return;
      const button = $("button[type=submit]", form);
      button.disabled = true;
      button.textContent = "Creating your account…";
      try {
        const response = await fetch("/api/register/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          Object.entries(data).forEach(([field, messages]) => {
            const target = $("[data-error-for=\"" + field + "\"]", form);
            if (target) target.textContent = messages.join(" ");
          });
          throw new Error("Please review the highlighted details.");
        }
        form.reset();
        status.textContent = "Welcome, " + data.name + ". Your account is ready.";
        status.classList.add("success");
        toast("Welcome to Verde, " + data.name + ".", true);
      } catch (error) {
        status.textContent = error.message || "Something went wrong. Please try again.";
        status.classList.add("error");
      } finally {
        button.disabled = false;
        button.innerHTML = 'Create my account <span aria-hidden="true">→</span>';
      }
    });
  }
  function bind() {
    filterForm.addEventListener("submit", (event) => { event.preventDefault(); applyFilters(); });
    $("#reset-filters").addEventListener("click", resetFilters);
    $("#filter-name").addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(applyFilters, 280);
    });
    ["#filter-category", "#filter-brand", "#filter-rating", "#filter-discount", "#filter-stock", "#filter-available"].forEach((selector) => {
      $(selector).addEventListener("change", applyFilters);
    });
    ["#filter-min-price", "#filter-max-price"].forEach((selector) => {
      $(selector).addEventListener("change", applyFilters);
    });
    $("#hero-surprise").addEventListener("click", surprise);
    $("#spotlight-open").addEventListener("click", () => state.spotlight && quickView(state.spotlight.id));
    $("#sort-by").addEventListener("change", () => { state.page = 1; renderCatalog(); });
    $$(".view-button").forEach((button) => button.addEventListener("click", () => {
      state.view = button.dataset.view;
      localStorage.setItem("verde-view", state.view);
      $$(".view-button").forEach((control) => {
        const active = control === button;
        control.classList.toggle("active", active);
        control.setAttribute("aria-pressed", String(active));
      });
      renderCatalog();
    }));
    $("#saved-toggle").addEventListener("click", () => { renderSaved(); openOverlay($("#saved-drawer")); });
    $("#footer-saved").addEventListener("click", () => { renderSaved(); openOverlay($("#saved-drawer")); });
    $("#clear-compare").addEventListener("click", () => {
      state.compare.clear();
      persist("verde-compare", state.compare);
      renderCompareTray();
      renderCatalog();
      toast("Your side-by-side is clear.");
    });
    $("#open-compare").addEventListener("click", showCompare);
    $("#category-rail").addEventListener("click", (event) => {
      const chip = event.target.closest("[data-category]");
      if (!chip) return;
      $("#filter-category").value = chip.dataset.category;
      applyFilters();
      $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    grid.addEventListener("click", (event) => {
      if (event.target.closest("[data-empty-reset]")) resetFilters();
      else action(event);
    });
    ["#spotlight-card", "#saved-list", "#compare-items", "#quick-view-content", "#comparison-table"].forEach((selector) => $(selector).addEventListener("click", action));
    pagination.addEventListener("click", (event) => {
      const button = event.target.closest("[data-page]");
      if (!button || button.disabled) return;
      state.page = Number(button.dataset.page);
      renderCatalog();
      $(".catalog-toolbar").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    $$("[data-open-register]").forEach((button) => button.addEventListener("click", () => openOverlay($("#register-modal"))));
    $$("[data-close-register]").forEach((button) => button.addEventListener("click", () => closeOverlay($("#register-modal"))));
    $$("[data-close-quick-view]").forEach((button) => button.addEventListener("click", () => closeOverlay($("#quick-view-modal"))));
    $$("[data-close-compare]").forEach((button) => button.addEventListener("click", () => closeOverlay($("#compare-modal"))));
    $$("[data-close-saved]").forEach((button) => button.addEventListener("click", () => closeOverlay($("#saved-drawer"))));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        const open = $(".modal.is-open, .side-drawer.is-open");
        if (open) closeOverlay(open);
      }
    });
    $("#newsletter-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("#newsletter-email");
      if (!input.reportValidity()) return;
      localStorage.setItem("verde-newsletter-email", input.value.trim());
      $("#newsletter-status").textContent = "Saved on this device — we’ll keep the good ideas close.";
      input.value = "";
      toast("A quiet note is waiting for you.", true);
    });
    registerForm();
  }
  async function load() {
    try {
      const response = await fetch(apiUrl, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("The catalog could not be loaded.");
      state.allItems = await response.json();
      state.items = [...state.allItems];
      state.favorites = new Set([...state.favorites].filter((id) => getItem(id)));
      state.compare = new Set([...state.compare].filter((id) => getItem(id)));
      persist("verde-favorites", state.favorites);
      persist("verde-compare", state.compare);
      populateDiscovery();
      renderSpotlight();
      renderSaved();
      renderCompareTray();
      $$(".view-button").forEach((button) => {
        const active = button.dataset.view === state.view;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      renderCatalog();
    } catch (error) {
      grid.setAttribute("aria-busy", "false");
      grid.innerHTML = '<div class="empty-state"><span aria-hidden="true">!</span><h3>We could not load the collection.</h3><p>' + escapeHtml(error.message) + "</p></div>";
      summary.textContent = "Catalog unavailable";
    }
  }

  bind();
  load();
})();
