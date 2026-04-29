import { generateFilledForm4Pdf } from './pdf/fillForm4.js';

function $(id) {
	const el = document.getElementById(id);
	if (!el) throw new Error(`Missing element: ${id}`);
	return el;
}

const THEME_STORAGE_KEY = 'form4-theme';

function applyTheme(theme) {
	const root = document.documentElement;
	if (theme === 'light') root.setAttribute('data-theme', 'light');
	else root.removeAttribute('data-theme');
}

function getInitialTheme() {
	const saved = localStorage.getItem(THEME_STORAGE_KEY);
	if (saved === 'light' || saved === 'dark') return saved;
	return 'dark';
}

function initThemeToggle() {
	const btn = document.getElementById('themeToggle');
	if (!btn) return;

	let theme = getInitialTheme();
	applyTheme(theme);
	btn.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';

	btn.addEventListener('click', () => {
		theme = theme === 'dark' ? 'light' : 'dark';
		localStorage.setItem(THEME_STORAGE_KEY, theme);
		applyTheme(theme);
		btn.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
	});
}

function setStatus(msg) {
	$('status').textContent = msg || '';
}

function setBusy(isBusy) {
	const btn = $('generateBtn');
	btn.disabled = isBusy;
	btn.textContent = isBusy ? 'Generating…' : 'Generate PDF';
}

function collectFormData(formEl) {
	const fd = new FormData(formEl);
	const obj = {};
	for (const [k, v] of fd.entries()) obj[k] = String(v ?? '').trim();
	const hadPrev = formEl.querySelector('#hadPreviousFourthDegree');
	if (hadPrev) obj.hadPreviousFourthDegree = hadPrev.checked ? 'yes' : '';
	return obj;
}

function downloadBytes(bytes, filename) {
	const blob = new Blob([bytes], { type: 'application/pdf' });
	const url = URL.createObjectURL(blob);
	const link = $('downloadLink');
	link.href = url;
	link.download = filename;
	link.classList.remove('is-hidden');
	return () => {
		URL.revokeObjectURL(url);
	};
}

function buildFilename(data) {
	const last = (data.lastName || 'Unknown').replace(/[^a-zA-Z0-9]/g, '');
	const first = (data.firstName || '').replace(/[^a-zA-Z0-9]/g, '');
	const date = (data.firstDegreeDate || '').replaceAll('-', '');
	return `form4-${last}${first || ''}-${date || 'nodate'}.pdf`;
}

function initPreviousFourthToggle() {
	const cb = document.querySelector('#hadPreviousFourthDegree');
	const block = document.querySelector('#previousFourthBlock');
	if (!cb || !block) return;

	function sync() {
		const on = cb.checked;
		block.hidden = !on;
		if (!on) {
			block.querySelectorAll('input, select, textarea').forEach((el) => {
				if (el.id === 'hadPreviousFourthDegree') return;
				if (el.type === 'checkbox') el.checked = false;
				else el.value = '';
			});
		}
	}

	cb.addEventListener('change', sync);
	sync();
}

const form = $('form4Form');
const link = $('downloadLink');
let cleanupUrl = null;

initThemeToggle();
initPreviousFourthToggle();

form.addEventListener('submit', async (e) => {
	e.preventDefault();

	try {
		link.classList.add('is-hidden');
		link.removeAttribute('href');
		if (cleanupUrl) {
			cleanupUrl();
			cleanupUrl = null;
		}

		setStatus('');
		setBusy(true);

		const data = collectFormData(form);
		const bytes = await generateFilledForm4Pdf(data);
		const filename = buildFilename(data);
		cleanupUrl = downloadBytes(bytes, filename);
		setStatus('PDF generated. Click “Download PDF”.');
	} catch (err) {
		console.error(err);
		setStatus(err instanceof Error ? err.message : 'Failed to generate PDF');
	} finally {
		setBusy(false);
	}
});

