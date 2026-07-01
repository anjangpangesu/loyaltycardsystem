/**
 * Google Apps Script Backend for Royal Loyalty App
 * 
 * Setup Instructions:
 * 1. Create a new Google Sheet.
 * 2. Rename Sheet1 to "Customers" (Headers: ID, Name, Category, Desc, Stamps, LastStampDate, CreatedAt).
 * 3. Add a new sheet named "WheelItems" (Headers: ID, Text, Color).
 * 4. Go to Extensions > Apps Script.
 * 5. Paste this code.
 * 6. Deploy > New Deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 7. Copy the Web App URL and paste it into the Pengaturan page in your app.
 */

const SHEET_CUSTOMERS = "Customers";
const SHEET_WHEEL = "WheelItems";
const SHEET_USERS = "Users";

function doGet(e) {
  const action = e.parameter.action;
  
  if (action === "getCustomers") {
    return createJsonResponse({ status: "success", data: getCustomers() });
  } 
  else if (action === "getWheelItems") {
    return createJsonResponse({ status: "success", data: getWheelItems() });
  }
  
  return createJsonResponse({ status: "error", message: "Invalid action" });
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    const data = payload.data;
    
    if (action === "addCustomer") {
      addCustomer(data);
      return createJsonResponse({ status: "success" });
    }
    else if (action === "updateCustomer") {
      updateCustomer(data);
      return createJsonResponse({ status: "success" });
    }
    else if (action === "deleteCustomer") {
      deleteCustomer(payload.id);
      return createJsonResponse({ status: "success" });
    }
    else if (action === "saveWheelItems") {
      saveWheelItems(data);
      return createJsonResponse({ status: "success" });
    }
    else if (action === "login") {
      const result = verifyLogin(data.email, data.password);
      return createJsonResponse(result);
    }
    
    return createJsonResponse({ status: "error", message: "Invalid action" });
  } catch (err) {
    return createJsonResponse({ status: "error", message: err.toString() });
  }
}

// --- Helpers ---
function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (name === SHEET_CUSTOMERS) {
      sheet.appendRow(["ID", "Name", "Category", "Desc", "Stamps", "LastStampDate", "CreatedAt"]);
    } else if (name === SHEET_WHEEL) {
      sheet.appendRow(["ID", "Text", "Color"]);
    } else if (name === SHEET_USERS) {
      sheet.appendRow(["Email", "Password"]);
      // Add default user
      sheet.appendRow(["admin@snaz.com", "admin123"]);
    }
  }
  return sheet;
}

// --- Auth ---
function verifyLogin(email, password) {
  const sheet = getSheet(SHEET_USERS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === email && data[i][1] === password) {
      return { status: "success", message: "Login successful" };
    }
  }
  
  return { status: "error", message: "Email atau password salah" };
}

// --- Customers ---
function getCustomers() {
  const sheet = getSheet(SHEET_CUSTOMERS);
  const data = sheet.getDataRange().getValues();
  const customers = [];
  
  for (let i = 1; i < data.length; i++) {
    customers.push({
      id: data[i][0],
      name: data[i][1],
      category: data[i][2],
      desc: data[i][3],
      stamps: Number(data[i][4]) || 0,
      lastStampDate: data[i][5],
      createdAt: data[i][6]
    });
  }
  return customers;
}

function addCustomer(c) {
  const sheet = getSheet(SHEET_CUSTOMERS);
  sheet.appendRow([c.id, c.name, c.category, c.desc, c.stamps, c.lastStampDate || "", c.createdAt]);
}

function updateCustomer(c) {
  const sheet = getSheet(SHEET_CUSTOMERS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === c.id) {
      // Row is i + 1 (1-indexed)
      sheet.getRange(i + 1, 2, 1, 5).setValues([[c.name, c.category, c.desc, c.stamps, c.lastStampDate || ""]]);
      break;
    }
  }
}

function deleteCustomer(id) {
  const sheet = getSheet(SHEET_CUSTOMERS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      sheet.deleteRow(i + 1);
      break;
    }
  }
}

// --- Wheel Items ---
function getWheelItems() {
  const sheet = getSheet(SHEET_WHEEL);
  const data = sheet.getDataRange().getValues();
  const items = [];
  
  for (let i = 1; i < data.length; i++) {
    items.push({
      id: data[i][0].toString(),
      text: data[i][1],
      color: data[i][2]
    });
  }
  return items;
}

function saveWheelItems(items) {
  const sheet = getSheet(SHEET_WHEEL);
  // Clear existing (except header)
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 3).clearContent();
  }
  
  if (items && items.length > 0) {
    const rows = items.map(item => [item.id, item.text, item.color]);
    sheet.getRange(2, 1, rows.length, 3).setValues(rows);
  }
}
