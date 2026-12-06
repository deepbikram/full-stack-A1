/* ==========================================================================
   Shared behaviour for every page, plus the interactive demos.
   Each block checks that its elements exist before running, so one file can
   be loaded by every page without throwing errors elsewhere.
   ========================================================================== */
(function () {
  "use strict";

  /* -- Theme ---------------------------------------------------------------
     The choice is stored in localStorage and read back before paint by the
     inline snippet in <head>, so there is no flash of the wrong theme. */
  const root = document.documentElement;
  const themeBtn = document.querySelector("[data-theme-toggle]");

  /* Bootstrap components are themed with their own attribute, so keep it in
     step with the site theme. Runs on load and on every toggle. */
  function syncBootstrapTheme() {
    const theme = root.dataset.theme === "light" ? "light" : "dark";
    document.querySelectorAll(".bs-scope").forEach(function (scope) {
      scope.setAttribute("data-bs-theme", theme);
    });
  }

  function paintThemeButton() {
    if (!themeBtn) return;
    const light = root.dataset.theme === "light";
    themeBtn.setAttribute("aria-pressed", String(light));
    themeBtn.setAttribute(
      "aria-label",
      light ? "Switch to dark theme" : "Switch to light theme"
    );
    themeBtn.innerHTML = light ? ICON.moon : ICON.sun;
  }

  const ICON = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>',
  };

  if (themeBtn) {
    paintThemeButton();
    syncBootstrapTheme();
    themeBtn.addEventListener("click", function () {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch (e) {
        /* storage can be blocked; the page still works for this visit */
      }
      paintThemeButton();
      syncBootstrapTheme();
    });
  } else {
    syncBootstrapTheme();
  }

  /* -- Mobile navigation --------------------------------------------------- */
  const head = document.querySelector(".site-head");
  const navToggle = document.querySelector("[data-nav-toggle]");

  if (head && navToggle) {
    navToggle.addEventListener("click", function () {
      const open = head.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    head.addEventListener("click", function (event) {
      if (event.target.closest(".topnav a")) {
        head.classList.remove("nav-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && head.classList.contains("nav-open")) {
        head.classList.remove("nav-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.focus();
      }
    });
  }

  /* -- Copy buttons on code blocks ---------------------------------------- */
  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    btn.addEventListener("click", async function () {
      const code = btn.closest(".code").querySelector("pre code");
      const text = code ? code.textContent : "";
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "Copied";
      } catch (e) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        btn.textContent = "Selected";
      }
      setTimeout(function () {
        btn.textContent = "Copy";
      }, 1600);
    });
  });

  /* -- Demo: counter (aria-live announces each change) --------------------- */
  (function counterDemo() {
    const count = document.getElementById("count");
    if (!count) return;
    let n = 0;
    const show = function () {
      count.textContent = n;
      const note = document.getElementById("count-note");
      if (note) note.textContent = n === 0 ? "No clicks yet." : n + " clicks so far.";
    };
    document.getElementById("count-inc").addEventListener("click", () => {
      n += 1;
      show();
    });
    document.getElementById("count-dec").addEventListener("click", () => {
      n -= 1;
      show();
    });
    document.getElementById("count-reset").addEventListener("click", () => {
      n = 0;
      show();
    });
    show();
  })();

  /* -- Demo: show / hide with aria-expanded -------------------------------- */
  (function revealDemo() {
    const btn = document.getElementById("reveal-btn");
    const panel = document.getElementById("reveal-panel");
    if (!btn || !panel) return;
    btn.addEventListener("click", function () {
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      panel.hidden = open;
    });
  })();

  /* -- Demo: form validation ----------------------------------------------- */
  (function formDemo() {
    const form = document.getElementById("signup-form");
    if (!form) return;
    const field = form.querySelector("#email");
    const msg = document.getElementById("email-msg");
    const out = document.getElementById("signup-out");

    function validate() {
      const value = field.value.trim();
      let error = "";
      if (value === "") {
        error = "Please enter an email address.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        error = "That does not look like an email. Try name@example.com.";
      }
      field.setAttribute("aria-invalid", String(Boolean(error)));
      msg.textContent = error;
      msg.dataset.state = error ? "error" : "ok";
      return !error;
    }

    field.addEventListener("blur", validate);
    field.addEventListener("input", function () {
      if (field.getAttribute("aria-invalid") === "true") validate();
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (validate()) {
        out.textContent = "Accepted: " + field.value.trim();
        out.dataset.state = "ok";
        form.reset();
        field.setAttribute("aria-invalid", "false");
        msg.textContent = "";
      } else {
        out.textContent = "Not submitted - fix the field above.";
        out.dataset.state = "error";
        field.focus();
      }
    });
  })();

  /* -- Demo: todo list persisted with localStorage ------------------------- */
  (function todoDemo() {
    const form = document.getElementById("todo-form");
    if (!form) return;
    const input = document.getElementById("todo-input");
    const list = document.getElementById("todo-list");
    const empty = document.getElementById("todo-empty");
    const KEY = "cet138.todos";

    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(KEY)) || [];
    } catch (e) {
      items = [];
    }

    function save() {
      try {
        localStorage.setItem(KEY, JSON.stringify(items));
      } catch (e) {
        /* ignore quota or privacy errors */
      }
    }

    function render() {
      list.textContent = "";
      items.forEach(function (item, index) {
        const li = document.createElement("li");
        li.className = "todo-item";

        const label = document.createElement("label");
        label.className = "todo-label";

        const box = document.createElement("input");
        box.type = "checkbox";
        box.checked = item.done;
        box.dataset.index = String(index);

        const text = document.createElement("span");
        text.textContent = item.text;
        if (item.done) text.className = "is-done";

        label.append(box, text);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "todo-remove";
        remove.dataset.index = String(index);
        remove.setAttribute("aria-label", "Delete: " + item.text);
        remove.textContent = "×";

        li.append(label, remove);
        list.append(li);
      });
      empty.hidden = items.length > 0;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      items.push({ text: text, done: false });
      input.value = "";
      save();
      render();
      input.focus();
    });

    /* One listener on the list handles every row: event delegation. */
    list.addEventListener("change", function (event) {
      const box = event.target.closest('input[type="checkbox"]');
      if (!box) return;
      items[Number(box.dataset.index)].done = box.checked;
      save();
      render();
    });

    list.addEventListener("click", function (event) {
      const btn = event.target.closest(".todo-remove");
      if (!btn) return;
      items.splice(Number(btn.dataset.index), 1);
      save();
      render();
    });

    render();
  })();

  /* -- Demo: live filter list ---------------------------------------------- */
  (function filterDemo() {
    const search = document.getElementById("filter-input");
    if (!search) return;
    const rows = Array.from(document.querySelectorAll("#filter-list li"));
    const count = document.getElementById("filter-count");

    search.addEventListener("input", function () {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      rows.forEach(function (row) {
        const match = row.textContent.toLowerCase().includes(q);
        row.hidden = !match;
        if (match) shown += 1;
      });
      count.textContent =
        q === "" ? rows.length + " technologies" : shown + " of " + rows.length + " match";
    });
  })();

  /* -- Demo: async loading state (promises) -------------------------------- */
  (function promiseDemo() {
    const btn = document.getElementById("load-btn");
    const out = document.getElementById("load-out");
    if (!btn || !out) return;

    const records = [
      { name: "GET /api/users", ms: 120 },
      { name: "200 OK · 3 records", ms: 80 },
      { name: "GET /api/posts", ms: 160 },
      { name: "200 OK · 12 records", ms: 70 },
    ];

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    btn.addEventListener("click", async function () {
      btn.disabled = true;
      out.textContent = "";
      for (const record of records) {
        await wait(record.ms);
        const line = document.createElement("div");
        line.className = "log-line";
        line.textContent = record.name;
        out.append(line);
      }
      btn.disabled = false;
    });
  })();

  /* -- Demo: box model sliders --------------------------------------------- */
  (function boxModelDemo() {
    const box = document.getElementById("box-demo");
    if (!box) return;
    const out = document.getElementById("box-readout");

    function update() {
      const padding = document.getElementById("box-padding").value;
      const border = document.getElementById("box-border").value;
      const margin = document.getElementById("box-margin").value;

      box.style.padding = padding + "px";
      box.style.borderWidth = border + "px";
      box.style.margin = margin + "px";

      const width = box.getBoundingClientRect().width;
      out.textContent =
        "padding " + padding + "px · border " + border + "px · margin " +
        margin + "px → rendered width " + Math.round(width) + "px";
    }

    ["box-padding", "box-border", "box-margin"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", update);
    });
    update();
  })();

  /* -- Demo: flexbox controls ---------------------------------------------- */
  (function flexDemo() {
    const stage = document.getElementById("flex-stage");
    if (!stage) return;

    document.querySelectorAll("[data-flex-prop]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const prop = btn.dataset.flexProp;
        const value = btn.dataset.flexValue;
        stage.style[prop] = value;
        const group = btn.closest(".toolbar");
        group.querySelectorAll("[data-flex-prop]").forEach(function (sibling) {
          if (sibling.dataset.flexProp === prop) {
            sibling.setAttribute("aria-pressed", String(sibling === btn));
          }
        });
        document.getElementById("flex-readout").textContent =
          "display: flex; " +
          Array.from(stage.style)
            .map((p) => p + ": " + stage.style.getPropertyValue(p))
            .join("; ");
      });
    });
  })();

  /* -- Demo: grid columns -------------------------------------------------- */
  (function gridDemo() {
    const stage = document.getElementById("grid-stage");
    if (!stage) return;
    document.querySelectorAll("[data-cols]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        stage.style.gridTemplateColumns = "repeat(" + btn.dataset.cols + ", 1fr)";
        document.querySelectorAll("[data-cols]").forEach(function (sibling) {
          sibling.setAttribute("aria-pressed", String(sibling === btn));
        });
      });
    });
  })();

  /* -- Demo: container query width ----------------------------------------- */
  (function containerDemo() {
    const stage = document.getElementById("cq-stage");
    const range = document.getElementById("cq-range");
    if (!stage || !range) return;
    const out = document.getElementById("cq-readout");
    range.addEventListener("input", function () {
      stage.style.maxWidth = range.value + "px";
      out.textContent = "container width: " + range.value + "px";
    });
    out.textContent = "container width: " + range.value + "px";
  })();

  /* -- Bootstrap page: modal + toast --------------------------------------- */
  (function bootstrapDemo() {
    const modalEl = document.getElementById("demoModal");
    if (modalEl && window.bootstrap) {
      new window.bootstrap.Modal(modalEl);
    }
    const toastEl = document.getElementById("demoToast");
    if (toastEl && window.bootstrap) {
      const toast = new window.bootstrap.Toast(toastEl, { delay: 2600 });
      const trigger = document.getElementById("toast-btn");
      if (trigger) trigger.addEventListener("click", () => toast.show());
    }
  })();

  /* -- Demo: local component theme (CSS page) ------------------------------ */
  (function variantDemo() {
    const card = document.getElementById("theme-card");
    if (!card) return;

    document.querySelectorAll("[data-variant]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        card.dataset.variant = btn.dataset.variant;
        document.querySelectorAll("[data-variant]").forEach(function (sibling) {
          sibling.setAttribute("aria-pressed", String(sibling === btn));
        });
      });
    });
  })();

  /* -- Demo: read the computed colour (CSS page) --------------------------- */
  (function specificityDemo() {
    const sample = document.getElementById("spec-demo");
    const out = document.getElementById("spec-readout");
    if (!sample || !out) return;

    /* Rough specificity count: (ids, classes/attributes/pseudo-classes,
       elements/pseudo-elements). Enough to rank the rules that match here. */
    function weight(selector) {
      const ids = (selector.match(/#[\w-]+/g) || []).length;
      const cls = (
        selector.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) || []
      ).length;
      const els = (
        selector.match(/(^|[\s>+~])[a-z][\w-]*/gi) || []
      ).length;
      return ids * 10000 + cls * 100 + els;
    }

    const matched = [];
    Array.from(document.styleSheets).forEach(function (sheet) {
      let rules = [];
      try {
        rules = Array.from(sheet.cssRules || []);
      } catch (e) {
        return;
      }
      rules.forEach(function (rule) {
        if (!rule.selectorText || !rule.style || !rule.style.color) return;
        try {
          if (sample.matches(rule.selectorText)) {
            matched.push({
              selector: rule.selectorText,
              score: weight(rule.selectorText),
            });
          }
        } catch (e) {
          /* ignore selectors the browser cannot match */
        }
      });
    });

    matched.sort((a, b) => a.score - b.score);
    const winner = matched[matched.length - 1];
    const colour = getComputedStyle(sample).color;

    out.textContent =
      "Computed " + colour + " from " +
      (winner ? winner.selector : "the cascade") +
      ". " + matched.length + " rules match this element, and the most specific wins.";
  })();
})();
