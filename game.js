(() => {
  'use strict';
  const PRODUCTS = [
    {id:'rice',name:'Rice',icon:'🍚',buy:42,sell:60,stock:4,unit:'kg'},
    {id:'sugar',name:'Sugar',icon:'🧂',buy:30,sell:45,stock:3,unit:'kg'},
    {id:'oil',name:'Cooking oil',icon:'🛢️',buy:105,sell:150,stock:2,unit:'litre'},
    {id:'atta',name:'Atta',icon:'🌾',buy:27,sell:40,stock:3,unit:'kg'},
    {id:'tea',name:'Tea',icon:'🍵',buy:70,sell:100,stock:2,unit:'pack'},
    {id:'snacks',name:'Snacks',icon:'🍪',buy:8,sell:12,stock:5,unit:'pack'}
  ];
  const UPGRADES = [
    {level:2,name:'Bigger Kirana Shop',cost:700,desc:'Expand the shop floor and add more shelf space.',emoji:'🏪'},
    {level:3,name:'Modern Grocery Store',cost:1600,desc:'Upgrade the store with brighter lights and premium shelves.',emoji:'🏬'},
    {level:4,name:'Mini Supermarket',cost:3200,desc:'A larger store with more room for customers.',emoji:'🛒'},
    {level:5,name:'Kirana Superstore',cost:6000,desc:'Your biggest store upgrade yet!',emoji:'🏢'}
  ];
  const initial = () => ({wallet:1000,sales:0,itemsSold:0,level:1,stocks:Object.fromEntries(PRODUCTS.map(p=>[p.id,p.stock])),activity:['Opened your first small kirana shop.'],served:0});
  let state;
  try { state = JSON.parse(localStorage.getItem('kirana-save')) || initial(); } catch { state = initial(); }
  const $ = id => document.getElementById(id);
  let scene, camera, renderer, controls, shopGroup, shelfMeshes=[], shopkeeper, customer;
  let toastTimer;
  const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
  function toast(message){ const el=$('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2400); }
  function log(message){ state.activity.unshift(message); state.activity=state.activity.slice(0,7); }
  function save(){ localStorage.setItem('kirana-save',JSON.stringify(state)); toast('Progress saved in this browser.'); renderUI(); }
  function init3D(){
    const mount=$('scene');
    if(!window.THREE){ mount.innerHTML='<div style="padding:30px">3D library could not load. Check your internet connection.</div>'; return; }
    scene=new THREE.Scene(); scene.background=new THREE.Color('#b8d8ed'); scene.fog=new THREE.Fog('#b8d8ed',18,42);
    camera=new THREE.PerspectiveCamera(48,mount.clientWidth/mount.clientHeight,0.1,100); camera.position.set(8,7,10);
    renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(mount.clientWidth,mount.clientHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; mount.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xeaf5ff,0x92714e,2.0));
    const sun=new THREE.DirectionalLight(0xfff1d6,2.5); sun.position.set(5,12,8); sun.castShadow=true; scene.add(sun);
    if(THREE.OrbitControls){ controls=new THREE.OrbitControls(camera,renderer.domElement); controls.target.set(0,1,0); controls.enableDamping=true; controls.maxPolarAngle=Math.PI/2.03; controls.minDistance=5; controls.maxDistance=20; }
    buildShop();
    window.addEventListener('resize',()=>{if(!renderer)return; const w=mount.clientWidth,h=mount.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);});
    window.addEventListener('keydown',moveCamera);
    (function animate(){requestAnimationFrame(animate); if(controls)controls.update(); if(shopkeeper)shopkeeper.rotation.y=Math.sin(Date.now()*.0005)*.025; renderer.render(scene,camera);})();
  }
  function mat(color,roughness=.8){return new THREE.MeshStandardMaterial({color,roughness});}
  function box(parent,w,h,d,color,x,y,z,opts={}){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  function cylinder(parent,r1,r2,h,color,x,y,z,segments=16){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),mat(color));mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;}
  function createPerson(parent,x,z,shirt,skin,withMustache=false){
    const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);
    cylinder(g,.23,.29,.75,shirt,0,.65,0,18);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.22,20,16),mat(skin));head.position.set(0,1.2,0);head.castShadow=true;g.add(head);
    // Hair cap and eyes provide a simple friendly cartoon character.
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.225,16,10,0,Math.PI*2,0,Math.PI*.48),mat('#2b211d'));hair.position.set(0,1.28,-.015);g.add(hair);
    for(const ex of [-.075,.075]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),mat('#172033'));eye.position.set(ex,1.21,.205);g.add(eye);}
    if(withMustache){box(g,.20,.035,.035,'#30211c',0,1.11,.22);}
    cylinder(g,.07,.08,.10,'#d7a36b',0,.30,0,12);
    return g;
  }
  function buildShop(){
    if(shopGroup)scene.remove(shopGroup);shopGroup=new THREE.Group();scene.add(shopGroup);shelfMeshes=[];
    const scale=1+(state.level-1)*.13;
    box(shopGroup,12*scale,.22,9*scale,'#b78651',0,-.12,0);
    // Walls and roof frame
    box(shopGroup,12*scale,4,.22,'#f1d6a2',0,2,-4.45*scale);
    box(shopGroup,.22,4,9*scale,'#f1d6a2',-6*scale,2,0);
    box(shopGroup,.22,4,9*scale,'#f1d6a2',6*scale,2,0);
    box(shopGroup,12*scale,.16,.35,'#8b4d2c',0,4,-4.45*scale);
    // Signboard
    box(shopGroup,5.8,.72,.14,state.level>=3?'#164f8b':'#8c3d21',0,3.45,-4.28*scale);
    // Product shelves and colorful packets
    for(let row=0;row<3;row++){
      box(shopGroup,7.7,.12,.65,'#89552e',0,1.0+row*.85,-3.75*scale);
      box(shopGroup,7.7,.06,.65,'#bd8750',0,1.08+row*.85,-3.75*scale);
      for(let i=0;i<15;i++){
        const colors=['#d84936','#e9b53d','#2778c7','#3d9b62','#a75bb4'];
        const p=box(shopGroup,.27,.36,.28,colors[(i+row)%colors.length],-3.55+i*.51,1.31+row*.85,-3.70*scale);
        p.rotation.z=(i%3-1)*.04;shelfMeshes.push(p);
      }
    }
    // Counter and payment terminal
    box(shopGroup,3.5,1.05,.9,'#8b4e2a',0,.55,-.6);
    box(shopGroup,3.6,.12,1,'#d79a55',0,1.12,-.6);
    box(shopGroup,.65,.5,.12,'#202b3a',-.8,1.48,-.92);
    box(shopGroup,.48,.32,.06,'#6bc7df',-.8,1.5,-.84);
    // Rice sacks, oil bottles, and a produce display
    for(let i=0;i<3;i++){cylinder(shopGroup,.26,.30,.65,['#e4d0a1','#d4b77d','#e8dfc8'][i],4.4, .35+i*.03,-2.1+i*.8,14);}
    for(let i=0;i<5;i++){cylinder(shopGroup,.11,.13,.48,'#d7a21f',-4.4+i*.48,.30,-.3,12);}
    // Ceiling lights
    for(const x of [-3,0,3]){cylinder(shopGroup,.18,.18,.08,'#fff2bd',x,3.85,-1.5,16);}
    shopkeeper=createPerson(shopGroup,.2,-1.65,'#f2e6d3','#c98550',true);
    customer=createPerson(shopGroup,-2.4,1.25,'#2776c7','#c98550',false);
    // Simple front sign for level-specific progression
    const sign=box(shopGroup,3.4,.42,.12,state.level>=3?'#f0b92f':'#164f8b',0,2.65,4.1*scale);
    if(controls){controls.target.set(0,1,0);}
  }
  function moveCamera(e){
    if(!camera||!controls)return;
    const k=e.key.toLowerCase();let dx=0,dz=0;
    if(k==='w'||k==='arrowup')dz=-.7;if(k==='s'||k==='arrowdown')dz=.7;if(k==='a'||k==='arrowleft')dx=-.7;if(k==='d'||k==='arrowright')dx=.7;
    if(dx||dz){camera.position.x+=dx;camera.position.z+=dz;controls.target.x+=dx;controls.target.z+=dz;}
  }
  function buyStock(id){
    const p=PRODUCTS.find(x=>x.id===id);if(!p)return;
    if(state.wallet<p.buy){toast('Not enough virtual coins to buy '+p.name+'.');return;}
    state.wallet-=p.buy;state.stocks[id]=(state.stocks[id]||0)+1;log('Bought 1 '+p.name+' for '+money(p.buy)+'.');renderUI();toast('Bought 1 '+p.name+' for '+money(p.buy)+'.');
  }
  function sellItem(id){
    const p=PRODUCTS.find(x=>x.id===id);if(!p)return;
    if((state.stocks[id]||0)<1){toast('Out of stock! Buy '+p.name+' first.');return;}
    state.stocks[id]--;state.wallet+=p.sell;state.sales+=p.sell;state.itemsSold++;state.served++;log('Sold 1 '+p.name+' for '+money(p.sell)+'.');renderUI();toast('Sold '+p.name+' for '+money(p.sell)+'!');if(customer)customer.position.x=-2.4+(Math.random()-.5)*.8;
  }
  function serveCustomer(){
    const available=PRODUCTS.filter(p=>(state.stocks[p.id]||0)>0);
    if(!available.length){toast('Your shelves are empty. Buy stock first!');return;}
    // Sell a random in-stock item to simulate a customer choosing a product.
    const p=available[Math.floor(Math.random()*available.length)];sellItem(p.id);
  }
  function upgrade(){
    const next=UPGRADES.find(u=>u.level===state.level+1);
    if(!next){toast('Maximum shop level reached!');return;}
    if(state.wallet<next.cost){toast('You need '+money(next.cost-state.wallet)+' more virtual coins.');return;}
    state.wallet-=next.cost;state.level=next.level;log('Renovated to '+next.name+' for '+money(next.cost)+'.');buildShop();renderUI();toast('Renovation complete! Welcome to '+next.name+'.');
  }
  function renderProducts(){
    $('products').innerHTML=PRODUCTS.map(p=>`<article class="product"><div class="product-icon">${p.icon}</div><div><div class="product-name">${p.name}</div><div class="product-detail">Buy ${money(p.buy)} • Sell ${money(p.sell)} / ${p.unit}<br>Stock: <b>${state.stocks[p.id]||0}</b></div></div><div class="product-actions"><button class="buy" data-buy="${p.id}">+ Stock</button><button class="sell" data-sell="${p.id}">Sell 1</button></div></article>`).join('');
    $('products').querySelectorAll('[data-buy]').forEach(b=>b.addEventListener('click',()=>buyStock(b.dataset.buy)));
    $('products').querySelectorAll('[data-sell]').forEach(b=>b.addEventListener('click',()=>sellItem(b.dataset.sell)));
  }
  function renderUI(){
    $('wallet').textContent=money(state.wallet);$('sales').textContent=money(state.sales);$('itemsSold').textContent=state.itemsSold;$('levelMetric').textContent=state.level;
    $('shopLevel').textContent=`Level ${state.level} • ${state.level===1?'Small Shop':state.level===2?'Bigger Shop':state.level===3?'Modern Store':state.level===4?'Mini Supermarket':'Superstore'}`;
    $('shopValue').textContent=money(500+(state.level-1)*850);
    $('stockValue').textContent=money(PRODUCTS.reduce((sum,p)=>sum+(state.stocks[p.id]||0)*p.buy,0));
    $('customerNeed').textContent='Customer wants 1 product';
    renderProducts();
    const next=UPGRADES.find(u=>u.level===state.level+1);
    $('upgradeCard').innerHTML=next?`<div class="upgrade-art">${next.emoji}</div><h3>${next.name}</h3><p>${next.desc}</p><div class="upgrade-price">${money(next.cost)}</div><button id="upgradeBtn" class="primary">Renovate shop</button>`:`<div class="upgrade-art">🏆</div><h3>All upgrades unlocked!</h3><p>You have reached the highest shop level.</p>`;
    if($('upgradeBtn'))$('upgradeBtn').addEventListener('click',upgrade);
    $('activity').innerHTML=state.activity.map(x=>`<li>${escapeHTML(x)}</li>`).join('');
  }
  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===btn));
    ['store','upgrade','business'].forEach(name=>$(name+'Tab').classList.toggle('hidden',btn.dataset.tab!==name));
  }));
  $('serveBtn').addEventListener('click',serveCustomer);
  $('saveBtn').addEventListener('click',save);
  $('resetBtn').addEventListener('click',()=>{if(confirm('Reset your shop, wallet and progress in this browser?')){state=initial();save();buildShop();renderUI();toast('New small shop started!');}});
  init3D();renderUI();
})();
