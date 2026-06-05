const DB_NAME = 'rcSetupsChromeDB';
const DB_VERSION = 1;
const STORE_SETUPS = 'setups';
const STORE_MEMORY = 'memory';
const fields = [
  'vehicleInput','trackInput','versionInput','frontRideHeight','rearRideHeight','frontDroop','rearDroop','frontCamber','rearCamber','frontToe','rearToe',
  'frontPiston','rearPiston','frontShockOil','rearShockOil','frontSpring','rearSpring','shockNotes','frontDiff','centreDiff','rearDiff','diffNotes',
  'frontSwayBar','rearSwayBar','tyre','compound','tyreNotes','condition','airTemp','trackTemp','dateInput','trackNotes','overallNotes'
];
const memoryMap = {
  vehicleInput:'vehicleList', trackInput:'trackList', frontPiston:'pistonList', rearPiston:'pistonList', frontShockOil:'shockOilList', rearShockOil:'shockOilList',
  frontSpring:'springList', rearSpring:'springList', frontDiff:'diffOilList', centreDiff:'diffOilList', rearDiff:'diffOilList', frontSwayBar:'swayList', rearSwayBar:'swayList',
  tyre:'tyreList', compound:'compoundList', condition:'conditionList'
};
let db;
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=e=>{const d=e.target.result;if(!d.objectStoreNames.contains(STORE_SETUPS)){d.createObjectStore(STORE_SETUPS,{keyPath:'id'});}if(!d.objectStoreNames.contains(STORE_MEMORY)){d.createObjectStore(STORE_MEMORY,{keyPath:'field'});}};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function tx(store,mode='readonly'){return db.transaction(store,mode).objectStore(store)}
function getAll(store){return new Promise((res,rej)=>{const r=tx(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function put(store,val){return new Promise((res,rej)=>{const r=tx(store,'readwrite').put(val);r.onsuccess=()=>res(val);r.onerror=()=>rej(r.error);});}
function del(store,key){return new Promise((res,rej)=>{const r=tx(store,'readwrite').delete(key);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);});}
function val(id){return document.getElementById(id).value.trim();}
function setVal(id,v){document.getElementById(id).value = v || '';}
function collect(){const data={id: crypto.randomUUID(), updatedAt:new Date().toISOString()}; fields.forEach(id=>data[id]=val(id)); return data;}
function apply(data){fields.forEach(id=>setVal(id,data[id]));}
async function rememberField(id){const value=val(id); if(!value) return; const field = sharedMemoryField(id); const existing = await getMemory(field); const values = Array.from(new Set([value,...existing])).slice(0,50); await put(STORE_MEMORY,{field,values}); await loadMemory();}
function sharedMemoryField(id){return ({rearPiston:'frontPiston',rearShockOil:'frontShockOil',rearSpring:'frontSpring',centreDiff:'frontDiff',rearDiff:'frontDiff',rearSwayBar:'frontSwayBar'})[id] || id;}
async function getMemory(field){return new Promise((res)=>{const r=tx(STORE_MEMORY).get(field);r.onsuccess=()=>res((r.result&&r.result.values)||[]);r.onerror=()=>res([]);});}
async function loadMemory(){const rows=await getAll(STORE_MEMORY); const byField=Object.fromEntries(rows.map(r=>[r.field,r.values])); Object.entries(memoryMap).forEach(([id,listId])=>{const field=sharedMemoryField(id);const list=document.getElementById(listId);if(!list) return; const values=byField[field]||[]; list.innerHTML=values.map(v=>`<option value="${escapeHtml(v)}"></option>`).join('');});}
function escapeHtml(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
async function saveSetup(newVersion=false){for (const id of Object.keys(memoryMap)) await rememberField(id); const data=collect(); if(!newVersion && window.currentSetupId) data.id=window.currentSetupId; if(newVersion){const base=val('versionInput')||'Version'; data.versionInput = base.includes('Copy') ? base : `${base} Copy`; setVal('versionInput', data.versionInput);} await put(STORE_SETUPS,data); window.currentSetupId=data.id; await renderSaved(); toast(newVersion?'Saved as new version':'Setup saved');}
async function renderSaved(){const list=document.getElementById('savedList'); const rows=(await getAll(STORE_SETUPS)).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)); if(!rows.length){list.innerHTML='<p class="empty">No saved setups yet.</p>'; return;} list.innerHTML=''; rows.forEach(row=>{const btn=document.createElement('button');btn.className='saved-item';btn.innerHTML=`<strong>${escapeHtml(row.vehicleInput||'Unnamed vehicle')} · ${escapeHtml(row.versionInput||'Setup')}</strong><span>${escapeHtml(row.trackInput||'No track')} · ${new Date(row.updatedAt).toLocaleString()}</span>`;btn.onclick=()=>{apply(row);window.currentSetupId=row.id;toast('Loaded setup');};btn.oncontextmenu=async e=>{e.preventDefault(); if(confirm('Delete this setup?')){await del(STORE_SETUPS,row.id); await renderSaved();}};list.appendChild(btn);});}
async function shareSetup(){const data=collect(); const title=`${data.vehicleInput||'RC Setup'} ${data.versionInput||''}`.trim(); const text=`${title}\nTrack: ${data.trackInput||''}\nTyres: ${data.tyre||''} ${data.compound||''}\nDiffs: F ${data.frontDiff||''} / C ${data.centreDiff||''} / R ${data.rearDiff||''}`; if(navigator.share){try{await navigator.share({title,text});}catch(e){}} else {await navigator.clipboard.writeText(text); toast('Setup copied to clipboard');}}
async function exportBackup(){const setups=await getAll(STORE_SETUPS); const memory=await getAll(STORE_MEMORY); const blob=new Blob([JSON.stringify({setups,memory},null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='rc-setups-backup.json'; a.click(); URL.revokeObjectURL(a.href);}
function toast(msg){let t=document.getElementById('toast'); if(!t){t=document.createElement('div'); t.id='toast'; Object.assign(t.style,{position:'fixed',left:'50%',bottom:'84px',transform:'translateX(-50%)',background:'#151522',color:'#fff',padding:'10px 14px',borderRadius:'999px',fontWeight:'900',fontSize:'13px',zIndex:99}); document.body.appendChild(t);} t.textContent=msg; t.hidden=false; clearTimeout(window.toastTimer); window.toastTimer=setTimeout(()=>t.hidden=true,1500);}
let deferredPrompt; window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const b=document.getElementById('installBtn');b.hidden=false;b.onclick=async()=>{b.hidden=true;deferredPrompt.prompt();deferredPrompt=null;};});
async function init(){db=await openDB(); if(!val('dateInput')) setVal('dateInput', new Date().toISOString().slice(0,10)); await loadMemory(); await renderSaved(); document.getElementById('saveBtn').onclick=()=>saveSetup(false); document.getElementById('versionBtn').onclick=()=>saveSetup(true); document.getElementById('printBtn').onclick=()=>window.print(); document.getElementById('shareBtn').onclick=shareSetup; document.getElementById('exportJsonBtn').onclick=exportBackup; document.getElementById('rememberVehicleBtn').onclick=()=>rememberField('vehicleInput'); Object.keys(memoryMap).forEach(id=>{document.getElementById(id).addEventListener('change',()=>rememberField(id));}); if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');}
init().catch(err=>alert('App failed to start: '+err.message));

// ---- Editable factory setup sheet PDF auto-fill ----
// This works with manufacturer PDFs that contain editable AcroForm fields.
// It cannot automatically fill a flat/scanned PDF unless fillable fields are added first.
let selectedFactoryPdfBytes = null;
let selectedFactoryPdfName = '';

const pdfAliases = {
  vehicleInput: ['vehicle','car','model','buggy','truggy','chassis'],
  trackInput: ['track','trackname','venue'],
  versionInput: ['version','setupversion','setupname'],
  dateInput: ['date'],
  condition: ['condition','trackcondition','grip','surface'],
  airTemp: ['airtemp','airtemperature','temperature','ambienttemp'],
  trackTemp: ['tracktemp','tracktemperature'],

  frontRideHeight: ['frontrideheight','frh','rideheightfront','rideheightf','frontheight'],
  rearRideHeight: ['rearrideheight','rrh','rideheightrear','rideheightr','rearheight'],
  frontDroop: ['frontdroop','fdroop','droopfront','droopf'],
  rearDroop: ['reardroop','rdroop','drooprear','droopr'],
  frontCamber: ['frontcamber','fcamber','camberfront','camberf'],
  rearCamber: ['rearcamber','rcamber','camberrear','camberr'],
  frontToe: ['fronttoe','ftoe','toefront','toef'],
  rearToe: ['reartoe','rtoe','toerear','toer'],

  frontPiston: ['frontpiston','fpiston','pistonfront','pistonf'],
  rearPiston: ['rearpiston','rpiston','pistonrear','pistonr'],
  frontShockOil: ['frontshockoil','frontoil','foil','shockoilfront','shockoilf'],
  rearShockOil: ['rearshockoil','rearoil','roil','shockoilrear','shockoilr'],
  frontSpring: ['frontspring','fspring','springfront','springf'],
  rearSpring: ['rearspring','rspring','springrear','springr'],
  shockNotes: ['shocknotes','shocksnotes','shocknote','shocksnote'],

  frontDiff: ['frontdiff','frontdiffoil','fdiff','difffront','frontdifferential'],
  centreDiff: ['centrediff','centerdiff','centrediffoil','centerdiffoil','cdiff','diffcentre','diffcenter','centredifferential','centerdifferential'],
  rearDiff: ['reardiff','reardiffoil','rdiff','diffrear','reardifferential'],
  diffNotes: ['diffnotes','differentialnotes','diffnote'],

  frontSwayBar: ['frontswaybar','frontbar','fsway','swaybarfront','antirollbarfront'],
  rearSwayBar: ['rearswaybar','rearbar','rsway','swaybarrear','antirollbarrear'],
  tyre: ['tyre','tire','tyres','tires','tyrechoice','tirechoice'],
  compound: ['compound','tyrecompound','tirecompound'],
  tyreNotes: ['tyrenotes','tirenotes','tyrenote','tirenote'],
  trackNotes: ['tracknotes','tracknote','conditionnotes'],
  overallNotes: ['notes','overallnotes','comments','setupnotes']
};
function normPdfName(name){return String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'');}
function appValueFor(fieldId){return val(fieldId);}
function pdfStatus(message, mode=''){const el=document.getElementById('pdfStatus'); if(!el) return; el.textContent=message; el.className='pdf-status '+mode;}
function matchAppField(pdfFieldName){
  const n=normPdfName(pdfFieldName);
  for(const [appField, aliases] of Object.entries(pdfAliases)){
    if(aliases.some(a => n === a || n.includes(a))) return appField;
  }
  return null;
}
async function readSelectedFactoryPdf(file){
  if(!file){selectedFactoryPdfBytes=null; selectedFactoryPdfName=''; pdfStatus('No PDF selected.'); return;}
  selectedFactoryPdfBytes = await file.arrayBuffer();
  selectedFactoryPdfName = file.name;
  pdfStatus(`Selected: ${file.name}\nTap “Check PDF Fields” to see whether it is editable.`, 'ok');
}
async function inspectFactoryPdf(){
  if(!selectedFactoryPdfBytes){pdfStatus('Please choose an editable factory setup PDF first.', 'warn'); return;}
  if(!window.PDFLib){pdfStatus('PDF tools are not loaded. Open this in Chrome with internet access once, then try again.', 'warn'); return;}
  try{
    const pdfDoc = await PDFLib.PDFDocument.load(selectedFactoryPdfBytes);
    const form = pdfDoc.getForm();
    const names = form.getFields().map(f => f.getName());
    if(!names.length){pdfStatus('This PDF has no editable form fields. It needs to be a fillable PDF before the app can auto-fill it.', 'warn'); return;}
    const preview = names.slice(0,40).map(n => `${n}${matchAppField(n)?'  ✓':''}`).join('\n');
    pdfStatus(`Editable fields found: ${names.length}\n✓ = field likely auto-mapped\n\n${preview}${names.length>40?'\n...':''}`, 'ok');
  }catch(err){pdfStatus('Could not read this PDF: '+err.message, 'warn');}
}
async function fillFactoryPdf(){
  if(!selectedFactoryPdfBytes){pdfStatus('Please choose an editable factory setup PDF first.', 'warn'); return;}
  if(!window.PDFLib){pdfStatus('PDF tools are not loaded. Open this in Chrome with internet access once, then try again.', 'warn'); return;}
  try{
    const pdfDoc = await PDFLib.PDFDocument.load(selectedFactoryPdfBytes);
    const form = pdfDoc.getForm();
    const pdfFields = form.getFields();
    let filled=0, skipped=0;
    for(const field of pdfFields){
      const pdfName = field.getName();
      const appField = matchAppField(pdfName);
      if(!appField){skipped++; continue;}
      const value = appValueFor(appField);
      if(!value){skipped++; continue;}
      try{
        const type = field.constructor && field.constructor.name;
        if(type && type.includes('TextField')) field.setText(value);
        else if(field.setText) field.setText(value);
        else { skipped++; continue; }
        filled++;
      }catch(e){ skipped++; }
    }
    if(!filled){pdfStatus('No matching editable PDF fields were filled. Use “Check PDF Fields” and make sure the PDF field names match setup terms like Front Ride Height, Front Droop, Front Camber, etc.', 'warn'); return;}
    form.updateFieldAppearances();
    const out = await pdfDoc.save();
    const blob = new Blob([out], {type:'application/pdf'});
    const a = document.createElement('a');
    const vehicle = val('vehicleInput') || 'RC-Setup';
    const version = val('versionInput') || 'Filled';
    a.href = URL.createObjectURL(blob);
    a.download = `${vehicle}-${version}-factory-sheet.pdf`.replace(/[^a-z0-9._-]+/gi,'-');
    a.click();
    URL.revokeObjectURL(a.href);
    pdfStatus(`Filled ${filled} field(s) and downloaded the completed factory sheet.`, 'ok');
  }catch(err){pdfStatus('Could not fill this PDF: '+err.message, 'warn');}
}
function clearFactoryPdf(){
  const input=document.getElementById('factoryPdfInput'); if(input) input.value='';
  selectedFactoryPdfBytes=null; selectedFactoryPdfName=''; pdfStatus('No PDF selected.');
}
window.addEventListener('DOMContentLoaded',()=>{
  const pdfInput=document.getElementById('factoryPdfInput');
  if(pdfInput) pdfInput.addEventListener('change',e=>readSelectedFactoryPdf(e.target.files[0]));
  const fillBtn=document.getElementById('fillFactoryPdfBtn'); if(fillBtn) fillBtn.onclick=fillFactoryPdf;
  const inspectBtn=document.getElementById('inspectPdfBtn'); if(inspectBtn) inspectBtn.onclick=inspectFactoryPdf;
  const clearBtn=document.getElementById('clearPdfBtn'); if(clearBtn) clearBtn.onclick=clearFactoryPdf;
});
