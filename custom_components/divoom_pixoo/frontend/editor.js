/* Pixoo 64 Enhanced – local, dependency-free Home Assistant panel. */
const clone = value => JSON.parse(JSON.stringify(value));
const clamp = (value, low, high) => Math.max(low, Math.min(high, Number(value) || 0));
const pair = (v, lo, hi) => Array.isArray(v) && v.length === 2 &&
  v.every(n => Number.isInteger(n) && n >= lo && n <= hi);
const rgb = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isInteger(n) && n >= 0 && n <= 255);
const hex = v => '#' + (rgb(v) ? v : [255,255,255]).map(n => n.toString(16).padStart(2,'0')).join('');
const fromHex = v => [1,3,5].map(i => parseInt(v.slice(i,i+2),16));
const graphic = p => ['components','custom'].includes(String(p?.page_type).toLowerCase());
const clock = p => String(p?.page_type).toLowerCase() === 'clock';
const embedded = c => c?.type==='image' && typeof c.image_data==='string' && Object.keys(c).every(k=>['type','position','image_data'].includes(k));
const widget = c => ['progress','gauge'].includes(c?.type);
const sized = c => c?.type==='rectangle'||widget(c);
const editable = c => pair(c?.position,0,63) && (embedded(c) || rgb(c?.color) &&
  (c.type === 'text' && typeof c.content === 'string' ||
   sized(c) && pair(c.size,1,64) && c.position.every((v,i)=>v+c.size[i]<=64) &&
   (c.filled === undefined || typeof c.filled === 'boolean')));
const solar = p => String(p?.page_type).toLowerCase() === 'pv';
const templated = v => typeof v==='string' && /\{[{%]/.test(v);
const disabled = p => p?.enabled!==undefined && !templated(p.enabled) && !['true','yes','1','on'].includes(String(p.enabled).toLowerCase());
const solarFields = [['power','Solar generation'],['storage','Battery charge (%)'],['discharge','Battery power'],['powerhousetotal','House consumption'],['vomNetz','Grid power'],['time','Time']];
const pageLabel = (p,i) => `${i+1}. ${p?.name || (clock(p) ? 'Clock' : graphic(p) ? 'Graphic' : solar(p) ? 'Solar' : p?.page_type || 'Unknown')}${disabled(p)?' (disabled)':''}`;
// Templates use original sample layouts and no household entity IDs.
const templateText=(content,x,y,color=[255,255,255],align='left',font='PICO_8')=>({type:'text',content,position:[x,y],color,align,font});
const templateBar=(x,y,w,h,value,color)=>({type:'progress',position:[x,y],size:[w,h],value,min:0,max:100,color,background:[30,36,44]});
const templates={
  'Time & date':()=>[templateText("{{ now().strftime('%H:%M') }}",32,10,[100,215,255],'center','ELEVEN_PIX'),templateText("{{ now().strftime('%d %b') }}",32,31,[255,255,255],'center'),templateText("{{ now().strftime('%a') }}",32,46,[155,175,195],'center')],
  'Energy overview (sample)':()=>[templateText('ENERGY',32,3,[255,206,75],'center'),templateText('SAMPLE',32,13,[155,175,195],'center'),templateText('POWER',4,25,[255,255,255]),templateBar(4,35,56,7,0,[255,206,75]),templateText('SET ENTITY',32,48,[155,175,195],'center')],
  'Room status (sample)':()=>[templateText('ROOM',32,3,[100,215,255],'center'),templateText('TEMP',4,18),templateText('-- C',60,18,[100,215,255],'right'),templateText('HUMIDITY',4,35),templateBar(4,46,56,8,0,[100,215,255])]
};
const make = (tag, text, cls) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; };

class PixooEnhancedEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.entries=[]; this.entry=null; this.pages=[]; this.pageIndex=0; this.componentIndex=-1;
    this.dirty=false; this.busy=false; this.loaded=false; this.status=''; this.drag=null;
    this.undoStack=[];this.redoStack=[];this.lastDraft='[]';this.grid=false;this.snap=false;this.clean=false;this.previewTick=null;this.previewCache=null;this.previewTimer=null;this.previewSerial=0;this.previewPending=false;this.previewAt=0;
    this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;background:var(--primary-background-color,#10151b);color:var(--primary-text-color,#e8eef4);min-height:100%;font:14px var(--paper-font-body1_-_font-family,system-ui,sans-serif)}
        *{box-sizing:border-box} button,input,select,textarea{font:inherit;color:inherit}
        .header{display:flex;align-items:center;gap:12px;padding:12px 20px;background:var(--app-header-background-color,var(--card-background-color,#18212c));border-bottom:1px solid var(--divider-color,#36404b)}
        h1{font-size:21px;margin:0;font-weight:600}.header select{margin-left:auto;width:min(32vw,320px);max-width:40%}.header button{flex-shrink:0}
        .wrap{max-width:1600px;margin:auto;padding:16px;display:grid;grid-template-columns:240px minmax(270px,1fr) minmax(260px,360px);gap:16px;align-items:start}
        .card{background:var(--card-background-color,#1b2531);border:1px solid var(--divider-color,#405063);border-radius:14px;padding:16px;min-width:0}
        h2{font-size:15px;font-weight:600;margin:0 0 14px}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.stack{display:grid;gap:9px}
        button{border:1px solid var(--divider-color,#465366);background:transparent;border-radius:8px;padding:9px 12px;cursor:pointer}
        button:hover{background:var(--secondary-background-color,#344253)}button:disabled{opacity:.4;cursor:not-allowed}
        button.primary{background:var(--primary-color,#039be5);color:var(--text-primary-color,#fff);border:none;font-weight:600}
        button.active{border-color:var(--primary-color,#00b7df);box-shadow:inset 3px 0 var(--primary-color,#00b7df);background:var(--secondary-background-color,#273645)}
        button.item{display:block;width:100%;text-align:left;overflow-wrap:anywhere}.muted{color:var(--secondary-text-color,#aab6c7);font-size:12px;line-height:1.4}
        .screen{background:#080b10;border:10px solid #202731;border-radius:12px;width:min(100%,580px);aspect-ratio:1;margin:12px auto 18px;box-shadow:0 4px 18px #0005}
        canvas{width:100%;height:100%;display:block;image-rendering:pixelated;touch-action:none;cursor:crosshair}
        label{display:grid;gap:5px;font-size:12px;color:var(--secondary-text-color,#b2becb)}
        input,select,textarea{width:100%;padding:8px;background:var(--secondary-background-color,#263341);border:1px solid var(--divider-color,#415367);border-radius:7px;color:var(--primary-text-color,#fff)}
        input[type=color]{padding:2px;height:36px}input[type=checkbox]{width:auto}textarea{resize:vertical;min-height:65px}
        .cols{display:grid;grid-template-columns:1fr 1fr;gap:8px}.status{max-width:1600px;margin:auto;padding:0 20px 20px;min-height:24px;font-size:13px;overflow-wrap:anywhere}
        .section{border-top:1px solid var(--divider-color,#405063);padding-top:14px;margin-top:14px}.right{display:grid;gap:12px}
        @media(max-width:1000px){.wrap{grid-template-columns:190px minmax(230px,1fr)}.right{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:600px){.header{padding:10px;gap:6px}.header h1{font-size:17px}.wrap{padding:10px;grid-template-columns:1fr}.right{grid-column:auto;grid-template-columns:1fr}.screen{max-width:350px}}
      </style>
      <div class="header"><ha-menu-button id="menu"></ha-menu-button><h1>Pixoo Editor</h1><select id="devices" aria-label="Pixoo device"></select><button class="primary" id="save">Save</button></div>
      <main class="wrap">
        <section class="card"><h2>Pages</h2><div class="stack" id="pages"></div>
          <div class="row section"><button id="addGraphic">+ Graphic</button><button id="addClock">+ Clock</button><button id="addSolar">+ Solar</button></div>
          <div class="row" style="margin-top:8px"><button id="upPage" title="Move page up">↑</button><button id="downPage" title="Move page down">↓</button><button id="deletePage">Remove</button><button id="duplicatePage">Duplicate</button></div>
          <div class="row section"><button id="undo">Undo</button><button id="redo">Redo</button></div>
          <div class="row"><button id="importPages">Import JSON</button><button id="exportPages">Export JSON</button></div>
          <input id="importFile" type="file" accept=".json,application/json" hidden>
          <div class="stack section"><label>Starter layout<select id="template" aria-label="Starter layout"></select></label><button id="addTemplate">Add layout</button>
          <div class="row"><button id="importTemplate">Import page</button><button id="exportTemplate">Export page</button></div>
          <input id="templateFile" type="file" accept=".json,application/json" hidden><span class="muted">Templates append a disabled draft; configure sample values before enabling.</span></div>
          <button id="reload" style="margin-top:12px;width:100%">Reload settings</button>
        </section>
        <section class="card">
          <div class="row" style="justify-content:space-between"><h2 style="margin:0">Display preview</h2><span class="muted">64 × 64 pixels</span></div>
          <div class="screen"><canvas id="canvas" width="64" height="64" tabindex="0" aria-label="64 by 64 display preview; use arrow keys to move selected element"></canvas></div>
          <div class="row"><button id="addText">+ Text</button><button id="addRect">+ Rectangle</button><button id="addImage">+ Image</button><button id="addProgress">+ Bar</button><button id="addGauge">+ Gauge</button><button id="grid">Pixel grid</button><button id="snap" aria-pressed="false">Snap to 8px</button><button id="clean" aria-pressed="false">Clean preview</button><button id="refreshPreview">Refresh preview</button><button id="show">Show saved page</button></div><input id="imageFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
          <p class="muted">Drag elements or use arrow keys on the canvas (Shift for 8 pixels). Built-in clocks and some advanced pages are illustrative or unavailable. <span id='previewStatus'></span></p>
        </section>
        <aside class="right"><section class="card"><h2>Page settings</h2><div id="pageSettings" class="stack"></div></section>
        <section class="card"><h2>Elements</h2><div id="elements" class="stack"></div><div id="properties" class="stack section"></div></section></aside>
      </main><div class="status" id="status" role="status" aria-live="polite"></div>`;
    this.$=id=>this.shadowRoot.getElementById(id);
    const click=(id,fn)=>this.$(id).addEventListener('click',fn);
    click('save',()=>this.save());
    click('duplicatePage',()=>{if(this.page){const p=clone(this.page);p.name=((p.name||String(p.page_type))+' copy').slice(0,80);this.addPage(p);}});
    click('undo',()=>this.restoreHistory(this.undoStack,this.redoStack));click('redo',()=>this.restoreHistory(this.redoStack,this.undoStack));
    click('grid',()=>{this.grid=!this.grid;this.$('grid').classList.toggle('active',this.grid);this.draw();});
    click('show',()=>this.showSaved());
    click('snap',()=>{this.snap=!this.snap;this.$('snap').classList.toggle('active',this.snap);this.$('snap').setAttribute('aria-pressed',String(this.snap));});
    click('clean',()=>{this.clean=!this.clean;this.$('clean').classList.toggle('active',this.clean);this.$('clean').setAttribute('aria-pressed',String(this.clean));this.draw();});
    click('refreshPreview',()=>{this.previewAt=0;this.previewFailedKey=null;this.draw();});
    for(const name of Object.keys(templates)){const option=make('option',name);option.value=name;this.$('template').append(option);}
    click('addTemplate',()=>{const name=this.$('template').value;if(Object.hasOwn(templates,name))this.addPage({page_type:'components',name,enabled:false,duration:15,components:templates[name]()});});
    click('importTemplate',()=>this.$('templateFile').click());this.$('templateFile').onchange=()=>this.importTemplate(this.$('templateFile').files[0]);
    click('exportTemplate',()=>this.exportTemplate());
    click('addImage',()=>this.$('imageFile').click());this.$('imageFile').onchange=()=>this.importImage(this.$('imageFile').files[0]);
    click('importPages',()=>this.$('importFile').click());this.$('importFile').onchange=()=>this.importPages(this.$('importFile').files[0]);
    click('exportPages',()=>this.exportPages());
    click('reload',()=>{if(!this.dirty||confirm('Discard unsaved display edits?'))this.load();});
    click('addGraphic',()=>this.addPage({page_type:'components',duration:15,enabled:true,components:[]}));
    click('addClock',()=>this.addPage({page_type:'clock',id:182,duration:15,enabled:true}));
    click('addSolar',()=>this.addPage({page_type:'PV',enabled:false,duration:15,power:'',storage:'',discharge:'',powerhousetotal:'',vomNetz:'',time:"{{ now().strftime('%H:%M') }}"}));
    click('upPage',()=>this.movePage(-1)); click('downPage',()=>this.movePage(1));
    click('deletePage',()=>{if(this.page&&confirm('Remove this page from the draft?')){this.pages.splice(this.pageIndex,1);this.pageIndex=Math.max(0,this.pageIndex-1);this.componentIndex=-1;this.changed();this.render();}});
    click('addText',()=>this.addComponent({type:'text',content:'Hello',font:'PICO_8',position:[4,8],color:[255,255,255]}));
    for(const [id,type,size] of [['addProgress','progress',[48,6]],['addGauge','gauge',[48,24]]])click(id,()=>this.addComponent({type,position:[8,20],size,color:[0,200,140],background:[35,35,35],value:50,min:0,max:100}));
    click('addRect',()=>this.addComponent({type:'rectangle',position:[4,32],size:[32,12],color:[0,180,140],filled:true}));
    this.$('devices').addEventListener('change',e=>{if(this.dirty&&!confirm('Discard unsaved changes and switch device?')){e.target.value=this.entry.entry_id;return;}this.selectEntry(e.target.value);});
    const canvas=this.$('canvas');
    canvas.addEventListener('pointerdown',e=>this.pointerDown(e));canvas.addEventListener('pointermove',e=>this.pointerMove(e));
    canvas.addEventListener('keydown',e=>this.keyMove(e));
    canvas.addEventListener('pointerup',()=>this.endDrag());canvas.addEventListener('pointercancel',()=>this.endDrag());
  }
  set hass(hass){this._hass=hass;this.$('menu').hass=hass;if(this.isConnected&&!this.loaded&&!this.busy)this.load();else this.draw();}
  set narrow(v){this.$('menu').narrow=v;}
  connectedCallback(){if(this._hass&&!this.loaded&&!this.busy)this.load();if(this.previewTick===null)this.previewTick=setInterval(()=>{if(!document.hidden&&this.isConnected&&!this.drag)this.draw();},10000);}
  disconnectedCallback(){clearInterval(this.previewTick);this.previewTick=null;clearTimeout(this.previewTimer);this.previewSerial++;this.previewPending=false;}
  get page(){return this.pages[this.pageIndex];}
  get component(){return graphic(this.page)?this.page.components?.[this.componentIndex]:null;}
  get ready(){return !!this.entry&&!this.busy;}
  setStatus(s){this.status=s;this.$('status').textContent=s;}
  remember(){const now=JSON.stringify(this.pages);if(now!==this.lastDraft){this.undoStack.push(this.lastDraft);if(this.undoStack.length>60)this.undoStack.shift();this.redoStack=[];this.lastDraft=now;}}
  changed(){if(!this.drag)this.remember();this.dirty=JSON.stringify(this.pages)!==JSON.stringify(this.entry?.pages||[]);this.setStatus(this.dirty?'Unsaved changes':'Configuration unchanged');this.buttons();this.draw();}
  restoreHistory(from,to){if(!this.ready||!from.length)return;to.push(JSON.stringify(this.pages));this.pages=JSON.parse(from.pop());this.lastDraft=JSON.stringify(this.pages);this.pageIndex=Math.max(0,Math.min(this.pageIndex,this.pages.length-1));this.componentIndex=-1;this.dirty=this.lastDraft!==JSON.stringify(this.entry.pages);this.setStatus(this.dirty?'Unsaved changes':'Configuration unchanged');this.render();}
  buttons(){
    this.shadowRoot.querySelector('.wrap').inert=this.busy;
    this.$('save').disabled=!this.ready||!this.dirty;
    this.$('reload').disabled=this.busy;
    for(const id of ['addGraphic','addClock','addSolar','devices'])this.$(id).disabled=!this.ready;
    this.$('addGraphic').disabled=!this.ready||this.pages.length>=64;
    this.$('addClock').disabled=this.$('addGraphic').disabled;
    this.$('addSolar').disabled=this.$('addGraphic').disabled;
    this.$('deletePage').disabled=!this.ready||!this.page;
    this.$('upPage').disabled=!this.ready||this.pageIndex<=0;
    this.$('downPage').disabled=!this.ready||this.pageIndex>=this.pages.length-1;
    this.$('addText').disabled=!this.ready||!graphic(this.page)||!Array.isArray(this.page.components)||this.page.components.length>=100;
    this.$('addRect').disabled=this.$('addText').disabled;this.$('addImage').disabled=this.$('addText').disabled;this.$('addProgress').disabled=this.$('addText').disabled;this.$('addGauge').disabled=this.$('addText').disabled;
    this.$('duplicatePage').disabled=!this.ready||!this.page||this.pages.length>=64;
    this.$('undo').disabled=!this.ready||!this.undoStack.length;this.$('redo').disabled=!this.ready||!this.redoStack.length;
    this.$('show').disabled=!this.ready||!this.page||this.dirty;
    this.$('importPages').disabled=!this.ready;this.$('exportPages').disabled=!this.ready;
    this.$('addTemplate').disabled=!this.ready||this.pages.length>=64;this.$('template').disabled=this.$('addTemplate').disabled;
    this.$('importTemplate').disabled=this.$('addTemplate').disabled;this.$('exportTemplate').disabled=!this.ready||!graphic(this.page);
    this.$('refreshPreview').disabled=!this.ready||!(graphic(this.page)||solar(this.page));
  }
  async load(){
    this.busy=true;this.buttons();this.setStatus('Loading Pixoo settings…');
    try{
      this.entries=await this._hass.callWS({type:'divoom_pixoo/editor/list'});
      this.loaded=true;const selected=this.entries.find(e=>e.entry_id===this.entry?.entry_id)||this.entries[0];
      this.$('devices').replaceChildren(...this.entries.map(e=>{const n=make('option',e.title);n.value=e.entry_id;return n;}));
      if(selected){this.selectEntry(selected.entry_id);this.setStatus('Configuration loaded');}
      else{this.entry=null;this.pages=[];this.dirty=false;this.render();this.setStatus('No Pixoo devices configured. Add one in Devices & services.');}
    }catch(e){this.loaded=true;this.setStatus(`Unable to load: ${e.message||e}`);}
    finally{this.busy=false;this.buttons();this.draw();}
  }
  selectEntry(id){
    this.entry=this.entries.find(e=>e.entry_id===id)||null;
    this.pages=clone(this.entry?.pages||[]);this.pageIndex=0;this.componentIndex=-1;this.dirty=false;this.undoStack=[];this.redoStack=[];this.lastDraft=JSON.stringify(this.pages);this.previewCache=null;
    this.$('devices').value=id;this.setStatus('Configuration loaded');this.render();
  }
  async save(){
    if(!this.ready||!this.dirty)return;
    this.busy=true;this.buttons();this.setStatus('Saving pages…');
    try{
      const result=await this._hass.callWS({type:'divoom_pixoo/editor/save',entry_id:this.entry.entry_id,revision:this.entry.revision,pages:clone(this.pages)});
      this.entry.pages=clone(this.pages);this.entry.revision=result.revision;this.dirty=false;
      this.setStatus('Saved. Allow the integration a moment to reload its pages.');
    }catch(e){this.setStatus(`Not saved: ${e.message||e}. Your draft remains here.`);}
    finally{this.busy=false;this.buttons();this.draw();}
  }
  async showSaved(){if(!this.ready||this.dirty||!this.page)return;this.busy=true;this.buttons();try{await this._hass.callWS({type:'divoom_pixoo/editor/show',entry_id:this.entry.entry_id,revision:this.entry.revision,index:this.pageIndex});this.setStatus('Page sent to display. Automatic rotation will resume.');}catch(e){this.setStatus('Unable to show page: '+(e.message||e));}finally{this.busy=false;this.buttons();this.draw();}}
  async importImage(file){this.$('imageFile').value='';if(!file||!this.ready||!graphic(this.page))return;if(file.size>5*1024*1024){this.setStatus('Choose an image smaller than 5 MB.');return;}const page=this.page;try{const image=await createImageBitmap(file);const scale=Math.min(1,64/image.width,64/image.height);const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();if(this.page!==page||!this.ready)return;this.addComponent({type:'image',position:[0,0],image_data:canvas.toDataURL('image/png').split(',')[1]});}catch(e){this.setStatus('Unable to read image: '+(e.message||e));}}
  async importPages(file){this.$('importFile').value='';if(!file||!this.ready)return;if(file.size>512*1024){this.setStatus('JSON file exceeds 512 KiB.');return;}try{const data=JSON.parse(await file.text());const pages=Array.isArray(data)?data:data.pages;if(!Array.isArray(pages)||pages.length>64||pages.some(p=>!p||typeof p!=='object'||typeof p.page_type!=='string'||(p.components!==undefined&&(!Array.isArray(p.components)||p.components.length>100||p.components.some(c=>!c||typeof c!=='object')))))throw Error('Invalid page structure');if(!confirm('Replace the current draft with the imported pages? Nothing is saved yet.'))return;this.pages=clone(pages);this.pageIndex=0;this.componentIndex=-1;this.changed();this.render();}catch(e){this.setStatus('Import failed: '+(e.message||e));}}
  exportPages(){const url=URL.createObjectURL(new Blob([JSON.stringify({format:'pixoo-pages-v1',pages:this.pages},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='pixoo-pages.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  async importTemplate(file){
    this.$('templateFile').value='';if(!file||!this.ready||this.pages.length>=64)return;
    if(file.size>512*1024){this.setStatus('Page exceeds 512 KiB.');return;}
    const entryId=this.entry.entry_id;
    try{const payload=JSON.parse(await file.text()),p=payload.format==='pixoo-page-v1'?payload.page:null;
      if(!graphic(p)||!Array.isArray(p.components)||p.components.length>100||p.components.some(c=>!c||typeof c!=='object'||Array.isArray(c)))throw Error('Choose an exported graphic page.');
      if(!this.ready||this.entry.entry_id!==entryId)return;
      this.addPage({...clone(p),enabled:false});
    }catch(e){this.setStatus('Page import failed: '+(e.message||e));}
  }
  exportTemplate(){
    if(!this.ready||!graphic(this.page))return;
    const url=URL.createObjectURL(new Blob([JSON.stringify({format:'pixoo-page-v1',page:this.page},null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='pixoo-page.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  addPage(p){if(!this.ready||this.pages.length>=64)return;this.pages.push(p);this.pageIndex=this.pages.length-1;this.componentIndex=-1;this.changed();this.render();}
  movePage(delta){const n=this.pageIndex+delta;if(!this.ready||n<0||n>=this.pages.length)return;[this.pages[n],this.pages[this.pageIndex]]=[this.pages[this.pageIndex],this.pages[n]];this.pageIndex=n;this.changed();this.render();}
  addComponent(c){if(!this.ready||!graphic(this.page)||!Array.isArray(this.page.components)||this.page.components.length>=100)return;this.page.components.push(c);this.componentIndex=this.page.components.length-1;this.changed();this.render();}
  field(parent,label,value,kind,handler,opts={}){
    const l=make('label',label);const n=make(kind==='textarea'?'textarea':kind==='select'?'select':'input');
    if(kind==='select'){for(const item of opts.options||[]){const op=make('option',item);op.value=item;n.append(op);}}
    else if(kind!=='textarea')n.type=kind;
    if(kind==='checkbox')n.checked=!!value;else n.value=value??'';
    for(const k of ['min','max','step','maxLength','placeholder','list'])if(opts[k]!==undefined)n[k==='list'?'id':k]=opts[k];
    if(opts.list){n.removeAttribute('id');n.setAttribute('list',opts.list);}
    n.disabled=this.busy;
    n.addEventListener(kind==='checkbox'||kind==='select'||kind==='number'?'change':'input',()=>handler(kind==='checkbox'?n.checked:kind==='number'?Number(n.value):n.value,n));
    l.append(n);parent.append(l);return n;
  }
  render(){
    const pages=this.$('pages');pages.replaceChildren();
    this.pages.forEach((p,i)=>{const b=make('button',pageLabel(p,i),'item'+(i===this.pageIndex?' active':''));b.addEventListener('click',()=>{this.pageIndex=i;this.componentIndex=-1;this.render();});pages.append(b);});
    if(!this.pages.length)pages.append(make('p','No pages yet. Add a graphic, clock or solar page.','muted'));
    this.renderSettings();this.renderElements();this.buttons();this.draw();
  }
  renderSettings(){
    const el=this.$('pageSettings');el.replaceChildren();const p=this.page;if(!p)return;
    this.field(el,'Page name',p.name||'','text',v=>{p.name=v;this.changed();this.$('pages').children[this.pageIndex].textContent=pageLabel(p,this.pageIndex);},{maxLength:80,placeholder:'Optional name'});
    const changed=()=>{this.changed();this.$('pages').children[this.pageIndex].textContent=pageLabel(p,this.pageIndex);};
    if(templated(p.enabled)){
      el.append(make('p','Existing enable template preserved.','muted'));
      const off=make('button','Disable page');off.onclick=()=>{if(confirm('Replace the enable template with a disabled setting? You can undo this before saving.')){p.enabled=false;changed();this.renderSettings();}};el.append(off);
    }else this.field(el,'Enabled',!disabled(p),'checkbox',v=>{p.enabled=v;changed();this.renderSettings();});
    if(templated(p.duration))el.append(make('p','Existing duration template preserved.','muted'));
    else this.field(el,'Duration (seconds)',p.duration??this.entry?.scan_interval??15,'number',(v,n)=>{p.duration=Math.round(clamp(v,1,9999));n.value=p.duration;this.changed();},{min:1,max:9999,step:1});
    if(solar(p)){
      const warning=make('p','','muted');warning.setAttribute('role','status');el.append(warning);
      const refresh=()=>{const missing=solarFields.filter(([k])=>!String(p[k]??'').trim()||/sensor\.your_sensor/i.test(String(p[k]))).map(([,label])=>label);warning.textContent=missing.length?'Configure: '+missing.join(', ')+'. Keep this page disabled until ready.':disabled(p)?'Page is disabled. Enable it when ready.':'Solar readings configured; verify units and values on the display.';};
      for(const [key,label] of solarFields){
        const input=this.field(el,label,p[key]??'','text',v=>{p[key]=v;this.changed();refresh();},{maxLength:1024});
        this.entityPicker(el,'solar-'+key,id=>{p[key]="{{ states('"+id+"') }}";input.value=p[key];this.changed();refresh();},key!=='time');
      }
      refresh();return;
    }
    if(!graphic(p)&&!clock(p)){el.append(make('p','Advanced page content preserved. Use integration options to edit its YAML.','muted'));return;}
    if(clock(p)){
      if(templated(p.id))el.append(make('p','Existing clock template preserved.','muted'));
      else this.field(el,'Clock ID',p.id??182,'number',(v,n)=>{p.id=Math.round(clamp(v,0,999999999));n.value=p.id;this.changed();},{min:0,max:999999999,step:1});
    }
  }
  entityPicker(parent,key,onSelect,numeric=false){
    const row=make('div',undefined,'row'),input=make('input'),list=make('datalist'),button=make('button','Use entity');
    input.placeholder='Search entity ID';input.setAttribute('aria-label','Entity ID');list.id='pixoo-entities-'+key;input.setAttribute('list',list.id);
    const states=this._hass?.states||{};
    for(const id of Object.keys(states).sort()){
      if(numeric&&!/^(sensor|input_number|number)\./.test(id)&&!Number.isFinite(Number(states[id].state)))continue;
      const option=make('option');option.value=id;option.label=states[id].attributes?.friendly_name||id;list.append(option);
    }
    button.onclick=()=>{const id=input.value.trim();if(!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(id)||!Object.hasOwn(states,id)){input.setCustomValidity('Choose an existing Home Assistant entity.');input.reportValidity();return;}input.setCustomValidity('');onSelect(id);};
    input.oninput=()=>input.setCustomValidity('');row.append(input,list,button);parent.append(row);
  }
  renderElements(){
    const el=this.$('elements');const props=this.$('properties');el.replaceChildren();props.replaceChildren();
    if(!graphic(this.page)||!Array.isArray(this.page.components)){el.append(make('p','Select a graphic page to edit elements.','muted'));return;}
    this.page.components.forEach((c,i)=>{const b=make('button',c.type==='text'?String(c.content).slice(0,40)||'Text':c.type||'Advanced','item'+(i===this.componentIndex?' active':''));b.addEventListener('click',()=>{this.componentIndex=i;this.renderElements();this.draw();});el.append(b);});
    const c=this.component;if(!c){props.append(make('p','Add or select an element.','muted'));return;}
    const actions=make('div',undefined,'row');const remove=make('button','Remove element');remove.onclick=()=>{this.page.components.splice(this.componentIndex,1);this.componentIndex=-1;this.changed();this.renderElements();};actions.append(remove);
    const move=(delta)=>{const a=this.page.components,i=this.componentIndex,n=i+delta;if(n<0||n>=a.length)return;[a[n],a[i]]=[a[i],a[n]];this.componentIndex=n;this.changed();this.renderElements();};
    const up=make('button','↑ Layer');up.onclick=()=>move(-1);up.disabled=this.componentIndex===0;
    const down=make('button','↓ Layer');down.onclick=()=>move(1);down.disabled=this.componentIndex===this.page.components.length-1;actions.append(up,down);const duplicate=make('button','Duplicate element');duplicate.disabled=this.page.components.length>=100;duplicate.onclick=()=>{this.page.components.splice(this.componentIndex+1,0,clone(c));this.componentIndex++;this.changed();this.renderElements();};actions.append(duplicate);props.append(actions);
    if(!editable(c)){props.append(make('p','Advanced or templated component preserved. Edit its full configuration in integration options.','muted'));return;}
    const xy=make('div',undefined,'cols');props.append(xy);
    for(let i=0;i<2;i++)this.field(xy,i===0?'X':'Y',c.position[i],'number',(v,n)=>{c.position[i]=Math.round(clamp(v,0,this.bounds(c,i)));n.value=c.position[i];this.changed();},{min:0,max:63,step:1}).dataset.axis=i;
    const align=make('div',undefined,'row');
    for(const [label,axis,side] of [['Left',0,0],['Center',0,1],['Right',0,2],['Top',1,0],['Middle',1,1],['Bottom',1,2]]){
      const button=make('button',label);button.onclick=()=>this.alignElement(axis,side);align.append(button);
    }
    props.append(align);
    if(embedded(c)){props.append(make('p','Embedded PNG image. Resize when importing; use X/Y to position.','muted'));return;}
    this.field(props,'Colour',hex(c.color),'color',v=>{c.color=fromHex(v);this.changed();});
    if(c.type==='text'){
      this.field(props,'Text or Home Assistant template',c.content,'textarea',v=>{c.content=v;this.changed();},{maxLength:1024});
      const fonts=['PICO_8','GICKO','FIVE_PIX','ELEVEN_PIX','CLOCK','PIX24'];if(c.font&&!fonts.includes(c.font))fonts.push(c.font);
      this.field(props,'Font',c.font||'PICO_8','select',v=>{c.font=v;this.changed();},{options:fonts});
      this.field(props,'Text alignment',c.align||'left','select',v=>{c.align=v;this.changed();},{options:['left','center','right']});
      const entityRow=make('div',undefined,'row');const input=make('input');input.placeholder='Search entity ID';input.setAttribute('aria-label','Entity ID');input.setAttribute('list','pixoo-entities');const list=make('datalist');list.id='pixoo-entities';for(const id of Object.keys(this._hass?.states||{}).sort()){const op=make('option');op.value=id;list.append(op);}const insert=make('button','Insert entity');insert.onclick=()=>{const id=input.value.trim();if(!Object.hasOwn(this._hass?.states||{},id))return;const template="{{ states('"+id+"') }}";if(c.content.length+template.length>1024)return;c.content+=template;this.changed();this.renderElements();};entityRow.append(input,list,insert);props.append(entityRow);
    }else{
      const wh=make('div',undefined,'cols');props.append(wh);
      for(let i=0;i<2;i++)this.field(wh,i===0?'Width':'Height',c.size[i],'number',(v,n)=>{c.size[i]=Math.round(clamp(v,1,64-c.position[i]));n.value=c.size[i];this.changed();},{min:1,max:64,step:1});
      if(widget(c)){
        this.field(props,'Background',hex(c.background),'color',v=>{c.background=fromHex(v);this.changed();});
        const valueInput=this.field(props,'Value or HA template',c.value??0,'text',v=>{c.value=v.trim()!==''&&Number.isFinite(Number(v))?Number(v):v;this.changed();},{maxLength:1024});
        this.entityPicker(props,'widget',id=>{c.value="{{ states('"+id+"') }}";valueInput.value=c.value;this.changed();},true);
        for(const k of ['min','max'])this.field(props,k==='min'?'Minimum':'Maximum',c[k]??(k==='min'?0:100),'number',v=>{c[k]=v;this.changed();});
      }else this.field(props,'Filled',c.filled!==false,'checkbox',v=>{c.filled=v;this.changed();});
    }
  }
  previewText(content){
    return String(content||'').replace(/\{\{\s*states\(['"]([\w.]+)['"]\)\s*\}\}/g,(_,id)=>this._hass?.states?.[id]?.state||'—').replace(/\{\{.*?\}\}/g,'[template]');
  }
  requestPreview(key){
    if(!this.ready||!this._hass?.callWS||!(graphic(this.page)||solar(this.page)))return;
    if(this.previewCache?.key===key&&Date.now()-this.previewAt<10000)return;
    if(this.previewPending)return;
    clearTimeout(this.previewTimer);this.previewPending=true;this.previewRequested=key;const serial=++this.previewSerial;
    const page=clone(this.page),entryId=this.entry.entry_id;
    this.previewTimer=setTimeout(async()=>{try{const r=await this._hass.callWS({type:'divoom_pixoo/editor/preview',entry_id:entryId,page});if(serial!==this.previewSerial||entryId!==this.entry?.entry_id||JSON.stringify(this.page)!==key)return;const raw=atob(r.pixels);if(raw.length!==12288)throw Error('Invalid pixel response');const bytes=new Uint8ClampedArray(16384);for(let i=0,j=0;i<raw.length;i+=3,j+=4){bytes[j]=raw.charCodeAt(i);bytes[j+1]=raw.charCodeAt(i+1);bytes[j+2]=raw.charCodeAt(i+2);bytes[j+3]=255;}this.previewCache={key,bytes,warnings:r.warnings||[]};this.previewAt=Date.now();}catch(e){if(serial===this.previewSerial){this.previewCache=null;this.$('previewStatus').textContent='Preview unavailable; showing approximate draft.';this.previewAt=Date.now();this.previewFailedKey=key;}}finally{if(serial===this.previewSerial){this.previewPending=false;this.draw(JSON.stringify(this.page)!==key);}}},160);
  }
  draw(request=true){
    const c=this.$('canvas'),ctx=c.getContext('2d');ctx.fillStyle='#080b10';ctx.fillRect(0,0,64,64);ctx.textBaseline='top';
    const p=this.page;if(!p){this.$('previewStatus').textContent='';return;}
    if(clock(p)){this.$('previewStatus').textContent='Clock preview is illustrative.';ctx.fillStyle='#ffffff';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),32,23);ctx.fillStyle='#62c5ff';ctx.font='6px monospace';ctx.fillText('CLOCK '+String(p.id??''),32,42);ctx.textAlign='left';return;}
    if(!solar(p)&&(!graphic(p)||!Array.isArray(p.components))){this.$('previewStatus').textContent='Advanced page not previewed.';ctx.fillStyle='#9ba6b9';ctx.font='7px monospace';ctx.fillText('ADVANCED',5,28);return;}
    const key=JSON.stringify(p),exact=this.previewCache?.key===key;
    if(request&&!this.drag&&!(this.previewFailedKey===key&&Date.now()-this.previewAt<5000))this.requestPreview(key);
    if(exact){ctx.putImageData(new ImageData(this.previewCache.bytes,64,64),0,0);this.$('previewStatus').textContent=this.previewCache.warnings.join(' ')||'Live pixel preview.';}
    else this.$('previewStatus').textContent=this.previewFailedKey===key?'Preview unavailable.':solar(p)?'Rendering solar preview…':'Approximate draft while rendering.';
    if(solar(p))return;
    p.components.forEach((el,i)=>{
      if(!pair(el.position,0,63))return;
      const [x,y]=el.position;ctx.fillStyle=hex(el.color);ctx.strokeStyle=ctx.fillStyle;
      if(!exact){if(el.type==='rectangle'&&pair(el.size,1,64)){if(el.filled!==false)ctx.fillRect(x,y,...el.size);else ctx.strokeRect(x+.5,y+.5,el.size[0]-1,el.size[1]-1);}
      else if(el.type==='text'){ctx.font='6px monospace';ctx.textAlign=el.align==='center'?'center':el.align==='right'?'right':'left';this.previewText(el.content).split('\n').forEach((line,n)=>ctx.fillText(line,x,y+n*7));}
      else{ctx.fillStyle='#7e8797';ctx.strokeRect(x+.5,y+.5,11,11);}}
      if(!this.clean&&i===this.componentIndex){const [w,h]=this.elementSize(el),left=this.elementLeft(el,w);ctx.strokeStyle='#40cfff';ctx.setLineDash([1,1]);ctx.strokeRect(left+.5,y+.5,Math.max(1,w-1),Math.max(1,h-1));ctx.setLineDash([]);}
    });
    if(this.grid&&!this.clean){ctx.fillStyle='rgba(130,165,190,.23)';for(let i=8;i<64;i+=8){ctx.fillRect(i,0,1,64);ctx.fillRect(0,i,64,1);}}
  }
  elementSize(c){if(embedded(c)){try{const raw=atob(c.image_data.slice(0,32));return [raw.charCodeAt(19),raw.charCodeAt(23)];}catch{return [12,12];}}if(sized(c)&&pair(c.size,1,64))return c.size;return [Math.min(64,Math.max(4,...this.previewText(c.content).split('\n').map(l=>l.length*4))),Math.min(64,Math.max(7,this.previewText(c.content).split('\n').length*7))];}
  elementLeft(c,w){return c.position[0]-(c.type==='text'?(c.align==='center'?Math.floor(w/2):c.align==='right'?w:0):0);}
  bounds(c,axis){return c.type==='text'?63:Math.max(0,64-this.elementSize(c)[axis]);}
  alignElement(axis,side){
    const c=this.component;if(!this.ready||!editable(c))return;
    if(c.type==='text'&&axis===0){c.align=['left','center','right'][side];c.position[0]=[0,32,63][side];}
    else{const limit=Math.max(0,64-this.elementSize(c)[axis]);c.position[axis]=Math.min(63,Math.round(limit*side/2));}
    this.changed();this.renderElements();
  }
  keyMove(e){
    if(!this.ready||!editable(this.component))return;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!delta)return;
    e.preventDefault();const c=this.component,step=e.shiftKey?8:1;
    c.position=c.position.map((v,i)=>Math.round(clamp(v+step*delta[i],0,this.bounds(c,i))));
    this.changed();this.renderElements();
  }
  point(e){const r=this.$('canvas').getBoundingClientRect();return [Math.floor((e.clientX-r.left)*64/r.width),Math.floor((e.clientY-r.top)*64/r.height)];}
  pointerDown(e){
    if(!this.ready||!graphic(this.page)||!Array.isArray(this.page.components))return;
    const [x,y]=this.point(e);const a=this.page.components;
    let i=-1;for(let j=a.length-1;j>=0;j--){const c=a[j];if(!editable(c))continue;const [w,h]=this.elementSize(c);if(x>=this.elementLeft(c,w)&&x<this.elementLeft(c,w)+w&&y>=c.position[1]&&y<c.position[1]+h){i=j;break;}}
    if(i<0){this.componentIndex=-1;this.renderElements();this.draw();return;}this.componentIndex=i;this.drag={start:[x,y],origin:[...a[i].position]};this.$('canvas').setPointerCapture(e.pointerId);this.renderElements();this.draw();
  }
  pointerMove(e){if(!this.drag||!editable(this.component))return;const pt=this.point(e),c=this.component;
    c.position=pt.map((v,i)=>{const raw=this.drag.origin[i]+v-this.drag.start[i];return Math.round(clamp(this.snap?Math.round(raw/8)*8:raw,0,this.bounds(c,i)));});
    this.shadowRoot.querySelectorAll('[data-axis]').forEach(n=>n.value=c.position[Number(n.dataset.axis)]);this.changed();
  }
  endDrag(){if(this.drag){this.drag=null;this.remember();this.buttons();this.draw();}}
}
if(!customElements.get('pixoo-enhanced-editor'))customElements.define('pixoo-enhanced-editor',PixooEnhancedEditor);

