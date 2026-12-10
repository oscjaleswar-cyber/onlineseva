(() => {
"use strict";const $=id=>document.getElementById(id),download=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);};
let imageFile=null;
$("imageConvertFile").addEventListener("change",()=>{imageFile=null;$("imageConvertGo").disabled=true;const f=$("imageConvertFile").files[0];if(!f){$("imageConvertInfo").textContent="No image selected.";$("imageConvertStatus").textContent="Choose an image.";return}if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>25*1024*1024){$("imageConvertInfo").textContent="No valid image selected.";$("imageConvertStatus").textContent="Choose a JPG, PNG or WEBP image smaller than 25 MB.";return}imageFile=f;$("imageConvertInfo").textContent=f.name+" • "+(f.size/1024).toFixed(1)+" KB";$("imageConvertGo").disabled=false;$("imageConvertStatus").textContent="Ready to convert."});
$("imageConvertGo").addEventListener("click",()=>{
 if(!imageFile)return;
 const selected=imageFile,mime=$("imageConvertFormat").value,btn=$("imageConvertGo"),input=$("imageConvertFile"),url=URL.createObjectURL(selected);
 btn.disabled=true;input.disabled=true;$("imageConvertStatus").textContent="Converting locally…";
 const finish=()=>{URL.revokeObjectURL(url);input.disabled=false;btn.disabled=!imageFile};
 const img=new Image();
 img.onload=()=>{
  try{
   if(img.naturalWidth*img.naturalHeight>50000000)throw new Error("Image dimensions are too large (maximum 50 megapixels).");
   const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;
   const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas is unavailable in this browser.");
   if(mime==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height)}
   ctx.drawImage(img,0,0);
   c.toBlob(blob=>{
    if(!blob){$("imageConvertStatus").textContent="This output format is not supported by the browser.";finish();return}
    download(blob,"online-solution-converted."+({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[mime]));
    $("imageConvertStatus").textContent="Converted successfully • "+(blob.size/1024).toFixed(1)+" KB.";finish();
   },mime,+$("imageConvertQuality").value/100);
  }catch(e){$("imageConvertStatus").textContent=e.message||"Could not convert this image.";finish()}
 };
 img.onerror=()=>{$("imageConvertStatus").textContent="Could not read this image.";finish()};
 img.src=url;
});
$("wordsToPdfGo").addEventListener("click",()=>{
 const raw=$("wordsContent").value,title=$("wordsTitle").value.trim().slice(0,100)||"Document",size=+$("wordsFontSize").value,btn=$("wordsToPdfGo");
 if(!raw.trim()){$("wordsToPdfStatus").textContent="Enter some text first.";return}
 if(raw.length>100000){$("wordsToPdfStatus").textContent="Please keep the document under 100,000 characters.";return}
 if(!Number.isInteger(size)||size<8||size>24){$("wordsToPdfStatus").textContent="Choose a font size between 8 and 24.";return}
 if(!window.jspdf?.jsPDF){$("wordsToPdfStatus").textContent="PDF library is not available. Check your internet connection.";return}
 btn.disabled=true;
 try{
  const pdf=new jspdf.jsPDF({unit:"mm",format:"a4"}),lineHeight=size*.42,maxWidth=174,left=18,bottom=279;
  pdf.setFont("helvetica","normal");pdf.setFontSize(size+2);
  let y=22;const titleLines=pdf.splitTextToSize(title,maxWidth);
  for(const line of titleLines){if(y>bottom){pdf.addPage();y=20}pdf.text(line,left,y);y+=lineHeight+1}
  pdf.setFontSize(size);y+=3;
  for(const para of raw.replace(/\r/g,"").split("\n")){
   const lines=para.trim()?pdf.splitTextToSize(para,maxWidth):[""];
   for(const line of lines){if(y>bottom){pdf.addPage();y=20}if(line)pdf.text(line,left,y);y+=lineHeight;}
   y+=2;
   if(pdf.getNumberOfPages()>100)throw new Error("Maximum 100 pages supported. Shorten the document and try again.");
  }
  pdf.save("online-solution-document.pdf");
  $("wordsToPdfStatus").textContent="PDF created and downloaded • "+pdf.getNumberOfPages()+" page(s).";
 }catch(e){$("wordsToPdfStatus").textContent="Could not create PDF: "+(e.message||"please check the document.");}
 finally{btn.disabled=false}
});
let pdfTextFile=null;$("pdfTextFile").addEventListener("change",()=>{pdfTextFile=$("pdfTextFile").files[0]||null;if(pdfTextFile&&pdfTextFile.size>50*1024*1024){pdfTextFile=null;$("pdfTextStatus").textContent="Choose a PDF smaller than 50 MB.";}else if(pdfTextFile&&!(pdfTextFile.type==="application/pdf"||pdfTextFile.name.toLowerCase().endsWith(".pdf"))){pdfTextFile=null;$("pdfTextStatus").textContent="Choose a valid PDF file.";}else $("pdfTextStatus").textContent=pdfTextFile?"Ready to extract selectable text.":"Choose a PDF."; $("pdfTextInfo").textContent=pdfTextFile?pdfTextFile.name+" • "+(pdfTextFile.size/1048576).toFixed(2)+" MB":"No PDF selected."; $("pdfTextGo").disabled=!pdfTextFile;});
$("pdfTextGo").addEventListener("click",async()=>{if(!pdfTextFile)return;const selectedPdf=pdfTextFile;$("pdfTextFile").disabled=true;if(!window.pdfjsLib){$("pdfTextFile").disabled=false;$("pdfTextStatus").textContent="PDF reader library did not load. Refresh with an internet connection and try again.";return;}const btn=$("pdfTextGo");btn.disabled=true;try{pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";const pdf=await pdfjsLib.getDocument({data:await selectedPdf.arrayBuffer()}).promise;if(pdf.numPages>200)throw Error("Maximum 200 pages supported.");let out="";for(let n=1;n<=pdf.numPages;n++){$("pdfTextStatus").textContent="Extracting page "+n+" of "+pdf.numPages+"…";const page=await pdf.getPage(n),content=await page.getTextContent();out+="\n\n--- Page "+n+" ---\n"+content.items.map(x=>x.str).join(" ");}if(!out.replace(/--- Page \d+ ---/g,"").trim())throw Error("No selectable text found. This may be a scanned PDF; OCR is not included.");download(new Blob([out],{type:"text/plain;charset=utf-8"}),"online-solution-extracted.txt");$("pdfTextStatus").textContent="Text extracted from "+pdf.numPages+" page(s).";}catch(e){$("pdfTextStatus").textContent=e.message||"Could not extract text.";}finally{$("pdfTextFile").disabled=false;btn.disabled=!pdfTextFile;}});
$("qrGenerate").addEventListener("click",()=>{const type=$("qrType").value,value=$("qrValue").value.trim(),box=$("qrPreview");box.replaceChildren();$("qrDownload").disabled=true;if(!value){$("qrStatus").textContent="Enter a value first.";return;}let data=value;if(type==="url"){try{const u=new URL(value);if(!["http:","https:"].includes(u.protocol))throw 0;data=u.href;}catch{$("qrStatus").textContent="Enter a valid http:// or https:// URL.";return;}}if(type==="phone"){const digits=value.replace(/[\s()+-]/g,"");if(!/^\d{7,15}$/.test(digits)){$("qrStatus").textContent="Enter a valid phone number with country code if needed.";return;}data="tel:"+digits;}if(type==="upi"){if(!/^[\w.-]{2,256}@[\w.-]{2,64}$/.test(value)){$("qrStatus").textContent="Enter a valid UPI ID, e.g. name@bank.";return;}data="upi://pay?pa="+encodeURIComponent(value);}if(!window.QRCode){$("qrStatus").textContent="QR library is not available.";return;}try{new QRCode(box,{text:data,width:256,height:256,correctLevel:QRCode.CorrectLevel.M});$("qrStatus").textContent="QR code generated."; $("qrDownload").disabled=false;}catch(e){$("qrStatus").textContent="Could not generate QR code."; $("qrDownload").disabled=true;}});
$("qrDownload").addEventListener("click",()=>{const box=$("qrPreview"),canvas=box.querySelector("canvas"),img=box.querySelector("img");let url;if(canvas)url=canvas.toDataURL("image/png");else if(img)url=img.src;if(!url)return;const a=document.createElement("a");a.href=url;a.download="online-solution-qr.png";a.click();});
$("textCase").addEventListener("click",e=>{const b=e.target.closest("button[data-case]");if(!b)return;const raw=$("caseInput").value;let result=raw;if(b.dataset.case==="upper")result=raw.toUpperCase();if(b.dataset.case==="lower")result=raw.toLowerCase();if(b.dataset.case==="title")result=raw.toLowerCase().replace(/\b[\p{L}][\p{L}\p{M}'’-]*/gu,w=>w.charAt(0).toUpperCase()+w.slice(1));if(b.dataset.case==="sentence")result=raw.toLowerCase().replace(/(^\s*[\p{L}]|[.!?]\s+[\p{L}])/gu,s=>s.toUpperCase());if(b.dataset.case==="copy"){if(!navigator.clipboard?.writeText){$("caseStatus").textContent="Clipboard access is unavailable. Select and copy the output manually.";return;}navigator.clipboard.writeText($("caseOutput").value).then(()=>$("caseStatus").textContent="Copied.").catch(()=>$("caseStatus").textContent="Clipboard permission unavailable. Select and copy the output manually.");return;}$("caseOutput").value=result;$("caseStatus").textContent="Converted."});
})();