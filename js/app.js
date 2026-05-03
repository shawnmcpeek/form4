import { buildSampleCsv } from './bulk/columnRegistry.js';
import { csvRowToFormData, validateBulkRequiredRow } from './bulk/csvRowToFormData.js';
import { parseCsv } from './bulk/parseCsv.js';
import { generateFilledForm4Pdf } from './pdf/fillForm4.js';
import { buildForm4Filename } from './utils/buildForm4Filename.js';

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

function uniquePdfName(zip, data) {
	let base = buildForm4Filename(data);
	if (!zip.files[base]) return base;
	for (let n = 2; n < 10000; n += 1) {
		const alt = base.replace(/\.pdf$/i, `-${n}.pdf`);
		if (!zip.files[alt]) return alt;
	}
	return base.replace(/\.pdf$/i, `-${Date.now()}.pdf`);
}

function downloadZipBlob(blob) {
	const url = URL.createObjectURL(blob);
	const link = $('bulkZipLink');
	link.href = url;
	link.download = `form4-bulk-${new Date().toISOString().slice(0, 10)}.zip`;
	link.classList.remove('is-hidden');
	return () => URL.revokeObjectURL(url);
}

function buildEmbedIframeSnippet() {
	const u = new URL(window.location.href);
	u.searchParams.set('embed', '1');
	const src = u.toString();
	return `<iframe src="${src}" title="Form 4 PDF Generator" width="100%" height="1200" style="border:0;display:block;min-height:720px" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
}

function initEmbedUi() {
	const isEmbed = document.documentElement.dataset.embed === '1';
	const banner = document.getElementById('embedBanner');
	const openFull = document.getElementById('embedOpenFull');
	if (isEmbed && banner && openFull) {
		banner.hidden = false;
		const u = new URL(window.location.href);
		u.searchParams.delete('embed');
		openFull.href = u.toString();
		openFull.target = '_blank';
		openFull.rel = 'noopener noreferrer';
	}

	const pre = document.getElementById('embedCode');
	const btn = document.getElementById('embedCopyBtn');
	const st = document.getElementById('embedCopyStatus');
	if (!pre || !btn) return;

	pre.textContent = buildEmbedIframeSnippet();

	btn.addEventListener('click', async () => {
		if (st) st.textContent = '';
		try {
			await navigator.clipboard.writeText(pre.textContent);
			if (st) st.textContent = 'Copied to clipboard.';
		} catch {
			if (st) st.textContent = 'Clipboard blocked: click inside the box, select all, then copy.';
			pre.focus();
		}
	});
}

function initBulkUi() {
	const sampleBtn = document.getElementById('bulkSampleBtn');
	const fileInput = document.getElementById('bulkFile');
	const zipBtn = document.getElementById('bulkZipBtn');
	const bulkStatus = document.getElementById('bulkStatus');
	const zipLink = document.getElementById('bulkZipLink');
	if (!sampleBtn || !fileInput || !zipBtn || !bulkStatus || !zipLink) return;

	let parsedRows = [];
	let revokeZipUrl = null;

	function setBulkStatus(msg) {
		bulkStatus.textContent = msg || '';
	}

	sampleBtn.addEventListener('click', () => {
		const csv = buildSampleCsv();
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = 'form4-bulk-template.csv';
		a.rel = 'noopener';
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(a.href);
		setBulkStatus('Sample CSV downloaded. Headers match the form field names.');
	});

	fileInput.addEventListener('change', async () => {
		parsedRows = [];
		zipBtn.disabled = true;
		zipLink.classList.add('is-hidden');
		zipLink.removeAttribute('href');
		if (revokeZipUrl) {
			revokeZipUrl();
			revokeZipUrl = null;
		}

		const file = fileInput.files?.[0];
		if (!file) {
			setBulkStatus('');
			return;
		}

		try {
			const text = await file.text();
			const { headers, rows } = parseCsv(text);
			if (!headers.length) {
				setBulkStatus('CSV has no header row.');
				return;
			}
			parsedRows = rows;
			if (parsedRows.length === 0) {
				setBulkStatus('No data rows found (only a header, or all rows empty).');
				return;
			}
			zipBtn.disabled = false;
			setBulkStatus(`Loaded ${parsedRows.length} row(s). Click “Generate ZIP of PDFs”.`);
		} catch (e) {
			console.error(e);
			setBulkStatus(e instanceof Error ? e.message : 'Could not read CSV.');
		}
	});

	zipBtn.addEventListener('click', async () => {
		const JSZip = globalThis.JSZip;
		if (!JSZip) {
			setBulkStatus('JSZip failed to load. Check your network or refresh the page.');
			return;
		}

		if (revokeZipUrl) {
			revokeZipUrl();
			revokeZipUrl = null;
		}
		zipLink.classList.add('is-hidden');
		zipLink.removeAttribute('href');

		if (!parsedRows.length) {
			setBulkStatus('Choose a CSV file first.');
			return;
		}

		zipBtn.disabled = true;
		setBulkStatus('Generating PDFs…');

		const zip = new JSZip();
		const errors = [];
		let ok = 0;

		try {
			for (let i = 0; i < parsedRows.length; i += 1) {
				const data = csvRowToFormData(parsedRows[i]);
				const missing = validateBulkRequiredRow(data);
				if (missing.length) {
					const label = (data.lastName || data.firstName || `row ${i + 2}`).trim();
					errors.push(`Row ${i + 2} (${label}): missing ${missing.join(', ')}`);
					continue;
				}
				const bytes = await generateFilledForm4Pdf(data);
				const name = uniquePdfName(zip, data);
				zip.file(name, bytes);
				ok += 1;
			}

			if (ok === 0) {
				setBulkStatus(errors.length ? errors.join(' ') : 'No PDFs generated.');
				zipBtn.disabled = false;
				return;
			}

			const blob = await zip.generateAsync({ type: 'blob' });
			revokeZipUrl = downloadZipBlob(blob);
			const errTail = errors.length ? ` Skipped ${errors.length} row(s).` : '';
			setBulkStatus(`Added ${ok} PDF(s) to the ZIP.${errTail}`);
			if (errors.length) console.warn('[bulk]', errors);
		} catch (e) {
			console.error(e);
			setBulkStatus(e instanceof Error ? e.message : 'Bulk ZIP failed.');
		} finally {
			zipBtn.disabled = false;
		}
	});
}

const form = $('form4Form');
const link = $('downloadLink');
let cleanupUrl = null;

initThemeToggle();
initPreviousFourthToggle();
initEmbedUi();
initBulkUi();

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
		const filename = buildForm4Filename(data);
		cleanupUrl = downloadBytes(bytes, filename);
		setStatus('PDF generated. Click “Download PDF”.');
	} catch (err) {
		console.error(err);
		setStatus(err instanceof Error ? err.message : 'Failed to generate PDF');
	} finally {
		setBusy(false);
	}
});
