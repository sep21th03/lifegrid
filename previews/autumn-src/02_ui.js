<script>
const $=s=>document.querySelector(s), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sp_=new URLSearchParams(location.search);
const S={anim:!matchMedia('(prefers-reduced-motion:reduce)').matches, leaves:true, koi:true, q:1};
const app=$('#app'), scrollEl=$('#scroll');
const HW={ready:false};            // cầu nối sang khung cảnh 3D
if(!S.anim){$('#t-anim').checked=false; app.classList.add('still')}

/* ---------- Toast ---------- */
let tt_;
function toast(m){const t=$('#toast');t.innerHTML=m;t.classList.add('on');clearTimeout(tt_);tt_=setTimeout(()=>t.classList.remove('on'),2600)}

/* ---------- Lời chào ---------- */
const now=new Date(), hr=now.getHours();
$('#date').textContent=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][now.getDay()]+', '+now.getDate()+' tháng '+(now.getMonth()+1);
$('#hello').innerHTML=`${hr<11?'Chào buổi sáng':hr<13?'Chào buổi trưa':hr<18?'Chào buổi chiều':'Chào buổi tối'}, <span>Minh Anh</span>`;

/* ---------- Life Grid ---------- */
const gm={
  day:{n:365,d:300,c:24,t:'Mỗi chấm là một ngày của năm 2026. Các ô vàng là ngày bạn đã lưu kỷ niệm.',r:7,mem:[14,48,112,186,245,281]},
  week:{n:4680,d:1592,c:60,t:'Mỗi chấm là một tuần trong mốc 90 năm. 52 tuần gần nhất mang sắc cam phong.',r:52,mem:[420,960,1180,1410,1520,1575]},
  month:{n:1080,d:367,c:36,t:'Mỗi chấm là một tháng, mỗi hàng là 3 năm. 12 tháng gần nhất được nhấn sáng.',r:12,mem:[144,218,274,312,340,358]},
  year:{n:90,d:30,c:10,t:'Mỗi chấm là một năm cuộc đời. Bạn đang sống ở năm thứ 31.',r:0,mem:[6,18,22,26,29]}
};
let gmode='day';
const gc=$('#gc'), cur=$('#cur');
function drawGrid(p=1){
  const g=gm[gmode], W=gc.clientWidth; if(!W)return;
  const cs=W/g.c, H=Math.round(Math.ceil(g.n/g.c)*cs), dpr=Math.min(devicePixelRatio||1,2);
  if(gc.width!==Math.round(W*dpr)||gc.height!==Math.round(H*dpr)){gc.width=Math.round(W*dpr);gc.height=Math.round(H*dpr);gc.style.height=H+'px'}
  const x=gc.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  const lim=g.d*p, r=cs*(gmode==='year'?.33:gmode==='day'?.31:gmode==='month'?.30:.31), memSet=new Set(g.mem);
  for(let i=0;i<g.n;i++){
    const cx=(i%g.c+.5)*cs, cy=(Math.floor(i/g.c)+.5)*cs, isCur=i===g.d&&p>=1, isPast=i<lim, isMem=isPast&&memSet.has(i), isRecent=isPast&&g.r>0&&i>=g.d-g.r;
    x.shadowBlur=0;
    if(isCur){
      const gr=x.createRadialGradient(cx,cy,0,cx,cy,r*2.6);gr.addColorStop(0,'rgba(221,179,108,.95)');gr.addColorStop(.45,'rgba(221,179,108,.3)');gr.addColorStop(1,'rgba(221,179,108,0)');
      x.fillStyle=gr;x.beginPath();x.arc(cx,cy,r*2.6,0,6.2832);x.fill();x.fillStyle='#FFF1D6';x.beginPath();x.arc(cx,cy,r*1.12,0,6.2832);x.fill();
    }else if(isMem){
      x.shadowColor='rgba(221,179,108,.9)';x.shadowBlur=7;x.fillStyle='#DDB36C';x.beginPath();x.arc(cx,cy,r*1.2,0,6.2832);x.fill();
    }else if(isRecent){x.fillStyle='rgba(198,106,55,.85)';x.beginPath();x.arc(cx,cy,r,0,6.2832);x.fill()}
    else if(isPast){x.fillStyle='rgba(243,230,208,.55)';x.beginPath();x.arc(cx,cy,r,0,6.2832);x.fill()}
    else{x.fillStyle='rgba(243,230,208,.16)';x.beginPath();x.arc(cx,cy,r*.92,0,6.2832);x.fill()}
  }
  const s=Math.max(10,cs*1.65);
  Object.assign(cur.style,{width:s+'px',height:s+'px',left:((g.d%g.c+.5)*cs-s/2)+'px',top:(6+(Math.floor(g.d/g.c)+.5)*cs-s/2)+'px',display:p>=1?'block':'none'});
}
function setMode(m){
  gmode=m;document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$('#cap').textContent=gm[m].t;
  const t0=performance.now(),dur=(S.anim&&!sp_.has('instant'))?720:1;
  const f=n=>{const p=clamp((n-t0)/dur,0,1);drawGrid(1-Math.pow(1-p,3));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f);
}
$('#tabs').onclick=e=>{const m=e.target.dataset.m;if(m)setMode(m)};
gc.onclick=()=>toast('Chạm vào ô để xem kỷ niệm và cột mốc của giai đoạn đó.');

/* ---------- Lá phong (dùng cho icon, mask và hình học 3D) ---------- */
/* các điểm cực toạ độ (góc từ trục +Y, bán kính) quanh tâm lá (0,.34); phản chiếu qua trục dọc */
const MAPLE_HALF=[[-168,.16],[-122,.40],[-100,.25],[-62,.58],[-40,.27],[-18,.45]];
const MAPLE_TIP=[0,.68], MAPLE_CY=.34;
function mapleOutline(){
  const p=[[-.022,.05]];
  const f=([a,r])=>[Math.sin(a*Math.PI/180)*r,MAPLE_CY+Math.cos(a*Math.PI/180)*r];
  MAPLE_HALF.forEach(q=>p.push(f(q)));p.push(f(MAPLE_TIP));
  for(let i=MAPLE_HALF.length-1;i>=0;i--){const[a,r]=MAPLE_HALF[i];p.push(f([-a,r]))}
  p.push([.022,.05]);return p;
}
function mapleSVGPath(w,ox,oy){return mapleOutline().map((q,i)=>(i?'L':'M')+(ox+q[0]*w).toFixed(2)+' '+(oy-q[1]*w).toFixed(2)).join('')+'Z'}
(function(){const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="${mapleSVGPath(36,20,38)}" fill="#000"/></svg>`;
  app.style.setProperty('--leafmask',`url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`)})();

/* ---------- Cảm xúc: mỗi cảm xúc ↔ một màu lá phong rơi xuống hồ ---------- */
const MOODS=[
  {label:'Rạng rỡ',  col:'#DDB36C', hex:0xDDB36C, face:'<circle class="face" cx="16" cy="19" r="1.5"/><circle class="face" cx="24" cy="19" r="1.5"/><path class="faceS" d="M15 23Q20 29 25 23"/>', msg:'rạng rỡ'},
  {label:'Vui vẻ',   col:'#C66A37', hex:0xC66A37, face:'<path class="faceS" d="M14.5 20Q16 18 17.5 20M22.5 20Q24 18 25.5 20"/><path class="faceS" d="M15.5 24Q20 27.5 24.5 24"/>', msg:'vui vẻ'},
  {label:'Bình yên', col:'#8FB07A', hex:0x8FB07A, face:'<path class="faceS" d="M14.5 19.5Q16 21 17.5 19.5M22.5 19.5Q24 21 25.5 19.5"/><path class="faceS" d="M17 25Q20 26.5 23 25"/>', msg:'bình yên'},
  {label:'Mệt mỏi',  col:'#A98B62', hex:0xA98B62, face:'<path class="faceS" d="M14 19.5H18M22 19.5H26"/><ellipse class="face" cx="20" cy="25.5" rx="1.8" ry="2.2"/>', msg:'mệt mỏi'},
  {label:'Khó khăn', col:'#963F30', hex:0x963F30, face:'<circle class="face" cx="16" cy="19.5" r="1.4"/><circle class="face" cx="24" cy="19.5" r="1.4"/><path class="faceS" d="M15.5 26.5Q20 22.5 24.5 26.5"/>', msg:'khó khăn'}
];
let selectedMood=-1;
$('#moods').innerHTML=MOODS.map((m,i)=>`<button class="mood-btn" data-i="${i}" style="--lc:${m.col}"><span class="mi"><svg viewBox="0 0 40 40"><path class="body" d="${mapleSVGPath(37,20,38)}"/>${m.face}</svg></span>${m.label}</button>`).join('');
function pickMood(i){
  const m=MOODS[i];selectedMood=i;document.querySelectorAll('.mood-btn').forEach((el,idx)=>el.classList.toggle('sel',idx===i));
  if(HW.ready)HW.mood(m.hex);
  $('#mnote').innerHTML=`Một chiếc lá phong <b>${m.msg}</b> vừa rơi xuống mặt hồ.`;
  if(!HW.ready)toast('Khung cảnh 3D chưa sẵn sàng.');
}
$('#moods').onclick=e=>{const b=e.target.closest('.mood-btn');if(b)pickMood(+b.dataset.i)};

/* ---------- Lối tắt ---------- */
const SC=[
  {title:'Kế hoạch',sub:'Mục tiêu và lịch trình',ic:'<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/>'},
  {title:'Year in Pixels',sub:'Sắc màu từng ngày',ic:'<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="10" y="3" width="5" height="5" rx="1"/><rect x="17" y="3" width="4" height="5" rx="1"/><rect x="3" y="10" width="5" height="5" rx="1"/><rect x="10" y="10" width="5" height="5" rx="1"/><rect x="3" y="17" width="5" height="4" rx="1"/>'},
  {title:'Thư tương lai',sub:'Gửi mình sau này',ic:'<rect x="2" y="5" width="20" height="14" rx="2"/><polyline points="2 7 12 13 22 7"/>'},
  {title:'Bucket List',sub:'Điều muốn thực hiện',ic:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'},
  {title:'Lưu kỷ niệm',sub:'Thả một chiếc lá vàng',magic:true,k:'mem',ic:'<path d="M12 21c0-6 0-9 0-12"/><path d="M12 3c2 3 5 3 7 3-1 3 0 5 2 7-3 0-4 2-4 4-2-1-3 0-5 0s-3-1-5 0c0-2-1-4-4-4 2-2 3-4 2-7 2 0 5 0 7-3z"/>'},
  {title:'Nhật ký',sub:'Viết cho hôm nay',ic:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'}
];
$('#short').innerHTML=SC.map((s,i)=>`<button class="short-btn ${s.magic?'magic':''}" data-i="${i}"><span class="short-ic"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${s.ic}</svg></span><span class="short-tx"><strong>${s.title}</strong><small>${s.sub}</small></span></button>`).join('');
function saveMemory(){
  const g=gm.day;let i=g.d-1-Math.floor(Math.random()*6);for(let k=0;k<8&&g.mem.includes(i);k++)i--;g.mem.push(i);if(gmode==='day')drawGrid(1);
  if(!HW.ready)return toast('Khung cảnh 3D chưa sẵn sàng.');
  const n=HW.memory();toast(`Kỷ niệm đã được lưu. Chiếc lá vàng thứ <b>${n}</b> đang nổi trên mặt hồ.`);
}
$('#short').onclick=e=>{const b=e.target.closest('button');if(!b)return;const it=SC[b.dataset.i];if(it.k==='mem')saveMemory();else toast('Mở màn hình '+it.title+' (đồng bộ theo Autumn Serenity).')};

/* ---------- Mục tiêu (progress bar + Hoàn thành → ma thuật) ---------- */
const GOALS=[
  {t:'Chạy bộ 5 km không nghỉ',s:'Đang thực hiện',p:80,u:'4/5 km'},
  {t:'Đọc xong 20 trang sách',s:'Đang thực hiện',p:60,u:'12/20 trang'},
  {t:'Thiền 10 phút trước khi ngủ',s:'Đang thực hiện',p:70,u:'7/10 phút'}
];
$('#goals').innerHTML=GOALS.map((g,i)=>`<div class="goal" data-i="${i}"><div class="goal-top"><div class="goal-copy"><strong>${g.t}</strong><small>${g.s} · ${g.u}</small></div><button class="goal-btn">Hoàn thành</button></div><div class="bar"><i style="width:${g.p}%"></i></div></div>`).join('');
function completeGoal(el){
  const b=el.querySelector('.goal-btn');if(b.disabled)return;
  b.textContent='✓ Đã xong';b.disabled=true;el.querySelector('.bar i').style.width='100%';el.querySelector('.bar').classList.add('done');
  el.querySelector('small').textContent='Hoàn thành · Chúc mừng bạn';
  if(HW.ready){HW.goal();toast('Tuyệt vời! <b>Sóng ánh vàng</b> vừa lan khắp mặt hồ.')}else toast('Mục tiêu đã hoàn thành.');
}
$('#goals').onclick=e=>{const b=e.target.closest('.goal-btn');if(b)completeGoal(b.closest('.goal'))};

/* ---------- Sắp tới ---------- */
$('#ups').innerHTML=`
  <div class="tl-item"><span class="tl-dot"></span><div class="tl-date">22 tháng 10</div><div class="tl-copy"><strong>Sinh nhật mẹ</strong><small>Còn 6 ngày · Chuẩn bị món quà bất ngờ</small></div></div>
  <div class="tl-item au"><span class="tl-dot"></span><div class="tl-date">26 tháng 10 · Cuối tuần</div><div class="tl-copy"><strong>Dã ngoại bên hồ cùng gia đình</strong><small>Còn 10 ngày · Mang theo máy ảnh và áo ấm</small></div></div>
  <div class="tl-item"><span class="tl-dot"></span><div class="tl-date">31 tháng 12</div><div class="tl-copy"><strong>Tổng kết hành trình năm 2026</strong><small>Mở Life Wrapped và đặt mục tiêu 2027</small></div></div>`;

$('#nav').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;document.querySelectorAll('#nav button').forEach(x=>x.classList.toggle('on',x===b));
  if(b.dataset.n==='life')scrollEl.scrollTo({top:0,behavior:'smooth'});else toast('Tab "'+b.textContent.trim()+'" sẽ đồng bộ theo Autumn Serenity.');
};
$('#scene-btn').onclick=()=>toast('Mở bảng tuỳ chỉnh 3D và hiệu ứng mùa thu.');

/* ---------- Panel ngoài app ---------- */
const seg=(id,fn)=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;$(id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.v)};
seg('#qual',v=>{S.q=+v;if(HW.ready)HW.setQuality(S.q)});
let size=[390,844];
const phone=$('#phone'), shell=$('#shell');
function fit(){
  const st=$('.stage'), s=Math.min(1,(st.clientWidth-24)/(size[0]+16),(st.clientHeight-24)/(size[1]+16));
  phone.style.width=size[0]+'px';phone.style.height=size[1]+'px';phone.style.transform=`translate(${8*s}px,${8*s}px) scale(${s})`;
  shell.style.width=(size[0]+16)*s+'px';shell.style.height=(size[1]+16)*s+'px';
}
seg('#size',v=>{size=v.split('x').map(Number);fit()});
$('#t-anim').onchange=e=>{S.anim=e.target.checked;app.classList.toggle('still',!S.anim)};
$('#t-leaves').onchange=e=>{S.leaves=e.target.checked;if(HW.ready)HW.setLeaves(S.leaves)};
$('#t-koi').onchange=e=>{S.koi=e.target.checked;if(HW.ready)HW.setKoi(S.koi)};
$('#p-mood').onclick=()=>pickMood(Math.floor(Math.random()*5));
$('#p-mem').onclick=saveMemory;
$('#p-magic').onclick=()=>{if(HW.ready){HW.goal();toast('<b>Sóng ánh vàng</b> vừa lan khắp mặt hồ.')}};
$('#p-rain').onclick=()=>{if(HW.ready)HW.rain(22)};
$('#replay').onclick=()=>{app.classList.remove('enter');void app.offsetWidth;app.classList.add('enter');if(HW.ready)HW.replay();scrollEl.scrollTo({top:0})};

new ResizeObserver(()=>drawGrid(1)).observe($('#gridwrap'));
addEventListener('resize',fit);
if(sp_.has('instant')){app.classList.remove('enter')}
fit();setMode('day');
if(sp_.has('instant'))drawGrid(1);
</script>
