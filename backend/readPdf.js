const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
const fs = require('fs');

async function main() {
  const data = new Uint8Array(fs.readFileSync('c:/laragon/www/New folder/webbanhang-20260401T010407Z-1-001/evolife_explorer/frontend/public/ThamKhao/baocaothamkhao (1).pdf'));
  
  const doc = await pdfjsLib.getDocument({ data }).promise;
  console.log('Total Pages:', doc.numPages);
  
  // Read first 15 pages (structure/TOC)
  for (let i = 1; i <= Math.min(doc.numPages, 15); i++) {
    const page = await doc.getPage(i);
    const textContent = await page.getTextContent();
    const text = textContent.items.map(item => item.str).join(' ');
    if (text.trim().length > 5) {
      console.log(`\n=== PAGE ${i} ===`);
      console.log(text);
    }
  }
}
main().catch(e => console.error(e.message));
