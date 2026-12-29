function createPublicationExport(citations, venues) {
  "use strict";

  var dialog = document.querySelector(".bib-picker");
  var search = dialog.querySelector("input[type=search]");
  var rows = dialog.querySelector(".bib-rows");
  var count = dialog.querySelector(".bib-footer strong");
  var toolbar = document.createElement("div");
  toolbar.className = "publication-export";
  toolbar.innerHTML =
    '<button type="button" aria-haspopup="dialog">Select papers</button>' +
    '<button type="button" data-action="download"></button>';
  var open = toolbar.firstElementChild;
  var download = toolbar.lastElementChild;
  function action(name) {
    return dialog.querySelector('[data-action="' + name + '"]');
  }
  var catalog = Object.keys(citations);
  var searchText = new Map(catalog.map(function (id) {
    var venue = venues && venues[id];
    return [id, [id, venue, citations[id]].join(" ").toLowerCase()];
  }));
  var results, ordered, selected;

  function updateCount() {
    download.disabled = action("download").disabled = !selected.size;
    download.textContent = "Export .bib (" + selected.size + ")";
    count.textContent = selected.size + " selected";
  }

  function setResults(ids) {
    var next = ids.filter(function (id) { return citations[id]; });
    var matches = new Set(next);
    // A different sort order alone should not undo manual selections.
    var sameResults = results && results.length === next.length &&
      results.every(function (id) { return matches.has(id); });
    if (!sameResults) selected = new Set(next);
    results = next;
    // Preserve the displayed order, followed by any papers added from outside the filter.
    ordered = results.concat(catalog.filter(function (id) { return !matches.has(id); }));
    action("results").hidden = results.length === catalog.length;
    action("results").textContent = "Use results (" + results.length + ")";
    updateCount();
  }

  function renderRows() {
    var query = search.value.trim().toLowerCase();
    var terms = query.split(/[\s,]+/);
    rows.textContent = "";
    ordered.forEach(function (id) {
      var text = searchText.get(id);
      if (!terms.every(function (term) { return text.includes(term); })) return;
      var label = document.createElement("label");
      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = id;
      checkbox.checked = selected.has(id);
      var title = document.createElement("span");
      title.textContent = id.replace(/\$\\alpha\$/g, "α").replace(/\$\\beta\$/g, "β");
      label.append(checkbox, title);
      rows.appendChild(label);
    });
    if (!rows.childElementCount) rows.textContent = "No matching papers";
    action("all").textContent = query ? "Select matches" : "Select all";
    action("clear").textContent = query ? "Clear matches" : "Clear";
    rows.scrollTop = 0;
  }

  function toggle(checkbox, checked) {
    checkbox.checked = checked;
    if (checked) selected.add(checkbox.value);
    else selected.delete(checkbox.value);
  }

  function exportBib() {
    var entries = ordered.filter(function (id) { return selected.has(id); });
    if (!entries.length) return;
    var content = entries.map(function (id) { return citations[id]; }).join("\n\n") + "\n";
    var link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], { type: "application/x-bibtex;charset=utf-8" }));
    link.download = "publications.bib";
    link.target = "_self";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }

  open.onclick = function () {
    search.value = "";
    renderRows();
    dialog.showModal();
    rows.scrollTop = 0;
  };
  search.oninput = renderRows;
  rows.onchange = function (event) {
    toggle(event.target, event.target.checked);
    updateCount();
  };
  action("all").onclick = action("clear").onclick = function () {
    var checked = this.dataset.action === "all";
    rows.querySelectorAll("input").forEach(function (box) { toggle(box, checked); });
    updateCount();
  };
  action("results").onclick = function () {
    selected = new Set(results);
    search.value = "";
    renderRows();
    updateCount();
  };
  action("close").onclick = action("done").onclick = function () { dialog.close(); };
  action("download").onclick = download.onclick = exportBib;

  return { toolbar: toolbar, setResults: setResults };
}
