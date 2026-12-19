import fs from 'fs/promises';
import path from 'path';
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

  const binDir = path.join(process.cwd(), 'node_modules', '@sparticuz', 'chromium', 'bin');
  const chromiumPath = await chromium.executablePath(binDir);
  if (!chromiumPath) {
    throw new Error(
      `Serverless Puppeteer configuration error: @sparticuz/chromium did not return an executablePath (checked ${binDir}).`
    );
  }

  return { mode: 'serverless', executablePath: chromiumPath };
}

/**
 * Generate PDF buffer from HTML string using Puppeteer-Core + @sparticuz/chromium
 * on serverless platforms, or local Puppeteer during local development.
 * Throws an explicit error if Chromium cannot launch or PDF rendering fails.
 */
export async function generatePdfBuffer(htmlContent: string): Promise<Buffer> {
  let browser:
    | Awaited<ReturnType<typeof puppeteer.launch>>
    | Awaited<ReturnType<typeof puppeteerCore.launch>>
    | undefined;
  let mode: 'serverless' | 'local' = 'local';
  let resolvedPath: string | undefined;

  try {
    const config = await resolvePuppeteerConfig();
    mode = config.mode;
    resolvedPath = config.executablePath;
    logger.info(`Launching Puppeteer in ${config.mode} mode...`);

    if (config.mode === 'serverless') {
      if (!config.executablePath) {
        throw new Error('Missing executablePath for serverless Puppeteer launch');
      }
      await fs.access(config.executablePath);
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
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="width:100%;font-family:Inter,Arial,sans-serif;font-size:9px;color:#94a3b8;padding:0 16mm;display:flex;justify-content:space-between;align-items:center;"><span>InsightForge AI &bull; Confidential Audit Report</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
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
    const detail = `PDF generation failed (${mode} mode${resolvedPath ? `, path=${resolvedPath}` : ''}): ${msg}`;
    logger.error(detail);
    throw new Error(detail);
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
