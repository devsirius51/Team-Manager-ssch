import type { Browser } from "puppeteer-core";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium-min";
import { ApiError } from "@/server/http/errors";
import type { ResumeTheme } from "@/lib/resumes/resume-themes";
import { DEFAULT_RESUME_THEME } from "@/lib/resumes/resume-themes";
import { wrapResumeDocumentHtml } from "@/server/resumes/format";

let browserPromise: Promise<Browser> | null = null;

const LAUNCH_ARGS = [
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--disable-dev-shm-usage",
];

/** Sparticuz pack tarball — downloaded to /tmp on first serverless run, cached on warm starts. */
const DEFAULT_CHROMIUM_PACK_URL =
  "https://github.com/Sparticuz/chromium/releases/download/v149.0.0/chromium-v149.0.0-pack.x64.tar";

function useServerlessChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return false;
  if (process.env.VERCEL) return true;
  if (process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AWS_EXECUTION_ENV) return true;
  return process.platform === "linux";
}

async function launchServerlessBrowser(): Promise<Browser> {
  const packUrl = process.env.CHROMIUM_REMOTE_EXEC_PATH ?? DEFAULT_CHROMIUM_PACK_URL;
  const args = await puppeteer.defaultArgs({
    args: [...chromium.args, ...LAUNCH_ARGS],
    headless: "shell",
  });

  return puppeteer.launch({
    protocolTimeout: 180_000,
    headless: "shell",
    args,
    executablePath: await chromium.executablePath(packUrl),
  });
}

async function launchBrowser(): Promise<Browser> {
  const base = { protocolTimeout: 180_000 };

  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    return puppeteer.launch({
      ...base,
      headless: true,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
      args: LAUNCH_ARGS,
    });
  }

  if (!useServerlessChromium()) {
    try {
      return await puppeteer.launch({
        ...base,
        headless: true,
        channel: "chrome",
        args: LAUNCH_ARGS,
      });
    } catch {
      try {
        const puppeteerFull = await import("puppeteer");
        return puppeteerFull.default.launch({
          ...base,
          headless: true,
          args: LAUNCH_ARGS,
        });
      } catch {
        // Fall through to serverless Chromium below.
      }
    }
  }

  return launchServerlessBrowser();
}

async function getBrowser() {
  if (!browserPromise) {
    browserPromise = launchBrowser();
  }
  return browserPromise;
}

/** Render resume HTML to PDF — same CSS as in-app preview (Chromium print). */
export async function htmlToPdfBuffer(
  bodyHtml: string,
  theme: ResumeTheme = DEFAULT_RESUME_THEME,
): Promise<Buffer> {
  const fullHtml = wrapResumeDocumentHtml(bodyHtml, { forPdf: true, theme });
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(fullHtml, { waitUntil: "domcontentloaded" });
    await page.evaluateHandle("document.fonts.ready");
    const pdf = await page.pdf({
      format: "Letter",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    return Buffer.from(pdf);
  } catch (error) {
    const message = error instanceof Error ? error.message : "PDF generation failed";
    throw new ApiError(500, message);
  } finally {
    await page.close();
  }
}
