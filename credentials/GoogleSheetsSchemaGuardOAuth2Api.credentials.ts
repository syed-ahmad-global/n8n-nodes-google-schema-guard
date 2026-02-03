import type { Icon, ICredentialType, INodeProperties } from 'n8n-workflow';

export class GoogleSheetsSchemaGuardOAuth2Api implements ICredentialType {
	name = 'googleSheetsSchemaGuardOAuth2Api';

	extends = ['oAuth2Api'];

	displayName = 'Google Sheets Schema Guard OAuth2 API';

	icon: Icon = {
		light: 'file:../icons/googleSheets.svg',
		dark: 'file:../icons/googleSheets.dark.svg',
	};

	documentationUrl = 'https://docs.n8n.io/integrations/builtin/credentials/google/oauth-generic/';

	properties: INodeProperties[] = [
		{
			displayName: 'Grant Type',
			name: 'grantType',
			type: 'hidden',
			default: 'authorizationCode',
		},
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: 'https://accounts.google.com/o/oauth2/auth',
			required: true,
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: 'https://oauth2.googleapis.com/token',
			required: true,
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'hidden',
			default: 'https://www.googleapis.com/auth/spreadsheets.readonly',
		},
		{
			displayName: 'Auth URI Query Parameters',
			name: 'authQueryParameters',
			type: 'hidden',
			default: '',
		},
		{
			displayName: 'Authentication',
			name: 'authentication',
			type: 'hidden',
			default: 'header',
		},
	];
}
