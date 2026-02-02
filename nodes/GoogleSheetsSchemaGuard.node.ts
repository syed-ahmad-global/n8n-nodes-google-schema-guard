import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { google } from 'googleapis';

export class GoogleSheetsSchemaGuard implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Google Sheets Schema Guard',
		name: 'googleSheetsSchemaGuard',
		group: ['transform'],
		version: 1,
		description: 'Validates Google Sheet headers before workflow runs',
		defaults: {
			name: 'Schema Guard',
		},
		inputs: ['main'],
		outputs: ['main'],
		properties: [
			{
				displayName: 'Spreadsheet ID',
				name: 'spreadsheetId',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Sheet Name',
				name: 'sheetName',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Validation Mode',
				name: 'validationMode',
				type: 'options',
				options: [
					{ name: 'Subset', value: 'subset' },
					{ name: 'Strict', value: 'strict' },
				],
				default: 'subset',
			},
			{
				displayName: 'Required Columns',
				name: 'requiredColumns',
				type: 'string',
				typeOptions: {
					multipleValues: true,
					multipleValueButtonText: 'Add Column',
				},
				default: [],
			},
			{
				displayName: 'Case Sensitive',
				name: 'caseSensitive',
				type: 'boolean',
				default: false,
			},
			{
				displayName: 'Fail Node on Error',
				name: 'failNode',
				type: 'boolean',
				default: true,
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();

		const spreadsheetId = this.getNodeParameter('spreadsheetId', 0) as string;
		const sheetName = this.getNodeParameter('sheetName', 0) as string;
		const requiredColumns = this.getNodeParameter('requiredColumns', 0) as string[];
		const caseSensitive = this.getNodeParameter('caseSensitive', 0) as boolean;
		const failNode = this.getNodeParameter('failNode', 0) as boolean;

		// Initialize Google Sheets API
		const auth = new google.auth.GoogleAuth({
			scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
		});
		const sheets = google.sheets({ version: 'v4', auth });

		const response = await sheets.spreadsheets.get({
			spreadsheetId,
			ranges: [`${sheetName}!A1:Z1`],
			includeGridData: true,
		});

		const actualHeaders =
			response.data.sheets?.[0].data?.[0].rowData?.[0].values?.map((v) => v.formattedValue ?? '') ||
			[];

		let missingColumns = requiredColumns.filter((col) =>
			caseSensitive
				? !actualHeaders.includes(col)
				: !actualHeaders.some((h) => h.toLowerCase() === col.toLowerCase()),
		);

		if (missingColumns.length > 0) {
			if (failNode) {
				throw new Error(`Missing Columns: ${missingColumns.join(', ')}`);
			} else {
				items.forEach((item) => {
					item.json['schemaValid'] = false;
					item.json['missingColumns'] = missingColumns;
				});
				return [items];
			}
		}

		items.forEach((item) => {
			item.json['schemaValid'] = true;
		});

		return [items];
	}
}
