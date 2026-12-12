import PDFDocument from "pdfkit";

const ELECTRIC = "#2F5BFF";
const INK = "#0E0E10";
const MUTED = "#6B7280";

export interface ReceiptData {
  receipt_no: string;
  student_name: string;
  course_title: string;
  batch_name: string;
  amount_pkr: number;
  paid_pkr: number;
  due_pkr: number;
  paid_at: string;
  status: string;
}

const pkr = (n: number) => `PKR ${n.toLocaleString("en-PK")}`;

// Builds a printable fee receipt matching the academy's print view.
export function buildReceiptPdf(data: ReceiptData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 56 });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header band
    doc.rect(0, 0, doc.page.width, 96).fill(ELECTRIC);
    doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(22).text("Forgeline Academy", 56, 30);
    doc.font("Helvetica").fontSize(11).text("F-7 Markaz, Johar Town, Lahore · info@forgeline.edu.pk", 56, 62);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(13).text("FEE RECEIPT", 56, 116);

    const rows: [string, string][] = [
      ["Receipt No.", data.receipt_no],
      ["Student", data.student_name],
      ["Course", data.course_title],
      ["Batch", data.batch_name],
      ["Date", data.paid_at],
      ["Status", data.status],
    ];
    let y = 160;
    for (const [k, v] of rows) {
      doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(k, 56, y);
      doc.font("Helvetica-Bold").fillColor(INK).text(v, 220, y);
      y += 26;
    }

    // Amount table
    y += 20;
    doc.moveTo(56, y).lineTo(doc.page.width - 56, y).strokeColor("#ECEDF1").stroke();
    y += 18;
    const amounts: [string, string][] = [
      ["Total fee", pkr(data.amount_pkr)],
      ["Amount paid", pkr(data.paid_pkr)],
      ["Balance due", pkr(data.due_pkr)],
    ];
    for (const [k, v] of amounts) {
      doc.font("Helvetica").fontSize(11).fillColor(MUTED).text(k, 56, y);
      doc.font("Helvetica-Bold").fontSize(12).fillColor(k === "Balance due" ? "#C0392B" : INK).text(v, 220, y);
      y += 24;
    }

    doc.font("Helvetica").fontSize(9).fillColor(MUTED)
      .text("This is a computer-generated receipt. Please keep it for your records.", 56, y + 30, { width: doc.page.width - 112 });
    doc.end();
  });
}

export function pdfResponse(doc: Buffer, filename: string, res: import("express").Response) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", doc.length);
  res.send(doc);
}
