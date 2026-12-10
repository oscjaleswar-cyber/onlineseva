(() => {
"use strict";
const $=id=>document.getElementById(id);
const set=(id,msg)=>{const n=$(id);if(n)n.textContent=msg};
const maxInput=20*1024*1024;
const load=(file,done)=>{
 if(!file)return;
 if(file.size>maxInput){done(new Error("Each image must be under 20 MB."));return}
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)){done(new Error("Choose JPG, PNG or WEBP images."));return}
 const url=URL.createObjectURL(file),img=new Image();
 img.onload=()=>{if(img.naturalWidth*img.naturalHeight>50000000){URL.revokeObjectURL(url);done(new Error("Image dimensions are too large (maximum 50 megapixels)."));return}done(null,{img,url,file})};
 img.onerror=()=>{URL.revokeObjectURL(url);done(new Error("Could not open this image."))};
 img.src=url;
};
const save=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)};
const encode=(canvas,q)=>new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",q));
async function makeJpeg(image,width,height,limitKB,keepRatio){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<10||height<10||width>3000||height>3000)throw new Error("Dimensions must be between 10 and 3000 pixels.");
 if(!Number.isFinite(limitKB)||limitKB<5||limitKB>1000)throw new Error("File size limit must be between 5 and 1000 KB.");
 let scale=1;
 for(let pass=0;pass<12;pass++){
  const cw=Math.max(1,Math.round(width*scale)),ch=Math.max(1,Math.round(height*scale));
  const c=document.createElement("canvas");c.width=cw;c.height=ch;
  const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas is unavailable.");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,cw,ch);
  let dw=cw,dh=ch,dx=0,dy=0;
  if(keepRatio){const fit=Math.min(cw/image.naturalWidth,ch/image.naturalHeight);dw=image.naturalWidth*fit;dh=image.naturalHeight*fit;dx=(cw-dw)/2;dy=(ch-dh)/2}
  ctx.drawImage(image,dx,dy,dw,dh);
  let lo=.18,hi=.94,best=null;
  for(let i=0;i<10;i++){const q=(lo+hi)/2,b=await encode(c,q);if(!b)throw new Error("Could not encode image.");if(b.size<=limitKB*1024){best=b;lo=q}else hi=q}
  if(best)return best;
  scale*=.82;
 }
 throw new Error("Could not reach the requested KB limit. Increase the limit or reduce dimensions.");
}
let photo=null,sign=null,photoLoadId=0,signLoadId=0;
function refresh(){ $("jobPrepare").disabled=!(photo&&sign); }
function clearCurrent(which){
 const current=which==="photo"?photo:sign;
 if(current?.url)URL.revokeObjectURL(current.url);
 if(which==="photo")photo=null;else sign=null;
 refresh();
}
$("jobPhotoFile").addEventListener("change",()=>{
 const request=++photoLoadId;clearCurrent("photo");
 const file=$("jobPhotoFile").files[0];if(!file){set("jobPhotoInfo","No photo selected.");return;}
 set("jobPhotoInfo","Loading photo…");
 load(file,(err,data)=>{
  if(request!==photoLoadId){if(data?.url)URL.revokeObjectURL(data.url);return;}
  if(err){set("jobPhotoInfo",err.message);return;}
  photo=data;set("jobPhotoInfo",data.img.naturalWidth+" × "+data.img.naturalHeight+" px • "+(data.file.size/1024).toFixed(1)+" KB");refresh();
 });
});
$("jobSignFile").addEventListener("change",()=>{
 const request=++signLoadId;clearCurrent("sign");
 const file=$("jobSignFile").files[0];if(!file){set("jobSignInfo","No signature selected.");return;}
 set("jobSignInfo","Loading signature…");
 load(file,(err,data)=>{
  if(request!==signLoadId){if(data?.url)URL.revokeObjectURL(data.url);return;}
  if(err){set("jobSignInfo",err.message);return;}
  sign=data;set("jobSignInfo",data.img.naturalWidth+" × "+data.img.naturalHeight+" px • "+(data.file.size/1024).toFixed(1)+" KB");refresh();
 });
});
$("jobPrepare").addEventListener("click",async()=>{
 if(!photo||!sign)return;
 const button=$("jobPrepare");button.disabled=true;set("jobStatus","Preparing both files locally…");
 try{
  const photoBlob=await makeJpeg(photo.img,+$("jobPhotoW").value,+$("jobPhotoH").value,+$("jobPhotoKB").value,true);
  const signBlob=await makeJpeg(sign.img,+$("jobSignW").value,+$("jobSignH").value,+$("jobSignKB").value,true);
  save(photoBlob,"application-photo.jpg");
  save(signBlob,"application-signature.jpg");
  set("jobStatus","Both files prepared. Photo: "+(photoBlob.size/1024).toFixed(1)+" KB • Signature: "+(signBlob.size/1024).toFixed(1)+" KB. Check both files before uploading.");
 }catch(e){set("jobStatus",e.message||"Could not prepare files.");}
 finally{refresh();}
});
window.addEventListener("pagehide",()=>{if(photo?.url)URL.revokeObjectURL(photo.url);if(sign?.url)URL.revokeObjectURL(sign.url)});
})();