// Validation helper for Google Sheets Schema Guard

/**
 * Result of schema validation
 */
export interface ValidationResult {
	isValid: boolean;
	missingColumns: string[];
	extraColumns: string[];
	matchedColumns: string[];
	actualHeaders: string[];
	requiredHeaders: string[];
}

/**
 * Validates Google Sheet headers against required columns
 * @param actualHeaders - The actual headers found in the sheet
 * @param requiredColumns - The columns that are required
 * @param options - Validation options
 * @returns ValidationResult with detailed validation information
 */
export function validateHeaders(
	actualHeaders: string[],
	requiredColumns: string[],
	options: { caseSensitive: boolean; validationMode: 'subset' | 'strict' },
): ValidationResult {
	// Normalize headers if case-insensitive
	const normalizedActual = options.caseSensitive
		? actualHeaders
		: actualHeaders.map((h) => h.toLowerCase());
	const normalizedRequired = options.caseSensitive
		? requiredColumns
		: requiredColumns.map((c) => c.toLowerCase());

	// Find missing columns (required columns that don't exist in actual headers)
	const missingColumns = requiredColumns.filter((req, idx) => {
		const normalizedReq = normalizedRequired[idx];
		return !normalizedActual.includes(normalizedReq);
	});

	// For strict mode, find extra columns (columns that exist but aren't required)
	const extraColumns: string[] = [];
	if (options.validationMode === 'strict') {
		normalizedActual.forEach((actual, idx) => {
			if (!normalizedRequired.includes(actual)) {
				// Return original casing for extra columns
				extraColumns.push(actualHeaders[idx]);
			}
		});
	}

	// Find matched columns (for information purposes)
	const matchedColumns = requiredColumns.filter((req, idx) => {
		const normalizedReq = normalizedRequired[idx];
		return normalizedActual.includes(normalizedReq);
	});

	return {
		isValid: missingColumns.length === 0 && extraColumns.length === 0,
		missingColumns,
		extraColumns,
		matchedColumns,
		actualHeaders,
		requiredHeaders: requiredColumns,
	};
}
