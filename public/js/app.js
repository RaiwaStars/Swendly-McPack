const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const STORE='swendly_studio_v2';
let state={projects:[],activeProject:null,files:[],selected:null,category:'all',uiNodes:[],selectedNode:null,packName:'',packVersion:[1,0,0],packDescription:'',packAuthor:'',packIcon:null,sampleLoaded:false,savedChanges:{}};
let zipArchive=null, imageTarget=null, dragNode=null, uiPackageArchive=null, uiPackageRoot='';
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function persist(){try{const safe={projects:state.projects,activeProject:state.activeProject,uiNodes:state.uiNodes,packName:state.packName,packDescription:state.packDescription,packAuthor:state.packAuthor,packIcon:state.packIcon,packVersion:state.packVersion,savedChanges:state.savedChanges};localStorage.setItem(STORE,JSON.stringify(safe));$('#saveState').textContent='● Yerel kayıt kaydedildi'}catch(e){try{localStorage.setItem(STORE,JSON.stringify({projects:state.projects,activeProject:state.activeProject,uiNodes:state.uiNodes,packName:state.packName}));$('#saveState').textContent='● Proje kaydedildi';toast('Görsel kayıt alanı doldu; proje ve UI düzeni kaydedildi.')}catch(_){$('#saveState').textContent='● Kayıt alanı dolu';toast('Tarayıcı kayıt alanı doldu.')}}}
function restore(){try{const v=JSON.parse(localStorage.getItem(STORE)||'{}');state.projects=v.projects||[];state.activeProject=v.activeProject||null;state.uiNodes=v.uiNodes||[];state.packName=v.packName||'';state.packDescription=v.packDescription||'';state.packAuthor=v.packAuthor||'';state.packIcon=v.packIcon||null;state.packVersion=v.packVersion||[1,0,0];state.savedChanges=v.savedChanges||{}}catch(e){}}
function navigate(page){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));$$('.nav[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('#crumbPage').textContent=({home:'Genel Bakış',textures:'Texture Editor',ui:'UI Editor'})[page];$('#sidebar').classList.remove('open');if(page==='ui')renderUI()}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$('#mobileMenu').onclick=()=>$('#sidebar').classList.toggle('open');
function openProjectModal(){$('#modal').classList.add('show');$('#projectName').focus()}function closeModal(){$('#modal').classList.remove('show')}
$$('[data-action="new"]').forEach(b=>b.addEventListener('click',openProjectModal));$('#closeModal').onclick=closeModal;$('#cancelProject').onclick=closeModal;
$('#createProject').onclick=()=>{const name=$('#projectName').value.trim()||'Yeni Bedrock Pack';const p={id:crypto.randomUUID(),name,created:Date.now()};state.projects.unshift(p);state.activeProject=p.id;state.packName=name;$('#packMetaName').value=name;persist();renderProjects();closeModal();navigate('textures');toast('Proje oluşturuldu')};
function renderProjects(){const wrap=$('#projectGrid');$('#projectCount').textContent=state.projects.length+' PROJE';if(!state.projects.length){wrap.innerHTML='<div class="empty-card"><div class="empty-icon">▧</div><b>Henüz projen yok</b><p>İlk Minecraft Bedrock projenle başlayalım.</p><button class="outline-btn" data-action="new">İlk projeni oluştur</button></div>';wrap.querySelector('[data-action="new"]').onclick=openProjectModal;return}wrap.innerHTML=state.projects.map(p=>`<article class="project-card"><div class="project-thumb">▦</div><b>${esc(p.name)}</b><small>Yerel proje · ${new Date(p.created).toLocaleDateString('tr-TR')}</small><button data-open="${p.id}">Projeyi aç →</button></article>`).join('');$$('[data-open]').forEach(b=>b.onclick=()=>{state.activeProject=b.dataset.open;state.packName=state.projects.find(p=>p.id===b.dataset.open)?.name||'SWENDLY Pack';persist();navigate('textures')})}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

// Mojang Bedrock Samples release catalog. Bedrock version numbers are not Java's 1.16.5 scheme.
async function loadVersionCatalog(){
 const select=$('#vanillaVersion');select.innerHTML='<option value="">Sürümler getiriliyor…</option>';
 try{
  const res=await fetch('api/bedrock/releases');if(!res.ok)throw new Error('Sunucu sürüm listesi: '+res.status);
  const releases=await res.json();if(!Array.isArray(releases)||!releases.length)throw new Error('Sürüm bulunamadı');
  select.innerHTML=releases.map((r,i)=>`<option value="${esc(r.tag)}">${esc(r.tag)}${i===0?' · En yeni':''}</option>`).join('');
  select.dataset.loaded='1';select.dataset.releases=JSON.stringify(releases);
 }catch(e){console.warn(e);select.innerHTML='<option value="">Sürüm listesi alınamadı</option>';toast('Sürüm listesi alınamadı. ZIP dosyasını elle yükleyebilirsin.')}
}
async function loadVanillaRelease(){
 const select=$('#vanillaVersion');if(!select.value)return toast('Önce bir Bedrock sürümü seç.');
 try{const releases=JSON.parse(select.dataset.releases||'[]');const rel=releases.find(x=>x.tag===select.value);if(!rel?.url)throw new Error('İndirme bağlantısı bulunamadı');
 toast(select.value+' vanilla paketi sunucu üzerinden indiriliyor…');
 const response=await fetch('api/bedrock/download?url='+encodeURIComponent(rel.url));if(!response.ok)throw new Error('İndirme başarısız: '+response.status);
 const blob=await response.blob();const file=new File([blob],`bedrock-${select.value}.zip`,{type:'application/zip'});await importResourcePack(file);
 }catch(e){console.error(e);toast('Otomatik indirme başarısız: '+(e.message||'Bilinmeyen hata')+'. ZIP dosyasını elle yükleyebilirsin.')}
}
$('#loadVersionBtn').onclick=loadVanillaRelease;loadVersionCatalog();

function triggerZip(){$('#zipInput').click()}$('#loadVanillaBtn').onclick=triggerZip;$('#emptyImport').onclick=triggerZip;$$('[data-action="import"]').forEach(b=>b.onclick=triggerZip);
$('#zipInput').addEventListener('change',async e=>{const file=e.target.files[0];if(file)await importResourcePack(file);e.target.value=''});
function safeZipPath(path){const p=String(path||'').replace(/\\/g,'/');if(p.startsWith('/')||p.split('/').some(x=>x==='..'))return false;return true}
async function findPackRoot(archive){
 const entries=Object.entries(archive.files).filter(([p,o])=>!o.dir&&safeZipPath(p));
 const manifests=entries.filter(([p])=>p.split('/').pop().toLowerCase()==='manifest.json');
 const candidates=new Set(['']);
 for(const [p] of manifests)candidates.add(p.slice(0,p.lastIndexOf('/')+1));
 for(const [p] of entries){const parts=p.split('/');for(let i=0;i<parts.length;i++){if(parts[i].toLowerCase()==='textures'){candidates.add(parts.slice(0,i).join('/')+(i?'/':''));break}}}
 let best=null;
 for(const root of candidates){const under=entries.filter(([p])=>p.startsWith(root));const pngs=under.filter(([p])=>p.toLowerCase().endsWith('.png')&&p.slice(root.length).toLowerCase().startsWith('textures/'));const hasManifest=under.some(([p])=>p.toLowerCase()===root.toLowerCase()+'manifest.json');const score=pngs.length+(hasManifest?100000:0);if(pngs.length&&(!best||score>best.score))best={root,score,pngs,hasManifest}}
 return best;
}
async function importResourcePack(file){
 try{
  if(!file)throw new Error('Dosya seçilmedi');if(!/\.(zip|mcpack)$/i.test(file.name)&&!['application/zip','application/x-zip-compressed','application/octet-stream'].includes(file.type))throw new Error('Yalnızca .zip veya .mcpack dosyası seçebilirsin.');
  if(typeof JSZip==='undefined')throw new Error('ZIP motoru yüklenemedi. Sayfayı yenile ve tekrar dene.');
  toast('Paket kontrol ediliyor…');const archive=await JSZip.loadAsync(file,{checkCRC32:false});
  const paths=Object.keys(archive.files);if(!paths.length)throw new Error('ZIP dosyası boş.');
  const found=await findPackRoot(archive);if(!found)throw new Error('Bu arşivde textures/ klasörü içinde PNG bulunamadı. Resource pack ZIP veya MCPACK seç.');
  zipArchive=archive;state.packRoot=found.root;state.files=[];state.savedChanges=state.savedChanges||{};
  const manifestEntry=archive.file(found.root+'manifest.json');
  if(manifestEntry){try{const packManifest=JSON.parse(await manifestEntry.async('text'));state.packName=packManifest.header?.name||file.name.replace(/\.(zip|mcpack)$/i,'');state.packDescription=packManifest.header?.description||'';state.packVersion=packManifest.header?.version||[1,0,0];state.packAuthor=Array.isArray(packManifest.metadata?.authors)?packManifest.metadata.authors.join(', '):'';$('#packMetaName').value=state.packName;$('#packMetaDescription').value=state.packDescription;$('#packMetaVersion').value=state.packVersion.join('.');$('#packMetaAuthor').value=state.packAuthor}catch(e){console.warn('Pack metadata okunamadı',e)}}
  for(const [path,obj] of Object.entries(archive.files)){
   if(obj.dir||!safeZipPath(path)||!path.startsWith(found.root))continue;
   const rel=path.slice(found.root.length);if(!rel||!rel.toLowerCase().startsWith('textures/')||!rel.toLowerCase().endsWith('.png'))continue;
   const lower=rel.toLowerCase();const category=lower.startsWith('textures/blocks/')?'blocks':lower.startsWith('textures/items/')?'items':lower.startsWith('textures/entity/')?'entity':lower.startsWith('textures/ui/')?'ui':'other';
   state.files.push({path,rel,name:rel.split('/').pop().replace(/\.png$/i,''),category,base64:state.savedChanges[rel]||null,changed:!!state.savedChanges[rel]});
  }
  state.files.sort((a,b)=>a.rel.localeCompare(b.rel));if(!state.files.length)throw new Error('Paket bulundu ancak textures altında PNG yok.');
  state.sampleLoaded=true;state.packName=state.packName||file.name.replace(/\.(zip|mcpack)$/i,'');$('#packMetaName').value=state.packName;
  $('#packStatus').textContent=file.name;$('#textureSub').textContent=state.files.length+' PNG dosyası bulundu';$('#allCount').textContent=state.files.length;
  renderTextures();persist();toast(state.files.length+' texture bulundu. Paket içe aktarıldı.');navigate('textures');
 }catch(err){console.error('SWENDLY ZIP import:',err);toast(err.message||'ZIP okunamadı. Dosya bozuk veya desteklenmeyen bir arşiv olabilir.');}
}
async function fileBlob(f){if(f.base64)return await (await fetch(f.base64)).blob();if(!zipArchive)return null;const z=zipArchive.file(f.path);return z?await z.async('blob'):null}
async function fileDataURL(f){if(f.base64)return f.base64;const b=await fileBlob(f);if(!b)return '';return await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(b)})}
function renderTextures(){const q=$('#textureSearch').value.toLowerCase();const list=state.files.filter(f=>(state.category==='all'||f.category===state.category)&&(!q||f.rel.toLowerCase().includes(q)));const grid=$('#textureGrid');if(!list.length){grid.innerHTML='<div class="texture-empty"><div>⌕</div><b>Texture bulunamadı</b><p>Aramayı değiştir veya farklı kategori seç.</p></div>';return}grid.innerHTML=list.slice(0,500).map(f=>`<button class="texture-item ${state.selected===f.path?'selected':''}" data-file="${encodeURIComponent(f.path)}"><img data-preview="${encodeURIComponent(f.path)}" alt=""><b>${esc(f.name)}</b><small>${f.category}</small></button>`).join('');$$('[data-preview]').forEach(async img=>{const f=state.files.find(x=>x.path===decodeURIComponent(img.dataset.preview));if(f)img.src=await fileDataURL(f)});$$('[data-file]').forEach(b=>b.onclick=()=>selectTexture(decodeURIComponent(b.dataset.file),true))}
$$('.category').forEach(b=>b.onclick=()=>{$$('.category').forEach(x=>x.classList.toggle('active',x===b));state.category=b.dataset.category;renderTextures()});$('#textureSearch').oninput=renderTextures;
async function selectTexture(path,openCanvas=false){state.selected=path;const f=state.files.find(x=>x.path===path);if(!f)return;renderTextures();const url=await fileDataURL(f);$('#previewStage').innerHTML=`<img src="${url}" alt="${esc(f.name)}">`;$('#inspectorContent').innerHTML=`<b style="font-size:12px">${esc(f.name)}</b><div class="muted" style="margin-top:5px;word-break:break-all">${esc(f.rel)}</div><label>Dosya adı</label><input value="${esc(f.rel)}" disabled><label>Yeni görsel</label><button class="outline-btn full-btn" id="replaceTexture">↑ PNG / JPG yükle</button><button class="outline-btn full-btn" id="downloadOriginal">↓ Mevcut görseli indir</button><button class="outline-btn full-btn" id="resetTexture">↺ Orijinale dön</button><button class="primary-btn full-btn" id="editOnCanvas">✎ Canvas'ta düzenle</button><p class="muted">Yüklediğin görsel dışa aktarılırken PNG formatına dönüştürülür.</p>`;$('#replaceTexture').onclick=()=>{imageTarget=path;$('#imageInput').click()};$('#downloadOriginal').onclick=async()=>downloadBlob(await fileBlob(f),f.name+'.png');$('#resetTexture').onclick=()=>{f.base64=null;f.changed=false;delete state.savedChanges[f.rel];persist();selectTexture(path);toast('Orijinal texture geri yüklendi')};$('#editOnCanvas').onclick=()=>openTextureOnCanvas(f);if(openCanvas)openTextureOnCanvas(f)}
async function openTextureOnCanvas(f){try{const url=await fileDataURL(f),img=new Image();img.src=url;await img.decode();const n=Number($('#pixelSize').value);resizePixel(n);pixelCtx.clearRect(0,0,n,n);pixelCtx.imageSmoothingEnabled=false;pixelCtx.drawImage(img,0,0,n,n);pixelCurrentPath=f.rel;$('#pixelPath').value=f.rel;updatePixelHistory();$('#pixelStudio').scrollIntoView({behavior:'smooth',block:'start'});toast('Texture Canvas içinde açıldı')}catch(e){console.error(e);toast('Texture Canvas içinde açılamadı')}}
$('#imageInput').onchange=async e=>{const file=e.target.files[0];if(!file||!imageTarget)return;const f=state.files.find(x=>x.path===imageTarget);if(!f)return;try{const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});const img=new Image();img.src=data;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;canvas.getContext('2d').drawImage(img,0,0);f.base64=canvas.toDataURL('image/png');f.changed=true;state.savedChanges[f.rel]=f.base64;persist();selectTexture(f.path);toast('Texture değiştirildi ve yerel olarak kaydedildi')}catch(err){toast('Görsel yüklenemedi')}e.target.value=''};
function uuid(){return crypto.randomUUID()}
async function freshExportUuids(count=2){
 const local=()=>Array.from({length:count},()=>uuid());
 try{const r=await fetch('/api/uuid?count='+count,{cache:'no-store'});if(!r.ok)throw new Error('UUID API HTTP '+r.status);const data=await r.json();const ids=Array.isArray(data.uuids)?data.uuids:[];if(ids.length<count||ids.slice(0,count).some(x=>! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x)))throw new Error('UUID API yanıtı geçersiz');return ids.slice(0,count)}catch(e){console.warn('UUIDGenerator.net erişilemedi; güvenli yerel UUID kullanılacak:',e);return local()}
}
// Pack metadata: synced with the Bedrock manifest and optional pack icon.
function syncPackMeta(){state.packName=$('#packMetaName').value.trim()||'SWENDLY Resource Pack';state.packAuthor=$('#packMetaAuthor').value.trim();state.packDescription=$('#packMetaDescription').value.trim();const v=$('#packMetaVersion').value.trim().split('.').map(x=>Math.max(0,parseInt(x,10)||0));state.packVersion=[v[0]||1,v[1]||0,v[2]||0];persist()}
function refreshPackIcon(){const box=$('#packIconPreview');if(state.packIcon)box.innerHTML=`<img src="${state.packIcon}" alt="Pack icon">`;else box.textContent='SW'}
$('#packMetaName').value=state.packName||'';$('#packMetaAuthor').value=state.packAuthor||'';$('#packMetaDescription').value=state.packDescription||'';$('#packMetaVersion').value=(state.packVersion||[1,0,0]).join('.');refreshPackIcon();
['packMetaName','packMetaAuthor','packMetaDescription','packMetaVersion'].forEach(id=>$('#'+id).addEventListener('change',syncPackMeta));
$('#choosePackIcon').onclick=()=>$('#packIconInput').click();
$('#packIconInput').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});const img=new Image();img.src=data;await img.decode();const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d');const scale=Math.max(256/img.width,256/img.height),w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(256-w)/2,(256-h)/2,w,h);state.packIcon=c.toDataURL('image/png');refreshPackIcon();persist();toast('Pack kapak görseli eklendi')}catch(err){toast('Kapak görseli okunamadı')}e.target.value=''};

$('#exportPackBtn').onclick=async()=>{
 if(!Array.isArray(state.files)||state.files.length===0||(!zipArchive&&!state.files.some(f=>f.isNew))){toast('Önce bir texture oluştur veya Bedrock resource pack içe aktar.');return}
 const button=$('#exportPackBtn');button.disabled=true;
 try{
  toast('MCPACK hazırlanıyor…');
  const out=new JSZip();
  const root=state.packRoot||'';
  let copied=0;
  for(const [p,obj] of Object.entries(zipArchive?.files||{})){
   if(obj.dir||!safeZipPath(p)||!p.startsWith(root))continue;
   const rel=p.slice(root.length);
   if(!rel||rel.toLowerCase()==='manifest.json'||rel.toLowerCase()==='swendly-project.json')continue;
   const texture=state.files.find(f=>f.path===p);
   if(texture?.base64){
    const response=await fetch(texture.base64);
    if(!response.ok)throw new Error('Değiştirilen texture okunamadı: '+rel);
    out.file(rel,await response.arrayBuffer());
   }else{
    out.file(rel,await obj.async('uint8array'));
   }
   copied++;
  }
  // Add new drawings that do not exist in the imported archive yet.
  for(const texture of state.files){
   if(!texture.isNew || !texture.base64)continue;
   const rel=safeZipPath(texture.rel)?texture.rel.replace(/^\/+/, ''):'';
   if(!rel || !rel.toLowerCase().startsWith('textures/') || !rel.toLowerCase().endsWith('.png'))continue;
   const response=await fetch(texture.base64);if(!response.ok)throw new Error('Yeni texture okunamadı: '+rel);
   out.file(rel,await response.arrayBuffer());copied++;
  }
  if(!copied)throw new Error('Paketten dışa aktarılacak dosya bulunamadı.');
  const oldManifest=zipArchive?.file(root+'manifest.json');
  let manifest=null;
  if(oldManifest){try{manifest=JSON.parse(await oldManifest.async('text'))}catch(e){console.warn('Manifest yenilenecek:',e)}}
  if(!manifest||!manifest.header||!Array.isArray(manifest.modules)||!manifest.modules.length){
   manifest={format_version:2,header:{name:state.packName||'SWENDLY Resource Pack',description:state.packDescription||'Created with SWENDLY Studio',uuid:'',version:state.packVersion||[1,0,0],min_engine_version:[1,16,100]},modules:[{type:'resources',uuid:'',version:[1,0,0]}],metadata:state.packAuthor?{authors:[state.packAuthor]}:undefined};
  }else{
   manifest.header.name=state.packName||manifest.header.name||'SWENDLY Resource Pack';
   if(state.packDescription)manifest.header.description=state.packDescription;
   if(!Array.isArray(manifest.header.version))manifest.header.version=[1,0,0];
   manifest.header.version=state.packVersion||manifest.header.version||[1,0,0];
   if(state.packAuthor){manifest.metadata=manifest.metadata||{};manifest.metadata.authors=[state.packAuthor]}
   manifest.modules=manifest.modules.map(m=>({...m,version:Array.isArray(m.version)?m.version:[1,0,0]}));
  }
  // Bedrock pack UUIDs must be new on every export; regenerate header and every module ID.
  const generatedIds=await freshExportUuids(1+manifest.modules.length);
  manifest.header.uuid=generatedIds[0];
  manifest.modules=manifest.modules.map((m,i)=>({...m,uuid:generatedIds[i+1]}));
  if(state.packIcon){const iconResponse=await fetch(state.packIcon);out.file('pack_icon.png',await iconResponse.arrayBuffer())}
  out.file('manifest.json',JSON.stringify(manifest,null,2));
  out.file('swendly-project.json',JSON.stringify({createdWith:'SWENDLY Studio',createdAt:new Date().toISOString(),textureCount:state.files.length,changedTextures:state.files.filter(f=>f.changed).map(f=>f.rel)},null,2));
  const bytes=await out.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:6},mimeType:'application/zip'});
  if(bytes.length<100)throw new Error('Oluşturulan MCPACK boş görünüyor.');
  const blob=new Blob([bytes],{type:'application/zip'});
  const filename=(state.packName||'swendly-pack').replace(/[^a-z0-9-_]/gi,'-').replace(/-+/g,'-')+'.mcpack';
  downloadBlob(blob,filename);
  toast('MCPACK hazır: '+copied+' dosya paketlendi.');
 }catch(err){console.error('SWENDLY MCPACK export:',err);toast('MCPACK oluşturulamadı: '+(err.message||'Bilinmeyen hata'));}
 finally{button.disabled=false}
};
function downloadBlob(blob,name){if(!blob)return;const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)}

// Pixel Studio: create new PNG textures or edit the currently selected pack texture.
const pixelCanvas=$('#pixelCanvas'), pixelCtx=pixelCanvas.getContext('2d',{willReadFrequently:true});
let pixelTool='pen',pixelDrawing=false,pixelUndo=[],pixelRedo=[],pixelCurrentPath='textures/blocks/swendly_custom.png';
function pixelSnapshot(){pixelUndo.push(pixelCtx.getImageData(0,0,pixelCanvas.width,pixelCanvas.height));if(pixelUndo.length>40)pixelUndo.shift();pixelRedo=[];updatePixelHistory()}
function updatePixelHistory(){$('#pixelUndo').disabled=!pixelUndo.length;$('#pixelRedo').disabled=!pixelRedo.length;$('#pixelStatus').textContent=`${pixelCanvas.width} × ${pixelCanvas.height} · ${pixelTool==='pen'?'Kalem':pixelTool==='eraser'?'Silgi':'Boya kovası'}`}
function resizePixel(n,copy=false){const old=document.createElement('canvas');old.width=pixelCanvas.width;old.height=pixelCanvas.height;old.getContext('2d').putImageData(pixelCtx.getImageData(0,0,pixelCanvas.width,pixelCanvas.height),0,0);pixelCanvas.width=n;pixelCanvas.height=n;pixelCtx.imageSmoothingEnabled=false;if(copy)pixelCtx.drawImage(old,0,0,n,n);pixelUndo=[];pixelRedo=[];updatePixelHistory()}
function pixelPoint(e){const r=pixelCanvas.getBoundingClientRect();return {x:Math.max(0,Math.min(pixelCanvas.width-1,Math.floor((e.clientX-r.left)/r.width*pixelCanvas.width))),y:Math.max(0,Math.min(pixelCanvas.height-1,Math.floor((e.clientY-r.top)/r.height*pixelCanvas.height)))}}
function pixelPaint(e){const p=pixelPoint(e);if(pixelTool==='fill'){pixelFlood(p.x,p.y,$('#pixelColor').value);return}if(pixelTool==='eraser'){pixelCtx.clearRect(p.x,p.y,1,1);return}pixelCtx.fillStyle=$('#pixelColor').value;pixelCtx.fillRect(p.x,p.y,1,1)}
function pixelFlood(x,y,color){const w=pixelCanvas.width,h=pixelCanvas.height,img=pixelCtx.getImageData(0,0,w,h),d=img.data,idx=(y*w+x)*4,target=[d[idx],d[idx+1],d[idx+2],d[idx+3]];let fill;if(pixelTool==='eraser')fill=[0,0,0,0];else fill=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16),255];if(target.every((v,i)=>v===fill[i]))return;const stack=[[x,y]],seen=new Uint8Array(w*h);while(stack.length){const [cx,cy]=stack.pop();if(cx<0||cy<0||cx>=w||cy>=h)continue;const pi=cy*w+cx;if(seen[pi])continue;seen[pi]=1;const k=pi*4;if(d[k]!==target[0]||d[k+1]!==target[1]||d[k+2]!==target[2]||d[k+3]!==target[3])continue;d[k]=fill[0];d[k+1]=fill[1];d[k+2]=fill[2];d[k+3]=fill[3];stack.push([cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1])}pixelCtx.putImageData(img,0,0)}
pixelCanvas.addEventListener('pointerdown',e=>{e.preventDefault();pixelSnapshot();pixelDrawing=true;pixelCanvas.setPointerCapture(e.pointerId);if(pixelTool==='fill'){const p=pixelPoint(e);pixelFlood(p.x,p.y,$('#pixelColor').value);pixelDrawing=false}else pixelPaint(e)});
pixelCanvas.addEventListener('pointermove',e=>{if(pixelDrawing){e.preventDefault();pixelPaint(e)}});const stopPixelDraw=()=>{pixelDrawing=false};pixelCanvas.addEventListener('pointerup',stopPixelDraw);pixelCanvas.addEventListener('pointercancel',stopPixelDraw);pixelCanvas.addEventListener('lostpointercapture',stopPixelDraw);
$$('[data-pixel-tool]').forEach(b=>b.onclick=()=>{$$('[data-pixel-tool]').forEach(x=>x.classList.toggle('active',x===b));pixelTool=b.dataset.pixelTool;updatePixelHistory()});
$('#pixelSize').onchange=e=>{resizePixel(Number(e.target.value),true)};
const pixelPalette=['#ffffff','#d9d9d9','#a6a6a6','#737373','#404040','#1a1a1a','#000000','#5b4636','#8b5a2b','#c18a50','#e0b878','#f2d6a2','#ffb3ba','#ff6b6b','#c0392b','#7f1d1d','#ffc078','#ff922b','#d9480f','#7c2d12','#fff3bf','#ffe066','#fcc419','#f08c00','#d4ed91','#a9e34b','#74b816','#3f8f35','#1b5e20','#b2f2bb','#69db7c','#20c997','#087f5b','#c5f6fa','#66d9e8','#15aabf','#0b7285','#a5d8ff','#74c0fc','#339af0','#1864ab','#d0bfff','#9775fa','#7048e8','#5f3dc4','#f3d9fa','#da77f2','#ae3ec9','#862e9c','#fcc2d7','#f783ac','#e64980','#a61e4d','#e7f5ff','#d0ebff','#bac8ff','#dee2e6','#ced4da','#adb5bd','#868e96','#495057','#343a40','#212529'];
const paletteRoot=$('#pixelSwatches');pixelPalette.forEach(color=>{const b=document.createElement('button');b.type='button';b.dataset.color=color;b.style.setProperty('--sw',color);b.title=color;b.setAttribute('aria-label',`Renk ${color}`);paletteRoot.appendChild(b)});
paletteRoot.onclick=e=>{const b=e.target.closest('[data-color]');if(b){$('#pixelColor').value=b.dataset.color;paletteRoot.querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b))}};
$('#pixelColor').addEventListener('input',()=>{paletteRoot.querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x.dataset.color.toLowerCase()===$('#pixelColor').value.toLowerCase()))});
$('#pixelUndo').onclick=()=>{if(!pixelUndo.length)return;pixelRedo.push(pixelCtx.getImageData(0,0,pixelCanvas.width,pixelCanvas.height));pixelCtx.putImageData(pixelUndo.pop(),0,0);updatePixelHistory()};
$('#pixelRedo').onclick=()=>{if(!pixelRedo.length)return;pixelUndo.push(pixelCtx.getImageData(0,0,pixelCanvas.width,pixelCanvas.height));pixelCtx.putImageData(pixelRedo.pop(),0,0);updatePixelHistory()};
$('#pixelClear').onclick=()=>{pixelSnapshot();pixelCtx.clearRect(0,0,pixelCanvas.width,pixelCanvas.height)};
$('#newPixelArt').onclick=()=>{const n=Number($('#pixelSize').value);resizePixel(n);pixelCurrentPath='textures/blocks/swendly_custom.png';$('#pixelPath').value=pixelCurrentPath;$('#pixelStatus').textContent=`Yeni boş çizim · ${n} × ${n}`;toast('Yeni boş çizim hazır')};
$('#openSelectedPixel').onclick=()=>{const f=state.files.find(x=>x.path===state.selected);if(!f)return toast('Önce texture listesinden bir PNG seç.');openTextureOnCanvas(f)};
$('#savePixelArt').onclick=()=>{const rel=$('#pixelPath').value.trim().replace(/\\/g,'/').replace(/^\/+/, '');if(!rel.toLowerCase().startsWith('textures/')||!rel.toLowerCase().endsWith('.png')||rel.split('/').includes('..'))return toast('Dosya yolu textures/ ile başlamalı ve .png ile bitmeli.');const data=pixelCanvas.toDataURL('image/png'),existing=state.files.find(f=>f.rel.toLowerCase()===rel.toLowerCase());if(existing){existing.base64=data;existing.changed=true;state.savedChanges[existing.rel]=data;state.selected=existing.path;toast('Mevcut texture güncellendi.')}else{const category=rel.toLowerCase().startsWith('textures/blocks/')?'blocks':rel.toLowerCase().startsWith('textures/items/')?'items':rel.toLowerCase().startsWith('textures/entity/')?'entity':rel.toLowerCase().startsWith('textures/ui/')?'ui':'other';const path=(state.packRoot||'')+rel;state.files.push({path,rel,name:rel.split('/').pop().replace(/\.png$/i,''),category,base64:data,changed:true,isNew:true});state.selected=path;toast('Yeni texture projeye eklendi.')}pixelCurrentPath=rel;persist();$('#textureSub').textContent=state.files.length+' PNG dosyası';$('#allCount').textContent=state.files.length;renderTextures();const f=state.files.find(x=>x.rel===rel);if(f)selectTexture(f.path)};
resizePixel(16);pixelCtx.clearRect(0,0,16,16);updatePixelHistory();

// Visual client UI editor. Roles identify the intent of Minecraft menu buttons.
const ROLE_LABELS={play:'Oyna',dressing_room:'Karakter',marketplace:'Mağaza',settings:'Ayarlar',servers:'Sunucular',profile:'Profil',custom:'Özel Buton'};
function addNode(type,x=40,y=40,role='custom'){const label=type==='button'?(ROLE_LABELS[role]||'Özel Buton'):type==='text'?'Başlık':type==='player'?'Karakter Alanı':'Görsel Alanı';const n={id:uuid(),type,role:type==='button'?role:null,x,y,w:type==='text'?190:type==='player'?150:150,h:type==='text'?38:type==='player'?210:44,label,color:'#d4f36a'};state.uiNodes.push(n);state.selectedNode=n.id;renderUI();persist()}
$$('.tool-item').forEach(el=>{el.addEventListener('dragstart',e=>{e.dataTransfer.setData('swendly-tool',el.dataset.tool);e.dataTransfer.setData('swendly-role',el.dataset.role||'custom')});el.addEventListener('click',()=>addNode(el.dataset.tool,40,40,el.dataset.role||'custom'))});$('#addButton').onclick=()=>addNode('button',40,40,'custom');
const canvas=$('#uiCanvas');canvas.addEventListener('dragover',e=>e.preventDefault());canvas.addEventListener('drop',e=>{e.preventDefault();const type=e.dataTransfer.getData('swendly-tool');if(!type)return;const r=canvas.getBoundingClientRect();addNode(type,Math.round((e.clientX-r.left)/r.width*854),Math.round((e.clientY-r.top)/r.height*480),e.dataTransfer.getData('swendly-role')||'custom')});
function seedMainMenu(){state.uiNodes=[{id:uuid(),type:'button',role:'play',x:48,y:150,w:210,h:48,label:'Oyna',color:'#d4f36a'},{id:uuid(),type:'button',role:'dressing_room',x:48,y:207,w:210,h:43,label:'Karakter',color:'#d4f36a'},{id:uuid(),type:'button',role:'marketplace',x:48,y:259,w:210,h:43,label:'Mağaza',color:'#d4f36a'},{id:uuid(),type:'button',role:'settings',x:48,y:311,w:210,h:43,label:'Ayarlar',color:'#d4f36a'},{id:uuid(),type:'player',role:null,x:570,y:150,w:150,h:250,label:'Karakter Alanı',color:'#d4f36a'},{id:uuid(),type:'text',role:null,x:300,y:70,w:250,h:48,label:'SWENDLY CLIENT',color:'#e8f2db'}];state.selectedNode=null;renderUI();persist();toast('Örnek ana menü eklendi. Öğeleri sürükleyebilirsin.')}
$('#presetMenu').onclick=seedMainMenu;
function renderUI(){const hint=$('#canvasHint');hint.style.display=state.uiNodes.length?'none':'grid';canvas.querySelectorAll('.ui-node').forEach(n=>n.remove());state.uiNodes.forEach(n=>{const el=document.createElement('div');el.className='ui-node '+(n.type==='text'?'text-node':n.type==='image'?'image-node':n.type==='player'?'player-node':n.type==='button'?'game-button':'');if(n.role)el.dataset.role=n.role;el.textContent=n.type==='player'?'♟':n.type==='image'?'▧ '+n.label:n.label;el.style.left=(n.x/854*100)+'%';el.style.top=(n.y/480*100)+'%';el.style.width=(n.w/854*100)+'%';el.style.height=Math.max(24,n.h)+'px';el.style.color=n.type==='button'?'#f4f6ef':n.color;el.dataset.id=n.id;el.addEventListener('pointerdown',e=>{if(e.target!==el)return;state.selectedNode=n.id;dragNode={id:n.id,startX:e.clientX,startY:e.clientY,x:n.x,y:n.y};el.setPointerCapture(e.pointerId);$$('.ui-node').forEach(x=>x.classList.toggle('selected',x.dataset.id===n.id));renderInspector();updateJSON()});el.addEventListener('pointermove',e=>{if(!dragNode||dragNode.id!==n.id)return;const r=canvas.getBoundingClientRect();n.x=Math.max(0,Math.min(854-n.w,dragNode.x+(e.clientX-dragNode.startX)/r.width*854));n.y=Math.max(0,Math.min(480-n.h,dragNode.y+(e.clientY-dragNode.startY)/r.height*480));el.style.left=(n.x/854*100)+'%';el.style.top=(n.y/480*100)+'%';updateJSON()});el.addEventListener('pointerup',()=>{dragNode=null;persist()});el.addEventListener('click',e=>{e.stopPropagation();state.selectedNode=n.id;renderUI()});canvas.appendChild(el)});renderInspector();updateJSON()}
canvas.addEventListener('click',()=>{state.selectedNode=null;renderUI()});
function renderInspector(){const n=state.uiNodes.find(x=>x.id===state.selectedNode);const box=$('#uiInspector');if(!n){box.innerHTML='<div class="muted">Düzenlemek için bir bileşen seç.</div>';return}const roleOptions=Object.entries(ROLE_LABELS).map(([v,l])=>`<option value="${v}" ${n.role===v?'selected':''}>${l}</option>`).join('');box.innerHTML=`${n.type==='button'?`<label>Buton işlevi</label><select id="nodeRole">${roleOptions}</select>`:''}<label>Metin / etiket</label><input id="nodeLabel" value="${esc(n.label)}"><label>Genişlik</label><input id="nodeWidth" type="number" min="30" max="854" value="${n.w}"><label>Yükseklik</label><input id="nodeHeight" type="number" min="20" max="480" value="${n.h}"><label>Renk</label><input id="nodeColor" type="color" value="${n.color}"><label>X konumu</label><input id="nodeX" type="number" min="0" max="854" value="${Math.round(n.x)}"><label>Y konumu</label><input id="nodeY" type="number" min="0" max="480" value="${Math.round(n.y)}"><button class="outline-btn full-btn" id="deleteNode">Bileşeni sil</button>`;const nodeEl=()=>canvas.querySelector(`[data-id="${n.id}"]`);const bind=(id,key,convert=v=>v)=>$('#'+id).addEventListener('input',e=>{n[key]=convert(e.target.value);const el=nodeEl();if(el){if(key==='label')el.textContent=n.type==='player'?'♟':n.type==='image'?'▧ '+n.label:n.label;if(key==='color')el.style.color=n.color;if(key==='x')el.style.left=(n.x/854*100)+'%';if(key==='y')el.style.top=(n.y/480*100)+'%';if(key==='w')el.style.width=(n.w/854*100)+'%';if(key==='h')el.style.height=n.h+'px'}updateJSON();persist()});bind('nodeLabel','label');bind('nodeWidth','w',Number);bind('nodeHeight','h',Number);bind('nodeColor','color');bind('nodeX','x',Number);bind('nodeY','y',Number);if($('#nodeRole'))$('#nodeRole').onchange=e=>{n.role=e.target.value;if(n.role!=='custom')n.label=ROLE_LABELS[n.role];renderUI();persist()};$('#deleteNode').onclick=()=>{state.uiNodes=state.uiNodes.filter(x=>x.id!==n.id);state.selectedNode=null;renderUI();persist()}}
function layoutData(){return {schema:'swendly-client-layout/v2',canvas:{width:854,height:480,screen:'main_menu'},elements:state.uiNodes.map(n=>({id:n.id,type:n.type,role:n.role||undefined,text:n.label,position:{x:Math.round(n.x),y:Math.round(n.y)},size:{width:n.w,height:n.h},color:n.color}))}}
function updateJSON(){const out=$('#jsonOutput');if(out)out.textContent=JSON.stringify(layoutData(),null,2)}
$('#resetCanvas').onclick=()=>{state.uiNodes=[];state.selectedNode=null;renderUI();persist()};
$('#exportUI').onclick=async()=>{try{const out=new JSZip();if(uiPackageArchive){for(const [name,obj] of Object.entries(uiPackageArchive.files)){if(obj.dir)continue;const rel=name.startsWith(uiPackageRoot)?name.slice(uiPackageRoot.length):name;if(rel&&!rel.startsWith('/')&&!rel.startsWith('../')&&rel.toLowerCase()!=='manifest.json')out.file(rel,obj.async('uint8array'))}}const data=layoutData();out.file('swendly-ui-layout.json',JSON.stringify(data,null,2));out.file('ui/swendly_ui_layout.json',JSON.stringify({format_version:1,screen:'main_menu',elements:data.elements},null,2));let manifest=null;const old=uiPackageArchive?.file(uiPackageRoot+'manifest.json');if(old){try{manifest=JSON.parse(await old.async('text'))}catch(e){console.warn('UI manifest yenilenecek',e)}}if(!manifest||!manifest.header||!Array.isArray(manifest.modules)||!manifest.modules.length)manifest={format_version:2,header:{name:'SWENDLY Client UI',description:'UI layout created with SWENDLY Studio',version:[1,0,0],min_engine_version:[1,16,100]},modules:[{type:'resources',version:[1,0,0]}]};const ids=await freshExportUuids(1+manifest.modules.length);manifest.header.uuid=ids[0];manifest.modules=manifest.modules.map((m,i)=>({...m,uuid:ids[i+1]}));out.file('manifest.json',JSON.stringify(manifest,null,2));const blob=await out.generateAsync({type:'blob',compression:'DEFLATE'});downloadBlob(blob,'swendly-ui-client.mcpack');toast('UI paketi dışa aktarıldı · Yeni UUID oluşturuldu')}catch(e){console.error(e);toast('UI paketi oluşturulamadı')}};
$('#importUIPack').onclick=()=>$('#uiZipInput').click();$('#uiZipInput').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{uiPackageArchive=await JSZip.loadAsync(file);const names=Object.keys(uiPackageArchive.files);const root=names.find(n=>n.split('/').pop().toLowerCase()==='manifest.json');uiPackageRoot=root?root.slice(0,root.lastIndexOf('manifest.json')):'';const layout=names.find(n=>n.split('/').pop().toLowerCase()==='swendly-ui-layout.json');if(layout){const d=JSON.parse(await uiPackageArchive.file(layout).async('text'));state.uiNodes=(d.elements||[]).map(x=>({id:x.id||uuid(),type:x.type||'button',role:x.role||null,x:x.position?.x||0,y:x.position?.y||0,w:x.size?.width||150,h:x.size?.height||44,label:x.text||'Buton',color:x.color||'#d4f36a'}));state.selectedNode=null;renderUI();persist();toast('SWENDLY UI yerleşimi içe aktarıldı')}else{toast('Paket alındı. İçindeki orijinal UI dosyaları dışa aktarımda korunacak; görsel düzenleme için SWENDLY UI JSON gerekir.')}}catch(err){console.error(err);toast('UI paketi okunamadı. ZIP veya MCPACK seç.')}e.target.value=''};
$('#helpBtn').onclick=()=>toast('Projeler ve UI yerleşimi bu tarayıcıda saklanır. Vanilla sürüm listesi Mojang Bedrock Samples deposundan gelir.');
restore();renderProjects();renderUI();if(state.projects.length&&!state.packName)state.packName=state.projects.find(p=>p.id===state.activeProject)?.name||'';
