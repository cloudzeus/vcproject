import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const PDF_FONT_FILE = "NotoSans-Regular.ttf";
const PDF_FONT_NAME = "NotoSans";
const PDF_FONT_URL = "/fonts/NotoSans-Regular.ttf";

// ── Excel Export ──

export async function exportToExcel(
  sheets: { name: string; headers: string[]; rows: (string | number)[][] }[],
  filename: string
) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Cloud Organizer";
  wb.created = new Date();

  for (const sheet of sheets) {
    const ws = wb.addWorksheet(sheet.name);

    const headerRow = ws.addRow(sheet.headers);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2D4A6F" } };
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.border = {
        bottom: { style: "thin", color: { argb: "FF999999" } },
      };
    });

    for (const row of sheet.rows) {
      const dataRow = ws.addRow(row);
      dataRow.eachCell((cell) => {
        cell.font = { size: 10 };
        cell.border = {
          bottom: { style: "hair", color: { argb: "FFDDDDDD" } },
        };
      });
    }

    sheet.headers.forEach((_, i) => {
      const col = ws.getColumn(i + 1);
      let maxLen = sheet.headers[i].length;
      for (const row of sheet.rows) {
        const val = String(row[i] ?? "");
        if (val.length > maxLen) maxLen = val.length;
      }
      col.width = Math.min(Math.max(maxLen + 4, 10), 50);
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadBlob(blob, `${filename}.xlsx`);
}

// ── PDF Export ──

function toBinaryString(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let result = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    result += String.fromCharCode(...chunk);
  }
  return result;
}

function toBase64(bytes: Uint8Array): string {
  return btoa(toBinaryString(bytes));
}

async function ensureUnicodePdfFont(doc: jsPDF): Promise<boolean> {
  try {
    const res = await fetch(PDF_FONT_URL);
    if (!res.ok) return false;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length < 4) return false;
    const isTrueType =
      (bytes[0] === 0x00 && bytes[1] === 0x01 && bytes[2] === 0x00 && bytes[3] === 0x00) ||
      (bytes[0] === 0x74 && bytes[1] === 0x72 && bytes[2] === 0x75 && bytes[3] === 0x65) ||
      (bytes[0] === 0x4f && bytes[1] === 0x54 && bytes[2] === 0x54 && bytes[3] === 0x4f);
    if (!isTrueType) return false;

    const fontBase64 = toBase64(bytes);
    try {
      doc.addFileToVFS(PDF_FONT_FILE, fontBase64);
      doc.addFont(PDF_FONT_FILE, PDF_FONT_NAME, "normal");
      doc.setFont(PDF_FONT_NAME, "normal");
      const fontList = doc.getFontList() as Record<string, string[] | undefined>;
      const isRegistered = fontList[PDF_FONT_NAME]?.includes("normal") ?? false;
      if (!isRegistered) throw new Error("Font was not registered in jsPDF.");
      doc.getTextWidth("Δοκιμή");
      return true;
    } catch (fontError) {
      console.error("PDF unicode font registration failed:", fontError);
      doc.setFont("helvetica", "normal");
      return false;
    }
  } catch (e) {
    console.error("Failed to load PDF unicode font:", e);
    doc.setFont("helvetica", "normal");
    return false;
  }
}

export async function exportToPdf(
  title: string,
  subtitle: string,
  tables: { title: string; headers: string[]; rows: (string | number)[][] }[],
  filename: string
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFont("helvetica", "normal");
  const unicodeFontLoaded = await ensureUnicodePdfFont(doc);

  doc.setFillColor(45, 74, 111);
  doc.rect(0, 0, 297, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(title, 14, 12);
  doc.setFontSize(9);
  doc.setTextColor(200, 200, 200);
  doc.text(subtitle, 14, 19);

  doc.setFontSize(8);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 297 - 14, 12, { align: "right" });
  doc.text("Cloud Organizer", 297 - 14, 19, { align: "right" });

  let startY = 34;

  for (const table of tables) {
    if (startY > 170) {
      doc.addPage();
      startY = 14;
    }

    doc.setTextColor(45, 74, 111);
    doc.setFontSize(11);
    doc.text(table.title, 14, startY);
    startY += 4;

    autoTable(doc, {
      startY,
      head: [table.headers],
      body: table.rows.map((r) => r.map((c) => String(c))),
      theme: "grid",
      headStyles: {
        fillColor: [45, 74, 111],
        textColor: [255, 255, 255],
        fontSize: 8,
        font: unicodeFontLoaded ? PDF_FONT_NAME : "helvetica",
        fontStyle: "normal",
        halign: "center",
      },
      bodyStyles: {
        font: unicodeFontLoaded ? PDF_FONT_NAME : "helvetica",
        fontSize: 7.5,
        textColor: [50, 50, 50],
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
      styles: {
        font: unicodeFontLoaded ? PDF_FONT_NAME : "helvetica",
        cellPadding: 2,
        lineColor: [220, 220, 220],
        lineWidth: 0.2,
      },
      margin: { left: 14, right: 14 },
    });

    startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(`Page ${i} of ${pageCount}`, 297 / 2, 205, { align: "center" });
  }

  doc.save(`${filename}.pdf`);
}

// ── Helper ──

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
