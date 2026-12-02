/**
 * ROVO — Google Apps Script Web App
 * Receives form submissions from the site and appends them to tabs in
 * this spreadsheet, creating the tabs (with headers) on first use.
 *
 * SETUP:
 * 1. Create a new Google Sheet.
 * 2. Extensions -> Apps Script.
 * 3. Delete the placeholder code and paste this whole file in.
 * 4. Click Deploy -> New deployment.
 *    - Type: "Web app"
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 5. Click Deploy, authorize the script (it's your own script acting on
 *    your own sheet — the "unverified app" warning is expected, click
 *    Advanced -> Go to project (unsafe) -> Allow).
 * 6. Copy the URL ending in /exec and paste it into config.js as
 *    sheetEndpoint.
 */

function doPost(e) {
  var params = e.parameter;
  var type = params.formType === "product_request" ? "product_request" : "newsletter";
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var tabName = type === "product_request" ? "Product Requests" : "Newsletter Signups";
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    if (type === "product_request") {
      sheet.appendRow(["Timestamp", "Name", "Email", "Product Request"]);
    } else {
      sheet.appendRow(["Timestamp", "Name", "Email", "Phone", "Heard From"]);
    }
    sheet.setFrozenRows(1);
  }

  if (type === "product_request") {
    sheet.appendRow([new Date(), params.name || "", params.email || "", params.message || ""]);
  } else {
    // Optional "How did you hear about us?" answer. Only known choices are saved.
    var HEARD_FROM = ["Instagram", "Google search", "AI assistant (ChatGPT, etc.)", "Friend or teammate", "Coach", "Other"];
    var heard = HEARD_FROM.indexOf(params.heardFrom) !== -1 ? params.heardFrom : "";
    var col = ensureColumn(sheet, "Heard From"); // adds the column to an existing sheet if it is missing
    var row = [];
    for (var i = 0; i < sheet.getLastColumn(); i++) row.push("");
    row[0] = new Date();
    row[1] = params.name || "";
    row[2] = params.email || "";
    row[3] = params.phone || "";
    row[col] = heard;
    sheet.appendRow(row);
  }

  return ContentService
    .createTextOutput(JSON.stringify({ result: "success" }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Returns the zero-based column index of `header` in row 1, adding the header
 * at the end if it is not there yet.
 */
function ensureColumn(sheet, header) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var idx = headers.indexOf(header);
  if (idx === -1) {
    idx = headers[lastCol - 1] === "" ? lastCol - 1 : lastCol;
    sheet.getRange(1, idx + 1).setValue(header);
  }
  return idx;
}
