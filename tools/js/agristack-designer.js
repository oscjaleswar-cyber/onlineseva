(() => {
"use strict";
const $=id=>document.getElementById(id),mm=v=>v*72/25.4;
let sourceFile=null,photoFile=null,pdfText="";
const input=$("agriCardFile"),go=$("agriCardGo");
const setStatus=s=>{$("agriCardStatus").textContent=s;$("agriCardStatus2").textContent=s;};
const clean=s=>(s||"").replace(/\s+/g," ").trim();
function fill(id,value){if(value&&!$(id).value)$(id).value=value;}
function findValue(text,patterns){for(const re of patterns){const m=text.match(re);if(m){const v=m.slice(1).reverse().find(x=>x);if(v)return clean(v);}}return "";}
function autoFill(text){
 const mobile=findValue(text,[/(?:mobile| मोबाईल|phone|contact)\D{0,24}(\+?91[ -]?)?([6-9]\d{9})/i,/(?:^|\D)([6-9]\d{9})(?:\D|$)/]);
 const aadhaar=findValue(text,[/(?:aadhaar|आधार)\D{0,20}(\d{4}[ -]?\d{4}[ -]?\d{4})/i,/(?:^|\D)(\d{4}[ -]?\d{4}[ -]?\d{4})(?:\D|$)/]);
 const farmer=findValue(text,[/(?:farmer\s*id|farmer\s*registration\s*(?:no|number)?|कृषक\s*आईडी)\s*[:#-]?\s*([A-Z0-9/-]{5,40})/i]);
 const name=findValue(text,[/(?:farmer\s*name|name of farmer|कृषक का नाम|नाम)\s*[:：-]\s*([A-Z][A-Z .'-]{2,60})/i]);
 const address=findValue(text,[/(?:address|पता)\s*[:：-]\s*([\s\S]{5,220}?)(?=\b(?:mobile|phone|aadhaar|farmer\s*id|district|block|village|land)\b|$)/i]);
 const land=findValue(text,[/(?:land\s*(?:area|holding|measurement)|total\s*land|ଜମି\s*ପରିମାଣ)\s*[:：-]?\s*([\d.]+\s*(?:acre|hectare|ha|decimals?|ଗୁଣ୍ଠା|ଏକର)?)/i]);
 const district=findValue(text,[/(?:district|ଜିଲ୍ଲା)\s*[:：-]\s*([A-Z][A-Z .'-]{1,50})/i]);
 const block=findValue(text,[/(?:block|ବ୍ଲକ)\s*[:：-]\s*([A-Z][A-Z .'-]{1,50})/i]);
 const village=findValue(text,[/(?:village|ଗ୍ରାମ)\s*[:：-]\s*([A-Z][A-Z .'-]{1,50})/i]);
 fill("agriMobile",mobile.replace(/^(?:\+?91[ -]?)/,""));fill("agriAadhaar",aadhaar.replace(/\D/g,""));
 fill("agriFarmerId",farmer);fill("agriName",name);fill("agriAddress",address);
 fill("agriLand",land);fill("agriDistrict",district);fill("agriBlock",block);fill("agriVillage",village);
}
input.addEventListener("change",async()=>{
 sourceFile=input.files&&input.files[0]||null;go.disabled=true;pdfText="";
 $("agriCardInfo").textContent=sourceFile?sourceFile.name+" • "+(sourceFile.size/1048576).toFixed(2)+" MB":"No PDF selected.";
 if(!sourceFile){setStatus("Upload a Farmer PDF to begin.");return;}
 if(sourceFile.size>50*1024*1024){sourceFile=null;input.value="";$("agriCardInfo").textContent="No PDF selected.";setStatus("Choose a PDF smaller than 50 MB.");return;}if(sourceFile.type!=="application/pdf"&&!/\.pdf$/i.test(sourceFile.name)){sourceFile=null;input.value="";setStatus("Please choose a valid PDF file.");return;}
 if(!window.pdfjsLib){setStatus("PDF reader did not load. Check your internet connection and refresh.");return;}
 input.disabled=true;
 try{
  pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const selectedPdf=sourceFile,pdf=await pdfjsLib.getDocument({data:await selectedPdf.arrayBuffer()}).promise,parts=[];
  if(pdf.numPages>200)throw new Error("Maximum 200 pages supported.");
  for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),content=await page.getTextContent();parts.push(content.items.map(x=>x.str||"").join(" "));}
  pdfText=parts.join("\n");autoFill(pdfText);
  $("agriCardInfo").textContent=sourceFile.name+" • "+pdf.numPages+" page(s) • text read locally";
  setStatus(pdfText.trim()?"Available text was scanned. Please verify and complete every field. Photo extraction varies by PDF; upload the photo separately if needed.":"No selectable text found. This may be a scanned PDF; fill the fields manually and add the photo separately.");
  go.disabled=false;
 }catch(e){sourceFile=null;go.disabled=true;setStatus(e&&e.name==="PasswordException"?"This PDF is password-protected. Unlock it locally, then select it again.":"Could not read this PDF. Please try another valid PDF.");}
 finally{input.disabled=false;}
});
$("agriPhoto").addEventListener("change",()=>{photoFile=$("agriPhoto").files&&$("agriPhoto").files[0]||null;if(photoFile&&(!/^image\/(jpeg|png|webp)$/.test(photoFile.type)||photoFile.size>20*1024*1024)){photoFile=null;$("agriPhoto").value="";$("agriPhotoInfo").textContent="No valid photo selected. Use JPG, PNG or WEBP under 20 MB.";return}$("agriPhotoInfo").textContent=photoFile?photoFile.name+" • "+(photoFile.size/1048576).toFixed(2)+" MB":"No photo selected.";});
function safeText(v,max=70){return clean(v).slice(0,max);}
function drawFit(page,text,x,y,maxW,size,font,color,limit=70){let s=safeText(text,limit);while(s.length>3&&font.widthOfTextAtSize(s,size)>maxW)s=s.slice(0,-2)+"…";if(s)page.drawText(s,{x,y,size,font,color});}
async function embedPhoto(doc,file){const bytes=await file.arrayBuffer();if(file.type==="image/png")return doc.embedPng(bytes);if(file.type==="image/jpeg")return doc.embedJpg(bytes);const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0);const b=await new Promise(r=>c.toBlob(r,"image/png"));return doc.embedPng(await b.arrayBuffer());}finally{URL.revokeObjectURL(url);}}
go.addEventListener("click",async()=>{
 if(!sourceFile)return;
 const v=id=>safeText($(id).value,300),farmerId=v("agriFarmerId"),aadhaar=v("agriAadhaar"),mobile=v("agriMobile");
 if(!v("agriName")||!farmerId){setStatus("Please enter at least Farmer name and Farmer ID.");return;}
 if(aadhaar&&!/^\d{12}$/.test(aadhaar)){setStatus("Aadhaar number must contain 12 digits, or leave it blank.");return;}
 if(mobile&&!/^\d{10}$/.test(mobile)){setStatus("Mobile number must contain 10 digits, or leave it blank.");return;}
 go.disabled=true;setStatus("Creating professional front and back card…");
 try{
  const {PDFDocument,StandardFonts,rgb}=PDFLib,doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold),w=mm(85.6),h=mm(54),navy=rgb(.055,.16,.31),blue=rgb(.08,.31,.57),pale=rgb(.94,.97,.99),ink=rgb(.12,.17,.23),muted=rgb(.35,.42,.5),white=rgb(1,1,1);
  const front=doc.addPage([w,h]);front.drawRectangle({x:0,y:0,width:w,height:h,color:pale});front.drawRectangle({x:0,y:h-mm(12),width:w,height:mm(12),color:navy});front.drawText("FARMER PROFILE - UNOFFICIAL",{x:mm(4),y:h-mm(7.5),size:9,font:bold,color:white});front.drawText("AGRICULTURE • FARMER PROFILE",{x:mm(4),y:h-mm(10.5),size:5.2,font,color:rgb(.82,.89,.97)});
  if(photoFile){const pic=await embedPhoto(doc,photoFile),pw=mm(21),ph=mm(27),scale=Math.min(pw/pic.width,ph/pic.height),iw=pic.width*scale,ih=pic.height*scale;front.drawRectangle({x:mm(4),y:mm(14),width:pw,height:ph,color:white,borderColor:rgb(.78,.83,.88),borderWidth:.6});front.drawImage(pic,{x:mm(4)+(pw-iw)/2,y:mm(14)+(ph-ih)/2,width:iw,height:ih});}
  const x=photoFile?mm(28):mm(4),max= w-x-mm(4);front.drawText("FARMER NAME",{x,y:h-mm(17),size:5.2,font:bold,color:muted});drawFit(front,v("agriName"),x,h-mm(22),max,8,bold,ink,55);
  front.drawText("FARMER ID",{x,y:h-mm(27),size:5,font:bold,color:muted});drawFit(front,farmerId,x,h-mm(31.5),max,7,bold,blue,38);
  front.drawText("MOBILE",{x,y:h-mm(36),size:5,font:bold,color:muted});drawFit(front,mobile||"Not provided",x,h-mm(40),max,6.2,font,ink,20);
  front.drawText("AADHAAR",{x,y:h-mm(44),size:5,font:bold,color:muted});drawFit(front,aadhaar||"Not provided",x,h-mm(48),max,6.2,font,ink,20);
  front.drawRectangle({x:0,y:mm(2),width:w,height:mm(5),color:rgb(1,.92,.92)});front.drawText("UNOFFICIAL - NOT A GOVERNMENT ID",{x:mm(4),y:mm(3.6),size:5.5,font:bold,color:rgb(.65,.08,.08)});
  front.drawRectangle({x:0,y:0,width:w,height:mm(2),color:rgb(.12,.48,.29)});
  const back=doc.addPage([w,h]);back.drawRectangle({x:0,y:0,width:w,height:h,color:pale});back.drawRectangle({x:0,y:h-mm(10),width:w,height:mm(10),color:navy});back.drawText("FARM & LOCATION DETAILS",{x:mm(4),y:h-mm(6.8),size:8.5,font:bold,color:white});
  const rows=[["ADDRESS",v("agriAddress")],["LAND AREA",v("agriLand")],["DISTRICT",v("agriDistrict")],["BLOCK",v("agriBlock")],["VILLAGE",v("agriVillage")]];
  let yy=h-mm(16);for(const [label,value] of rows){back.drawText(label,{x:mm(4),y:yy,size:5,font:bold,color:muted});drawFit(back,value||"Not provided",mm(25),yy,mm(56),6.1,font,ink,75);yy-=mm(7);}
  back.drawText("UNOFFICIAL - NOT A GOVERNMENT ID",{x:mm(4),y:mm(4),size:6,font:bold,color:rgb(.65,.08,.08)});
  back.drawText("Self-prepared profile layout. Not issued, verified or endorsed by any government department.",{x:mm(4),y:mm(1.5),size:3.5,font,color:muted});
  const bytes=await doc.save(),blob=new Blob([bytes],{type:"application/pdf"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="agristack-farmer-id-front-back-cr80.pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  setStatus("Two-page CR80 card PDF created: page 1 FRONT, page 2 BACK. Check every detail before printing.");
 }catch(e){setStatus("Could not create the card: "+(e.message||"please check the selected photo and fields."));}
 finally{go.disabled=!sourceFile;}
});
})();