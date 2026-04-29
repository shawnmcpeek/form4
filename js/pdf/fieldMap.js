/**
 * Maps HTML form field names to pdf-lib AcroForm names for the active template
 * (see assets/mapping/form4_semantic_map.json — keep in sync).
 *
 * Duplicate PDF targets: same form value fills multiple boxes (e.g. council lxm + zOy;
 * assembly 9iE + 1fU; previous assembly 6HE + rsD; city/state 2HY+OSdm plus D-rj+FrH).
 * bs5 suspension / q7_ death — not collected, intentionally unmapped.
 */

export const PDF_TEMPLATE_PATH = './assets/templates/form4.pdf';

/** Legacy template used coordinate drawing for these; the current fillable has AcroForm fields instead. */
export const COORDINATE_FIELDS = {};

/** @type {Record<string, string | string[]>} */
export const FIELD_MAP = {
	membershipNumber: 'Text-eDZrk6KJZa',
	email: 'Text-Udo2A0YEkb',
	lastName: 'Text-TI-eR-G9G8',
	firstName: 'Text-KR_X-7AE42',
	middleInitial: 'Text-AqkzITWvM3',
	suffix: 'Text-_Df2oJqjog',
	street: 'Text-5Da1lY9557',
	city: 'Text-ubdjHWgxG0',
	state: 'Text-YYDuBRV3Is',
	postalCode: 'Text-goIn-DFqLQ',
	phone: 'Text-0_tIy_mYlj',
	dateOfBirth: 'Text-mXeyv_kvQz',
	maritalStatus: 'Text-V7-9b3Bi7p',
	firstDegreeDate: 'Text-PMZI3JHlWs',
	councilNumber: ['Text-lxmjMK0djY', 'Text-zOyOsyHhSK'],
	citizenshipCountry: 'Text-xX4vRgh9pA',
	citizenshipMethod: 'Text-df1JW-0l5C',
	previousInitiationDate: 'Text-lrFjnGV5qo',
	previousTerminationDate: 'Text-ojOZpSgI_Q',
	previousTerminationReason: 'Text-j2rwfUT22O',
	previousAssemblyNumber: ['Text-6HeOHqQTho', 'Text-rsDiAgIVtN'],
	previousAssemblyCity: ['Text-2HYBFQo0JZ', 'Text-D-rjCgk56e'],
	previousAssemblyState: ['Text-OSdmhp8UH3', 'Text-FrH6RMBuR4'],
	parish: 'Text-Dw-RbPtrif',
	assemblyNumber: ['Text-9iEKWEfFnd', 'Text-1fUEYPKN_X'],
	assemblyLocation: 'Text-2Ht1LB6K2F',
	assemblyState: 'Text-gWHUEwT01O',
	councilLocation: 'Text-mhEImsW4Cw',
	applicantSignature: 'Text-FbyfGIj3hu',
	applicantSignatureDate: 'Text-IgPkCIaH8C',
	proposerSignature: 'Text-B7rH5ktRqm',
	proposerMemberNumber: 'Text-FhLrXPQ7l_',
	faithfulNavigator: 'Text-MsV5-U2mF2',
	faithfulNavigatorSignatureDate: 'Text-nAT3cZyEhM',
	faithfulComptroller: 'Text-CL86hNzo9c',
	faithfulComptrollerSignatureDate: 'Text-HNh21cbquo',
	financialSecretary: 'Text-39zkr-l5Tf',
	financialSecretaryApprovalDate: 'Text-LTQ2WpuwiT'
};

/** Checkbox pdf names for naturalization final papers (Yes / No). */
export const NATURALIZATION_CHECKBOXES = {
	yes: 'CheckBox-tzxsfuL4lE',
	no: 'CheckBox-NgF39S9S86'
};

/**
 * Membership-type checkboxes (top-to-bottom as printed on the PDF).
 * Used to default the correct membership type.
 */
export const MEMBERSHIP_TYPE_CHECKBOXES = {
	newMember: 'CheckBox-j5mw2Bpj0d',
	restoration: 'CheckBox--1jvYDhUKL',
	transfer: 'CheckBox-QjKh3OS2q5',
	honoraryMembership: 'CheckBox-9M6CZId8QC',
	honoraryLifeMembership: 'CheckBox-9lM7TAV6RS',
	dataChange: 'CheckBox-_JyXT5b71L',
	suspension: 'CheckBox-HWnHxE1etN',
	death: 'CheckBox-yR6xG21pRD'
};
