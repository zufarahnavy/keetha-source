/**
 * KEETHA CHOCOLATE — Penerima form landing page
 * ------------------------------------------------------------
 * Pasang di: Google Sheets  →  Extensions  →  Apps Script
 * Lalu: Deploy → New deployment → Web app
 *       Execute as      : Me
 *       Who has access  : Anyone
 * Salin URL /exec yang muncul, tempel ke GAS_URL di index.html.
 */

const SHEET_NAME = "Leads";

/** Email notifikasi setiap ada lead baru. Kosongkan ("") untuk mematikan. */
const NOTIFY_EMAIL = "";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const doc = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = doc.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = doc.insertSheet(SHEET_NAME);
      sheet.appendRow(["Timestamp", "Nama", "Kontak / WA", "Paket / Minat", "Pesan"]);
      sheet.setFrozenRows(1);
      sheet.getRange("A1:E1")
           .setFontWeight("bold")
           .setBackground("#4E0A14")
           .setFontColor("#F0DBA4");
      sheet.setColumnWidth(1, 160);
      sheet.setColumnWidth(2, 170);
      sheet.setColumnWidth(3, 150);
      sheet.setColumnWidth(4, 220);
      sheet.setColumnWidth(5, 380);
    }

    const data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      new Date(),
      data.nama   || "",
      data.kontak || "",
      data.paket  || "",
      data.pesan  || ""
    ]);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: "Lead baru — Keetha Chocolate: " + (data.nama || "tanpa nama"),
        htmlBody:
          "<b>Nama:</b> "   + (data.nama   || "-") + "<br>" +
          "<b>WhatsApp:</b> " + (data.kontak || "-") + "<br>" +
          "<b>Paket:</b> "  + (data.paket  || "-") + "<br>" +
          "<b>Pesan:</b> "  + (data.pesan  || "-")
      });
    }

    return json({ status: "success", message: "Data berhasil disimpan!" });

  } catch (err) {
    return json({ status: "error", message: err.toString() });
  } finally {
    lock.releaseLock();
  }
}

/** Dipanggil saat URL dibuka di browser — berguna untuk mengecek deployment. */
function doGet() {
  return json({ status: "ok", message: "Keetha Chocolate endpoint aktif." });
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
