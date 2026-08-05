/** Reset and page styles shared by every printable document. */
export const PRINT_BASE_STYLES = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1a1a1a; }
`;

/** Table, header and footer styles shared by the full-page (A4) print layouts. */
export const PRINT_REPORT_STYLES = `
  body { padding: 30px; }
  .header { text-align: center; margin-bottom: 24px; border-bottom: 2px solid #e5e7eb; padding-bottom: 16px; }
  .header h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
  .header p { font-size: 13px; color: #6b7280; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th { background: #f3f4f6; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #374151; border-bottom: 2px solid #d1d5db; }
  td { padding: 9px 12px; border-bottom: 1px solid #e5e7eb; font-size: 13px; }
  tr:nth-child(even) { background: #f9fafb; }
  .text-right { text-align: right; }
  .text-center { text-align: center; }
  .bold { font-weight: 700; }
  .footer { margin-top: 20px; padding-top: 12px; border-top: 2px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 12px; color: #6b7280; }
  @media print { body { padding: 15px; } }
`;

const AUTO_PRINT_SCRIPT =
  '<script>window.onload = function() { window.print(); window.onafterprint = function() { window.close(); }; }<\/script>';

export interface PrintDocument {
  title: string;
  /** Markup rendered inside `<body>`. */
  body: string;
  /** CSS appended after `PRINT_BASE_STYLES`. */
  styles?: string;
  width?: number;
  height?: number;
}

/**
 * Opens a popup containing `body`, prints it and closes it again.
 * Returns false when the popup was blocked by the browser.
 */
export function openPrintWindow({
  title,
  body,
  styles = '',
  width = 800,
  height = 600,
}: PrintDocument): boolean {
  const win = window.open('', '_blank', `width=${width},height=${height}`);
  if (!win) return false;

  win.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>${PRINT_BASE_STYLES}${styles}</style>
      </head>
      <body>
        ${body}
        ${AUTO_PRINT_SCRIPT}
      </body>
    </html>
  `);
  win.document.close();
  return true;
}
