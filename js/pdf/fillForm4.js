import {
	COORDINATE_FIELDS,
	FIELD_MAP,
	MEMBERSHIP_TYPE_CHECKBOXES,
	NATURALIZATION_CHECKBOXES,
	PDF_TEMPLATE_PATH
} from './fieldMap.js';

function toMmDdYyyy(dateValue) {
	if (!dateValue) return '';
	const parts = String(dateValue).split('T')[0].split('-');
	if (parts.length === 3) {
		const [yyyy, mm, dd] = parts;
		if (yyyy && mm && dd) return `${mm}/${dd}/${yyyy}`;
	}
	const d = new Date(dateValue);
	if (Number.isNaN(d.getTime())) return String(dateValue);
	const mm = String(d.getMonth() + 1).padStart(2, '0');
	const dd = String(d.getDate()).padStart(2, '0');
	const yyyy = String(d.getFullYear());
	return `${mm}/${dd}/${yyyy}`;
}

function toMmDdYy(dateValue) {
	const mmddyyyy = toMmDdYyyy(dateValue);
	// Expect MM/DD/YYYY; fall back to original if not parseable.
	const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(mmddyyyy);
	if (!m) return mmddyyyy;
	return `${m[1]}/${m[2]}/${m[3].slice(-2)}`;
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

/** Template uses plain text for Birth / Naturalization (same idea as old B-D dropdown). */
function citizenshipMethodToPdfValue(v) {
	if (!v) return '';
	if (v === 'Naturalization') return 'Natz';
	return v;
}

async function fetchTemplateBytes() {
	const res = await fetch(PDF_TEMPLATE_PATH, { cache: 'no-store' });
	if (!res.ok) throw new Error(`Failed to load PDF template (${res.status})`);
	return await res.arrayBuffer();
}

function pickFontSize(inputName, value) {
	const v = String(value ?? '');
	if (!v) return null;

	// Dates were overflowing most often; keep them compact.
	if (
		inputName.endsWith('Date') ||
		inputName === 'dateOfBirth' ||
		inputName === 'previousInitiationDate' ||
		inputName === 'previousTerminationDate'
	) {
		return 9;
	}

	// Conservative auto-shrink for common long fields.
	const len = v.length;
	if (inputName === 'email') {
		if (len > 32) return 8;
		if (len > 24) return 9;
		if (len > 18) return 10;
		return null;
	}

	if (inputName === 'street') {
		if (len > 26) return 8;
		if (len > 20) return 9;
		if (len > 16) return 10;
		return null;
	}

	if (inputName === 'lastName' || inputName === 'firstName' || inputName === 'applicantSignature') {
		if (len > 18) return 8;
		if (len > 14) return 9;
		if (len > 10) return 10;
		return null;
	}

	// Default fallback for any other long text.
	if (len > 28) return 8;
	if (len > 22) return 9;
	if (len > 16) return 10;
	return null;
}

function setField(form, inputName, fieldName, value) {
	if (value === '' || value === null || value === undefined) return;

	try {
		const tf = form.getTextField(fieldName);
		const size = pickFontSize(inputName, value);
		if (size) tf.setFontSize(size);
		tf.setText(String(value));
		return;
	} catch {
		// ignore
	}

	try {
		const dd = form.getDropdown(fieldName);
		dd.select(String(value));
		return;
	} catch {
		// ignore
	}

	try {
		const cb = form.getCheckBox(fieldName);
		if (value) cb.check();
		else cb.uncheck();
	} catch {
		// ignore
	}
}

export async function generateFilledForm4Pdf(formData) {
	const { PDFDocument, StandardFonts, rgb } = globalThis.PDFLib ?? {};
	if (!PDFDocument) throw new Error('pdf-lib not loaded');

	const templateBytes = await fetchTemplateBytes();
	const pdfDoc = await PDFDocument.load(templateBytes);
	const form = pdfDoc.getForm();
	const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

	const normalized = { ...formData };
	normalized.maritalStatus = maritalStatusToPdfValue(formData.maritalStatus);
	normalized.citizenshipMethod = citizenshipMethodToPdfValue(formData.citizenshipMethod);
	normalized.dateOfBirth = toMmDdYy(formData.dateOfBirth);
	normalized.firstDegreeDate = toMmDdYy(formData.firstDegreeDate);
	normalized.applicantSignatureDate = toMmDdYy(formData.applicantSignatureDate);
	normalized.financialSecretaryApprovalDate = toMmDdYy(formData.financialSecretaryApprovalDate);
	normalized.faithfulNavigatorSignatureDate = toMmDdYy(formData.faithfulNavigatorSignatureDate);
	normalized.faithfulComptrollerSignatureDate = toMmDdYy(formData.faithfulComptrollerSignatureDate);
	normalized.previousInitiationDate = toMmDdYy(formData.previousInitiationDate);
	normalized.previousTerminationDate = toMmDdYy(formData.previousTerminationDate);

	const hadPreviousFourth =
		formData.hadPreviousFourthDegree === 'yes' || formData.hadPreviousFourthDegree === 'on';
	if (!hadPreviousFourth) {
		for (const k of [
			'previousInitiationDate',
			'previousTerminationDate',
			'previousTerminationReason',
			'previousAssemblyNumber',
			'previousAssemblyCity',
			'previousAssemblyState'
		]) {
			normalized[k] = '';
		}
	}

	for (const [inputName, pdfFieldNameOrNames] of Object.entries(FIELD_MAP)) {
		const value = normalized[inputName];
		if (Array.isArray(pdfFieldNameOrNames)) {
			for (const f of pdfFieldNameOrNames) setField(form, inputName, f, value);
		} else {
			setField(form, inputName, pdfFieldNameOrNames, value);
		}
	}

	// Membership type default: almost always New Member; if previously a 4th degree member, use Restoration.
	for (const cbName of Object.values(MEMBERSHIP_TYPE_CHECKBOXES))
		setField(form, 'membershipType', cbName, false);
	setField(
		form,
		'membershipType',
		hadPreviousFourth ? MEMBERSHIP_TYPE_CHECKBOXES.restoration : MEMBERSHIP_TYPE_CHECKBOXES.newMember,
		true
	);

	if (formData.citizenshipMethod === 'Naturalization') {
		const y = NATURALIZATION_CHECKBOXES.yes;
		const n = NATURALIZATION_CHECKBOXES.no;
		if (formData.naturalizationFinalPapers === 'Yes') {
			setField(form, y, true);
			setField(form, n, false);
		} else if (formData.naturalizationFinalPapers === 'No') {
			setField(form, y, false);
			setField(form, n, true);
		}
	} else {
		setField(form, NATURALIZATION_CHECKBOXES.yes, false);
		setField(form, NATURALIZATION_CHECKBOXES.no, false);
	}

	const pages = pdfDoc.getPages();
	const fontSize = 12;

	const coordValues = {
		emailaddress: formData.email ?? '',
		ExempDate: '',
		ExempLoc: '',
		FeeAmt: '',
		PaidDate: '',
		SODM: ''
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

	// Regenerate appearances after any per-field font sizing.
	try {
		form.updateFieldAppearances(font);
	} catch {
		// ignore (some PDFs/viewers may still render fine without explicit updates)
	}

	form.flatten();
	return await pdfDoc.save();
}
