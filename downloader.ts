import axios from 'axios';
import * as cheerio from 'cheerio';
import * as fs from 'fs';
import * as path from 'path';

// --- Configuration ---
const CSV_FILE = 'icons.csv';
const DOWNLOAD_FOLDER = 'downloaded_icons';

// 🎯 NEW, RELIABLE CSS Selector:
// Targets the first SVG element inside the 'icon-container' class.
const SVG_SELECTOR = '.icon-container svg:first-child';

function generateRandomId(length: number = 8): string {
  return Math.random()
    .toString(36)
    .substring(2, 2 + length);
}

/**
 * Downloads the SVG code from a Lucide page, extracts it, and saves it to a file.
 * @param url The Lucide URL (e.g., https://lucide.dev/icons/home)
 * @param fileName The desired file name (e.g., home.svg)
 */
async function downloadAndSaveIcon(
  url: string,
  fileName: string
): Promise<void> {
  try {
    if (!url || typeof url !== 'string' || !/^https?:\/\//.test(url)) {
      console.error(
        `❌ Invalid URL provided: "${url}" for file: "${fileName}"`
      );
      return;
    }
    if (!fileName || typeof fileName !== 'string') {
      console.error(`❌ Invalid file name provided for url "${url}"`);
      return;
    }

    const response = await axios.get(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
    });
    const html: string = response.data;

    const $ = cheerio.load(html);
    const $svgElement = $(SVG_SELECTOR);

    if ($svgElement.length === 0) {
      console.error(
        `⚠️ Could not find SVG element for: ${url}. Selector used: ${SVG_SELECTOR}`
      );
      return;
    }

    const svgContent: string = $.html($svgElement.first()).trim();

    if (!svgContent || svgContent.length === 0) {
      console.error(`⚠️ SVG content was empty for: ${url}`);
      return;
    }

    const filePath: string = path.join(DOWNLOAD_FOLDER, fileName);
    try {
      fs.writeFileSync(filePath, svgContent);
      console.log(`✅ Saved: ${fileName}`);
    } catch (writeErr: any) {
      console.error(
        `❌ Failed to write SVG for ${fileName}: ${writeErr.message}`
      );
    }
  } catch (error: any) {
    console.error(`❌ Error processing ${url}: ${error.message}`);
  }
}

/**
 * Main function to read the CSV and process all icons.
 */
async function main(): Promise<void> {
  console.log('--- Starting Icon Download Script ---');

  // Create the output folder if it doesn't exist
  if (!fs.existsSync(DOWNLOAD_FOLDER)) {
    try {
      fs.mkdirSync(DOWNLOAD_FOLDER);
    } catch (err: any) {
      console.error(`❌ Failed to create download folder: ${err.message}`);
      return;
    }
  }

  // Read the CSV file content
  let csvContent: string;
  try {
    csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error(`❌ Cannot read CSV file "${CSV_FILE}": ${err.message}`);
    } else {
      console.error(
        `❌ Cannot read CSV file "${CSV_FILE}": Unknown error`,
        err
      );
    }
    return;
  }

  const lines: string[] = csvContent
    .split('\n')
    .filter((line) => line.trim() !== '');

  if (lines.length < 2) {
    console.error('❌ CSV does not seem to have any data lines!');
    return;
  }

  // Assuming the first line is the header and the data is 'icon_name,icon_link'
  const dataLines: string[] = lines.slice(1);

  const downloadPromises: Promise<void>[] = dataLines.map(
    (line: string, idx: number) => {
      const parts: string[] = line.split(',');
      let fileName: string = '';
      let iconUrl: string = '';

      if (parts.length >= 2) {
        fileName = (parts[0] || '').trim();
        iconUrl = (parts[1] || '').trim();
      } else if (parts.length === 1) {
        // Only one part, could be just name or just url:
        fileName = parts[0].trim();
        iconUrl = '';
      }

      // --- Error/Integrity checks ---
      if (!fileName && !iconUrl) {
        console.error(
          `❌ Row ${idx + 2}: Both name and url missing. Skipping line.`
        );
        return Promise.resolve();
      }
      if (!iconUrl) {
        console.error(
          `❌ Row ${idx + 2}: Missing URL for name "${
            fileName || '[empty name]'
          }". Skipping line.`
        );
        return Promise.resolve();
      }
      if (!fileName) {
        // URL is there, name is missing: synthesize a name
        fileName = `no_name_${generateRandomId()}.svg`;
        console.warn(
          `⚠️ Row ${
            idx + 2
          }: Missing icon name for url "${iconUrl}". Using "${fileName}".`
        );
      }
      if (!fileName.endsWith('.svg')) {
        fileName = fileName + '.svg';
      }

      return downloadAndSaveIcon(iconUrl, fileName);
    }
  );

  try {
    await Promise.all(downloadPromises);
    console.log('--- All downloads finished! ---');
    console.log(`Your icons are in the '${DOWNLOAD_FOLDER}' folder.`);
  } catch (allErr: any) {
    console.error(`❌ An error occurred during downloads: ${allErr.message}`);
  }
}

main().catch((err: unknown) => {
  if (err instanceof Error) {
    console.error(`❌ Fatal error: ${err.message}`);
  } else {
    console.error(`❌ Fatal error: Unknown error`, err);
  }
});
