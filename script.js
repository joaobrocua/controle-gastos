// Controle de Gastos — HTML/CSS/JS puro, sem dependências externas.

const STORAGE_KEY = 'controle-gastos-v2';

const CATEGORIAS = {
  salario:     'Salário',
  freelance:   'Freelance',
  alimentacao: 'Alimentação',
  transporte:  'Transporte',
  moradia:     'Moradia',
  lazer:       'Lazer',
  saude:       'Saúde',
  educacao:    'Educação',
  outros:      'Outros'
};

const form = document.getElementById('gasto-form');
const listEl = document.getElementById('gasto-list');
const emptyState = document.getElementById('empty-state');
const totalEntradasEl = document.getElementById('total-entradas');
const totalSaidasEl = document.getElementById('total-saidas');
const totalSaldoEl = document.getElementById('total-saldo');
const filtroSelect = document.getElementById('filtro-categoria');

document.getElementById('data').valueAsDate = new Date();

function loadGastos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveGastos(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('pt-BR');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function calcularTotais(gastos) {
  let entradas = 0;
  let saidas = 0;
  gastos.forEach(g => {
    if (g.tipo === 'entrada') entradas += g.valor;
    else saidas += g.valor;
  });
  return { entradas, saidas, saldo: entradas - saidas };
}

function renderResumo(gastos) {
  const { entradas, saidas, saldo } = calcularTotais(gastos);
  totalEntradasEl.textContent = formatarMoeda(entradas);
  totalSaidasEl.textContent = formatarMoeda(saidas);
  totalSaldoEl.textContent = formatarMoeda(saldo);
  totalSaldoEl.style.color = saldo >= 0 ? 'var(--green)' : 'var(--red)';
}

function renderLista(gastos) {
  const filtro = filtroSelect.value;
  const filtrados = filtro === 'todas'
    ? gastos
    : gastos.filter(g => g.categoria === filtro);

  const ordenados = [...filtrados].sort((a, b) => new Date(b.data) - new Date(a.data));

  if (ordenados.length === 0) {
    emptyState.hidden = false;
    emptyState.textContent = gastos.length === 0
      ? 'Nenhum lançamento cadastrado ainda. Use o formulário acima para começar.'
      : 'Nenhum lançamento encontrado nessa categoria.';
    listEl.innerHTML = '';
    return;
  }
  emptyState.hidden = true;

  listEl.innerHTML = ordenados.map(g => {
    const isEntrada = g.tipo === 'entrada';
    return `
      <div class="gasto-item">
        <div class="gasto-desc">${escapeHtml(g.descricao)}</div>
        <div class="gasto-valor ${isEntrada ? 'value-in' : 'value-out'}">
          ${isEntrada ? '+' : '-'} ${formatarMoeda(g.valor)}
        </div>
        <div class="gasto-cat">${CATEGORIAS[g.categoria] || g.categoria} · ${formatarData(g.data)}</div>
        <div class="gasto-tipo-acao">
          <span class="tipo-icon ${isEntrada ? 'entrada' : 'saida'}">${isEntrada ? '↑' : '↓'}</span>
          <button class="btn-remove" data-id="${g.id}" title="Remover">✕</button>
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.btn-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const restante = loadGastos().filter(g => g.id !== id);
      saveGastos(restante);
      renderTudo();
    });
  });
}

function renderTudo() {
  const gastos = loadGastos();
  renderResumo(gastos);
  renderLista(gastos);
}

filtroSelect.addEventListener('change', renderTudo);

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const descricao = document.getElementById('descricao').value.trim();
  const categoria = document.getElementById('categoria').value;
  const valor = parseFloat(document.getElementById('valor').value);
  const data = document.getElementById('data').value;
  const tipoInput = document.querySelector('input[name="tipo"]:checked');
  const tipo = tipoInput ? tipoInput.value : 'saida';

  if (!descricao || !categoria || !data || isNaN(valor) || valor <= 0) return;

  const novo = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    descricao,
    categoria,
    valor,
    data,
    tipo
  };

  const gastos = loadGastos();
  gastos.push(novo);
  saveGastos(gastos);

  form.reset();
  document.getElementById('data').valueAsDate = new Date();
  document.querySelector('input[name="tipo"][value="saida"]').checked = true;
  renderTudo();
});

renderTudo();
