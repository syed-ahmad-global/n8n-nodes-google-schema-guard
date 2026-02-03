import type {
	IHookFunctions,
	IExecuteFunctions,
	IExecuteSingleFunctions,
	ILoadOptionsFunctions,
	IHttpRequestMethods,
	IDataObject,
} from 'n8n-workflow';

/**
 * Makes an authenticated request to the Google Sheets API
 * @param this - n8n execution context
 * @param method - HTTP method (GET, POST, etc.)
 * @param endpoint - API endpoint (e.g., '', '/values/Sheet1!A1:Z1')
 * @param spreadsheetId - The Google Sheets spreadsheet ID
 * @param query - Query parameters to include
 * @returns Promise with the API response data
 */
export async function googleSheetsApiRequest(
	this: IHookFunctions | IExecuteFunctions | IExecuteSingleFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	endpoint: string,
	spreadsheetId: string,
	query: IDataObject = {},
) {
	const options = {
		method,
		qs: query,
		url: `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}${endpoint}`,
		json: true,
	};

	return this.helpers.httpRequestWithAuthentication.call(
		this,
		'googleSheetsSchemaGuardOAuth2Api',
		options,
	);
}
