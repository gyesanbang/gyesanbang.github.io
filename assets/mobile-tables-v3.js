/* Add responsive presentation labels only; original table text and formulas are untouched. */
(() => {
  "use strict";
  const pages = new Set([
    "/loan-repayment/", "/card-installment/", "/compound-interest/", "/interest-rate/", "/insurance/",
    "/maternity-leave-pay/", "/parental-leave-pay/", "/severance-tax/",
    "/unemployment-benefit/", "/labor-contract/", "/wage-calculator/",
    "/weekly-holiday-pay/", "/money/2027-01/", "/money/first-payday/",
    "/money/installment-cost/", "/money/pay-stub/"
  ]);
  const path = location.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");
  if (!pages.has(path)) return;
  const numeric = /^[+−-]?\s*(?:약\s*)?[+−-]?\s*\d[\d,.]*\s*(?:원|만원|만\s*원|억원|억\s*원|시간|일|개월|년|%|배|명|건|회)?$/;
  // Preserve a numeric amount as one inline token even inside a textual cell.
  const amountToken = /[+−-]?\d[\d,.]*\s*(?:억\s*원|만\s*원|원|%)/g;
  function markAmounts(cell) {
    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    let n, list = [];
    while ((n = walker.nextNode())) {
      if (!n.parentElement.closest(".v3-nowrap") && amountToken.test(n.data)) list.push(n);
      amountToken.lastIndex = 0;
    }
    for (const text of list) {
      const value = text.data;
      const frag = document.createDocumentFragment();
      let index = 0;
      for (const match of value.matchAll(amountToken)) {
        if (match.index > index) frag.append(value.slice(index, match.index));
        const span = document.createElement("span");
        span.className = "v3-nowrap";
        span.textContent = match[0];
        frag.append(span);
        index = match.index + match[0].length;
      }
      frag.append(value.slice(index));
      text.replaceWith(frag);
    }
  }
  function decorate(table) {
    if (table.closest(".loan-compare-table")) return;
    // Older comparison tables contain a genuine header row in tbody.
    // Move that existing row intact into thead; never duplicate or alter its text.
    if (!table.tHead) {
      const first = table.tBodies[0]?.rows[0];
      if (!first || first.cells.length < 2 || !Array.from(first.cells).every(c => c.tagName === "TH")) return;
      table.createTHead().append(first);
    }
    const head = table.tHead.rows[0];
    if (!head || !head.cells.length) return;
    const labels = Array.from(head.cells, c => c.textContent.trim());
    if (labels.some(x => !x) || Array.from(head.cells).some(c => c.colSpan > 1 || c.rowSpan > 1)) return;
    table.classList.add("v3-responsive-table", labels.length > 2 ? "v3-table-stack" : "v3-table-two");
    table.setAttribute("role", "table");
    table.parentElement.classList.add("v3-table-wrap");
    table.tHead.setAttribute("role", "rowgroup");
    head.setAttribute("role", "row");
    for (const cell of head.cells) {
      cell.setAttribute("role", "columnheader");
      if (cell.tagName === "TH" && !cell.getAttribute("scope")) cell.setAttribute("scope", "col");
    }
    for (const group of [...table.tBodies, ...(table.tFoot ? [table.tFoot] : [])]) {
      group.setAttribute("role", "rowgroup");
      for (const row of group.rows) {
        row.setAttribute("role", "row");
        Array.from(row.cells).forEach((cell, index) => {
          cell.dataset.v3Label = labels[index] || "";
          cell.setAttribute("role", cell.tagName === "TH" ? "rowheader" : "cell");
          if (cell.tagName === "TH" && !cell.getAttribute("scope")) cell.setAttribute("scope", "row");
          cell.classList.toggle("v3-numeric", numeric.test(cell.textContent.trim()));
          markAmounts(cell);
          if (labels.length > 2 && !(cell.childNodes.length === 1 && cell.firstElementChild?.classList.contains("v3-value"))) {
            const value = document.createElement("span");
            value.className = "v3-value";
            value.append(...cell.childNodes);
            cell.append(value);
          }
        });
      }
    }
  }
  function scan() { document.querySelectorAll("main table").forEach(decorate); }
  let pending = false;
  function start() {
    scan();
    // Calculator results replace tbody rows, so decorate fresh rows after recalculation.
    const observer = new MutationObserver(records => {
      if (pending || !records.some(r => r.target.nodeType === 1 && r.target.closest("table"))) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        observer.disconnect();
        scan();
        observer.observe(document.querySelector("main"), { childList: true, subtree: true });
      });
    });
    const main = document.querySelector("main");
    if (main) observer.observe(main, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
