import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const ELECTRIC = "#2F5BFF";
const VOLT = "#FFE11A";
const INK = "#0E0E10";
const MUTED = "#6B7280";

export interface CertificatePdfData {
  certificate_code: string;
  student_name: string;
  course_title: string;
  batch_name: string;
  issue_date: string;
  instructor_name: string;
  grade: string;
  verify_url: string;
}

// Brand certificate: electric header band, volt rule, ink text, QR verify.
export async function buildCertificatePdf(data: CertificatePdfData): Promise<Buffer> {
  const qr = await QRCode.toBuffer(data.verify_url, { margin: 1, width: 160 });
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 48 });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = doc.page.width, H = doc.page.height;
    // Electric top band + volt accent rule
    doc.rect(0, 0, W, 110).fill(ELECTRIC);
    doc.rect(0, 110, W, 8).fill(VOLT);
    doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(24).text("Forgeline Academy", 56, 36);
    doc.font("Helvetica").fontSize(12).text("Certificate of Completion", 56, 68);

    // Certificate frame
    doc.rect(36, 140, W - 72, H - 180).lineWidth(2).strokeColor(ELECTRIC).stroke();
    doc.rect(44, 148, W - 88, H - 196).lineWidth(0.75).strokeColor("#ECEDF1").stroke();

    doc.fillColor(MUTED).font("Helvetica").fontSize(13).text("This certifies that", W / 2 - 200, 210, { width: 400, align: "center" });
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(34).text(data.student_name, W / 2 - 260, 240, { width: 520, align: "center" });
    doc.fillColor(MUTED).font("Helvetica").fontSize(13).text("has successfully completed", W / 2 - 200, 300, { width: 400, align: "center" });
    doc.fillColor(ELECTRIC).font("Helvetica-Bold").fontSize(26).text(data.course_title, W / 2 - 280, 330, { width: 560, align: "center" });
    doc.fillColor(INK).font("Helvetica").fontSize(13)
      .text(`Batch: ${data.batch_name}   ·   Grade: ${data.grade}   ·   Issued: ${data.issue_date}`, W / 2 - 280, 390, { width: 560, align: "center" });
    if (data.instructor_name) {
      doc.fillColor(MUTED).font("Helvetica").fontSize(11)
        .text(`Instructor: ${data.instructor_name}`, W / 2 - 200, 425, { width: 400, align: "center" });
    }

    // ID + verify line
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(14)
      .text(`Certificate ID: ${data.certificate_code}`, W / 2 - 200, H - 150, { width: 400, align: "center" });
    doc.fillColor(MUTED).font("Helvetica").fontSize(10)
      .text(`Verify at ${data.verify_url}`, W / 2 - 220, H - 128, { width: 440, align: "center" });

    // QR bottom-right
    doc.image(qr, W - 150, H - 150, { width: 80, height: 80 });

    doc.end();
  });
}
