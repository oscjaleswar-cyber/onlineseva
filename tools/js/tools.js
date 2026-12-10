(() => {
const tools=[
["easy-card","Easy Card By EzySeva","cards","bi-person-vcard","Arrange a vertical 54 × 86 mm card on an A4 print sheet."],
["agristack-card","AgriStack Farmer ID Card","cards","bi-flower1","Prepare a Farmer ID card layout from a supplied PDF."],
["corp-tools","Corp Tools Pro","cards","bi-grid-3x3","Multi-crop layouts for common identity cards and certificates."],
["aadhaar-smart","Aadhaar Tricolour Smart Card","cards","bi-credit-card-2-front","Prepare a print layout from a user-provided e-Aadhaar PDF."],
["signature-check","Digital Signature & Green Tick","pdf","bi-patch-check","Inspect PDF signature information where supported; never add a fake verification mark."],
["pdf-text-editor-pro","PDF Text Editor Pro","pdf","bi-pencil-square","Add formatted text overlays to PDF pages and export a new document."],
["passport-photo","Pro Passport Photo Maker","photo","bi-person-square","Prepare passport photos and print sheets."],
["photo-resizer","Photo Resizer","photo","bi-arrows-angle-expand","Resize photos in pixels, millimetres, centimetres, inches or percentage."],
["photo-compressor","Photo Compressor","photo","bi-file-zip","Compress images to a target file size."],
["signature-resizer","Signature Resizer","photo","bi-pen","Fit a signature image to custom dimensions on white background."],
["job-photo-sign","Job Application Photo & Sign","photo","bi-person-vcard","Prepare photo and signature files for application forms."],
["pdf-compressor","PDF Compressor","pdf","bi-file-earmark-zip","Re-save PDF structure; actual size reduction depends on the source file."],
["pdf-editor","PDF Editor","pdf","bi-file-earmark-pdf","Add text, lines and highlight boxes to PDF pages."],
["merge-pdf","Merge PDF","pdf","bi-files","Combine multiple PDF files into one document."],
["split-pdf","Split PDF","pdf","bi-scissors","Extract selected pages into separate PDF files."],
["delete-pdf-pages","Delete PDF Pages","pdf","bi-file-earmark-minus","Remove selected pages from a PDF."],
["rotate-pdf","Rotate PDF","pdf","bi-arrow-clockwise","Rotate pages and save a corrected PDF."],
["pic-to-pdf","Pic to PDF Converter","pdf","bi-filetype-pdf","Convert one or more images into a PDF."],
["pdf-to-pic","PDF to Pic Converter","pdf","bi-file-image","Export PDF pages as high-quality JPG or PNG."],
["image-converter","Image Format Converter","photo","bi-arrow-left-right","Convert between PNG, JPG and WEBP formats."],
["words-to-pdf","Words to PDF","pdf","bi-file-earmark-word","Create a PDF from text entered in the editor."],
["pdf-to-words","PDF to Words / Text Extractor","pdf","bi-file-text","Extract selectable text from a PDF."],
["qr-generator","QR Code Generator","utility","bi-qr-code","Create QR codes for text, links, phone numbers and UPI links."],
["text-case","Text Case Converter","utility","bi-type","Convert text between uppercase, lowercase and title case."]
];
const targetMap={"easy-card":"easyCard","agristack-card":"agriCard","corp-tools":"corpTools","aadhaar-smart":"aadhaarSmart","signature-check":"signatureCheck","pdf-text-editor-pro":"pdfTextEditorPro","passport-photo":"passport","photo-resizer":"resizer","photo-compressor":"compressor","signature-resizer":"signature","job-photo-sign":"jobPhotoSign","pdf-compressor":"pdfCompressor","pdf-editor":"pdfEditor","merge-pdf":"mergePdf","split-pdf":"splitPdf","delete-pdf-pages":"deletePdf","rotate-pdf":"rotatePdf","pic-to-pdf":"picToPdf","pdf-to-pic":"pdfToPic","image-converter":"imageConverter","words-to-pdf":"wordsToPdf","pdf-to-words":"pdfToWords","qr-generator":"qrGenerator","text-case":"textCase"};
const grid=document.getElementById("toolGrid"),search=document.getElementById("toolSearch"),count=document.getElementById("resultCount");let category="all";
function draw(){const q=search.value.trim().toLowerCase(),items=tools.filter(t=>(category==="all"||t[2]===category)&&(t[1]+" "+t[4]).toLowerCase().includes(q));grid.replaceChildren();items.forEach(t=>{const target=targetMap[t[0]],panel=target&&document.getElementById(target),active=!!panel,card=document.createElement("article");card.className="tool-card"+(active?"":" soon");const ico=document.createElement("span");ico.className="tool-icon";ico.setAttribute("aria-hidden","true");ico.innerHTML='<i class="bi '+t[3]+'"></i>';const h=document.createElement("h3");h.textContent=t[1];const p=document.createElement("p");p.textContent=t[4];const b=document.createElement("button");b.type="button";b.textContent=active?"Open tool":"Coming soon";b.setAttribute("aria-label",(active?"Open ":"Coming soon: ")+t[1]);if(active){b.setAttribute("aria-controls",target);b.setAttribute("aria-expanded","false");b.addEventListener("click",()=>{document.querySelectorAll(".workspace").forEach(section=>section.hidden=section!==panel);document.querySelectorAll(".tool-card button[aria-expanded]").forEach(openButton=>openButton.setAttribute("aria-expanded","false"));panel.hidden=false;b.setAttribute("aria-expanded","true");panel.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});});}card.append(ico,h,p,b);grid.append(card)});count.textContent=items.length+" of 24 tools";if(!items.length){const p=document.createElement("p");p.className="hint";p.textContent="No matching tools found.";grid.append(p)}}
let sourceImage=null,sourceURL=null,ratio=1,lastChanged="width";const el=id=>document.getElementById(id),file=el("photoFile"),w=el("width"),h=el("height"),unit=el("unit"),lock=el("lockRatio"),status=el("status");
function toPx(v,u,dpi,dimension){if(u==="px")return v;if(u==="mm")return v*dpi/25.4;if(u==="cm")return v*dpi/2.54;if(u==="in")return v*dpi;if(u==="percent")return v/100*(dimension==="height"?sourceImage.naturalHeight:sourceImage.naturalWidth);return v}
function fromPx(v,u,dpi,dimension){if(u==="px")return v;if(u==="mm")return v*25.4/dpi;if(u==="cm")return v*2.54/dpi;if(u==="in")return v/dpi;if(u==="percent")return v/(dimension==="height"?sourceImage.naturalHeight:sourceImage.naturalWidth)*100;return v}
let shownUnit=unit.value,shownDpi=+el("dpi").value;
function showSize(){if(!sourceImage)return;const u=unit.value,d=+el("dpi").value;w.value=Math.max(1,Math.round(fromPx(sourceImage.naturalWidth,u,d,"width")*100)/100);h.value=Math.max(1,Math.round(fromPx(sourceImage.naturalHeight,u,d,"height")*100)/100);shownUnit=u;shownDpi=d}
function preserveDimensionsOnSettingChange(){if(!sourceImage){shownUnit=unit.value;shownDpi=+el("dpi").value;return}const pxW=toPx(+w.value,shownUnit,shownDpi,"width"),pxH=toPx(+h.value,shownUnit,shownDpi,"height"),nextUnit=unit.value,nextDpi=+el("dpi").value;w.value=Math.max(1,Math.round(fromPx(pxW,nextUnit,nextDpi,"width")*100)/100);h.value=Math.max(1,Math.round(fromPx(pxH,nextUnit,nextDpi,"height")*100)/100);shownUnit=nextUnit;shownDpi=nextDpi}
let photoLoadId=0;
file.addEventListener("change",()=>{
 const request=++photoLoadId,f=file.files&&file.files[0];
 if(sourceURL)URL.revokeObjectURL(sourceURL);
 sourceURL=null;sourceImage=null;el("downloadPhoto").disabled=true;
 el("preview").hidden=true;el("preview").removeAttribute("src");el("emptyPreview").hidden=false;
 if(!f){el("photoInfo").textContent="No photo selected";status.textContent="Choose a photo to begin.";return}
 if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>25*1024*1024){el("photoInfo").textContent="No valid photo selected";status.textContent="Choose a JPG, PNG or WEBP image smaller than 25 MB.";return}
 const url=URL.createObjectURL(f);sourceURL=url;const img=new Image();
 img.onload=()=>{
  if(request!==photoLoadId){URL.revokeObjectURL(url);return}
  if(img.naturalWidth*img.naturalHeight>50000000){URL.revokeObjectURL(url);sourceURL=null;el("photoInfo").textContent="Image dimensions are too large (maximum 50 megapixels).";status.textContent="Choose a smaller image.";return}
  sourceImage=img;ratio=img.naturalWidth/img.naturalHeight;el("preview").src=url;el("preview").hidden=false;el("emptyPreview").hidden=true;
  el("photoInfo").textContent=img.naturalWidth+" × "+img.naturalHeight+" px • "+(f.size/1024).toFixed(1)+" KB";showSize();el("downloadPhoto").disabled=false;status.textContent="Photo ready. Set your required dimensions."
 };
 img.onerror=()=>{
  URL.revokeObjectURL(url);if(request!==photoLoadId)return;
  sourceImage=null;sourceURL=null;el("downloadPhoto").disabled=true;el("photoInfo").textContent="Could not read this image.";status.textContent="Could not read this image."
 };
 img.src=url;
});
window.addEventListener("pagehide",()=>{if(sourceURL)URL.revokeObjectURL(sourceURL)});
w.addEventListener("input",()=>{lastChanged="width";if(sourceImage&&lock.checked)h.value=Math.max(1,Math.round(+w.value/ratio*100)/100)});
h.addEventListener("input",()=>{lastChanged="height";if(sourceImage&&lock.checked)w.value=Math.max(1,Math.round(+h.value*ratio*100)/100)});
unit.addEventListener("change",preserveDimensionsOnSettingChange);el("dpi").addEventListener("change",preserveDimensionsOnSettingChange);el("quality").addEventListener("input",()=>el("qualityValue").textContent=el("quality").value+"%");el("format").addEventListener("change",()=>el("qualityRow").hidden=el("format").value==="image/png");el("closeResizer").addEventListener("click",()=>el("resizer").hidden=true);
el("downloadPhoto").addEventListener("click",()=>{if(!sourceImage)return;const dpi=+el("dpi").value,u=unit.value;let width=Math.round(toPx(+w.value,u,dpi,"width")),height=Math.round(toPx(+h.value,u,dpi,"height"));if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||width>12000||height>12000){status.textContent="Dimensions must be between 1 and 12,000 pixels.";return}if(lock.checked){if(lastChanged==="height")width=Math.round(height*ratio);else height=Math.round(width/ratio)}if(!Number.isFinite(width*height)||width*height>50000000){status.textContent="Output is too large. Keep the resized image under 50 megapixels.";return}const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;const ctx=canvas.getContext("2d");if(!ctx){status.textContent="Canvas is not available in this browser.";return}const mime=el("format").value;if(mime==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height)}ctx.drawImage(sourceImage,0,0,width,height);canvas.toBlob(blob=>{if(!blob){status.textContent="Could not export this image.";return}const url=URL.createObjectURL(blob),a=document.createElement("a"),ext=mime==="image/png"?"png":mime==="image/webp"?"webp":"jpg";a.href=url;a.download="online-solution-resized."+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);status.textContent="Ready: "+width+" × "+height+" px • "+(blob.size/1024).toFixed(1)+" KB"},mime,mime==="image/png"?undefined:+el("quality").value/100)});
document.addEventListener("click",event=>{const close=event.target.closest("[data-close],#closeResizer");if(!close)return;const id=close.id==="closeResizer"?"resizer":close.getAttribute("data-close"),panel=id&&document.getElementById(id);if(!panel)return;panel.hidden=true;document.querySelectorAll(".tool-card button[aria-controls]").forEach(button=>{if(button.getAttribute("aria-controls")===id)button.setAttribute("aria-expanded","false")});});
el("year").textContent=new Date().getFullYear();draw();
})();