/* Dependency-free smoke tests for canvas controls and starter layouts. */
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '../custom_components/divoom_pixoo/frontend/editor.js'), 'utf8');
let Editor;
const context = vm.createContext({HTMLElement: class {}, customElements: {get:()=>null, define:(_,v)=>Editor=v}});
vm.runInContext(source, context);
const ed = Object.create(Editor.prototype);
ed.entry={entry_id:'test'};
ed.pages=[{page_type:'components', components:[{type:'rectangle',position:[4,6],size:[20,10],color:[1,2,3]}]}];
ed.pageIndex=0;ed.componentIndex=0;ed.changed=()=>{};ed.renderElements=()=>{};
ed.shadowRoot={querySelectorAll:()=>[]};ed.point=()=>[20,20];
ed.alignElement(0,2);assert.equal(ed.component.position[0],44);
ed.alignElement(1,1);assert.equal(ed.component.position[1],27);
ed.keyMove({key:'ArrowLeft',shiftKey:true,preventDefault(){}});assert.equal(ed.component.position[0],36);
ed.component.position=[3,3];ed.snap=true;ed.drag={start:[10,10],origin:[3,3]};
ed.pointerMove({});assert.equal(ed.component.position[0],16);
ed.component.position=[43,54];ed.keyMove({key:'ArrowRight',shiftKey:true,preventDefault(){}});assert.equal(ed.component.position[0],44);
ed.pages[0].components=[{type:'text',content:'Example',position:[4,4],color:[1,2,3]}];
ed.alignElement(0,1);assert.equal(ed.component.position[0],32);assert.equal(ed.component.align,'center');
assert.equal(ed.elementLeft(ed.component,20),22);
const templates=vm.runInContext('templates',context);
for(const factory of Object.values(templates)){
  const first=factory(),second=factory();
  assert.notEqual(first,second);assert.ok(first.length);
  for(const c of first){assert.ok(c.position.every(n=>n>=0&&n<=63));assert.ok(!JSON.stringify(c).includes('sensor.YOUR_SENSOR'));}
}
console.log('Canvas alignment, keyboard movement, snap and starter layout checks passed.');
