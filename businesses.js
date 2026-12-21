"use strict";
// Add one block per business, ONLY with the owner's permission.
// Copy the example, remove the // at the start of each line, and fill it in.
// Keep a comma after each closing brace.
var BUSINESSES = [
 {
  id: "Akorix-fresh-bakery",        // lowercase letters, numbers, dashes. Must be unique.
 name: "Akorix Fresh Bakery",
   type: "Bakery",
   about: "Bread, cakes and snacks every morning.",
   country: "Uganda",
   city: "Kampala",
   area: "Ntinda",
    address: "Plot ###, Ntinda Road",
     map: "",                           // optional Google Maps link starting with https://
     phone: "+256761306333",            // with country code
   whatsapp: "+256761306333",         // optional, or ""
    hours: "Mon to Sat, 7am to 7pm",   // optional
  products: [["Sourdough loaf", 8000], ["Butter croissant", 3500]],
   offer: { text: "Buy 2 loaves, get a free bun", areas: ["Ntinda", "Bukoto"], until: "2026-12-31" }, // optional
     listed: "2026-12-11"               // the date the owner gave permission
   },
];
