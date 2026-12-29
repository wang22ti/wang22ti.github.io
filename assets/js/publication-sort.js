(function () {
  "use strict";

  var areaOrder = [
    "Machine Learning",
    "Foundation Models",
    "Data Mining",
    "Other"
  ];

  function tagClassName(tag) {
    return tag
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function normalizePublicationId(value) {
    return value.replace(/\s+/g, " ").trim();
  }

  function publicationYear(details, yearHeading) {
    var headingText = yearHeading ? yearHeading.textContent.trim() : "";
    if (/^\d{4}$/.test(headingText)) {
      return parseInt(headingText, 10);
    }

    var yearMatches = details.textContent.match(/\b(?:19|20)\d{2}\b/g);
    return yearMatches ? parseInt(yearMatches[yearMatches.length - 1], 10) : 0;
  }

  function showCitation(citation) {
    var dialog = document.createElement("dialog");
    dialog.className = "publication-citation";
    dialog.setAttribute("aria-label", "Copy BibTeX manually");
    dialog.innerHTML = '<label>Copy BibTeX manually<textarea readonly rows="11"></textarea></label>' +
      '<form method="dialog"><button type="submit">Close</button></form>';
    var field = dialog.querySelector("textarea");
    field.value = citation;
    dialog.addEventListener("close", function () { dialog.remove(); });
    document.body.appendChild(dialog);
    dialog.showModal();
    field.select();
    field.scrollTop = 0;
  }

  function addBibTeX(resources, citation, title) {
    var resource = document.createElement("span");
    resource.className = "publication-bibtex";
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "[BibTeX]";
    button.title = "Copy BibTeX";
    button.setAttribute("aria-live", "polite");
    button.setAttribute("aria-label", "Copy BibTeX for " + title);
    var timer;
    button.addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(citation);
      } catch (error) {
        showCitation(citation);
        return;
      }
      window.clearTimeout(timer);
      button.textContent = "[Copied]";
      button.setAttribute("aria-label", "BibTeX copied");
      timer = window.setTimeout(function () {
        button.textContent = "[BibTeX]";
        button.setAttribute("aria-label", "Copy BibTeX for " + title);
      }, 1800);
    });
    resource.appendChild(button);
    resources.appendChild(resource);
  }

  function groupResources(details) {
    var resources = document.createElement("span");
    resources.className = "publication-resources";
    // Markdown separates resource links with plain-text pipes. Let CSS lay them out.
    details.querySelectorAll("a").forEach(function (link) {
      var separator = link.previousSibling;
      if (!separator || separator.nodeType !== Node.TEXT_NODE || !/\|\s*$/.test(separator.data)) return;
      separator.data = separator.data.replace(/\s*\|\s*$/, "");
      var resource = document.createElement("span");
      resource.appendChild(link);
      resources.appendChild(resource);
    });
    return resources;
  }

  function initializePublicationSort() {
    var anchor = document.getElementById("-publications");
    var dataElement = document.getElementById("publication-topic-data");

    if (!anchor || !dataElement) {
      return;
    }

    var topicEntries;
    try {
      topicEntries = JSON.parse(dataElement.textContent);
    } catch (error) {
      return;
    }

    var citationData = document.getElementById("publication-bibtex");
    var citations = citationData ? JSON.parse(citationData.textContent) || {} : {};
    var metadataById = {};
    topicEntries.forEach(function (entry) {
      metadataById[normalizePublicationId(entry.id)] = entry;
    });

    var publicationElements = [];
    var sibling = anchor.nextElementSibling;
    while (sibling && sibling.tagName !== "H1") {
      publicationElements.push(sibling);
      sibling = sibling.nextElementSibling;
    }

    var yearHeadings = [];
    var publications = [];
    var venues = {};
    var currentYear = null;

    publicationElements.forEach(function (element) {
      if (element.tagName === "H2") {
        currentYear = element;
        yearHeadings.push(element);
        return;
      }

      if (element.tagName !== "P" || !element.querySelector("a[href]")) {
        return;
      }

      var details = element.nextElementSibling;
      if (!details || details.tagName !== "P") {
        return;
      }

      var titleLink = element.querySelector("a[href]");
      if (!titleLink.getAttribute("href").trim()) titleLink.removeAttribute("href");
      var publicationId = normalizePublicationId(titleLink.textContent);
      // Venue abbreviations are shown on the page but omitted from the BibTeX.
      var venue = details.querySelector("em ~ strong");
      venues[publicationId] = venue ? venue.textContent : "";
      var metadata = metadataById[publicationId] || {};
      var area = metadata.area || "Other";
      var tags = Array.isArray(metadata.tags) ? metadata.tags : [];

      var article = document.createElement("article");
      article.className = "publication-item";
      article.setAttribute("data-area", area);
      article.dataset.publicationId = publicationId;
      article.appendChild(element);

      var tagList = null;
      if (tags.length) {
        tagList = document.createElement("span");
        tagList.className = "publication-tags";
        tagList.setAttribute("role", "group");
        tagList.setAttribute("aria-label", "Research tags");

        tags.forEach(function (tag) {
          var tagElement = document.createElement("button");
          tagElement.type = "button";
          tagElement.className = "publication-tag publication-tag--" + tagClassName(tag);
          tagElement.setAttribute("aria-label", "Filter papers by " + tag);
          tagElement.textContent = tag;
          tagElement.addEventListener("click", function () {
            showTopics([tag]);
            filterButton.focus({ preventScroll: true });
          });
          tagList.appendChild(tagElement);
        });
      }

      var resources = groupResources(details);
      if (citations[publicationId]) addBibTeX(resources, citations[publicationId], publicationId);
      if (resources.childElementCount) details.appendChild(resources);
      article.appendChild(details);

      publications.push({
        article: article,
        titleElement: element,
        tagList: tagList,
        yearHeading: currentYear,
        year: currentYear ? currentYear.textContent.trim() : "",
        publicationYear: publicationYear(details, currentYear),
        area: area,
        tags: tags,
        isFirstAuthor: details.textContent.trim().indexOf("Zitai Wang") === 0,
        originalIndex: publications.length
      });
    });

    if (!publications.length) {
      return;
    }

    var controls = document.createElement("div");
    controls.className = "publication-sort";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", "Sort publications");
    controls.innerHTML =
      '<span class="publication-sort__label">Sort by:</span>' +
      '<div class="publication-sort__buttons" role="group" aria-label="Publication order">' +
      '<button type="button" class="publication-sort__button is-active" data-sort="year" aria-pressed="true">Year</button>' +
      '<button type="button" class="publication-sort__button" data-sort="topic" aria-pressed="false">Topic</button>' +
      "</div>";

    var filter = document.createElement("div");
    filter.className = "publication-filter";
    filter.innerHTML =
      '<span class="publication-filter__label">Filter:</span>' +
      '<button type="button" class="publication-filter__button" aria-haspopup="true" aria-expanded="false">' +
      '<span class="publication-filter__value" aria-live="polite">All</span>' +
      '<span class="publication-filter__chevron" aria-hidden="true">&#9662;</span>' +
      "</button>" +
      '<div class="publication-filter__menu" hidden>' +
      '<div class="publication-filter__menu-header">' +
      '<span class="publication-filter__menu-title"></span>' +
      '<button type="button" class="publication-filter__clear">Clear</button>' +
      "</div>" +
      '<div class="publication-filter__options"></div>' +
      "</div>";

    var headerControls = document.createElement("div");
    headerControls.className = "publication-controls";
    headerControls.appendChild(controls);
    headerControls.appendChild(filter);

    var list = document.createElement("div");
    list.className = "publication-list";

    var header = document.createElement("div");
    header.className = "publication-header";
    anchor.parentNode.insertBefore(header, anchor);
    header.appendChild(anchor);
    header.appendChild(headerControls);
    header.parentNode.insertBefore(list, header.nextSibling);

    var activeFilters = document.createElement("div");
    activeFilters.className = "publication-active-filters";
    header.parentNode.insertBefore(activeFilters, list);

    var exportList = window.createPublicationExport(citations, venues);
    var activeMode = "year";
    var selectedFilters = {
      year: [],
      topic: []
    };
    var filterButton = filter.querySelector(".publication-filter__button");
    var filterValue = filter.querySelector(".publication-filter__value");
    var filterMenu = filter.querySelector(".publication-filter__menu");
    var filterMenuTitle = filter.querySelector(".publication-filter__menu-title");
    var filterOptions = filter.querySelector(".publication-filter__options");
    var filterClear = filter.querySelector(".publication-filter__clear");

    var tagCounts = publications.reduce(function (counts, publication) {
      publication.tags.forEach(function (tag) {
        counts[tag] = (counts[tag] || 0) + 1;
      });
      return counts;
    }, {});

    var filterChoices = {
      year: yearHeadings.map(function (heading) {
        return heading.textContent.trim();
      }),
      topic: Object.keys(tagCounts).sort(function (first, second) {
        var countDifference = tagCounts[second] - tagCounts[first];
        return countDifference || first.localeCompare(second);
      })
    };

    function publicationUrl(mode, choices) {
      var url = new URL(window.location.href);
      url.searchParams.delete("year");
      url.searchParams.delete("topic");
      choices.forEach(function (choice) {
        url.searchParams.append(mode, tagClassName(choice));
      });
      if (mode === "topic" && !choices.length) url.searchParams.set("topic", "all");
      url.hash = anchor.id;
      return url.href;
    }

    function restorePublicationView() {
      var params = new URLSearchParams(window.location.search);
      var mode = params.has("topic") ? "topic" : "year";
      var choices = [];
      params.getAll(mode).forEach(function (value) {
        var choice = filterChoices[mode].find(function (item) {
          return tagClassName(item) === value;
        });
        if (choice && choices.indexOf(choice) === -1) choices.push(choice);
      });
      selectedFilters[mode] = choices;
      setSortMode(mode, false);
    }

    function closeFilterMenu() {
      filterMenu.hidden = true;
      filterButton.setAttribute("aria-expanded", "false");
    }

    function updateFilterSummary() {
      var selected = selectedFilters[activeMode];
      var results = Array.from(list.querySelectorAll(".publication-item"));
      var count = results.length;
      var result = count + (count === 1 ? " paper" : " papers");
      filterValue.textContent = selected.length ? result : "All (" + count + ")";
      filterButton.setAttribute(
        "aria-label",
        "Filter publications by " + (activeMode === "year" ? "year" : "tag") +
          ". " + (selected.length ? selected.join(", ") : "All") + ". " + result
      );
      filterClear.disabled = !selected.length;
      activeFilters.textContent = "";
      selected.forEach(function (choice, index) {
        var remove = document.createElement("button");
        remove.type = "button";
        remove.className = "publication-filter__tag " + (activeMode === "topic"
          ? "publication-tag--" + tagClassName(choice) : "publication-filter__year");
        remove.textContent = choice;
        remove.setAttribute("aria-label", "Remove " + choice + " filter");
        remove.addEventListener("click", function () {
          selected.splice(index, 1);
          updateFilterOptions();
          renderPublications();
          var buttons = activeFilters.querySelectorAll(".publication-filter__tag");
          (buttons[index] || buttons[index - 1] || filterButton).focus();
        });
        activeFilters.appendChild(remove);
      });

      if (selected.length > 1) {
        var clear = document.createElement("button");
        clear.type = "button";
        clear.className = "publication-filter__clear";
        clear.textContent = "Clear all";
        clear.addEventListener("click", function () {
          clearFilters();
          filterButton.focus();
        });
        activeFilters.appendChild(clear);
      }

      exportList.setResults(results.map(function (article) {
        return article.dataset.publicationId;
      }));
      activeFilters.appendChild(exportList.toolbar);
    }

    function updateFilterOptions() {
      var selected = selectedFilters[activeMode];
      filterMenuTitle.textContent = activeMode === "year" ? "Filter by year" : "Filter by tag";
      while (filterOptions.firstChild) {
        filterOptions.removeChild(filterOptions.firstChild);
      }

      filterChoices[activeMode].forEach(function (choice, index) {
        var label = document.createElement("label");
        label.className = "publication-filter__option";

        var checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = choice;
        checkbox.id = "publication-filter-" + activeMode + "-" + index;
        checkbox.checked = selected.indexOf(choice) !== -1;

        var text = document.createElement("span");
        if (activeMode === "topic") {
          text.className = "publication-filter__tag publication-tag--" + tagClassName(choice);
          text.textContent = choice + " (" + tagCounts[choice] + ")";
        } else {
          text.textContent = choice;
        }

        label.appendChild(checkbox);
        label.appendChild(text);
        filterOptions.appendChild(label);
      });
    }

    function publicationMatchesFilter(publication) {
      var selected = selectedFilters[activeMode];
      if (!selected.length) {
        return true;
      }

      if (activeMode === "year") {
        return selected.indexOf(publication.year) !== -1;
      }

      return publication.tags.some(function (tag) {
        return selected.indexOf(tag) !== -1;
      });
    }

    function renderByYear() {
      yearHeadings.forEach(function (heading) {
        var yearPublications = publications.filter(function (publication) {
          return publication.yearHeading === heading && publicationMatchesFilter(publication);
        });

        if (yearPublications.length) {
          var group = document.createElement("section");
          group.className = "publication-year";
          group.setAttribute("aria-labelledby", heading.id);
          group.appendChild(heading);

          var papers = document.createElement("div");
          group.appendChild(papers);
          list.appendChild(group);
          yearPublications.forEach(function (publication) {
            if (publication.tagList && publication.tagList.parentNode) {
              publication.tagList.parentNode.removeChild(publication.tagList);
            }
            papers.appendChild(publication.article);
          });
        }
      });
    }

    function renderByTopic() {
      areaOrder.forEach(function (area) {
        var areaPublications = publications.filter(function (publication) {
          return publication.area === area && publicationMatchesFilter(publication);
        });

        if (!areaPublications.length) {
          return;
        }

        areaPublications.sort(function (first, second) {
          if (first.publicationYear !== second.publicationYear) {
            return second.publicationYear - first.publicationYear;
          }
          if (first.isFirstAuthor !== second.isFirstAuthor) {
            return first.isFirstAuthor ? -1 : 1;
          }
          return first.originalIndex - second.originalIndex;
        });

        var heading = document.createElement("h2");
        heading.className = "publication-area-heading";

        var headingLabel = document.createElement("span");
        headingLabel.textContent = area;
        heading.appendChild(headingLabel);

        list.appendChild(heading);

        areaPublications.forEach(function (publication) {
          if (publication.tagList && publication.tagList.parentNode !== publication.titleElement) {
            publication.titleElement.appendChild(publication.tagList);
          }
          list.appendChild(publication.article);
        });
      });
    }

    function renderPublications(syncUrl) {
      list.textContent = "";
      if (activeMode === "topic") {
        renderByTopic();
      } else {
        renderByYear();
      }
      updateFilterSummary();
      if (syncUrl !== false) {
        // One history entry for the current view, even after multiple checkbox clicks.
        var url = publicationUrl(activeMode, selectedFilters[activeMode]);
        window.history.replaceState(window.history.state, "", url);
      }
    }

    function setSortMode(mode, syncUrl) {
      activeMode = mode;
      renderPublications(syncUrl);

      controls.querySelectorAll("[data-sort]").forEach(function (button) {
        var isActive = button.getAttribute("data-sort") === mode;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });

      closeFilterMenu();
      updateFilterOptions();
    }

    controls.addEventListener("click", function (event) {
      var button = event.target.closest("[data-sort]");
      if (button && button.dataset.sort !== activeMode) {
        setSortMode(button.getAttribute("data-sort"));
      }
    });

    filterButton.addEventListener("click", function () {
      var willOpen = filterMenu.hidden;
      filterMenu.hidden = !willOpen;
      filterButton.setAttribute("aria-expanded", String(willOpen));
    });

    filterOptions.addEventListener("change", function (event) {
      if (event.target.type !== "checkbox") {
        return;
      }

      var selected = selectedFilters[activeMode];
      var selectedIndex = selected.indexOf(event.target.value);
      if (event.target.checked && selectedIndex === -1) {
        selected.push(event.target.value);
      } else if (!event.target.checked && selectedIndex !== -1) {
        selected.splice(selectedIndex, 1);
      }

      renderPublications();
    });

    function clearFilters() {
      selectedFilters[activeMode] = [];
      updateFilterOptions();
      renderPublications();
    }

    filterClear.addEventListener("click", clearFilters);

    function showTopics(tags) {
      selectedFilters.topic = tags.slice();
      setSortMode("topic");
      header.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    document.querySelectorAll("[data-publication-tags]").forEach(function (link) {
      var tags = link.getAttribute("data-publication-tags").split(",").map(function (tag) {
        return tag.trim();
      }).filter(function (tag) {
        return filterChoices.topic.indexOf(tag) !== -1;
      });
      link.href = publicationUrl("topic", tags);
      link.addEventListener("click", function (event) {
        // Keep the real link available for copying and opening in a new tab.
        event.stopImmediatePropagation();
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        showTopics(tags);
      }, true);
    });

    document.addEventListener("click", function (event) {
      if (!filter.contains(event.target)) {
        closeFilterMenu();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !filterMenu.hidden) {
        closeFilterMenu();
        filterButton.focus();
      }
    });

    restorePublicationView();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializePublicationSort);
  } else {
    initializePublicationSort();
  }
})();
