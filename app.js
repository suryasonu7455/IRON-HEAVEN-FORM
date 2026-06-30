const form = document.querySelector("#admissionForm");
const preview = document.querySelector("#preview");
const totalAmount = document.querySelector("#totalAmount");
const previewBtn = document.querySelector("#previewBtn");
const clearBtn = document.querySelector("#clearBtn");
const downloadBtn = form.querySelector("button[type='submit']");
const photoInput = form.querySelector("input[name='photo']");
let photoUrl = "";

const rules = [
  "Gym timing must be followed strictly.",
  "Proper gym shoes & workout dress are compulsory.",
  "Keep equipment back after use.",
  "Any damage to equipment will be chargeable.",
  "Membership fees are non-refundable & non-transferable.",
  "Maintain discipline and hygiene inside the gym.",
  "Management is not responsible for loss of personal belongings."
];

function getData() {
  return Object.fromEntries(new FormData(form).entries());
}

function clean(value) {
  return String(value || "").trim();
}

function formatDate(value) {
  if (!value) return "____ / ____ / ______";
  const [year, month, day] = value.split("-");
  return `${day} / ${month} / ${year}`;
}

function money(value) {
  const amount = Number(value || 0);
  return amount ? `Rs. ${amount.toLocaleString("en-IN")}` : "Rs. ________";
}

function checked(current, option) {
  return current === option ? "[x]" : "[ ]";
}

function line(label, value) {
  return `<div class="pdf-row"><strong>${label}:</strong> ${escapeHtml(value || "________________________________")}</div>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function dataUrlToBytes(dataUrl) {
  const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) return null;

  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return { mimeType: match[1], bytes };
}

function getImageInfo(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Unable to load photo"));
    image.src = dataUrl;
  });
}

function convertImageToPngDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => reject(new Error("Unable to convert photo"));
    image.src = dataUrl;
  });
}

function renderPreview() {
  const data = getData();
  const admission = Number(data.admissionFees || 0);
  const membership = Number(data.membershipFees || 0);
  totalAmount.textContent = `Total: Rs. ${(admission + membership).toLocaleString("en-IN")}`;

  const photoMarkup = photoUrl
    ? `<img src="${photoUrl}" alt="Pass Photo">`
    : `<div class="pass-card-placeholder">Upload a pass photo to preview here.</div>`;

  preview.innerHTML = `
    <article class="page">
      <h2>IRON HEAVEN GYM - ADMISSION FORM</h2>
      <div class="pass-card">
        <div class="pass-card-details">
          ${line("Full Name", data.fullName)}
          ${line("Father's / Guardian Name", data.guardianName)}
          ${line("Date of Birth", formatDate(data.dob))}
          ${line("Age", data.age)}
          <div class="checkline"><strong>Gender:</strong> ${checked(data.gender, "Male")} Male ${checked(data.gender, "Female")} Female ${checked(data.gender, "Other")} Other</div>
          ${line("Mobile Number", data.mobile)}
          ${line("Alternate Number", data.alternate)}
          ${line("Email ID", data.email)}
          ${line("Address", data.address)}
        </div>
        ${photoMarkup}
      </div>
      <h3>Emergency Contact</h3>
      ${line("Emergency Contact Name", data.emergencyName)}
      ${line("Relation", data.relation)}
      ${line("Mobile Number", data.emergencyMobile)}
      <h3>Membership Details</h3>
      <div class="checkline"><strong>Membership Plan:</strong> ${["1 Month", "3 Months", "6 Months", "1 Year"].map(plan => `${checked(data.plan, plan)} ${plan}`).join(" ")}</div>
      <div class="checkline"><strong>Personal Training Required:</strong> ${checked(data.personalTraining, "Yes")} Yes ${checked(data.personalTraining, "No")} No</div>
      ${line("Joining Date", formatDate(data.joiningDate))}
      ${line("Expiry Date", formatDate(data.expiryDate))}
      ${line("Admission Fees", money(data.admissionFees))}
      ${line("Membership Fees", money(data.membershipFees))}
      <div class="checkline"><strong>Payment Mode:</strong> ${["Cash", "UPI", "Card", "Online"].map(mode => `${checked(data.paymentMode, mode)} ${mode}`).join(" ")}</div>
      <h3>Health Declaration</h3>
      <div class="checkline"><strong>Do you have any medical condition?</strong> ${checked(data.medicalCondition, "Yes")} Yes ${checked(data.medicalCondition, "No")} No</div>
      ${line("If Yes, mention", data.medicalDetails)}
    </article>
    <article class="page">
      <div class="checkline"><strong>Any previous injury/surgery?</strong> ${checked(data.injury, "Yes")} Yes ${checked(data.injury, "No")} No</div>
      ${line("Details", data.injuryDetails)}
      <div class="checkline"><strong>Are you under any medication?</strong> ${checked(data.medication, "Yes")} Yes ${checked(data.medication, "No")} No</div>
      ${line("Details", data.medicationDetails)}
      <h3>Gym Rules & Regulations</h3>
      ${rules.map((rule, index) => `<div>${index + 1}. ${escapeHtml(rule)}</div>`).join("")}
      <h3>Declaration</h3>
      <div>I hereby declare that all the information provided by me is true. I agree to follow all gym rules and regulations of IRON HEAVEN.</div>
      ${line("Member Signature", "____________________________")}
      ${line("Date", "____ / ____ / ______")}
      <h3>For Office Use Only</h3>
      ${line("Member ID", data.memberId)}
      ${line("Received By", data.receivedBy)}
      <div class="checkline"><strong>Payment Status:</strong> ${checked(data.paymentStatus, "Paid")} Paid ${checked(data.paymentStatus, "Pending")} Pending</div>
      ${line("Remarks", data.remarks)}
      <div class="footer">
        <strong>IRON HEAVEN</strong>
        <div>BUILD YOUR BODY. RULE YOUR MIND.</div>
        <div>Infront Of Post Office, Pipili</div>
        <div>9337574456 / 9938175159 / 8114674456</div>
        <div>Instagram: @ironh.eaven</div>
      </div>
    </article>
  `;
}

async function embedPhoto(pdfDoc) {
  if (!photoUrl) return null;

  let imageData = dataUrlToBytes(photoUrl);
  if (!imageData) return null;

  if (!["image/png", "image/jpeg", "image/jpg"].includes(imageData.mimeType.toLowerCase())) {
    const pngDataUrl = await convertImageToPngDataUrl(photoUrl);
    imageData = dataUrlToBytes(pngDataUrl);
  }

  const mimeType = imageData.mimeType.toLowerCase();
  const image = mimeType === "image/png"
    ? await pdfDoc.embedPng(imageData.bytes)
    : await pdfDoc.embedJpg(imageData.bytes);

  return { image, width: image.width, height: image.height };
}

async function makePdf() {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const pdfDoc = await PDFDocument.create();
  const page1Pdf = pdfDoc.addPage([595, 842]);
  const page2Pdf = pdfDoc.addPage([595, 842]);
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const photo = await embedPhoto(pdfDoc);
  const data = getData();
  const colors = {
    ink: rgb(0.08, 0.07, 0.06),
    muted: rgb(0.37, 0.33, 0.29),
    red: rgb(0.73, 0.12, 0.09),
    darkRed: rgb(0.42, 0.08, 0.06),
    gold: rgb(0.82, 0.58, 0.18),
    paper: rgb(1, 0.99, 0.96),
    soft: rgb(0.98, 0.94, 0.88),
    line: rgb(0.84, 0.79, 0.72),
    white: rgb(1, 1, 1)
  };

  const draw = (page, text, x, y, size = 10, font = regularFont, color = colors.ink) => {
    page.drawText(String(text || ""), { x, y, size, font, color });
  };
  const drawLine = (page, x1, y1, x2, y2, color = colors.line, thickness = 1) => {
    page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, color, thickness });
  };
  const drawPageBase = (page, title, pageNo) => {
    page.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: colors.paper });
    page.drawRectangle({ x: 0, y: 766, width: 595, height: 76, color: colors.darkRed });
    page.drawRectangle({ x: 0, y: 760, width: 595, height: 6, color: colors.gold });
    draw(page, "IRON HEAVEN", 42, 808, 22, boldFont, colors.white);
    draw(page, "BUILD YOUR BODY. RULE YOUR MIND.", 43, 790, 8, regularFont, rgb(1, 0.86, 0.57));
    draw(page, title, 348, 804, 13, boldFont, colors.white);
    draw(page, `Page ${pageNo} of 2`, 492, 786, 8, regularFont, rgb(1, 0.9, 0.72));
    page.drawRectangle({ x: 30, y: 28, width: 535, height: 708, borderColor: colors.line, borderWidth: 1 });
  };
  const section = (page, title, yPos, width = 511) => {
    page.drawRectangle({ x: 42, y: yPos - 5, width, height: 24, color: colors.soft });
    page.drawRectangle({ x: 42, y: yPos - 5, width: 5, height: 24, color: colors.red });
    draw(page, title, 56, yPos + 2, 11, boldFont, colors.darkRed);
    return yPos - 22;
  };
  const field = (page, label, value, x, yPos, width = 238) => {
    draw(page, label, x, yPos + 7, 7, boldFont, colors.muted);
    draw(page, clean(value) || "____________________________", x, yPos - 6, 9, regularFont, colors.ink);
    drawLine(page, x, yPos - 10, x + width, yPos - 10, colors.line, 0.7);
  };
  const optionText = (label, options, selected) => `${label}: ${options.map(option => `${checked(selected, option)} ${option}`).join("   ")}`;

  drawPageBase(page1Pdf, "ADMISSION FORM", 1);
  draw(page1Pdf, "Member Admission Details", 42, 717, 16, boldFont, colors.ink);
  draw(page1Pdf, "Fill once. Download a clean printable copy for office records.", 42, 701, 9, regularFont, colors.muted);

  if (photo) {
    const box = { x: 434, y: 580, width: 108, height: 136 };
    const scale = Math.min(box.width / photo.width, box.height / photo.height);
    const width = photo.width * scale;
    const height = photo.height * scale;
    page1Pdf.drawRectangle({
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      color: colors.white,
      borderColor: colors.gold,
      borderWidth: 1
    });
    page1Pdf.drawRectangle({
      x: box.x - 5,
      y: box.y - 5,
      width: box.width + 10,
      height: box.height + 10,
      borderColor: colors.line,
      borderWidth: 1
    });
    page1Pdf.drawImage(photo.image, {
      x: box.x + (box.width - width) / 2,
      y: box.y + (box.height - height) / 2,
      width,
      height
    });
    draw(page1Pdf, "PASS PHOTO", 458, 562, 8, boldFont, colors.muted);
  } else {
    page1Pdf.drawRectangle({ x: 434, y: 580, width: 108, height: 136, color: colors.white, borderColor: colors.line, borderWidth: 1 });
    draw(page1Pdf, "PASS", 475, 650, 10, boldFont, colors.muted);
    draw(page1Pdf, "PHOTO", 471, 636, 10, boldFont, colors.muted);
  }

  let y = section(page1Pdf, "Member Details", 668, 360);
  field(page1Pdf, "Full Name", data.fullName, 56, y, 332);
  y -= 34;
  field(page1Pdf, "Father's / Guardian Name", data.guardianName, 56, y, 332);
  y -= 34;
  field(page1Pdf, "Date of Birth", formatDate(data.dob), 56, y, 145);
  field(page1Pdf, "Age", data.age, 226, y, 70);
  field(page1Pdf, "Gender", data.gender, 322, y, 66);
  y -= 34;
  field(page1Pdf, "Mobile Number", data.mobile, 56, y, 156);
  field(page1Pdf, "Alternate Number", data.alternate, 232, y, 156);
  y -= 34;
  field(page1Pdf, "Email ID", data.email, 56, y, 332);
  y -= 34;
  field(page1Pdf, "Address", data.address, 56, y, 486);

  y = section(page1Pdf, "Emergency Contact", 426);
  field(page1Pdf, "Emergency Contact Name", data.emergencyName, 56, y, 220);
  field(page1Pdf, "Relation", data.relation, 300, y, 110);
  y -= 34;
  field(page1Pdf, "Mobile Number", data.emergencyMobile, 56, y, 220);

  y = section(page1Pdf, "Membership Details", 334);
  draw(page1Pdf, optionText("Membership Plan", ["1 Month", "3 Months", "6 Months", "1 Year"], data.plan), 56, y, 9, regularFont, colors.ink);
  y -= 28;
  draw(page1Pdf, optionText("Personal Training Required", ["Yes", "No"], data.personalTraining), 56, y, 9, regularFont, colors.ink);
  y -= 31;
  field(page1Pdf, "Joining Date", formatDate(data.joiningDate), 56, y, 130);
  field(page1Pdf, "Expiry Date", formatDate(data.expiryDate), 214, y, 130);
  y -= 34;
  field(page1Pdf, "Admission Fees", money(data.admissionFees), 56, y, 130);
  field(page1Pdf, "Membership Fees", money(data.membershipFees), 214, y, 130);
  y -= 34;
  draw(page1Pdf, optionText("Payment Mode", ["Cash", "UPI", "Card", "Online"], data.paymentMode), 56, y, 9, regularFont, colors.ink);

  y = section(page1Pdf, "Health Declaration", 130);
  draw(page1Pdf, optionText("Medical Condition", ["Yes", "No"], data.medicalCondition), 56, y, 9, regularFont, colors.ink);
  y -= 27;
  field(page1Pdf, "If Yes, mention", data.medicalDetails, 56, y, 486);

  drawPageBase(page2Pdf, "HEALTH, RULES & OFFICE USE", 2);
  y = section(page2Pdf, "Health Declaration Continued", 718);
  draw(page2Pdf, optionText("Any previous injury/surgery?", ["Yes", "No"], data.injury), 56, y, 9, regularFont, colors.ink);
  y -= 28;
  field(page2Pdf, "Details", data.injuryDetails, 56, y, 486);
  y -= 38;
  draw(page2Pdf, optionText("Are you under any medication?", ["Yes", "No"], data.medication), 56, y, 9, regularFont, colors.ink);
  y -= 28;
  field(page2Pdf, "Details", data.medicationDetails, 56, y, 486);

  y = section(page2Pdf, "Gym Rules & Regulations", 548);
  rules.forEach((rule, index) => {
    page2Pdf.drawCircle({ x: 60, y: y + 3, size: 7, color: colors.red });
    draw(page2Pdf, String(index + 1), index + 1 > 9 ? 56 : 58, y, 7, boldFont, colors.white);
    draw(page2Pdf, rule, 76, y, 9, regularFont, colors.ink);
    y -= 24;
  });

  y = section(page2Pdf, "Declaration", 338);
  draw(page2Pdf, "I hereby declare that all the information provided by me is true. I agree to follow all gym rules and regulations of", 56, y, 9, regularFont, colors.ink);
  y -= 16;
  draw(page2Pdf, "IRON HEAVEN.", 56, y, 9, boldFont, colors.darkRed);
  y -= 48;
  field(page2Pdf, "Member Signature", "____________________________", 56, y, 220);
  field(page2Pdf, "Date", "____ / ____ / ______", 330, y, 150);

  y = section(page2Pdf, "For Office Use Only", 188);
  field(page2Pdf, "Member ID", data.memberId, 56, y, 145);
  field(page2Pdf, "Received By", data.receivedBy, 230, y, 145);
  y -= 34;
  draw(page2Pdf, optionText("Payment Status", ["Paid", "Pending"], data.paymentStatus), 56, y, 9, regularFont, colors.ink);
  y -= 30;
  field(page2Pdf, "Remarks", data.remarks, 56, y, 486);

  page2Pdf.drawRectangle({ x: 30, y: 28, width: 535, height: 48, color: colors.darkRed });
  draw(page2Pdf, "IRON HEAVEN", 252, 58, 11, boldFont, colors.white);
  draw(page2Pdf, "Infront Of Post Office, Pipili  |  9337574456 / 9938175159 / 8114674456  |  Instagram: @ironh.eaven", 71, 42, 7, regularFont, rgb(1, 0.9, 0.72));

  return pdfDoc.save();
}

async function downloadPdf() {
  renderPreview();
  const data = getData();
  const filenameName = clean(data.fullName).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "customer";
  const originalText = downloadBtn.textContent;
  downloadBtn.disabled = true;
  downloadBtn.textContent = "Preparing PDF...";

  try {
    const blob = new Blob([await makePdf()], { type: "application/pdf" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `iron-heaven-${filenameName}-admission.pdf`;
    link.click();
    URL.revokeObjectURL(link.href);
  } finally {
    downloadBtn.disabled = false;
    downloadBtn.textContent = originalText;
  }
}

photoInput.addEventListener("change", event => {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      photoUrl = reader.result;
      renderPreview();
    };
    reader.readAsDataURL(file);
  } else {
    photoUrl = "";
    renderPreview();
  }
});

form.addEventListener("input", renderPreview);
previewBtn.addEventListener("click", renderPreview);
clearBtn.addEventListener("click", () => {
  form.reset();
  photoUrl = "";
  renderPreview();
});
form.addEventListener("submit", event => {
  event.preventDefault();
  downloadPdf();
});

renderPreview();
