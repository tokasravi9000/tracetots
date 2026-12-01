import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { SELLER, taxNote, formatMoney, type Currency } from "@/config/pricing";

type InvoiceData = {
  number: string;
  date: Date;
  buyer: string[];
  description: string;
  amount: number;
  currency: string;
  status: string;
  provider: string;
};

/** Simple A4 invoice/receipt. Works the same for Stripe, Razorpay and manual (bank transfer) payments. */
export async function invoicePdf(d: InvoiceData) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Invoice ${d.number}`);
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.11, 0.16, 0.22);
  const muted = rgb(0.36, 0.4, 0.46);
  let y = 780;
  const line = (text: string, opts: { size?: number; b?: boolean; color?: typeof ink; x?: number } = {}) => {
    page.drawText(text, { x: opts.x ?? 50, y, size: opts.size ?? 11, font: opts.b ? bold : font, color: opts.color ?? ink });
    y -= (opts.size ?? 11) + 7;
  };
  page.drawRectangle({ x: 40, y: 40, width: 2, height: 760, color: rgb(0.85, 0.23, 0.19) });
  line(SELLER.name, { size: 20, b: true });
  line(SELLER.address, { color: muted });
  line(SELLER.email, { color: muted });
  if (SELLER.taxId) line(`Tax ID: ${SELLER.taxId}`, { color: muted });
  y -= 20;
  line(d.status === "REFUNDED" ? "Invoice (refunded)" : "Invoice", { size: 18, b: true });
  line(`Invoice number: ${d.number}`);
  line(`Date: ${d.date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`);
  line(`Paid with: ${d.provider === "MANUAL" ? "bank transfer" : d.provider === "RAZORPAY" ? "Razorpay" : "card (Stripe)"}`);
  y -= 16;
  line("Billed to", { b: true });
  for (const b of d.buyer.filter(Boolean)) line(b);
  y -= 24;
  page.drawLine({ start: { x: 50, y: y + 8 }, end: { x: 545, y: y + 8 }, thickness: 0.8, color: muted });
  line("Description", { b: true });
  y += 18;
  line("Amount", { b: true, x: 440 });
  line(d.description);
  y += 18;
  line(formatMoney(d.amount, d.currency as Currency), { x: 440 });
  page.drawLine({ start: { x: 50, y: y + 4 }, end: { x: 545, y: y + 4 }, thickness: 0.8, color: muted });
  y -= 10;
  line(`Total: ${formatMoney(d.amount, d.currency as Currency)}`, { b: true, size: 13, x: 380 });
  y -= 10;
  line(taxNote(d.currency), { color: muted });
  line("Thank you for supporting TraceTots.", { color: muted });
  return pdf.save();
}
