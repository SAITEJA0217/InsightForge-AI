import { google } from 'googleapis';
import { Lead } from '../types';
import { logger } from '../utils/logger';
import { classifyIntegrationError, IntegrationResult } from './integrations/status';

/**
 * Google Sheets API Integration
 */
export async function appendLeadToSheet(lead: Lead): Promise<IntegrationResult> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!spreadsheetId || !clientEmail || !privateKey) {
    logger.warn('Google Sheets credentials missing in environment. Sheet append skipped.');
    return {
      success: false,
      status: 'missing_credentials',
      message: 'Google Sheets credentials are not configured',
    };
  }

  try {
    logger.info(`Appending lead ${lead.id} to Google Sheet...`);
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: clientEmail,
        private_key: privateKey,
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });

    const values = [
      [
        lead.fullName,
        lead.email,
        lead.companyName,
        lead.timestamp,
        lead.reportStatus,
        lead.emailStatus,
      ],
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: 'Sheet1!A:F', // Adjust if sheet name differs
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values,
      },
    });

    logger.success(`Successfully appended lead ${lead.id} to Google Sheet.`);
    return { success: true, status: 'real_success', message: 'Appended to Google Sheets successfully' };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Google Sheets append failed: ${msg}`);
    return {
      success: false,
      status: classifyIntegrationError(error),
      message: msg,
    };
  }
}
