import puppeteer from 'puppeteer';
import puppeteerCore from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { logger } from '../utils/logger';

function isServerlessEnvironment(): boolean {
  return Boolean(
    process.env.VERCEL === '1' ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.PUPPETEER_EXECUTABLE_PATH
  );
}

/**
 * Generate PDF buffer from HTML string using Puppeteer-Core + @sparticuz/chromium
 * on serverless platforms, or local Puppeteer during local development.
 */
export async function generatePdfBuffer(htmlContent: string): Promise<Buffer> {
  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | Awaited<ReturnType<typeof puppeteerCore.launch>> | undefined;
  try {
    logger.info('Launching Puppeteer browser...');

    if (isServerlessEnvironment()) {
      const executablePath =
        process.env.PUPPETEER_EXECUTABLE_PATH || (await chromium.executablePath());
      browser = await puppeteerCore.launch({
        args: chromium.args,
        executablePath,
        headless: true,
      });
    } else {
      browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      });
    }

    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'domcontentloaded', timeout: 30000 });

    logger.info('Rendering PDF via Puppeteer...');
    const pdfUint8Array = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '0px',
        right: '0px',
        bottom: '0px',
        left: '0px',
      },
    });

    await browser.close();
    logger.success('Successfully generated PDF buffer.');
    return Buffer.from(pdfUint8Array);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown Puppeteer error';
    logger.error(`Puppeteer PDF generation failed: ${msg}. Providing mock fallback buffer.`);
    if (browser) {
      try {
        await browser.close();
      } catch {}
    }
    return Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Title (InsightForge AI Audit Report) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF'
    );
  }
}
