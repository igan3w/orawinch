'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const root = process.argv[2] || __dirname;
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const route = require(path.join(root, 'ora-product-routing.js'));
const start = source.indexOf('    const ORA_MODAL_STACK = [];');
const end = source.indexOf('    const ORA_NO_IMG_SVG', start);
assert(start >= 0 && end > start);
const runtime = source.slice(start, end);
const models = ['PCW-5000','PCW-5000HS','PU-200B'].map(code=>({code}));
const base = 'https://www.orawinch.co.kr';

function scenario(href) {
  const stack = [{href, state:null}];
  const nodes = Object.create(null);
  const list = {toggle(){}};
  const listeners = {};
  const opens = [];
  const warnings = [];
  let index = 0;
  const emit = key => (listeners[key] || []).forEach(fn => fn({persisted:true}));
  const g = {
    document: {
      body:{classList:list}, documentElement:{classList:list},
      getElementById:id => nodes[id] || (nodes[id]={dataset:{},style:{},classList:list})
    },
    addEventListener: (key, fn)=>(listeners[key] ||= []).push(fn),
    OraProductRouting: route,
    CATALOG_ITEMS: models,
    findOraCatalogItemByCode: code => models.find(item=>item.code.toUpperCase()===code.toUpperCase()),
    showOraToast: message=>warnings.push(message),
    history: {
      get state(){return stack[index].state;},
      replaceState(state,_,href){stack[index]={state,href:new URL(href,stack[index].href).href};},
      pushState(state,_,href){stack.splice(index+1); stack.push({state,href:new URL(href||stack[index].href,stack[index].href).href});index++;},
      back(){if (index){index--;emit('popstate');emit('hashchange');}},
      forward(){if (index+1<stack.length){index++;emit('popstate');emit('hashchange');}}
    },
    get location(){return new URL(stack[index].href);},
    URL,
    openProductDetailByCode(code,options={}){
      g.__oraWriteProductRoute(code,options.fromUrl);
      g.document.getElementById('pdpModal').dataset.productCode=code;
      g.openModalById('pdpModal');
      opens.push(code);
    }
  };
  g.window=g;
  vm.runInNewContext(runtime,g);
  const modal=g.document.getElementById('pdpModal');
  return {
    g, modal, opens, warnings, emit,
    get location(){return g.location.href;},
    fakeHash(hash){
      const u=g.location;u.hash=hash;g.history.pushState(null,'',u);
      emit('hashchange');
    },
    finish(){
      g.__oraCatalogRouteSettled=true;
      g.__oraOpenProductFromUrl();
    }
  };
}
const a = scenario(base + '/?utm_source=mock&model=PCW-5000#section');
a.g.__oraOpenProductFromUrl();
assert.equal(a.opens.length,0); // Wait for the catalog.
a.finish();
a.emit('pageshow');
assert.deepEqual(a.opens,['PCW-5000']);
assert.equal(a.location,base+'/?utm_source=mock&model=PCW-5000#section');
const reloadA = scenario(a.location);
reloadA.finish();
assert.deepEqual(reloadA.opens,['PCW-5000']);
a.fakeHash('product=PCW-5000HS');
assert.equal(a.modal.dataset.productCode,'PCW-5000HS');
a.g.history.back();
assert.equal(a.modal.dataset.productCode,'PCW-5000');
a.g.closeModalById('pdpModal');
assert.equal(a.location,base+'/?utm_source=mock#section');

const b = scenario(base + '/?q=pu#sec-catalog');
b.finish();
b.g.openProductDetailByCode('PU-200B');
assert.equal(b.location,base+'/?q=pu#product=PU-200B');
assert.equal(b.modal.style.display,'flex');
b.g.closeModalById('pdpModal');
assert.equal(b.modal.style.display,'none');
assert.equal(b.location,base+'/?q=pu#sec-catalog');
b.g.history.forward();
assert.equal(b.modal.dataset.productCode,'PU-200B');
assert.equal(b.modal.style.display,'flex');
const c = scenario(base+'/?product=NOT-A-MODEL');
c.finish();
assert.equal(c.opens.length,0);
assert.equal(c.warnings.length,1);
assert.equal(c.location,base+'/?product=NOT-A-MODEL');
assert.notEqual(c.modal.style.display,'flex');
console.log('Exact homepage routing handler passed catalog-ready, reload, hash replacement, back/forward, dismiss, and unknown-model cases.');
