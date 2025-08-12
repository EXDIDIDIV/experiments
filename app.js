// app.js - dynamic gallery logic
// This script fetches the manifest, builds the tag filters, and renders
// experiment cards with live search and tag selection. It runs after the
// DOM is ready.

document.addEventListener('DOMContentLoaded', function () {
  const gallery = document.getElementById('gallery');
  const searchInput = document.getElementById('searchInput');
  const filterSection = document.getElementById('filterSection');
  let experiments = [];
  const selectedTags = new Set();

  // Fetch the JSON manifest and initialise the UI
  fetch('manifest.json')
    .then((res) => res.json())
    .then((data) => {
      experiments = data;
      buildTagFilters(data);
      renderGallery();
    })
    .catch((err) => {
      console.error('Failed to load manifest:', err);
    });

  /**
   * Build tag filter checkboxes based on the manifest. Tags are deduplicated
   * and sorted alphabetically. When a checkbox changes, update the
   * selectedTags set and re-render the gallery.
   */
  function buildTagFilters(data) {
    const tagCounts = {};
    data.forEach((item) => {
      (item.tags || []).forEach((tag) => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    Object.keys(tagCounts)
      .sort((a, b) => a.localeCompare(b))
      .forEach((tag) => {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = tag;
        checkbox.addEventListener('change', function () {
          if (this.checked) {
            selectedTags.add(this.value);
          } else {
            selectedTags.delete(this.value);
          }
          renderGallery();
        });
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(tag));
        filterSection.appendChild(label);
      });
  }

  /**
   * Render the gallery by applying the search and tag filters. Items that
   * satisfy the current search term and selected tags are displayed as cards.
   */
  function renderGallery() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    gallery.innerHTML = '';
    experiments.forEach((item) => {
      // Filter by selected tags (require all selected tags to be present)
      if (selectedTags.size > 0) {
        const hasAllSelected = [...selectedTags].every((tag) =>
          (item.tags || []).includes(tag)
        );
        if (!hasAllSelected) return;
      }
      // Filter by search term (match against title, description and tags)
      const text = (
        (item.title || '') +
        ' ' +
        (item.description || '') +
        ' ' +
        (item.tags || []).join(' ')
      ).toLowerCase();
      if (searchTerm && !text.includes(searchTerm)) {
        return;
      }
      // Create card element
      const cardLink = document.createElement('a');
      cardLink.href = `${item.folder}/index.html`;
      cardLink.className = 'card';
      // Cover image
      const img = document.createElement('img');
      img.src = item.coverImage;
      img.alt = item.title;
      cardLink.appendChild(img);
      // Card content
      const content = document.createElement('div');
      content.className = 'card-content';
      const titleEl = document.createElement('h3');
      titleEl.className = 'card-title';
      titleEl.textContent = item.title;
      const descEl = document.createElement('p');
      descEl.className = 'card-description';
      descEl.textContent = item.description;
      const tagsEl = document.createElement('div');
      tagsEl.className = 'card-tags';
      (item.tags || []).forEach((tag) => {
        const span = document.createElement('span');
        span.className = 'card-tag';
        span.textContent = tag;
        tagsEl.appendChild(span);
      });
      content.appendChild(titleEl);
      content.appendChild(descEl);
      content.appendChild(tagsEl);
      cardLink.appendChild(content);
      gallery.appendChild(cardLink);
    });
  }

  // Update gallery on each keystroke in the search bar
  searchInput.addEventListener('input', renderGallery);
});