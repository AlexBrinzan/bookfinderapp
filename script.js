// /C:/Users/alexb/OneDrive/Documents/GIT stuff/bookfinderapp/bookfinderapp/script.js
// GitHub Copilot

(() => {
    // Config
    const API_BASE = 'https://openlibrary.org/search.json';
    const COVER_BY_ID = id => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;
    const COVER_BY_OLID = olid => `https://covers.openlibrary.org/b/olid/${olid}-M.jpg`;
    const PLACEHOLDER = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="260"><rect fill="#eee" width="100%" height="100%"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#999" font-family="Arial" font-size="16">No cover</text></svg>`
    );

    // Create minimal UI if not present
    let root = document.getElementById('bookfinder-root');
    if (!root) {
        root = document.createElement('div');
        root.id = 'bookfinder-root';
        root.style.maxWidth = '800px';
        root.style.margin = '12px auto';
        root.innerHTML = `
            <form id="searchForm" style="display:flex;gap:8px;margin-bottom:12px;">
                <input id="searchInput" type="search" placeholder="Titlu, autor sau cuvânt-cheie" style="flex:1;padding:8px;font-size:16px" />
                <button type="submit" style="padding:8px 12px">Cauta</button>
            </form>
            <div id="status" style="margin-bottom:8px;color:#555"></div>
            <div id="results"></div>
        `;
        document.body.prepend(root);
    }

    const form = document.getElementById('searchForm');
    const input = document.getElementById('searchInput');
    const status = document.getElementById('status');
    const results = document.getElementById('results');

    let debounceTimer = null;
    let controller = null;

    function setStatus(text) {
        status.textContent = text || '';
    }

    function clearResults() {
        results.innerHTML = '';
    }

    function renderNoResults(query) {
        clearResults();
        const el = document.createElement('div');
        el.textContent = query ? `Niciun rezultat pentru "${query}".` : 'Introduceți un termen de căutare.';
        el.style.color = '#555';
        results.appendChild(el);
    }

    function renderError(err) {
        clearResults();
        const el = document.createElement('div');
        el.textContent = `Eroare: ${err.message || err}`;
        el.style.color = 'crimson';
        results.appendChild(el);
    }

    function createCard(doc) {
        const card = document.createElement('div');
        card.style.display = 'flex';
        card.style.gap = '12px';
        card.style.padding = '8px';
        card.style.borderBottom = '1px solid #eee';
        card.style.alignItems = 'flex-start';

        const cover = document.createElement('img');
        cover.alt = doc.title || 'Cover';
        cover.width = 90;
        cover.height = 130;
        cover.style.objectFit = 'cover';
        cover.style.flex = '0 0 90px';
        cover.style.border = '1px solid #ddd';
        // choose cover
        if (doc.cover_i) cover.src = COVER_BY_ID(doc.cover_i);
        else if (doc.cover_edition_key && doc.cover_edition_key.length) cover.src = COVER_BY_OLID(doc.cover_edition_key[0]);
        else cover.src = PLACEHOLDER;

        const meta = document.createElement('div');
        meta.style.flex = '1';

        const title = document.createElement('a');
        title.href = doc.key ? `https://openlibrary.org${doc.key}` : '#';
        title.target = '_blank';
        title.rel = 'noopener noreferrer';
        title.textContent = doc.title || 'Untitled';
        title.style.fontSize = '16px';
        title.style.fontWeight = '600';
        title.style.color = '#0066c0';
        title.style.textDecoration = 'none';

        const authors = document.createElement('div');
        authors.textContent = doc.author_name ? doc.author_name.join(', ') : 'Autor necunoscut';
        authors.style.color = '#333';
        authors.style.marginTop = '6px';

        const details = document.createElement('div');
        details.style.marginTop = '8px';
        details.style.fontSize = '13px';
        details.style.color = '#666';
        const year = doc.first_publish_year ? ` • ${doc.first_publish_year}` : '';
        const editionCount = doc.edition_count ? ` • ${doc.edition_count} ediții` : '';
        details.textContent = (doc.subtitle ? doc.subtitle + ' ' : '') + year + editionCount;

        meta.appendChild(title);
        meta.appendChild(authors);
        meta.appendChild(details);

        card.appendChild(cover);
        card.appendChild(meta);
        return card;
    }

    async function searchBooks(query) {
        if (!query || !query.trim()) {
            setStatus('');
            renderNoResults('');
            return;
        }

        // cancel previous
        if (controller) controller.abort();
        controller = new AbortController();
        const signal = controller.signal;

        setStatus('Se caută...');
        clearResults();

        const url = `${API_BASE}?q=${encodeURIComponent(query.trim())}&limit=20`;
        try {
            const res = await fetch(url, { signal });
            if (!res.ok) throw new Error(`Răspuns server: ${res.status}`);
            const data = await res.json();

            if (!data || !data.docs || data.docs.length === 0) {
                setStatus('');
                renderNoResults(query);
                return;
            }

            setStatus(`Găsite ${data.numFound} rezultate (afișate ${data.docs.length})`);
            clearResults();
            data.docs.forEach(doc => {
                results.appendChild(createCard(doc));
            });
        } catch (err) {
            if (err.name === 'AbortError') {
                // aborted by a newer request - ignore silently
                return;
            }
            setStatus('');
            renderError(err);
        }
    }

    // Debounced input handling
    function queueSearch(q) {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => searchBooks(q), 300);
    }

    // Form submit or input
    form.addEventListener('submit', e => {
        e.preventDefault();
        queueSearch(input.value);
    });

    input.addEventListener('input', () => {
        queueSearch(input.value);
    });

    // Provide initial hint
    renderNoResults('');
})();