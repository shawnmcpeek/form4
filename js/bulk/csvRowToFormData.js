import { BULK_KNOWN_KEY_SET } from './columnRegistry.js';

/**
 * Map CSV column headers → internal form keys when the sheet does not use our names.
 * Example: { 'Last Name': 'lastName' }
 * Add entries when you receive the real spreadsheet column names.
 */
export const CSV_COLUMN_ALIASES = {};

const TRUTHY = new Set(['yes', 'y', 'true', '1', 'x', 'on']);

function resolveKey(header) {
	const trimmed = String(header ?? '').trim();
	if (!trimmed) return null;
	return CSV_COLUMN_ALIASES[trimmed] ?? trimmed;
}

/**
 * @param {Record<string, string>} row - keys are CSV header names
 * @returns {Record<string, string>}
 */
export function csvRowToFormData(row) {
	/** @type {Record<string, string>} */
	const out = {};

	for (const [header, raw] of Object.entries(row)) {
		const key = resolveKey(header);
		if (!key || !BULK_KNOWN_KEY_SET.has(key)) continue;
		let v = String(raw ?? '').trim();

		if (key === 'hadPreviousFourthDegree') {
			out[key] = TRUTHY.has(v.toLowerCase()) ? 'yes' : '';
			continue;
		}

		out[key] = v;
	}

	return out;
}

/** Same required inputs as the HTML form (bulk does not run browser constraint validation). */
export function validateBulkRequiredRow(data) {
	const missing = [];
	const need = [
		'firstName',
		'lastName',
		'dateOfBirth',
		'maritalStatus',
		'firstDegreeDate',
		'email',
		'street',
		'city',
		'state',
		'postalCode',
		'councilNumber',
		'citizenshipCountry',
		'citizenshipMethod'
	];
	for (const k of need) {
		if (!String(data[k] ?? '').trim()) missing.push(k);
	}
	return missing;
}
