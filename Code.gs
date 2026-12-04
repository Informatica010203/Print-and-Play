// 1. TOON DE WEBSHOP-PAGINA (index.html)
function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Print & Play Shop')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// 2. HAAL PRODUCTEN OP UIT TABBLAD 'Productgegevens'
function haalProductenOp() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Productgegevens");
  var data = sheet.getDataRange().getValues();
  
  var producten = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] !== "") {
      producten.push({
        id: data[i][0],
        naam: data[i][1],
        prijs: Number(data[i][2]),
        voorraad: Number(data[i][3])
      });
    }
  }
  return producten;
}

// 3. VERWERK BESTELLING IN ALLE TABBLADEN
function verwerkBestelling(klant, items) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var klantenSheet = ss.getSheetByName("Klantgegevens");
  var ordersSheet = ss.getSheetByName("Klantenorders");
  var productSheet = ss.getSheetByName("Productgegevens");
  var statusSheet = ss.getSheetByName("Status");
  
  // Zoek of maak klant in 'Klantgegevens'
  var klantenData = klantenSheet.getDataRange().getValues();
  var klantId = "";
  for (var i = 1; i < klantenData.length; i++) {
    if (klantenData[i][3].toString().toLowerCase() === klant.email.toLowerCase()) {
      klantId = klantenData[i][0];
      break;
    }
  }
  
  if (klantId === "") {
    var nieuwKlantNr = klantenData.length;
    klantId = "K" + ("0" + nieuwKlantNr).slice(-2);
    klantenSheet.appendRow([
      klantId,
      klant.voornaam,
      klant.achternaam,
      klant.email,
      klant.adres,
      klant.postcode,
      klant.plaats
    ]);
  }
  
  // Ordernummer en datum bepalen
  var vandaag = Utilities.formatDate(new Date(), "Europe/Amsterdam", "dd-MM-yyyy");
  var orderIds = ordersSheet.getRange("A:A").getValues();
  var laatsteOrderRij = 1;
  for (var r = 1; r < orderIds.length; r++) {
    if (orderIds[r][0] !== "") {
      laatsteOrderRij = r + 1;
    }
  }
  var volgendOrderNr = laatsteOrderRij;
  var productData = productSheet.getDataRange().getValues();
  
  // Elk product in de winkelmand opslaan in 'Klantenorders' & 'Status' en voorraad verlagen
  items.forEach(function(item) {
    var orderId = ("00" + volgendOrderNr).slice(-3);
    volgendOrderNr++;
    laatsteOrderRij++;
    
    ordersSheet.getRange(laatsteOrderRij, 1, 1, 5).setValues([[
      orderId,
      vandaag,
      klantId,
      item.id,
      item.aantal
    ]]);
    
    if (statusSheet) {
      statusSheet.appendRow([orderId, vandaag, "In behandeling", ""]);
    }
    
    for (var p = 1; p < productData.length; p++) {
      if (productData[p][0] === item.id) {
        var huidigeVoorraad = Number(productData[p][3]);
        var nieuweVoorraad = Math.max(0, huidigeVoorraad - item.aantal);
        productSheet.getRange(p + 1, 4).setValue(nieuweVoorraad);
        break;
      }
    }
  });
  
  return "succes";
}
