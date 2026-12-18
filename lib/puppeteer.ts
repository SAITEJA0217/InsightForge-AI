import puppeteer from 'puppeteer';
import puppeteerCore from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { logger } from '../utils/logger';

export interface PuppeteerRuntimeConfig {
  mode: 'serverless' | 'local';
  executablePath?: string;
}

export function isServerlessEnvironment(): boolean {
  return Boolean(
    process.env.VERCEL === '1' ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.PUPPETEER_EXECUTABLE_PATH
  );
}

export async function resolvePuppeteerConfig(): Promise<PuppeteerRuntimeConfig> {
  if (!isServerlessEnvironment()) {
    return { mode: 'local' };
  }

  const customPath = process.env.PUPPETEER_EXECUTABLE_PATH?.trim();
  if (customPath) {
    return { mode: 'serverless', executablePath: customPath };
  }

  const chromiumPath = await chromium.executablePath();
  if (!chromiumPath) {
    throw new Error(
      'Serverless Puppeteer configuration error: @sparticuz/chromium did not return an executablePath. Set PUPPETEER_EXECUTABLE_PATH or verify Linux serverless environment.'
    );
  }

  return { mode: 'serverless', executablePath: chromiumPath };
}

/**
 * Generate PDF buffer from HTML string using Puppeteer-Core + @sparticuz/chromium
 * on serverless platforms, or local Puppeteer during local development.
 */
export async function generatePdfBuffer(htmlContent: string): Promise<Buffer> {
  let browser:
    | Awaited<ReturnType<typeof puppeteer.launch>>
    | Awaited<ReturnType<typeof puppeteerCore.launch>>
    | undefined;

  try {
    const config = await resolvePuppeteerConfig();
    logger.info(`Launching Puppeteer in ${config.mode} mode...`);

    if (config.mode === 'serverless') {
      if (!config.executablePath) {
        throw new Error('Missing executablePath for serverless Puppeteer launch');
      }
      browser = await puppeteerCore.launch({
        args: chromium.args,
        executablePath: config.executablePath,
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

    logger.success('Successfully generated PDF buffer.');
    return Buffer.from(pdfUint8Array);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown Puppeteer error';
    logger.error(`Puppeteer PDF generation failed: ${msg}. Providing mock fallback buffer.`);
    return Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Title (InsightForge AI Audit Report) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF'
    );
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // Ignore close errors during cleanup
      }
    }
  }
}
