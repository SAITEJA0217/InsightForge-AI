import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
import fs from 'fs/promises';
import path from 'path';
import { getServerSession, isAdminSession } from '@/lib/auth/session';
import { getLeadByIdFromStore, getLeadByIdForUser } from '@/lib/db/leads';
import { getWritableDataDir } from '@/lib/db/paths';
import { getPdfHtmlTemplate } from '@/templates/pdfTemplate';
import { generatePdfBuffer } from '@/lib/puppeteer';
import { logger } from '@/utils/logger';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const resolvedParams = await params;
  const id = resolvedParams.id;

  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ success: false, error: 'Invalid report ID' }, { status: 400 });
  }

  try {
    const admin = isAdminSession(session);
    const ownedLead = admin
      ? await getLeadByIdFromStore(id)
      : await getLeadByIdForUser(id, session.uid, session.authMode === 'demo');

    if (!ownedLead) {
      const existsAnywhere = await getLeadByIdFromStore(id);
      if (existsAnywhere) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.json({ success: false, error: 'PDF not found' }, { status: 404 });
    }

    logger.info(`Serving PDF for lead ID: ${id}`);
    const dataDir = await getWritableDataDir();
    const pdfDir = path.join(dataDir, 'pdfs');
    const pdfFilePath = path.join(pdfDir, `${id}.pdf`);

    try {
      const buffer = await fs.readFile(pdfFilePath);
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="Audit_Report_${id}.pdf"`,
        },
      });
    } catch {
      logger.warn(`PDF file not found on disk for ${id}. Attempting on-the-fly generation...`);
      if (!ownedLead.scrapedData || !ownedLead.aiAnalysis) {
        return NextResponse.json({ success: false, error: 'PDF not found and cannot be generated' }, { status: 404 });
      }

      const pdfHtml = getPdfHtmlTemplate(
        ownedLead,
        ownedLead.scrapedData,
        ownedLead.aiAnalysis,
        ownedLead.aiSource || 'fallback'
      );
      const pdfBuffer = await generatePdfBuffer(pdfHtml);

      await fs.mkdir(pdfDir, { recursive: true });
      await fs.writeFile(pdfFilePath, pdfBuffer);

      return new NextResponse(new Uint8Array(pdfBuffer), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="Audit_Report_${id}.pdf"`,
        },
      });
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to serve PDF';
    logger.error(`Error serving PDF ${id}: ${msg}`);
    return NextResponse.json(
      { success: false, error: 'Failed to serve PDF', message: msg },
      { status: 500 }
    );
  }
}
