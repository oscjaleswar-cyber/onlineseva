(() => {
"use strict";
const $=id=>document.getElementById(id);
const files=$("mergeFiles"),button=$("mergeGo"),status=$("mergeStatus");
const maxTotal=100*1024*1024,maxFiles=30;
function show(message){status.textContent=message}
files.addEventListener("change",()=>{
 const chosen=Array.from(files.files||[]);
 $("mergeList").replaceChildren();
 chosen.forEach(file=>{const li=document.createElement("li");li.textContent=file.name+" • "+(file.size/1024/1024).toFixed(2)+" MB";$("mergeList").append(li)});
 const total=chosen.reduce((n,f)=>n+f.size,0);
 const valid=chosen.length>=2&&chosen.length<=maxFiles&&total<=maxTotal&&chosen.every(f=>f.type==="application/pdf"||f.name.toLowerCase().endsWith(".pdf"));
 button.disabled=!valid;
 $("mergeInfo").textContent=chosen.length+" file(s) selected • "+(total/1024/1024).toFixed(2)+" MB total";
 if(!chosen.length)show("Select at least two PDF files.");
 else if(chosen.length<2)show("Choose at least two PDF files.");
 else if(chosen.length>maxFiles)show("Please select no more than "+maxFiles+" files.");
 else if(total>maxTotal)show("Combined file size must be under 100 MB.");
 else if(!valid)show("One or more selected files are not PDFs.");
 else show("Ready to merge. File order follows the selection list.");
});
button.addEventListener("click",async()=>{
 const chosen=Array.from(files.files||[]);
 if(chosen.length<2)return;if(!window.PDFLib){show("PDF processing library did not load. Refresh with an internet connection and try again.");return;}
 button.disabled=true;files.disabled=true;show("Merging PDFs locally…");
 try{
  const merged=await PDFLib.PDFDocument.create();let mergedPageCount=0;
  for(let i=0;i<chosen.length;i++){
   show("Reading PDF "+(i+1)+" of "+chosen.length+"…");
   const bytes=await chosen[i].arrayBuffer();
   const source=await PDFLib.PDFDocument.load(bytes,{ignoreEncryption:false});
   mergedPageCount+=source.getPageCount();if(mergedPageCount>500)throw Error("Combined PDF page limit is 500 pages.");
   const pages=await merged.copyPages(source,source.getPageIndices());
   pages.forEach(page=>merged.addPage(page));
  }
  const output=await merged.save();
  const blob=new Blob([output],{type:"application/pdf"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="online-solution-merged.pdf";document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  show("Merged successfully • "+merged.getPageCount()+" pages • "+(blob.size/1024).toFixed(1)+" KB.");
 }catch(error){
  show("Could not merge these files. A PDF may be damaged, encrypted or unsupported. "+(error&&error.message?error.message:""));
 }finally{files.disabled=false;button.disabled=files.files.length<2}
});
})();
