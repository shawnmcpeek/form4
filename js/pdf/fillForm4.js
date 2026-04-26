import { COORDINATE_FIELDS, FIELD_MAP, PDF_TEMPLATE_PATH } from './fieldMap.js';

function toMmDdYyyy(dateValue) {
	if (!dateValue) return '';
	// HTML date inputs provide YYYY-MM-DD.
	const parts = String(dateValue).split('T')[0].split('-');
	if (parts.length === 3) {
		const [yyyy, mm, dd] = parts;
		if (yyyy && mm && dd) return `${mm}/${dd}/${yyyy}`;
	}
	// Fallback: try Date parsing.
	const d = new Date(dateValue);
	if (Number.isNaN(d.getTime())) return String(dateValue);
	const mm = String(d.getMonth() + 1).padStart(2, '0');
	const dd = String(d.getDate()).padStart(2, '0');
	const yyyy = String(d.getFullYear());
	return `${mm}/${dd}/${yyyy}`;
}

function toCurrency(amount) {
	if (amount === null || amount === undefined || amount === '') return '';
	const n = typeof amount === 'number' ? amount : Number.parseFloat(String(amount));
	if (Number.isNaN(n)) return '';
	return n.toFixed(2);
}

function maritalStatusToPdfValue(v) {
	const map = {
		Married: 'M',
		Divorced: 'Div',
		Single: 'Sng',
		Widowed: 'Wid',
		Separated: 'Div'
	};
	return map[v] ?? v ?? '';
}

async function fetchTemplateBytes() {
	const res = await fetch(PDF_TEMPLATE_PATH, { cache: 'no-store' });
	if (!res.ok) throw new Error(`Failed to load PDF template (${res.status})`);
	return await res.arrayBuffer();
}

function setField(form, fieldName, value) {
	if (value === '' || value === null || value === undefined) return;

	// Try text first.
	try {
		const tf = form.getTextField(fieldName);
		tf.setText(String(value));
		return;
	} catch {
		// ignore
	}

	// Dropdown.
	try {
		const dd = form.getDropdown(fieldName);
		dd.select(String(value));
		return;
	} catch {
		// ignore
	}

	// Checkbox.
	try {
		const cb = form.getCheckBox(fieldName);
		if (value) cb.check();
		else cb.uncheck();
	} catch {
		// ignore
	}
}

export async function generateFilledForm4Pdf(formData) {
	// pdf-lib is loaded globally via CDN on purpose (no build step).
	const { PDFDocument, StandardFonts, rgb } = globalThis.PDFLib ?? {};
	if (!PDFDocument) throw new Error('pdf-lib not loaded');

	const templateBytes = await fetchTemplateBytes();
	const pdfDoc = await PDFDocument.load(templateBytes);
	const form = pdfDoc.getForm();

	// Always check the confirmation checkbox used by the template.
	setField(form, 'Check Box1', true);

	// Derived values / special cases.
	const normalized = { ...formData };
	normalized.maritalStatus = maritalStatusToPdfValue(formData.maritalStatus);
	normalized.dateOfBirth = toMmDdYyyy(formData.dateOfBirth);
	normalized.firstDegreeDate = toMmDdYyyy(formData.firstDegreeDate);
	normalized.applicantSignatureDate = toMmDdYyyy(formData.applicantSignatureDate);
	normalized.financialSecretaryApprovalDate = toMmDdYyyy(formData.financialSecretaryApprovalDate);
	normalized.faithfulNavigatorSignatureDate = toMmDdYyyy(formData.faithfulNavigatorSignatureDate);
	normalized.faithfulComptrollerSignatureDate = toMmDdYyyy(formData.faithfulComptrollerSignatureDate);

	// Citizenship final papers checkboxes: Check Box2 (Yes), Check Box3 (No)
	if (formData.citizenshipMethod === 'Naturalization') {
		if (formData.naturalizationFinalPapers === 'Yes') {
			setField(form, 'Check Box2', true);
			setField(form, 'Check Box3', false);
		} else if (formData.naturalizationFinalPapers === 'No') {
			setField(form, 'Check Box2', false);
			setField(form, 'Check Box3', true);
		}
	}

	// Map inputs to AcroForm fields.
	for (const [inputName, pdfFieldNameOrNames] of Object.entries(FIELD_MAP)) {
		const value = normalized[inputName];
		if (Array.isArray(pdfFieldNameOrNames)) {
			for (const f of pdfFieldNameOrNames) setField(form, f, value);
		} else {
			setField(form, pdfFieldNameOrNames, value);
		}
	}

	// Coordinate-based fields.
	const pages = pdfDoc.getPages();
	const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
	const fontSize = 12;

	const coordValues = {
		emailaddress: formData.email ?? '',
		ExempDate: toMmDdYyyy(formData.exemplificationDate),
		ExempLoc: formData.exemplificationLocation ?? '',
		FeeAmt: toCurrency(formData.feeAmount),
		PaidDate: toMmDdYyyy(formData.paidDate),
		SODM: formData.districtMaster ?? ''
	};

	for (const [name, spec] of Object.entries(COORDINATE_FIELDS)) {
		const v = coordValues[name];
		if (!v) continue;
		const page = pages[spec.page] ?? pages[0];
		page.drawText(String(v), {
			x: spec.x,
			y: spec.y,
			size: fontSize,
			font,
			color: rgb(0, 0, 0)
		});
	}

	// Flatten for clean output.
	form.flatten();
	return await pdfDoc.save();
}

