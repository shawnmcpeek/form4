import { FIELD_MAP } from '../pdf/fieldMap.js';

const EXTRA_KEYS = ['hadPreviousFourthDegree', 'naturalizationFinalPapers'];

/** Every key we accept from a CSV row (PDF fields + UI-only fields). */
export const BULK_KNOWN_KEYS = [...Object.keys(FIELD_MAP), ...EXTRA_KEYS];

export const BULK_KNOWN_KEY_SET = new Set(BULK_KNOWN_KEYS);

/**
 * Human-friendly column order first; any remaining known keys follow (stable, never misses a field).
 */
const PREFERRED_ORDER = [
	'firstName',
	'middleInitial',
	'lastName',
	'suffix',
	'dateOfBirth',
	'maritalStatus',
	'firstDegreeDate',
	'email',
	'phone',
	'membershipNumber',
	'street',
	'city',
	'state',
	'postalCode',
	'councilNumber',
	'councilLocation',
	'assemblyNumber',
	'assemblyLocation',
	'assemblyState',
	'parish',
	'hadPreviousFourthDegree',
	'previousInitiationDate',
	'previousTerminationDate',
	'previousTerminationReason',
	'previousAssemblyNumber',
	'previousAssemblyCity',
	'previousAssemblyState',
	'citizenshipCountry',
	'citizenshipMethod',
	'naturalizationFinalPapers',
	'financialSecretary',
	'financialSecretaryApprovalDate',
	'faithfulNavigator',
	'faithfulNavigatorSignatureDate',
	'faithfulComptroller',
	'faithfulComptrollerSignatureDate',
	'proposerSignature',
	'proposerMemberNumber',
	'applicantSignature',
	'applicantSignatureDate'
];

const seen = new Set();
export const BULK_COLUMN_ORDER = [];
for (const k of PREFERRED_ORDER) {
	if (!BULK_KNOWN_KEY_SET.has(k) || seen.has(k)) continue;
	seen.add(k);
	BULK_COLUMN_ORDER.push(k);
}
for (const k of BULK_KNOWN_KEYS) {
	if (seen.has(k)) continue;
	seen.add(k);
	BULK_COLUMN_ORDER.push(k);
}

function escapeCsvCell(value) {
	const s = String(value ?? '');
	if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
	return s;
}

/** One header line + one empty data row (easy to open in Excel). */
export function buildSampleCsv() {
	const header = BULK_COLUMN_ORDER.map(escapeCsvCell).join(',');
	const emptyRow = BULK_COLUMN_ORDER.map(() => '').join(',');
	return `${header}\r\n${emptyRow}\r\n`;
}
