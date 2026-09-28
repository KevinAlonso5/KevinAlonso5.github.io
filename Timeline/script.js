(function() {
    // ---------- ESTADO ----------
    let events = [];
    let currentDetailId = null;
    let orientation = 'vertical';

    // ---------- REFERENCIAS DOM ----------
    const timelineContainer = document.getElementById('timelineContainer');
    const timelineWrap = document.getElementById('timelineWrap');
    const timelineLine = document.getElementById('timelineLine');
    const createEventBtn = document.getElementById('createEventBtn');
    const toggleOrientationBtn = document.getElementById('toggleOrientationBtn');
    const saveJsonBtn = document.getElementById('saveJsonBtn');
    const importJsonInput = document.getElementById('importJsonInput');
    const clearAllBtn = document.getElementById('clearAllBtn');

    const createModal = document.getElementById('createModal');
    const closeCreateModal = document.getElementById('closeCreateModal');
    const cancelCreateBtn = document.getElementById('cancelCreateBtn');
    const saveEventBtn = document.getElementById('saveEventBtn');

    const eventDateInput = document.getElementById('eventDate');
    const eventTitleInput = document.getElementById('eventTitle');
    const eventDescriptionInput = document.getElementById('eventDescription');
    const eventImageUrlInput = document.getElementById('eventImageUrl');
    const createImagePreview = document.getElementById('createImagePreview');

    const detailModal = document.getElementById('detailModal');
    const closeDetailModal = document.getElementById('closeDetailModal');
    const closeDetailBtn = document.getElementById('closeDetailBtn');
    const deleteEventBtn = document.getElementById('deleteEventBtn');
    const detailTitle = document.getElementById('detailTitle');
    const detailDate = document.getElementById('detailDate');
    const detailImage = document.getElementById('detailImage');
    const detailDescription = document.getElementById('detailDescription');

    // ---------- CONFIGURACIÓN ----------
    const YEAR_INTERVAL = 5;
    const MIN_GAP_PCT = 4;
    const MAX_GAP_PCT = 30;
    const PIXELS_PER_GAP = 60;

    // ---------- UTILIDADES ----------
    function generateId() {
        return Date.now() + '-' + Math.random().toString(36).substring(2, 9);
    }

    function formatDate(dateString) {
        if (!dateString) return 'Fecha desconocida';
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    }

    function dateToDecimalYear(dateString) {
        if (!dateString) return null;
        const parts = dateString.split('-').map(Number);
        const [year, month = 1, day = 1] = parts;
        if (isNaN(year)) return null;
        return year + (month - 1) / 12 + (day - 1) / 365;
    }

    function persistEvents() {
        try {
            localStorage.setItem('timeline_events', JSON.stringify(events));
        } catch (e) {
            console.warn('Error guardando en localStorage', e);
        }
    }

    function loadFromStorage() {
        const stored = localStorage.getItem('timeline_events');
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed)) events = parsed;
            } catch (e) {
                console.warn('Error parseando eventos guardados');
            }
        }
        const storedOrientation = localStorage.getItem('timeline_orientation');
        if (storedOrientation === 'horizontal' || storedOrientation === 'vertical') {
            orientation = storedOrientation;
        }
    }

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function applyOrientation() {
        if (orientation === 'horizontal') {
            timelineWrap.classList.remove('vertical');
            timelineWrap.classList.add('horizontal');
        } else {
            timelineWrap.classList.remove('horizontal');
            timelineWrap.classList.add('vertical');
        }
    }

    // ---------- CÁLCULO DE POSICIONES ----------
    function layoutTimeline() {
        const sorted = [...events].sort((a, b) =>
            (a.date || '').localeCompare(b.date || '')
        );

        if (!sorted.length) {
            return { items: [], marks: [] };
        }

        const decimals = sorted
            .map(ev => dateToDecimalYear(ev.date))
            .filter(v => v !== null);

        if (!decimals.length) {
            return { items: [], marks: [] };
        }

        let minYear = Math.min(...decimals);
        let maxYear = Math.max(...decimals);

        if (minYear === maxYear) {
            minYear -= 2;
            maxYear += 2;
        }

        const startYear = Math.floor(minYear / YEAR_INTERVAL) * YEAR_INTERVAL;
        const endYear = Math.ceil(maxYear / YEAR_INTERVAL) * YEAR_INTERVAL;

        const span = endYear - startYear || 1;

        function pctFromDecimal(d) {
            return ((d - startYear) / span) * 100;
        }

        const items = sorted.map((ev, index) => {
            const d = dateToDecimalYear(ev.date);
            const pct = d === null ? 50 : pctFromDecimal(d);
            return { ev, pct, index };
        });

        const adjusted = items.map(it => ({ ...it }));
        for (let i = 1; i < adjusted.length; i++) {
            const gap = adjusted[i].pct - adjusted[i - 1].pct;
            if (gap < MIN_GAP_PCT) {
                adjusted[i].pct = adjusted[i - 1].pct + MIN_GAP_PCT;
            }
        }
        if (adjusted.length && adjusted[adjusted.length - 1].pct > 100) {
            const overflow = adjusted[adjusted.length - 1].pct - 100;
            const step = overflow / (adjusted.length - 1 || 1);
            for (let i = 1; i < adjusted.length; i++) {
                adjusted[i].pct -= step * i;
            }
        }

        const marks = [];
        for (let y = startYear; y <= endYear; y += YEAR_INTERVAL) {
            const pct = ((y - startYear) / span) * 100;
            marks.push({ year: y, pct });
        }

        return { items: adjusted, marks };
    }

    // ---------- RENDERIZADO ----------
    function renderTimeline() {
        if (!events.length) {
            timelineLine.style.display = 'none';
            timelineContainer.innerHTML = `
                <div class="empty-state">
                    <p style="font-size: 1.2rem; margin-bottom: 0.5rem;">✨ No hay eventos</p>
                    <p style="font-size: 0.9rem;">Haz clic en "Crear evento" para empezar</p>
                </div>
            `;
            return;
        }

        timelineLine.style.display = 'block';

        const { items, marks } = layoutTimeline();
        const isHorizontal = orientation === 'horizontal';

        let marksHtml = marks.map((m, idx) => {
            const sideClass = idx % 2 === 0 ? '' : (isHorizontal ? 'below' : 'right-side');
            return `
                <div class="year-marker ${sideClass}" style="${isHorizontal ? 'left' : 'top'}: ${m.pct}%;">
                    <div class="year-line"></div>
                    <div class="year-label">${m.year}</div>
                </div>
            `;
        }).join('');

        const itemsHtml = items.map((item, index) => {
            const ev = item.ev;
            const pct = item.pct;

            // z-index base: los que van más abajo en el tiempo se apilan encima
            // para que los eventos más recientes (que están más abajo) no queden tapados
            const baseZ = 10 + index;

            const hasImage = ev.imageUrl && ev.imageUrl.trim() !== '';
            const thumbHtml = hasImage
                ? `<img class="thumb" src="${escapeHtml(ev.imageUrl)}" alt="${escapeHtml(ev.title)}" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'64\\' height=\\'64\\' viewBox=\\'0 0 24 24\\' fill=\\'none\\' stroke=\\'%2394a3b8\\' stroke-width=\\'1.5\\'%3E%3Crect x=\\'2\\' y=\\'2\\' width=\\'20\\' height=\\'20\\' rx=\\'4\\'/%3E%3Ccircle cx=\\'9\\' cy=\\'9\\' r=\\'2\\'/%3E%3Cpath d=\\'M21 15l-5-5L5 21\\'/%3E%3C/svg%3E'; this.classList.add('thumb-placeholder'); this.style.objectFit='contain'; this.style.padding='0.5rem';"`
                : `<div class="thumb-placeholder">🖼️</div>`;

            const cardContent = `
                <div class="tl-card" data-id="${ev.id}">
                    <span class="tl-date-tag">${formatDate(ev.date)}</span>
                    ${thumbHtml}
                    <div class="event-info">
                        <div class="event-title">${escapeHtml(ev.title)}</div>
                    </div>
                </div>
            `;

            if (isHorizontal) {
                const side = index % 2 === 0 ? 'top' : 'bottom';
                return `
                    <div class="tl-item ${side}"
                         style="position: absolute; left: ${pct}%; transform: translateX(-50%); width: 240px; z-index: ${baseZ};">
                        ${cardContent}
                        <div class="tl-station"></div>
                    </div>
                `;
            } else {
                const side = index % 2 === 0 ? 'left' : 'right';
                return `
                    <div class="tl-item ${side}" data-pct="${pct}"
                         style="position: absolute; top: ${pct}%; left: 0; right: 0; transform: translateY(-50%); z-index: ${baseZ};">
                        ${side === 'left' ? cardContent : ''}
                        <div class="tl-station"></div>
                        ${side === 'right' ? cardContent : ''}
                    </div>
                `;
            }
        }).join('');

        let containerStyle = '';
        if (!isHorizontal) {
            const totalHeight = Math.max(items.length * 90, 400);
            containerStyle = `position: relative; min-height: ${totalHeight}px; padding: 3rem 0;`;
        } else {
            containerStyle = 'position: relative;';
        }

        timelineContainer.innerHTML = `
            <div style="${containerStyle}">
                ${marksHtml}
                ${itemsHtml}
            </div>
        `;

        if (isHorizontal) {
            const inner = timelineContainer.firstElementChild;
            if (inner) {
                const totalWidth = Math.max(items.length * 280, 800);
                inner.style.minWidth = totalWidth + 'px';
                inner.style.height = '320px';
            }
        }

        // Listeners de las tarjetas
        document.querySelectorAll('.tl-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.getAttribute('data-id');
                openDetailModal(id);
            });
        });

        // Reforzar la elevación al pasar el ratón: subimos también el item padre
        document.querySelectorAll('.tl-item').forEach(item => {
            const card = item.querySelector('.tl-card');
            if (!card) return;

            item.addEventListener('mouseenter', () => {
                const currentZ = parseInt(item.style.zIndex) || 1;
                // Guardamos el z original en un atributo data para poder restaurarlo
                if (!item.dataset.originalZ) {
                    item.dataset.originalZ = currentZ;
                }
                item.style.zIndex = 9999;
            });

            item.addEventListener('mouseleave', () => {
                if (item.dataset.originalZ) {
                    item.style.zIndex = item.dataset.originalZ;
                }
            });
        });
    }

    // ---------- MODAL CREAR ----------
    function openCreateModal() {
        eventDateInput.value = new Date().toISOString().slice(0, 10);
        eventTitleInput.value = '';
        eventDescriptionInput.value = '';
        eventImageUrlInput.value = '';
        createImagePreview.style.display = 'none';
        createImagePreview.src = '';
        createModal.classList.add('active');
    }

    function closeCreateModalFn() {
        createModal.classList.remove('active');
    }

    eventImageUrlInput.addEventListener('input', () => {
        const url = eventImageUrlInput.value.trim();
        if (url) {
            createImagePreview.src = url;
            createImagePreview.style.display = 'block';
            createImagePreview.onerror = () => {
                createImagePreview.style.display = 'none';
            };
        } else {
            createImagePreview.style.display = 'none';
        }
    });

    function saveNewEvent() {
        const date = eventDateInput.value.trim();
        const title = eventTitleInput.value.trim();
        const description = eventDescriptionInput.value.trim();
        const imageUrl = eventImageUrlInput.value.trim();

        if (!date || !title) {
            alert('Fecha y título son obligatorios');
            return;
        }

        events.push({
            id: generateId(),
            date, title, description, imageUrl
        });

        persistEvents();
        renderTimeline();
        closeCreateModalFn();
    }

    // ---------- MODAL DETALLE ----------
    function openDetailModal(id) {
        const event = events.find(ev => ev.id === id);
        if (!event) return;

        currentDetailId = id;
        detailTitle.textContent = event.title || 'Sin título';
        detailDate.textContent = formatDate(event.date);
        detailDescription.textContent = event.description || 'Sin descripción';

        if (event.imageUrl && event.imageUrl.trim() !== '') {
            detailImage.src = event.imageUrl;
            detailImage.style.display = 'block';
            detailImage.onerror = () => { detailImage.style.display = 'none'; };
        } else {
            detailImage.style.display = 'none';
            detailImage.src = '';
        }

        detailModal.classList.add('active');
    }

    function closeDetailModalFn() {
        detailModal.classList.remove('active');
        currentDetailId = null;
    }

    function deleteCurrentEvent() {
        if (!currentDetailId) return;
        if (!confirm('¿Eliminar este evento definitivamente?')) return;

        events = events.filter(ev => ev.id !== currentDetailId);
        persistEvents();
        renderTimeline();
        closeDetailModalFn();
    }

    // ---------- JSON ----------
    function saveAsJSON() {
        if (!events.length) {
            alert('No hay eventos para guardar');
            return;
        }
        const dataStr = JSON.stringify(events, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `linea-tiempo-${new Date().toISOString().slice(0,10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function importFromJSON(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                if (!Array.isArray(imported)) throw new Error('El JSON debe ser un array de eventos');
                const valid = imported.every(ev => ev && typeof ev === 'object' && ev.id && ev.date && ev.title);
                if (!valid) throw new Error('Formato de evento incorrecto. Se requiere id, date y title.');

                if (confirm('¿Reemplazar la línea de tiempo actual con la importada? (Cancelar para añadir)')) {
                    events = imported;
                } else {
                    const existingIds = new Set(events.map(ev => ev.id));
                    const toAdd = imported.map(ev => existingIds.has(ev.id) ? { ...ev, id: generateId() } : ev);
                    events = [...events, ...toAdd];
                }
                persistEvents();
                renderTimeline();
                alert(`Importados ${imported.length} eventos.`);
            } catch (err) {
                alert('Error al importar: ' + err.message);
            }
        };
        reader.readAsText(file);
    }

    function clearAllEvents() {
        if (!events.length) return;
        if (confirm('¿Borrar TODOS los eventos? Esta acción no se puede deshacer.')) {
            events = [];
            persistEvents();
            renderTimeline();
        }
    }

    // ---------- EVENT LISTENERS ----------
    createEventBtn.addEventListener('click', openCreateModal);
    closeCreateModal.addEventListener('click', closeCreateModalFn);
    cancelCreateBtn.addEventListener('click', closeCreateModalFn);
    saveEventBtn.addEventListener('click', saveNewEvent);

    createModal.addEventListener('click', (e) => {
        if (e.target === createModal) closeCreateModalFn();
    });
    detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) closeDetailModalFn();
    });

    closeDetailModal.addEventListener('click', closeDetailModalFn);
    closeDetailBtn.addEventListener('click', closeDetailModalFn);
    deleteEventBtn.addEventListener('click', deleteCurrentEvent);

    toggleOrientationBtn.addEventListener('click', () => {
        orientation = orientation === 'vertical' ? 'horizontal' : 'vertical';
        localStorage.setItem('timeline_orientation', orientation);
        applyOrientation();
        renderTimeline();
    });

    saveJsonBtn.addEventListener('click', saveAsJSON);

    importJsonInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) importFromJSON(file);
        importJsonInput.value = '';
    });

    clearAllBtn.addEventListener('click', clearAllEvents);

    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (events.length) renderTimeline();
        }, 200);
    });

    // ---------- INICIALIZACIÓN ----------
    loadFromStorage();
    applyOrientation();
    renderTimeline();
})();