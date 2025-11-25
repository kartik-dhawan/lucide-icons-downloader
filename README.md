# Lucide Icon Downloader

A TypeScript/Node.js script that automatically downloads SVG icons from Lucide.dev by reading a CSV file containing icon names and URLs.

## Overview

This project automates the process of downloading SVG icons from the Lucide icon library website. Instead of manually visiting each icon page and copying the SVG code, you can simply create a CSV file with a list of icons you want, and the script will fetch and save them all automatically.

### How to Use

1. **Create or update `icons.csv` file**:

   > **⚠️ Important Note:** The `icons.csv` file included in this repository is a dummy/example file for demonstration purposes only. You must replace it with your own CSV file containing the icons you want to download. You can create your CSV file by exporting from Excel, Google Sheets, or any other spreadsheet application.

   - The CSV file should have two columns:
     - **First column**: The desired filename for the icon (e.g., `home.svg`, `user-icon.svg`)
     - **Second column**: The full URL to the Lucide icon page (e.g., `https://lucide.dev/icons/home`)
   - The first row should be a header row (it will be skipped)
   - Example format:
     ```
     icon_name,icon_url
     home.svg,https://lucide.dev/icons/home
     user.svg,https://lucide.dev/icons/user
     ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Run the script**:

   For development (runs TypeScript directly):

   ```bash
   npm run dev
   ```

   Or build and run the compiled version:

   ```bash
   npm run build
   npm start
   ```

4. **Find your downloaded icons**:
   - All icons will be saved in the `downloaded_icons` folder
   - Each icon will be saved with the filename you specified in the CSV

The script will process all icons in your CSV file concurrently, showing progress messages for each successful download and error messages for any failures.

## Technical Implementation

### Architecture

The project is built with TypeScript and uses a Node.js script that combines HTTP requests with HTML parsing to extract SVG content from web pages. The TypeScript code is compiled to JavaScript in the `dist/` folder.

### Key Components

1. **CSV Parsing**:

   - Reads the `icons.csv` file synchronously using Node.js `fs` module
   - Splits the content by newlines and filters out empty lines
   - Skips the header row (first line)
   - Parses each data line by splitting on commas to extract filename and URL

2. **HTTP Request**:

   - Uses `axios` library to make GET requests to each Lucide icon URL
   - Includes a `User-Agent` header to mimic a standard browser request, helping avoid basic bot detection
   - Handles errors gracefully with try-catch blocks

3. **HTML Parsing**:

   - Uses `cheerio` library (a server-side jQuery implementation) to parse the fetched HTML
   - Targets the SVG element using a CSS selector: `.icon-container svg:first-child`
   - This selector specifically finds the first SVG element inside an element with the `icon-container` class, which is the structure used on Lucide.dev pages

4. **SVG Extraction**:

   - Once the SVG element is found, uses Cheerio's `.html()` method to extract the complete SVG markup (including all attributes and inner content)
   - Validates that the SVG element exists and contains content before proceeding

5. **File System Operations**:

   - Creates the `downloaded_icons` directory if it doesn't exist
   - Writes each SVG content to a file using the filename specified in the CSV
   - Uses Node.js `path.join()` to ensure proper file path construction across different operating systems

6. **Concurrent Processing**:
   - Uses `Promise.all()` to download all icons concurrently rather than sequentially
   - This significantly speeds up the process when downloading many icons
   - Each download is independent, so failures in one icon don't stop others from downloading

### Dependencies

**Runtime Dependencies:**

- **axios** (^1.13.2): HTTP client for making requests to Lucide.dev
- **cheerio** (^1.1.2): Fast, flexible HTML parser that provides jQuery-like syntax for server-side DOM manipulation

**Development Dependencies:**

- **typescript** (^5.0.0): TypeScript compiler
- **ts-node** (^10.9.0): TypeScript execution environment for Node.js
- **@types/node** (^20.0.0): TypeScript type definitions for Node.js

### Error Handling

- If an SVG element cannot be found on a page, the script logs a warning and continues with the next icon
- If an HTTP request fails, the error is caught and logged without stopping the entire process
- Invalid CSV lines (those without at least 2 comma-separated values) are skipped

### Configuration

The script has three configurable constants at the top of `downloader.ts`:

- `CSV_FILE`: Name of the CSV file to read (default: `icons.csv`)
- `DOWNLOAD_FOLDER`: Name of the folder where icons will be saved (default: `downloaded_icons`)
- `SVG_SELECTOR`: CSS selector used to find the SVG element (default: `.icon-container svg:first-child`)

### TypeScript Configuration

The project includes a `tsconfig.json` file that configures TypeScript compilation settings:

- Target: ES2020
- Module system: CommonJS
- Output directory: `dist/`
- Strict type checking enabled
