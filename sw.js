// Offline copy of the page. The cached page is still encrypted, so the access code is still required.
var CACHE='apetco_hb_'+'50f3ba1b51';
var PFX='apetco_hb_';
var TMO=4500;
var MARK='window.E'+'NC = {"v":';
var SCOPE=new URL(self.registration.scope).pathname;
var PAGE=SCOPE+'index.html';
var OKP=[SCOPE,PAGE,SCOPE+'404.html',SCOPE+'robots.txt'];
function valid(res){return res&&res.ok&&res.type==='basic'?res.clone().text().then(function(t){return t.indexOf(MARK)>=0;}):Promise.resolve(false);}
function keep(c,key,res){
 if(!(res&&res.ok&&res.type==='basic'))return Promise.resolve();
 if(key!==PAGE)return c.put(key,res.clone());
 return valid(res).then(function(v){if(v)return c.put(key,res.clone());});}
function cachedPage(c){return c.match(PAGE).then(function(m){return m?valid(m).then(function(v){return v?m:null;}):null;});}
self.addEventListener('install',function(e){
 e.waitUntil(caches.open(CACHE).then(function(c){
  return fetch(PAGE,{cache:'reload'}).then(function(r){return keep(c,PAGE,r);});
 }).catch(function(){}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){
 e.waitUntil(caches.keys().then(function(ks){
  var old=ks.filter(function(k){return k.indexOf(PFX)===0&&k!==CACHE;});
  return caches.open(CACHE).then(function(c){
   return cachedPage(c).then(function(have){
    if(have)return true;
    // the new copy is missing: carry the newest valid old copy over before anything is deleted
    var i=old.length-1;
    var step=function(){if(i<0)return false;
     return caches.open(old[i--]).then(cachedPage).then(function(m){return m?c.put(PAGE,m.clone()).then(function(){return true;}):step();});};
    return step();});
  }).then(function(ok){
   if(!ok)return;
   return Promise.all(old.map(function(k){return caches.delete(k);}));});
 }).catch(function(){}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
 var r=e.request;if(r.method!=='GET')return;
 var u=new URL(r.url);
 if(u.origin!==self.location.origin||OKP.indexOf(u.pathname)<0)return;
 var key=(u.pathname===SCOPE||u.pathname===PAGE)?PAGE:u.pathname;
 // page: always ask the server if there is a newer copy (no 10-minute browser cache)
 var net=(key===PAGE?fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):fetch(r)).then(function(res){
  var cp=res.clone();
  var up=caches.open(CACHE).then(function(c){return keep(c,key,cp);}).catch(function(){});
  try{e.waitUntil(up);}catch(x){}
  return res;});
 e.respondWith(new Promise(function(resolve){
  var done=false,t=0;
  var fin=function(v){if(!done){done=true;clearTimeout(t);resolve(v);}};
  var fallback=function(){return caches.open(CACHE).then(function(c){return key===PAGE?cachedPage(c):c.match(key);}).catch(function(){return null;});};
  t=setTimeout(function(){fallback().then(function(m){if(m)fin(m);});},TMO);
  net.then(fin,function(){fallback().then(function(m){fin(m||Response.error());});});
 }));});
