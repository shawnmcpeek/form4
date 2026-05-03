/**
 * Minimal RFC 4180-style CSV parser (quoted fields, doubled quotes).
 * Returns trimmed headers from the first row and one object per subsequent row.
 */
export function parseCsv(text) {
	const raw = String(text ?? '').replace(/^\uFEFF/, '');
	if (!raw.trim()) return { headers: [], rows: [] };

	const rows = [];
	let row = [];
	let field = '';
	let i = 0;
	let inQuotes = false;

	while (i < raw.length) {
		const c = raw[i];

		if (inQuotes) {
			if (c === '"') {
				if (raw[i + 1] === '"') {
					field += '"';
					i += 2;
					continue;
				}
				inQuotes = false;
				i += 1;
				continue;
			}
			field += c;
			i += 1;
			continue;
		}

		if (c === '"') {
			inQuotes = true;
			i += 1;
			continue;
		}
		if (c === ',') {
			row.push(field);
			field = '';
			i += 1;
			continue;
		}
		if (c === '\r') {
			i += 1;
			continue;
		}
		if (c === '\n') {
			row.push(field);
			rows.push(row);
			row = [];
			field = '';
			i += 1;
			continue;
		}

		field += c;
		i += 1;
	}

	row.push(field);
	if (row.some((cell) => String(cell).length > 0)) rows.push(row);

	if (rows.length === 0) return { headers: [], rows: [] };

	const headers = rows[0].map((h) => String(h).trim());
	const objects = [];

	for (let r = 1; r < rows.length; r += 1) {
		const cells = rows[r];
		const obj = {};
		for (let c = 0; c < headers.length; c += 1) {
			const key = headers[c];
			if (!key) continue;
			obj[key] = String(cells[c] ?? '').trim();
		}
		if (Object.values(obj).some((v) => v !== '')) objects.push(obj);
	}

	return { headers, rows: objects };
}
