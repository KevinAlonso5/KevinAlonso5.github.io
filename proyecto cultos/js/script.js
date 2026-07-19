// ---------- Estado ----------
let characters = [];
let editingIndex = null;
let newImageData = null;

// ---------- Tipos de habilidad ----------
const SKILL_TYPES = [
  { icon: '🏃', label: 'Forma Física' },
  { icon: '⚔️', label: 'Combate' },
  { icon: '🗣️', label: 'Interacción' },
  { icon: '👁️', label: 'Percepción' },
  { icon: '🕵️', label: 'Subterfugio' },
  { icon: '📚', label: 'Cultura' },
  { icon: '🛠️', label: 'Profesión' },
  { icon: '📜', label: 'Ocultismo' },
  { icon: '✨', label: 'Arcana' }
];

// ---------- Referencias DOM ----------
const container = document.getElementById('strip');
const addBtn = document.getElementById('addBtn');
const resetBtn = document.getElementById('resetBtn');
const counter = document.getElementById('counter');
const modal = document.getElementById('modal');
const closeModal = document.getElementById('closeModal');
const saveBtn = document.getElementById('saveBtn');
const deleteBtn = document.getElementById('deleteBtn');
const addSkillBtn = document.getElementById('addSkillBtn');
const skillsList = document.getElementById('skillsList');
const editQuote = document.getElementById('editQuote');
const editMilestones = document.getElementById('editMilestones');
const editComplication = document.getElementById('editComplication');

// Campos del modal
const imgInput = document.getElementById('imgInput');
const imgPreview = document.getElementById('imgPreview');
const editName = document.getElementById('editName');
const editConcept = document.getElementById('editConcept');
const editFor = document.getElementById('editFor');
const editRef = document.getElementById('editRef');
const editVol = document.getElementById('editVol');
const editInt = document.getElementById('editInt');
const displayAgu = document.getElementById('displayAgu');
const displayRes = document.getElementById('displayRes');
const displayEnt = document.getElementById('displayEnt');
const displayEst = document.getElementById('displayEst');

// ---------- Cálculos ----------
function calcAgu(forVal, volVal) {
  return Math.floor(forVal + volVal / 2);
}
function calcRes(aguVal) {
  return aguVal * 3;
}
function calcEnt(volVal, intVal) {
  return Math.floor(volVal + intVal / 2);
}
function calcEst(entVal) {
  return entVal * 3;
}

// ---------- Guardar/Cargar ----------
function saveToStorage() {
  localStorage.setItem('cultos_characters', JSON.stringify(characters));
}

function loadFromStorage() {
  const data = localStorage.getItem('cultos_characters');
  if (data) {
    try { characters = JSON.parse(data); } catch(e) { characters = []; }
  }
    if (characters.length === 0) {
    characters = [
      { 
        name: 'Simon Baudershire', 
        concept: 'Independiente en el exilio',
        quote: 'Comprendo. Tomo nota de ello para más adelante.',
        milestones: 'Su hermana embarazada murió en El Cairo | Tuyo que abandonar su amado Londres | Sirvió en Bosnia como voluntario | De pequeño se colaba en la biblioteca prohibida',
        complication: 'Su prepotencia lo lleva a tratar a los demás como a niños',
        for: 2, ref: 3, vol: 9, int: 6, 
        img: '',
        skills: [
          { type: '🏃', name: 'Mens sana', value: 2 },
          { type: '⚔️', name: 'Escasa experiencia', value: 2 },
          { type: '👁️', name: 'Pequeños detalles', value: 4 },
          { type: '🕵️', name: 'Permanecer en silencio', value: 2 },
          { type: '🗣️', name: 'Flema inglesa', value: 4 },
          { type: '📚', name: 'Ávido lector', value: 7 },
          { type: '🛠️', name: 'Diletante británico', value: 5 },
          { type: '📜', name: 'Conocimiento del más allá', value: 6 },
          { type: '✨', name: 'Signo rojo', value: 5 },
          { type: '✨', name: 'Signo de Voor', value: 3 }
        ]
      },
      { 
        name: 'Michelle Deveraux', 
        concept: 'Superviviente urbana',
        quote: 'El peor monstruo es uno mismo.',
        milestones: 'Era una joven estudiante despreocupada | Lo perdió todo debido al huracán Katrina | Tuvo que hacer cosas indescriptibles | Oficialmente se la considera muerta',
        complication: 'Su desconfianza en los demás está tornándose en paranoia',
        for: 6, ref: 7, vol: 5, int: 2, 
        img: '',
        skills: [
          { type: '🏃', name: 'Disturbios y saqueos', value: 6 },
          { type: '⚔️', name: 'Machetazos', value: 6 },
          { type: '👁️', name: 'Dormir con un ojo abierto', value: 7 },
          { type: '🕵️', name: 'Tender emboscadas', value: 4 },
          { type: '🗣️', name: 'Pocas palabras', value: 3 },
          { type: '📚', name: 'Autodidacta', value: 3 },
          { type: '🛠️', name: 'Superviviente callejera', value: 7 },
          { type: '📜', name: 'Ha visto y oído cosas', value: 3 },
          { type: '✨', name: 'Voces en el vacío', value: 1 }
        ]
      },
      { 
        name: 'Glenda Fox', 
        concept: 'Estudiosa de lo oculto',
        quote: 'Comprendo. Tomo nota de ello para más adelante.',
        milestones: 'Experimentó con drogas y fue musa underground | Una herencia le permitió vivir sin preocupaciones | Su interés por lo oculto nació en sesiones espiritistas | Conoce gente en todo tipo de círculos',
        complication: 'Necesita tener la última palabra',
        for: 2, ref: 3, vol: 9, int: 6, 
        img: '',
        skills: [
          { type: '🏃', name: 'Largos paseos', value: 3 },
          { type: '⚔️', name: 'Taichi', value: 5 },
          { type: '👁️', name: 'Fijarse en los detalles', value: 2 },
          { type: '🗣️', name: 'Embaucar', value: 3 },
          { type: '🕵️', name: 'Negociación', value: 5 },
          { type: '📚', name: 'Círculos artísticos', value: 6 },
          { type: '🛠️', name: 'Restauración de arte', value: 3 },
          { type: '📜', name: 'Ciencias ocultas', value: 5 },
          { type: '✨', name: 'Susurros', value: 5 },
          { type: '✨', name: 'Melodía infernal', value: 3 }
        ]
      },
      { 
        name: 'Jason Scott', 
        concept: 'Redneck hambriento de conocimiento',
        quote: 'Conozco bien a los animales, y no somos mejores que ellos.',
        milestones: 'Nació en viernes | Su madre intentó ocultarle su herencia | Es el único de su estirpe con carrera universitaria | Liquidó a un periodista que hacía preguntas incómodas',
        complication: 'Ha probado la carne humana. Y le ha gustado.',
        for: 4, ref: 5, vol: 6, int: 5, 
        img: '',
        skills: [
          { type: '🏃', name: 'Senderismo', value: 5 },
          { type: '⚔️', name: 'Kick boxing', value: 5 },
          { type: '👁️', name: 'Identificar síntomas', value: 6 },
          { type: '🗣️', name: 'Mentira piadosa', value: 4 },
          { type: '🕵️', name: 'Confía en mí', value: 7 },
          { type: '📚', name: 'Universitario', value: 3 },
          { type: '🛠️', name: 'Veterinario rural', value: 5 },
          { type: '📜', name: 'Saber de los White', value: 4 },
          { type: '✨', name: 'Salvaguarda arcana', value: 1 }
        ]
      },
      { 
        name: 'Sasha Slatkovic', 
        concept: 'Mercenario con ansia de poder',
        quote: 'Voy a disfrutar tanto como tú sufras.',
        milestones: 'Fue entrenado por la CIA | Fue el único superviviente de la masacre de Skatorice | Su mujer lo engañó con su mejor amigo | Los cadáveres nunca aparecieron',
        complication: 'Es un criminal de guerra buscado por la justicia internacional',
        for: 7, ref: 6, vol: 4, int: 3, 
        img: '',
        skills: [
          { type: '🏃', name: 'Entrenamiento severo', value: 7 },
          { type: '⚔️', name: 'Cien formas de matar', value: 7 },
          { type: '👁️', name: 'Sentido de batalla', value: 5 },
          { type: '🕵️', name: 'Misión de infiltración', value: 5 },
          { type: '🗣️', name: 'Intimidar', value: 5 },
          { type: '📚', name: 'Supersticiones', value: 3 },
          { type: '🛠️', name: 'Conducción agresiva', value: 6 },
          { type: '📜', name: 'Tortura', value: 2 }
        ]
      },
      { 
        name: 'Sean Rodhe', 
        concept: 'Ladrona de guante blanco',
        quote: 'Si se puede cerrar, se puede abrir.',
        milestones: 'Le encanta inventar historias sobre su pasado | Su primer asesinato fue en defensa propia | Ha recibido más de una paliza por robos fallidos | Robó un libro en una logia de Arkham y se lo quedó',
        complication: 'La adrenalina se ha convertido en una adicción para ella',
        for: 3, ref: 8, vol: 4, int: 5, 
        img: '',
        skills: [
          { type: '🏃', name: 'Trepar y escapar', value: 7 },
          { type: '⚔️', name: 'Asesinato con alevosía', value: 4 },
          { type: '👁️', name: 'Ojos en la nuca', value: 4 },
          { type: '🕵️', name: 'Entrar sin invitación', value: 6 },
          { type: '🗣️', name: 'Asertividad agresiva', value: 4 },
          { type: '📚', name: 'Cosas caras', value: 4 },
          { type: '🛠️', name: 'Robo por Internet', value: 4 },
          { type: '📜', name: 'Cosas que nadie debería saber', value: 4 },
          { type: '✨', name: 'Pasadizo de Yog-Sothoth', value: 3 }
        ]
      }
    ];
    saveToStorage();
  }
  // Asegurar que todos tengan skills
  characters = characters.map(c => ({
    ...c,
    skills: c.skills || []
  }));
}

function updateCounter() {
  counter.textContent = `${characters.length} personajes`;
}

// ---------- Renderizar ----------
function render() {
  container.innerHTML = '';
  
  container.className = 'strip';
  
  if (characters.length === 0) {
    container.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:var(--muted);font-size:1.2rem;flex-direction:column;gap:12px;">
        <span style="font-size:3rem;">🎭</span>
        <span>No hay personajes. ¡Añade uno!</span>
      </div>
    `;
    updateCounter();
    return;
  }

  const count = characters.length;
  if (count <= 6) {
    container.classList.add(`grid-${count}`);
  }

  characters.forEach((char, idx) => {
    const agu = calcAgu(char.for, char.vol);
    const ent = calcEnt(char.vol, char.int);
    const def = char.ref + 5;

    const card = document.createElement('div');
    card.className = 'card fade-in';

    let skillsHtml = '';
    if (char.skills && char.skills.length > 0) {
      skillsHtml = char.skills.map(s => `
        <span class="skill">
          <span class="icon">${s.type || '📜'}</span>
          <span class="sname">${s.name || 'Habilidad'}</span>
          <span class="sval">${s.value || 0}</span>
        </span>
      `).join('');
    }

    card.innerHTML = `
      <div class="card-inner">
        <div class="hero">
          ${char.img ? `<img src="${char.img}" alt="${char.name}">` : 
            `<div class="placeholder">🎭</div>`}
        </div>
        <div class="meta">
          <div class="name">${char.name}</div>
          
          <!-- Cita -->
          ${char.quote ? `<div class="quote">"${char.quote}"</div>` : ''}
          
          <!-- Hitos -->
          ${char.milestones ? `
            <div class="milestones">
              ${char.milestones.split('|').map(m => 
                `<span class="milestone">📌 ${m.trim()}</span>`
              ).join('')}
            </div>
          ` : ''}
          
          <!-- Complicación -->
          ${char.complication ? `
            <div class="complication">⚠️ ${char.complication}</div>
          ` : ''}
          
          <!-- Fila 1: FOR, REF, VOL, INT -->
          <div class="stats-main">
            <div class="stat-main"><b>${char.for}</b><small>FOR</small></div>
            <div class="stat-main"><b>${char.ref}</b><small>REF</small></div>
            <div class="stat-main"><b>${char.vol}</b><small>VOL</small></div>
            <div class="stat-main"><b>${char.int}</b><small>INT</small></div>
          </div>
          
          <!-- Fila 2: AGU, ENT, DEF -->
          <div class="stats-calc">
            <div class="stat-calc"><b>${agu}</b><small>AGU</small></div>
            <div class="stat-calc"><b>${ent}</b><small>ENT</small></div>
            <div class="stat-calc"><b>${def}</b><small>DEF</small></div>
          </div>
          
          <!-- Fila 3: Habilidades -->
          <div class="skills-wrapper">
            <div class="skills-label">⚡ Habilidades</div>
            <div class="skills">${skillsHtml || '<span style="color:var(--muted);font-size:0.55rem;">Sin habilidades</span>'}</div>
          </div>
        </div>
      </div>
      <button class="delete" data-index="${idx}">✕</button>
    `;
    card.addEventListener('click', (e) => {
      if (e.target.closest('.delete')) return;
      openModal(idx);
    });

    container.appendChild(card);
  });

  document.querySelectorAll('.delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      if (confirm(`¿Eliminar a "${characters[idx].name}"?`)) {
        characters.splice(idx, 1);
        saveToStorage();
        render();
        updateCounter();
      }
    });
  });

  updateCounter();
}

// ---------- Modal ----------
function openModal(index) {
  editingIndex = index;
  newImageData = null;
  const char = characters[index];
  if (!char) return;

  editName.value = char.name || '';
  editConcept.value = char.concept || '';
  editQuote.value = char.quote || '';
  editMilestones.value = char.milestones || '';
  editComplication.value = char.complication || '';
  editFor.value = char.for || 3;
  editRef.value = char.ref || 3;
  editVol.value = char.vol || 3;
  editInt.value = char.int || 3;

  if (char.img) {
    imgPreview.innerHTML = `<img src="${char.img}" alt="preview">`;
  } else {
    imgPreview.innerHTML = `<span style="color:#9aa0a6;">🖼️ Sin imagen</span>`;
  }
  imgInput.value = '';

  renderSkillsModal(char);
  updateDisplay();
  modal.classList.add('show');
}

function renderSkillsModal(char) {
  skillsList.innerHTML = '';
  if (!char.skills || char.skills.length === 0) {
    skillsList.innerHTML = `<div style="color:var(--muted);font-size:13px;padding:8px;text-align:center;">Sin habilidades</div>`;
    return;
  }
  
  char.skills.forEach((skill, idx) => {
    const div = document.createElement('div');
    div.className = 'skill-item';
    div.innerHTML = `
      <select class="skill-type" data-idx="${idx}">
        ${SKILL_TYPES.map(t => `
          <option value="${t.icon}" ${t.icon === skill.type ? 'selected' : ''}>${t.icon}</option>
        `).join('')}
      </select>
      <input type="text" class="skill-name" data-idx="${idx}" value="${skill.name || ''}" placeholder="Nombre">
      <input type="number" class="skill-value" data-idx="${idx}" min="0" max="10" value="${skill.value || 0}">
      <button class="remove-skill" data-idx="${idx}">✕</button>
    `;
    skillsList.appendChild(div);
  });
  
  skillsList.querySelectorAll('.skill-type').forEach(el => {
    el.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      const char = characters[editingIndex];
      char.skills[idx].type = e.target.value;
    });
  });
  
  skillsList.querySelectorAll('.skill-name').forEach(el => {
    el.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      const char = characters[editingIndex];
      char.skills[idx].name = e.target.value;
    });
  });
  
  skillsList.querySelectorAll('.skill-value').forEach(el => {
    el.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      const char = characters[editingIndex];
      char.skills[idx].value = parseInt(e.target.value) || 0;
    });
  });
  
  skillsList.querySelectorAll('.remove-skill').forEach(el => {
    el.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      const char = characters[editingIndex];
      char.skills.splice(idx, 1);
      renderSkillsModal(char);
    });
  });
}

function closeModalFn() {
  modal.classList.remove('show');
  editingIndex = null;
}

function updateDisplay() {
  const forVal = parseInt(editFor.value) || 3;
  const volVal = parseInt(editVol.value) || 3;
  const intVal = parseInt(editInt.value) || 3;
  const agu = calcAgu(forVal, volVal);
  const res = calcRes(agu);
  const ent = calcEnt(volVal, intVal);
  const est = calcEst(ent);
  displayAgu.textContent = agu;
  displayRes.textContent = res;
  displayEnt.textContent = ent;
  displayEst.textContent = est;
}

function saveFromModal() {
  console.log('🟢 saveFromModal ejecutado');  // ← Línea de depuración
  if (editingIndex === null) return;
  const char = characters[editingIndex];
  char.name = editName.value.trim() || 'Sin nombre';
  char.concept = editConcept.value.trim() || 'Sin concepto';
  char.quote = editQuote.value.trim() || '';
  char.milestones = editMilestones.value.trim() || '';
  char.complication = editComplication.value.trim() || '';
  char.for = parseInt(editFor.value) || 3;
  char.ref = parseInt(editRef.value) || 3;
  char.vol = parseInt(editVol.value) || 3;
  char.int = parseInt(editInt.value) || 3;

  // Si hay una nueva imagen capturada por el evento change, usarla
  if (newImageData) {
    char.img = newImageData;
    newImageData = null;
  }
  
  saveToStorage();
  render();
  closeModalFn();
}

function deleteFromModal() {
  if (editingIndex === null) return;
  if (confirm(`¿Eliminar a "${characters[editingIndex].name}"?`)) {
    characters.splice(editingIndex, 1);
    saveToStorage();
    render();
    closeModalFn();
  }
}

function addCharacter() {
  if (characters.length >= 6) {
    alert('Máximo 6 personajes');
    return;
  }
  const newChar = {
    name: 'Nuevo personaje',
    concept: 'Sin concepto',
    for: 3,
    ref: 3,
    vol: 3,
    int: 3,
    img: '',
    skills: []
  };
  characters.push(newChar);
  saveToStorage();
  render();
  setTimeout(() => {
    container.scrollTo({ left: container.scrollWidth, behavior: 'smooth' });
  }, 100);
  openModal(characters.length - 1);
}

function addSkill() {
  if (editingIndex === null) return;
  const char = characters[editingIndex];
  if (!char.skills) char.skills = [];
  char.skills.push({ type: '📜', name: 'Nueva habilidad', value: 1 });
  renderSkillsModal(char);
}

function resetAll() {
  if (confirm('¿Borrar todos los personajes?')) {
    characters = [];
    saveToStorage();
    render();
  }
}

// ---------- Eventos ----------
addBtn.addEventListener('click', addCharacter);
resetBtn.addEventListener('click', resetAll);
closeModal.addEventListener('click', closeModalFn);
saveBtn.addEventListener('click', saveFromModal);
deleteBtn.addEventListener('click', deleteFromModal);
addSkillBtn.addEventListener('click', addSkill);

[editFor, editVol, editInt].forEach(el => {
  el.addEventListener('input', updateDisplay);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModalFn();
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModalFn();
});

// Evento para capturar nueva imagen
imgInput.addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(event) {
      newImageData = event.target.result;
      imgPreview.innerHTML = `<img src="${newImageData}" alt="preview">`;
    };
    reader.readAsDataURL(file);
  }
});

// ---------- Inicializar ----------
loadFromStorage();
render();