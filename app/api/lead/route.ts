import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
import fs from 'fs/promises';
import path from 'path';
import { leadFormSchema } from '@/lib/validations';
import { getServerSession } from '@/lib/auth/session';
import { saveLeadForStore, updateLeadForStore } from '@/lib/db/leads';
import { getWritableDataDir } from '@/lib/db/paths';
import { normalizeContactName } from '@/lib/utils/lead-normalize';
import { checkDistributedRateLimit } from '@/lib/security/rate-limit';
import { scrapeWebsite } from '@/lib/scraper';
import { generateAIAnalysisWithMeta } from '@/lib/gemini';
import { getPdfHtmlTemplate } from '@/templates/pdfTemplate';
import { generatePdfBuffer } from '@/lib/puppeteer';
import { getEmailHtmlTemplate } from '@/templates/emailTemplate';
import { sendAuditEmail } from '@/lib/resend';
import { uploadPdfToDrive } from '@/lib/drive';
import { appendLeadToSheet } from '@/lib/sheets';
import { Lead } from '@/types';
import { logger } from '@/utils/logger';

export async function POST(request: Request) {
  let leadId: string | undefined;
  try {
    const forwardedFor = request.headers.get('x-forwarded-for') || 'local';
    const rate = await checkDistributedRateLimit(`lead:${forwardedFor}`, 15, 60_000);
    const rateHeaders = {
      'X-RateLimit-Limit': '15',
      'X-RateLimit-Remaining': String(rate.remaining),
      'X-RateLimit-Reset': String(Math.ceil(rate.resetAt / 1000)),
    };
    if (!rate.allowed) {
      const retryAfter = Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again in a minute.' },
        {
          status: 429,
          headers: {
            ...rateHeaders,
            'Retry-After': String(retryAfter),
          },
        }
      );
    }

    const session = await getServerSession();
    const body = await request.json();
    logger.info('Received new lead submission for company:', body?.companyName);

    // STEP 1: Validate all fields
    const validationResult = leadFormSchema.safeParse(body);
    if (!validationResult.success) {
      logger.warn('Lead validation failed:', validationResult.error.format());
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const rawLeadData = validationResult.data;
    const leadData = {
      ...rawLeadData,
      fullName: normalizeContactName(rawLeadData.fullName),
    };
    leadId = `lead-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toISOString();

    const initialLead: Lead = {
      id: leadId,
      ...(session?.uid ? { userId: session.uid } : {}),
      ...leadData,
      timestamp,
      reportStatus: 'scraping',
      emailStatus: 'pending',
      pdfArchiveStatus: 'pending',
    };

    await saveLeadForStore(initialLead);
    logger.info(`Starting automation workflow for lead ${leadId}...`);

    // STEP 2: Scrape website data (SSRF-protected)
    await updateLeadForStore(leadId, { reportStatus: 'scraping' });
    const scrapedData = await scrapeWebsite(leadData.websiteUrl, leadData.companyName, leadData.industry);

    // STEP 3: Generate AI Analysis (with explicit Gemini vs fallback source)
    await updateLeadForStore(leadId, { reportStatus: 'analyzing', scrapedData });
    const aiResult = await generateAIAnalysisWithMeta(
      leadData.companyName,
      leadData.industry,
      leadData.businessGoals,
      leadData.painPoints,
      scrapedData
    );
    const aiAnalysis = aiResult.analysis;

    // STEP 4: Generate Premium PDF (explicit failure if Chromium cannot launch)
    await updateLeadForStore(leadId, {
      reportStatus: 'generating_pdf',
      aiAnalysis,
      aiSource: aiResult.source,
      aiStatus: aiResult.status,
    });

    let pdfBuffer: Buffer;
    try {
      const pdfHtml = getPdfHtmlTemplate(leadData, scrapedData, aiAnalysis, aiResult.source);
      pdfBuffer = await generatePdfBuffer(pdfHtml);
    } catch (pdfErr: unknown) {
      const pdfMsg = pdfErr instanceof Error ? pdfErr.message : 'PDF generation failed';
      await updateLeadForStore(leadId, {
        reportStatus: 'failed',
        error: pdfMsg,
      });
      return NextResponse.json(
        { success: false, leadId, error: 'PDF generation failed', message: pdfMsg },
        { status: 500 }
      );
    }

    const dataDir = await getWritableDataDir();
    const pdfDir = path.join(dataDir, 'pdfs');
    await fs.mkdir(pdfDir, { recursive: true });
    const pdfFilePath = path.join(pdfDir, `${leadId}.pdf`);
    await fs.writeFile(pdfFilePath, pdfBuffer);
    const pdfUrl = `/api/pdf/${leadId}`;

    // STEP 5: Optional Email Delivery (missing credentials -> skipped)
    const emailHtml = getEmailHtmlTemplate(leadData, aiAnalysis);
    const emailResult = await sendAuditEmail(
      leadData.email,
      leadData.fullName,
      leadData.companyName,
      emailHtml,
      pdfBuffer
    );
    const emailStatus: Lead['emailStatus'] = emailResult.success
      ? 'sent'
      : emailResult.status === 'missing_credentials'
      ? 'skipped'
      : 'failed';

    // STEP 6: Optional Google Drive Archival (missing credentials -> skipped)
    const fileName = `${leadData.companyName.replace(/[^a-zA-Z0-9]/g, '_')}_Audit_${leadId}.pdf`;
    const driveResult = await uploadPdfToDrive(fileName, pdfBuffer);
    const pdfArchiveStatus: Lead['pdfArchiveStatus'] = driveResult.success
      ? 'archived'
      : driveResult.status === 'missing_credentials'
      ? 'skipped'
      : 'failed';

    // STEP 7: Optional Google Sheets Logging
    const sheetResult = await appendLeadToSheet({
      ...initialLead,
      reportStatus: 'completed',
      emailStatus,
      pdfArchiveStatus,
      aiSource: aiResult.source,
      aiStatus: aiResult.status,
      scrapedData,
      aiAnalysis,
      pdfUrl,
      ...(driveResult.fileId ? { driveFileId: driveResult.fileId } : {}),
    });

    const finalLeadState: Lead = {
      ...initialLead,
      reportStatus: 'completed',
      emailStatus,
      pdfArchiveStatus,
      aiSource: aiResult.source,
      aiStatus: aiResult.status,
      sheetsStatus: sheetResult.status,
      scrapedData,
      aiAnalysis,
      pdfUrl,
      ...(driveResult.fileId ? { driveFileId: driveResult.fileId } : {}),
    };

    await updateLeadForStore(leadId, {
      reportStatus: 'completed',
      emailStatus,
      pdfArchiveStatus,
      aiSource: aiResult.source,
      aiStatus: aiResult.status,
      sheetsStatus: sheetResult.status,
      scrapedData,
      aiAnalysis,
      pdfUrl,
      ...(driveResult.fileId ? { driveFileId: driveResult.fileId } : {}),
    });

    logger.success(`Automation workflow completed for lead ${leadId}.`);
    return NextResponse.json({
      success: true,
      leadId,
      message: 'Workflow completed successfully',
      integrations: {
        ai: { source: aiResult.source, status: aiResult.status },
        email: { status: emailResult.status, delivery: emailStatus },
        drive: { status: driveResult.status, archive: pdfArchiveStatus },
        sheets: { status: sheetResult.status },
      },
      data: finalLeadState,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Internal server error';
    logger.error(`Unhandled error in lead automation workflow: ${msg}`);
    if (leadId) {
      try {
        await updateLeadForStore(leadId, { reportStatus: 'failed', error: msg });
      } catch {
        // Ignore secondary persistence error
      }
    }
    return NextResponse.json(
      { success: false, error: 'Internal server error', message: msg },
      { status: 500 }
    );
  }
}
