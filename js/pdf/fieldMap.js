export const PDF_TEMPLATE_PATH = './assets/templates/form4.pdf';

// Coordinate-based fields in the template that are NOT real AcroForm fields.
export const COORDINATE_FIELDS = {
	emailaddress: { x: 46.629, y: 712.574, page: 0 },
	ExempDate: { x: 498.33, y: 456.436, page: 0 },
	ExempLoc: { x: 363.316, y: 456.436, page: 0 },
	FeeAmt: { x: 390.33, y: 474.436, page: 0 },
	PaidDate: { x: 507.316, y: 474.436, page: 0 },
	SODM: { x: 334.26, y: 440.703, page: 0 }
};

// Form input -> PDF field name mapping (AcroForm fields only).
export const FIELD_MAP = {
	lastName: 'Last',
	firstName: 'First',
	middleInitial: 'MI',
	suffix: 'For Priests and Military Only',

	street: 'Street',
	city: 'City',
	state: 'State',
	postalCode: 'Zip',

	phone: 'Home Phone',
	membershipNumber: 'Membership Number',

	dateOfBirth: 'Date of Birth  mm/dd/yyyy',
	maritalStatus: 'Status',
	firstDegreeDate: 'firstdd',

	councilNumber: ['1council', 'Council2'],
	councilLocation: 'Location4',

	assemblyNumber: ['Asbly Num', 'Assemby Name'],
	assemblyLocation: 'Location',
	assemblyState: 'State2',

	citizenshipCountry: 'Citizen of what Country',
	citizenshipMethod: 'B-D',

	parish: 'Parish',

	proposerMemberNumber: 'Proposer Mbr Number',
	proposerSignature: 'SOP',
	proposerAssemblyNumber: 'Asblysop',

	applicantSignature: 'SOA',
	applicantSignatureDate: 'PMBDATE',

	financialSecretary: 'SFN',
	financialSecretaryApprovalDate: 'Datec',

	faithfulNavigator: ['SOFN', 'Type your name as FN'],
	faithfulNavigatorSignatureDate: 'SOFNDATE',
	faithfulNavigatorMembershipNumber: 'Type your membership number',

	faithfulComptroller: 'SFC',
	faithfulComptrollerSignatureDate: 'SFCDATE'
};

