/** Builds a safe download filename for one Form 4 PDF. */
export function buildForm4Filename(data) {
	const last = (data.lastName || 'Unknown').replace(/[^a-zA-Z0-9]/g, '');
	const first = (data.firstName || '').replace(/[^a-zA-Z0-9]/g, '');
	const date = (data.firstDegreeDate || '').replaceAll('-', '');
	return `form4-${last}${first || ''}-${date || 'nodate'}.pdf`;
}
