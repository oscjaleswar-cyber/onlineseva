(() => {
"use strict";
const $=id=>document.getElementById(id);
let pdfFile=null;
const input=$("splitFile"),button=$("splitGo"),status=$("splitStatus");
const show=s=>status.textContent=s;
input.addEventListener("change",()=>{
 pdfFile=input.files&&input.files[0]||null;
 if(pdfFile&&(pdfFile.size>100*1024*1024||!(pdfFile.type==="application/pdf"||pdfFile.name.toLowerCase().endsWith(".pdf")))){show("Choose a PDF smaller than 100 MB.");pdfFile=null;button.disabled=true;return}
 $("splitInfo").textContent=pdfFile?pdfFile.name+" • "+(pdfFile.size/1024/1024).toFixed(2)+" MB":"No PDF selected.";
 button.disabled=!pdfFile;show(pdfFile?"Enter page numbers or ranges.":"Choose a PDF to begin.");
});
button.addEventListener("click",async()=>{
 if(!pdfFile)return;if(!window.PDFLib){show("PDF processing library did not load. Refresh with an internet connection and try again.");return;}
 const raw=$("splitRanges").value.trim();
 if(!raw){show("Enter pages to extract, such as 1-3, 5.");return}
 button.disabled=true;input.disabled=true;show("Reading PDF…");
 try{
  const source=await PDFLib.PDFDocument.load(await pdfFile.arrayBuffer());
  const total=source.getPageCount();if(total>500)throw Error("This tool supports PDFs up to 500 pages.");const pages=new Set();
  for(const part of raw.split(",")){
   const p=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
   if(!p)throw new Error("Invalid page range: "+part);
   const start=Number(p[1]),end=Number(p[2]||p[1]);
   if(start<1||end<start||end>total)throw new Error("Page range "+part+" is outside 1–"+total+".");
   for(let n=start;n<=end;n++)pages.add(n-1);
  }
  const indices=[...pages].sort((a,b)=>a-b),out=await PDFLib.PDFDocument.create();
  const copied=await out.copyPages(source,indices);copied.forEach(p=>out.addPage(p));
  const bytes=await out.save(),blob=new Blob([bytes],{type:"application/pdf"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="online-solution-extracted-pages.pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  show("Extracted "+indices.length+" page(s) from "+total+" pages successfully.");
 }catch(e){show(e.message||"Could not split this PDF.");}
 finally{input.disabled=false;button.disabled=!pdfFile}
});
})();
