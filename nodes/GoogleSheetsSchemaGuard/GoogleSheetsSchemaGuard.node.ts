import {
	NodeConnectionTypes,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';
import { googleSheetsApiRequest } from './helpers/transport';
import { validateHeaders, type ValidationResult } from './helpers/validator';

export class GoogleSheetsSchemaGuard implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Google Sheets Schema Guard',
		name: 'googleSheetsSchemaGuard',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["validationMode"] === "strict" ? "Strict" : "Subset"}} Validation',
		description:
			'Validates Google Sheet headers before workflow runs. Ensures required columns exist and optionally checks for exact schema match.',
		defaults: {
			name: 'Schema Guard',
		},
		usableAsTool: true,
		icon: {
			light: 'file:../../icons/googleSheets.svg',
			dark: 'file:../../icons/googleSheets.dark.svg',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'googleSheetsSchemaGuardOAuth2Api',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Spreadsheet ID',
				name: 'spreadsheetId',
				type: 'string',
				required: true,
				placeholder: '1BxiMvs0XRA5nFMdKvBdBZjGMUUqpt35fs12345',
				description: 'The ID of the Google Spreadsheet (from the URL)',
				default: '',
			},
			{
				displayName: 'Sheet Name',
				name: 'sheetName',
				type: 'string',
				required: true,
				placeholder: 'Sheet1',
				description: 'The name of the sheet/tab to validate',
				default: '',
			},
			{
				displayName: 'Validation Mode',
				name: 'validationMode',
				type: 'options',
				options: [
					{
						name: 'Subset',
						value: 'subset',
						description: 'Check only that required columns exist (allows extra columns)',
					},
					{
						name: 'Strict',
						value: 'strict',
						description: 'Require exact match: only specified columns allowed',
					},
				],
				default: 'subset',
				description: 'How strictly to validate the schema',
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
				displayOptions: {
					show: {
						validationMode: ['subset', 'strict'],
					},
				},
				description: 'List of column headers that must exist in the sheet',
			},
			{
				displayName: 'Case Sensitive',
				name: 'caseSensitive',
				type: 'boolean',
				default: false,
				description: 'Whether to match column names case-sensitively',
			},
			{
				displayName: 'Fail Node on Error',
				name: 'failNode',
				type: 'boolean',
				default: true,
				description: 'Whether to stop workflow execution if validation fails',
			},
			{
				displayName: 'Output Validation Details',
				name: 'outputDetails',
				type: 'boolean',
				default: true,
				description: 'Whether to include detailed validation results in output',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnItems: INodeExecutionData[] = [];

		const spreadsheetId = this.getNodeParameter('spreadsheetId', 0) as string;
		const sheetName = this.getNodeParameter('sheetName', 0) as string;
		const requiredColumns = this.getNodeParameter('requiredColumns', 0) as string[];
		const validationMode = this.getNodeParameter('validationMode', 0) as 'subset' | 'strict';
		const caseSensitive = this.getNodeParameter('caseSensitive', 0) as boolean;
		const failNode = this.getNodeParameter('failNode', 0) as boolean;
		const outputDetails = this.getNodeParameter('outputDetails', 0) as boolean;

		// Validate required parameters
		if (!spreadsheetId.trim()) {
			throw new NodeOperationError(
				this.getNode(),
				'Spreadsheet ID is required',
				{ description: 'Please provide a valid Google Sheets spreadsheet ID' },
			);
		}

		if (!sheetName.trim()) {
			throw new NodeOperationError(
				this.getNode(),
				'Sheet name is required',
				{ description: 'Please provide the name of the sheet to validate' },
			);
		}

		if (requiredColumns.length === 0) {
			throw new NodeOperationError(
				this.getNode(),
				'At least one required column must be specified',
				{ description: 'Add the columns that should exist in your sheet' },
			);
		}

		try {
			// Fetch spreadsheet metadata
			const spreadsheetData = (await googleSheetsApiRequest.call(
				this,
				'GET',
				'',
				spreadsheetId,
				{ includeGridData: 'true' },
			)) as {
				sheets?: Array<{
					properties: { title: string };
					data?: Array<{
						rowData?: Array<{
							values?: Array<{ formattedValue?: string }>;
						}>;
					}>;
				}>;
			};

			// Find the specified sheet
			const sheet = spreadsheetData.sheets?.find((s) => s.properties.title === sheetName);

			if (!sheet) {
				const availableSheets =
					spreadsheetData.sheets?.map((s) => s.properties.title).join(', ') || 'none';
				throw new NodeOperationError(this.getNode(), `Sheet "${sheetName}" not found`, {
					description: `Available sheets: ${availableSheets}`,
				});
			}

			// Get the first row data (headers)
			const gridData = sheet.data?.[0];
			if (!gridData || !gridData.rowData || gridData.rowData.length === 0) {
				throw new NodeOperationError(this.getNode(), 'Sheet is empty', {
					description: 'The sheet contains no data to validate',
				});
			}

			const firstRow = gridData.rowData[0];
			if (!firstRow.values) {
				throw new NodeOperationError(this.getNode(), 'First row is empty', {
					description: 'No headers found in the first row',
				});
			}

			// Extract headers from the first row
			const actualHeaders = firstRow.values
				.map((v) => v.formattedValue || '')
				.filter((h) => h.trim() !== '');

			if (actualHeaders.length === 0) {
				throw new NodeOperationError(this.getNode(), 'No valid headers found', {
					description: 'The first row appears to be empty or contains no text',
				});
			}

			// Perform validation
			const validationResult: ValidationResult = validateHeaders(actualHeaders, requiredColumns, {
				caseSensitive,
				validationMode,
			});

			// Process each input item
			for (let i = 0; i < items.length; i++) {
				const item = items[i];
				const outputItem = { json: { ...item.json } };

				if (outputDetails) {
					outputItem.json.schemaValidation = {
						isValid: validationResult.isValid,
						missingColumns: validationResult.missingColumns,
						extraColumns: validationResult.extraColumns,
						matchedColumns: validationResult.matchedColumns,
						actualHeaders: validationResult.actualHeaders,
						requiredHeaders: validationResult.requiredHeaders,
						mode: validationMode,
						caseSensitive,
						spreadsheetId,
						sheetName,
						timestamp: new Date().toISOString(),
					};
				} else {
					outputItem.json.schemaValid = validationResult.isValid;
				}

				if (!validationResult.isValid) {
					if (failNode) {
						const errorMsg =
							validationResult.missingColumns.length > 0
								? `Missing required columns: ${validationResult.missingColumns.join(', ')}`
								: `Extra columns found (strict mode): ${validationResult.extraColumns.join(', ')}`;

						throw new NodeOperationError(this.getNode(), errorMsg, {
							description: outputDetails
								? JSON.stringify(validationResult, null, 2)
								: undefined,
							itemIndex: i,
						});
					}
				}

				returnItems.push({ json: outputItem.json });
			}

			return [returnItems];
		} catch (error) {
			// Re-throw NodeOperationErrors as-is
			if (error instanceof NodeOperationError) {
				throw error;
			}

			// Wrap other errors
			if (this.continueOnFail()) {
				return [items.map((item) => ({
					json: {
						...item.json,
						error: (error as Error).message,
						schemaValid: false,
					},
				}))];
			}

			throw new NodeOperationError(
				this.getNode(),
				`Failed to validate Google Sheets schema: ${(error as Error).message}`,
				{
					description: ((error as { response?: { data?: { error?: { message?: string } } } })
						.response?.data?.error?.message || (error as Error).message) as string,
				},
			);
		}
	}
}
