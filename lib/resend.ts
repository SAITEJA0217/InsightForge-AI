import { Resend } from 'resend';
import { logger } from '../utils/logger';
import { classifyIntegrationError, IntegrationResult } from './integrations/status';

/**
 * Resend Email Delivery Integration
 */
export async function sendAuditEmail(
  toEmail: string,
  fullName: string,
  companyName: string,
  htmlContent: string,
  pdfBuffer: Buffer
): Promise<IntegrationResult> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    logger.warn('No RESEND_API_KEY provided in environment. Email delivery skipped.');
    return {
      success: false,
      status: 'missing_credentials',
      message: 'RESEND_API_KEY is not configured',
    };
  }

  try {
    logger.info(`Sending email via Resend to ${toEmail}...`);
    const resend = new Resend(apiKey);

    const data = await resend.emails.send({
      from: 'InsightForge AI <audit@insightforge-ai.com>',
      to: [toEmail],
      subject: 'Your Personalized AI Growth Audit Report',
      html: htmlContent,
      attachments: [
        {
          filename: `${companyName.replace(/[^a-zA-Z0-9]/g, '_')}_AI_Growth_Audit.pdf`,
          content: pdfBuffer,
        },
      ],
    });

    if (data.error) {
      logger.error(`Resend API error: ${JSON.stringify(data.error)}`);
      return {
        success: false,
        status: classifyIntegrationError(new Error(data.error.message)),
        message: data.error.message,
      };
    }

    logger.success(`Successfully sent audit email to ${toEmail}. ID: ${data.data?.id}`);
    return { success: true, status: 'real_success', message: 'Email sent successfully' };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Resend email delivery failed: ${msg}`);
    return {
      success: false,
      status: classifyIntegrationError(error),
      message: msg,
    };
  }
}
