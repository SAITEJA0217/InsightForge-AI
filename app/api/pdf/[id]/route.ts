import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { getLeadById } from '@/lib/storage';
import { getWritableDataDir } from '@/lib/db/paths';
import { getPdfHtmlTemplate } from '@/templates/pdfTemplate';
import { generatePdfBuffer } from '@/lib/puppeteer';
import { logger } from '@/utils/logger';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const resolvedParams = await params;
  const id = resolvedParams.id;

  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ success: false, error: 'Invalid report ID' }, { status: 400 });
  }

  try {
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
      const lead = await getLeadById(id);
      if (!lead || !lead.scrapedData || !lead.aiAnalysis) {
        return NextResponse.json({ success: false, error: 'PDF not found and cannot be generated' }, { status: 404 });
      }

      const pdfHtml = getPdfHtmlTemplate(lead, lead.scrapedData, lead.aiAnalysis);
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
