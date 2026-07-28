var x=null,H={line:"M19 12 L14 17 L10 13 L5 18",bar:"M18 20 L18 10 M12 20 L12 4 M6 20 L6 14"};function K(t){let s=t.length;if(s===0)return[];let a=0,e=0,i=0,r=0;for(let c=0;c<s;c++)a+=c,e+=t[c],i+=c*t[c],r+=c*c;let l=s*r-a*a,n=l===0?0:(s*i-a*e)/l,d=(e-n*a)/s,p=[];for(let c=0;c<s;c++)p.push(Number((n*c+d).toFixed(2)));return p}function z(t,s){let a=s==="bar"?.4:.05,e=s==="bar"?{topLeft:6,topRight:6,bottomLeft:0,bottomRight:0}:0,i=s==="line"?1.5:0,r=s==="bar";t.data.datasets.forEach(d=>{d.id!=="trend"&&(d.id==="kaltwasser"?(d.backgroundColor=`rgba(56, 189, 248, ${a})`,d.borderRadius=r?{topLeft:0,topRight:0,bottomLeft:4,bottomRight:4}:0):d.id==="warmwasser"?(d.backgroundColor=`rgba(244, 63, 94, ${a})`,d.borderRadius=r?{topLeft:6,topRight:6,bottomLeft:0,bottomRight:0}:0):d.id==="gas"&&(d.backgroundColor=`rgba(251, 146, 60, ${a})`,d.borderRadius=e),d.pointRadius=i)});let l=t.options.scales.y;l&&(l.stacked=r);let n=t.options.scales.x;n&&(n.stacked=r)}function P(t,s,a="line"){let e=document.getElementById(t);if(!e)return;x&&x.destroy();let r=["line","bar"].includes(a)?a:"line",l=s.map(u=>u.zeit||u.zeitraum),n=s.map(u=>u.wasser),d=s.map(u=>u.gas),p=s.map(u=>u.warmwasser),f=[{id:"kaltwasser",label:"Kaltwasser (m\xB3)",data:s.map(u=>(u.wasser||0)-(u.warmwasser||0)),borderColor:"#38bdf8",borderWidth:1.8,yAxisID:"y",stack:"wasser"},{id:"warmwasser",label:"Warmwasser (m\xB3)",data:p,borderColor:"#f43f5e",borderWidth:1.8,yAxisID:"y",stack:"wasser"},{id:"gas",label:"Gas (m\xB3)",data:d,borderColor:"#fb923c",borderWidth:1.8,yAxisID:"yGas",stack:"gas"}];if(s.length>=20){let u=s.map(b=>(b.wasser||0)+(b.gas||0)),g=K(u);f.push({id:"trend",label:"Trend (Gesamt)",data:g,type:"line",borderColor:"#a855f7",borderWidth:1.5,borderDash:[5,5],pointRadius:0,pointHoverRadius:0,fill:!1,yAxisID:"y"})}let w={id:"inlineSwitcher",afterDraw(u){let{ctx:g,chartArea:b}=u;if(!b)return;let{right:h,top:v}=b;g.save();let o=22,k=h-55,y=v+5;g.translate(k,y);let S=new Path2D(H.line);g.lineWidth=2.5,g.lineCap="round",g.lineJoin="round",g.strokeStyle=r==="line"?"#38bdf8":"#64748b",g.stroke(S),g.translate(-k,-y);let _=h-25,W=v+5;g.translate(_,W);let rt=new Path2D(H.bar);g.lineWidth=2.5,g.lineCap="round",g.lineJoin="round",g.strokeStyle=r==="bar"?"#38bdf8":"#64748b",g.stroke(rt),g.translate(-_,-W),u._switcherButtons={line:{x:k,y,w:o,h:o},bar:{x:_,y:W,w:o,h:o}},g.restore()}};x=new Chart(e,{type:r,plugins:[w],data:{labels:l,datasets:f},options:{responsive:!0,maintainAspectRatio:!1,onClick(u,g,b){if(!b._switcherButtons)return;let h=u.native.offsetX,v=u.native.offsetY,o=b._switcherButtons;h>=o.line.x&&h<=o.line.x+o.line.w&&v>=o.line.y&&v<=o.line.y+o.line.h?r!=="line"&&(r="line",b.config.type="line",z(b,"line"),b.update()):h>=o.bar.x&&h<=o.bar.x+o.bar.w&&v>=o.bar.y&&v<=o.bar.y+o.bar.h&&r!=="bar"&&(r="bar",b.config.type="bar",z(b,"bar"),b.update())},onHover(u,g,b){if(!b._switcherButtons)return;let h=u.native.offsetX,v=u.native.offsetY,o=b._switcherButtons,k=h>=o.line.x&&h<=o.line.x+o.line.w&&v>=o.line.y&&v<=o.line.y+o.line.h,y=h>=o.bar.x&&h<=o.bar.x+o.bar.w&&v>=o.bar.y&&v<=o.bar.y+o.bar.h;u.native&&u.native.target&&(u.native.target.style.cursor=k||y?"pointer":"default")},scales:{x:{grid:{color:"#334155"},ticks:{color:"#94a3b8",autoSkip:!0,autoSkipPadding:20,maxTicksLimit:12,maxRotation:0}},y:{position:"left",stacked:!1,grid:{color:"#334155"},ticks:{color:"#94a3b8"},title:{display:!0,text:"Kaltwasser / Warmwasser m\xB3",color:"#94a3b8"}},yGas:{position:"right",stacked:!1,grid:{drawOnChartArea:!1},ticks:{color:"#94a3b8"},title:{display:!0,text:"Gas m\xB3",color:"#94a3b8"}}}}}),z(x,r),x.update()}function j(t){if(!x||!t||!t.length)return;x.data.labels=t.map(a=>a.zeit||a.zeitraum),x.data.datasets[0].data=t.map(a=>(a.wasser||0)-(a.warmwasser||0)),x.data.datasets[1].data=t.map(a=>a.warmwasser),x.data.datasets[2].data=t.map(a=>a.gas);let s=x.data.datasets.findIndex(a=>a.id==="trend");if(t.length>=20){let a=t.map(i=>(i.wasser||0)+(i.gas||0)),e=K(a);s!==-1?x.data.datasets[s].data=e:x.data.datasets.push({id:"trend",label:"Trend (Gesamt)",data:e,type:"line",borderColor:"#a855f7",borderWidth:1.5,borderDash:[5,5],pointRadius:0,pointHoverRadius:0,fill:!1,yAxisID:"y"})}else s!==-1&&x.data.datasets.splice(s,1);x.update()}var T=null;function A(t,s){let a=document.getElementById(t);if(!a||!s||!s.length)return;let e=s.map(n=>n.zeit||n.zeitraum),i=s.map(n=>Number((n.kosten_wasser||0).toFixed(4))),r=s.map(n=>Number((n.kosten_gas||0).toFixed(4))),l=[{label:"Wasser (\u20AC)",data:i,backgroundColor:"rgba(56, 189, 248, 0.7)",borderColor:"#38bdf8",borderWidth:1,borderRadius:{topLeft:0,topRight:0,bottomLeft:4,bottomRight:4},borderSkipped:!1},{label:"Gas (\u20AC)",data:r,backgroundColor:"rgba(251, 146, 60, 0.7)",borderColor:"#fb923c",borderWidth:1,borderRadius:{topLeft:4,topRight:4,bottomLeft:0,bottomRight:0},borderSkipped:!1}];if(T){T.data.labels=e,T.data.datasets[0].data=i,T.data.datasets[1].data=r,T.update();return}T=new Chart(a,{type:"bar",data:{labels:e,datasets:l},options:{responsive:!0,maintainAspectRatio:!1,scales:{x:{stacked:!0,grid:{color:"#334155"},ticks:{color:"#94a3b8",autoSkip:!0,autoSkipPadding:20,maxTicksLimit:12,maxRotation:0}},y:{stacked:!0,grid:{color:"#334155"},ticks:{color:"#94a3b8"},title:{display:!0,text:"Kosten (\u20AC)",color:"#94a3b8"}}},plugins:{tooltip:{callbacks:{afterBody:n=>`Gesamt: ${n.reduce((p,c)=>p+c.parsed.y,0).toFixed(3)} \u20AC`}}}}})}var I=(t,s)=>Number(t||0).toLocaleString("de-AT",{minimumFractionDigits:s,maximumFractionDigits:s}),ot=["","Januar","Februar","M\xE4rz","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],D=[],L=0,M=3;async function Y(){try{let t=await fetch("api/v1/meter/closing?months=12");if(!t.ok)return;D=(await t.json()).closings||[],L=0,G()}catch(t){console.error("Closing load error:",t)}}function G(){let t=document.getElementById("closing-content"),s=document.getElementById("closing-pager");if(!t||!D.length){t&&(t.innerHTML='<p style="color:var(--text-muted);font-size:.8rem">Keine Daten</p>');return}let a=Math.ceil(D.length/M),e=L*M,i=D.slice(e,e+M),r='<table class="data-table"><thead><tr><th>Monat</th><th>Wasser (m\xB3)</th><th>Warmwasser (m\xB3)</th><th>Gas (m\xB3)</th><th>Ablesung</th></tr></thead><tbody>';if(i.forEach(l=>{let[n,d]=(l.monat||"").split("-"),c=`${ot[parseInt(d)]||l.monat} ${n}`,f=l.letzte_ablesung?l.letzte_ablesung.substring(0,16):"\u2013";r+=`<tr>
      <td><strong>${c}</strong></td>
      <td class="n" style="color:var(--color-water)">${I(l.wasser_m3,3)}</td>
      <td class="n" style="color:var(--color-warmwater)">${I(l.warmwasser_m3,3)}</td>
      <td class="n" style="color:var(--color-gas)">${I(l.gas_m3,2)}</td>
      <td style="font-size:.72rem;color:var(--text-muted)">${f}</td>
    </tr>`}),r+="</tbody></table>",t.innerHTML=r,s){let l=`${L+1} / ${a}`;s.innerHTML=`
      <button class="pager-btn" id="closing-prev" ${L===0?"disabled":""}>\u25C0</button>
      <span style="font-size:.75rem;color:var(--text-muted);min-width:50px;text-align:center">${l}</span>
      <button class="pager-btn" id="closing-next" ${L>=a-1?"disabled":""}>\u25B6</button>
    `,document.getElementById("closing-prev")?.addEventListener("click",()=>{L--,G()}),document.getElementById("closing-next")?.addEventListener("click",()=>{L++,G()})}}function B(t,s="var(--color-water)",a=80,e=24){if(!t||t.length<2)return"";let i=Math.max(...t),r=Math.min(...t),l=i-r||1,n=a/(t.length-1),d=t.map((p,c)=>`${(c*n).toFixed(1)},${(e-2-(p-r)/l*(e-4)).toFixed(1)}`).join(" ");return`<svg width="${a}" height="${e}" style="display:block;flex-shrink:0;"><polyline points="${d}" fill="none" stroke="${s}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`}function C(t,s,a,e=[],i="",r="",l=""){let n=e.map(p=>`<div class="cd-row"><span class="cd-lbl">${p.label}</span><span class="cd-val" style="${p.color?"color:"+p.color:""}">${p.value}</span></div>`).join(""),d=i?`<span class="cd-badge" style="background:${r||"var(--text-muted)"}20;color:${r||"var(--text-muted)"}">${i}</span>`:"";return`<div class="cd">
    <div class="cd-hdr"><span class="cd-title">${t}</span>${d}</div>
    <div class="cd-hero-row">
      <div class="cd-hero">${s}</div>
      ${l?'<div class="cd-spark">'+l+"</div>":""}
    </div>
    ${a?'<div class="cd-sub">'+a+"</div>":""}
    ${n?'<div class="cd-rows">'+n+"</div>":""}
  </div>`}var m=(t,s)=>Number(t||0).toLocaleString("de-AT",{minimumFractionDigits:s,maximumFractionDigits:s});function O(t){let s=document.getElementById("live-cards");if(!s||!t)return;let a=t.live,e=t.kpi;if(!a||!e)return;let i=a.wasser_current||0,r=a.warmwasser_current||0,l=i>0?Math.round(r/i*1e3)/10:0,n=f=>{if(!f)return"\u2013";try{return new Date(f).toLocaleString("de-DE",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return"\u2013"}},d=C("Z\xE4hler Wasser",m(a.watermeter,3)+" m\xB3",n(a.watermeter_ts),[{label:"Fluss aktuell",value:m(a.wasser_current,1)+" L/min",color:"var(--color-water)"}],"\u{1F6B0}","var(--color-water)"),p=C("Z\xE4hler Warmwasser",m(a.warmwasser,3)+" m\xB3",n(a.warmwasser_ts),[{label:"Dusch-Faktor",value:l.toFixed(1)+" %",color:"var(--color-warmwater)"}],"\u2668\uFE0F","var(--color-warmwater)"),c=C("Z\xE4hler Gas",m(a.gasmeter,2)+" m\xB3",n(a.gasmeter_ts),[{label:"Trend",value:(e.stats.trend_gas>0?"\u25B2 ":"\u25BC ")+m(Math.abs(e.stats.trend_gas),1)+" m\xB3",color:e.stats.trend_gas>0?"var(--color-gas)":"var(--color-water)"}],"\u{1F525}","var(--color-gas)");s.innerHTML=d+p+c}function Z(t,s){let a=document.getElementById("kpi-cards");if(!a||!t||!t.kpi)return;let e=t.kpi,i=(e.kosten.kosten_wasser||0)+(e.kosten.kosten_gas||0),r=s&&s.length>2?B(s.map(c=>c.wasser||0),"var(--color-water)",90,28):"",l=s&&s.length>2?B(s.map(c=>c.gas||0),"var(--color-gas)",90,28):"",n=C("Wasser Gesamt",m(e.verbrauch_total_wasser,3)+" m\xB3","",[{label:"Warmwasser",value:m(e.verbrauch_total_warmwasser,3)+" m\xB3",color:"var(--color-warmwater)"},{label:"Kaltwasser",value:m(e.verbrauch_total_kaltwasser,3)+" m\xB3",color:"var(--color-water)"},{label:"\xD8 pro Eintrag",value:m(e.stats.mean_wasser,3)+" m\xB3"}],"","",r),d=C("Gasverbrauch",m(e.verbrauch_total_gas,3)+" m\xB3","",[{label:"\xD8 pro Eintrag",value:m(e.stats.mean_gas,3)+" m\xB3"},{label:"Trend",value:(e.stats.trend_gas>0?"\u25B2":"\u25BC")+" "+m(Math.abs(e.stats.trend_gas),2)+" m\xB3",color:e.stats.trend_gas>0?"var(--color-gas)":"var(--color-water)"}],"","",l),p=C("Kosten Zeitraum",m(i,2)+" \u20AC","",[{label:"Wasser",value:m(e.kosten.kosten_wasser,2)+" \u20AC",color:"var(--color-water)"},{label:"Gas",value:m(e.kosten.kosten_gas,2)+" \u20AC",color:"var(--color-gas)"}]);a.innerHTML=n+d+p}function N(t){let s=document.getElementById("ts-display");if(!(!s||!t))try{let[a,e]=t.split("T");s.textContent="Aktualisiert: "+e.slice(0,8)}catch{s.textContent=""}}function J(t){let s=document.getElementById("history-table-section"),a=document.getElementById("history-table");if(!a||!t||!t.length){s&&(s.style.display="none");return}s.style.display="";let e='<table class="data-table"><thead><tr><th>Zeitraum</th><th>Wasser (m\xB3)</th><th>Warmwasser (m\xB3)</th><th>Gas (m\xB3)</th><th>Kosten Wasser (\u20AC)</th><th>Kosten Gas (\u20AC)</th><th>Gesamt (\u20AC)</th></tr></thead><tbody>';t.forEach(r=>{let l=r.kosten_wasser||0,n=r.kosten_gas||0;e+=`<tr>
      <td>${r.zeit||r.zeitraum||"\u2013"}</td>
      <td class="n" style="color:var(--color-water)">${m(r.wasser,3)}</td>
      <td class="n" style="color:var(--color-warmwater)">${m(r.warmwasser,3)}</td>
      <td class="n" style="color:var(--color-gas)">${m(r.gas,3)}</td>
      <td class="n">${m(l,3)}</td>
      <td class="n">${m(n,3)}</td>
      <td class="n" style="font-weight:600">${m(l+n,3)}</td>
    </tr>`}),e+="</tbody></table>",a.innerHTML=e;let i=document.getElementById("csvBtnHistory");i&&(i.onclick=()=>nt(t))}function nt(t){if(!t||!t.length)return;let s=";",a=["Zeitraum","Wasser (m\xB3)","Warmwasser (m\xB3)","Gas (m\xB3)","Kosten Wasser (\u20AC)","Kosten Gas (\u20AC)","Gesamt (\u20AC)"],e=t.map(d=>{let p=d.kosten_wasser||0,c=d.kosten_gas||0;return[d.zeit||d.zeitraum||"",(d.wasser||0).toFixed(3),(d.warmwasser||0).toFixed(3),(d.gas||0).toFixed(3),p.toFixed(3),c.toFixed(3),(p+c).toFixed(3)].join(s)}),i="\uFEFF"+a.join(s)+`
`+e.join(`
`),r=new Blob([i],{type:"text/csv;charset=utf-8;"}),l=URL.createObjectURL(r),n=document.createElement("a");n.href=l,n.download=`verbrauch_${new Date().toISOString().slice(0,10)}.csv`,n.click(),URL.revokeObjectURL(l)}function q(t){let s=document.getElementById("consumption-kpi");if(!s||!t||!t.length)return;let a=t.reduce((f,w)=>f+(w.wasser||0),0),e=t.reduce((f,w)=>f+(w.warmwasser||0),0),i=a-e,r=t.reduce((f,w)=>f+(w.gas||0),0),l=a/t.length,n=r/t.length,d=t.length>1?t[t.length-1].wasser-t[0].wasser:0,p=t.length>1?t[t.length-1].gas-t[0].gas:0,c=(f,w,u="var(--text)")=>`<div style="display:flex;flex-direction:column;align-items:center;padding:8px 14px;border:1px solid var(--border,#334155);border-radius:10px;background:var(--surface,#1e2235);min-width:90px;">
      <span style="font-size:1.1rem;font-weight:700;color:${u};line-height:1.2;">${f}</span>
      <span style="font-size:.65rem;color:var(--text-muted,#94a3b8);margin-top:2px;white-space:nowrap;">${w}</span>
    </div>`;s.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:10px 0;">'+c(m(i,2),"\u03A3 Kaltwasser m\xB3","#38bdf8")+c(m(e,2),"\u03A3 Warmwasser m\xB3","#f43f5e")+c(m(a,2),"\u03A3 Gesamt Wasser m\xB3","#a78bfa")+c(m(r,2),"\u03A3 Gas m\xB3","#fb923c")+c(m(l,3),"\xD8 Wasser m\xB3","#38bdf8")+c(m(n,3),"\xD8 Gas m\xB3","#fb923c")+c((d>=0?"+":"")+m(d,3),"\u21C5 Wasser m\xB3","#a855f7")+c((p>=0?"+":"")+m(p,3),"\u21C5 Gas m\xB3","#a855f7")+"</div>"}function V(t){let s=document.getElementById("cost-kpi");if(!s||!t||!t.length)return;let a=t.reduce((d,p)=>d+(p.kosten_wasser||0),0),e=t.reduce((d,p)=>d+(p.kosten_gas||0),0),i=a+e,r=i/t.length,l=Math.max(...t.map(d=>(d.kosten_wasser||0)+(d.kosten_gas||0))),n=(d,p,c="var(--text)")=>`<div style="display:flex;flex-direction:column;align-items:center;padding:8px 14px;border:1px solid var(--border,#334155);border-radius:10px;background:var(--surface,#1e2235);min-width:90px;">
      <span style="font-size:1.1rem;font-weight:700;color:${c};line-height:1.2;">${d}</span>
      <span style="font-size:.65rem;color:var(--text-muted,#94a3b8);margin-top:2px;white-space:nowrap;">${p}</span>
    </div>`;s.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:10px 0;">'+n(m(a,2)+" \u20AC","\u03A3 Wasser","#38bdf8")+n(m(e,2)+" \u20AC","\u03A3 Gas","#fb923c")+n(m(i,2)+" \u20AC","\u03A3 Gesamt","#a855f7")+n(m(r,3)+" \u20AC","\xD8/Eintrag","var(--text)")+n(m(l,3)+" \u20AC","Max","#ef4444")+"</div>"}var U="waga-period-label";function F(t){let s=new Date,a=new Date,e=new Date;switch(a.setHours(0,0,0,0),e.setHours(23,59,59,999),t){case"today":break;case"gestern":a.setDate(s.getDate()-1),e.setDate(s.getDate()-1);break;case"7tage":a.setDate(s.getDate()-6);break;case"30tage":a.setDate(s.getDate()-29);break;case"monat":a.setDate(1);break}return{from:X(a),to:X(e)}}function X(t){return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0")}function Q(t,s,a=""){let e=localStorage.getItem(U)||"Letzte 30 Tage";if(!["Heute","Gestern","Letzte 7 Tage","Letzte 30 Tage","Dieser Monat","Individuell"].includes(e)&&!e.startsWith("Jahr ")&&(e="Letzte 30 Tage"),!document.getElementById("ds-styles")){let o=document.createElement("style");o.id="ds-styles",o.textContent=`
      .ds-wrap { position: relative; display: inline-flex; align-items: center; gap: 6px; }
      .ds-btn {
        padding: 6px 14px; border-radius: 8px;
        border: 1px solid var(--border); background: var(--surface);
        color: var(--text); cursor: pointer; font-size: .82rem; font-weight: 600;
      }
      .ds-btn::after { content: " \u25BE"; opacity: .6; }
      .ds-dropdown {
        position: absolute; top: calc(100% + 6px); right: 0;
        min-width: 220px; border-radius: 12px; padding: 6px;
        z-index: 9999; max-height: 420px; overflow-y: auto;
        box-shadow: 0 16px 48px rgba(0,0,0,.5);
        background: var(--surface); border: 1px solid var(--border);
      }
      .ds-dropdown.hidden { display: none; }
      .ds-section { font-size: .68rem; font-weight: 700; color: var(--text-muted); padding: 8px 12px 2px; text-transform: uppercase; letter-spacing: .5px; }
      .ds-item { padding: 8px 12px; border-radius: 8px; font-size: .82rem; color: var(--text); cursor: pointer; }
      .ds-item:hover { background: rgba(128,128,128,.12); }
      .ds-item.active { background: var(--color-water); color: var(--bg); font-weight: 600; }
      .ds-select { width: calc(100% - 24px); margin: 4px 12px; padding: 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: .82rem; }
      .ds-custom { padding: 8px 12px; display: none; }
      .ds-custom.show { display: flex; flex-direction: column; gap: 6px; }
      .ds-custom input { padding: 5px 8px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: .82rem; }
      .ds-custom button { padding: 6px; border-radius: 6px; border: none; background: var(--color-water); color: var(--bg); font-size: .82rem; cursor: pointer; font-weight: 600; }
    `,document.head.appendChild(o)}let r=new Date().getFullYear(),l="";for(let o=r;o>=2024;o--)l+=`<option value="${o}">Jahr ${o}</option>`;let n=document.createElement("div");n.className="ds-wrap",n.innerHTML=`
    <button class="ds-btn" id="dsBtn">${e}</button>
    <div class="ds-dropdown hidden" id="dsDrop">
      <div class="ds-section">Zeitraum</div>
      <div class="ds-item" data-key="today">Heute</div>
      <div class="ds-item" data-key="gestern">Gestern</div>
      <div class="ds-item" data-key="7tage">Letzte 7 Tage</div>
      <div class="ds-item" data-key="30tage">Letzte 30 Tage</div>
      <div class="ds-item" data-key="monat">Dieser Monat</div>
      <div class="ds-section">Archiv</div>
      <select class="ds-select" id="dsYear">
        <option value="">Jahr ausw\xE4hlen\u2026</option>
        ${l}
      </select>
      <div class="ds-section" style="cursor:pointer" id="dsCustomToggle">Benutzerdefiniert\u2026</div>
      <div class="ds-custom" id="dsCustom">
        <input type="date" id="dsFrom">
        <input type="date" id="dsTo">
        <button id="dsApply">Anwenden</button>
      </div>
    </div>
  `,t.appendChild(n);let d=n.querySelector("#dsBtn"),p=n.querySelector("#dsDrop"),c=n.querySelector("#dsYear"),f=n.querySelector("#dsCustomToggle"),w=n.querySelector("#dsCustom"),u=n.querySelector("#dsFrom"),g=n.querySelector("#dsTo"),b=n.querySelector("#dsApply");d.addEventListener("click",o=>{o.stopPropagation(),p.classList.toggle("hidden")}),document.addEventListener("click",()=>p.classList.add("hidden")),p.addEventListener("click",o=>o.stopPropagation()),f.addEventListener("click",()=>w.classList.toggle("show"));function h(o,k,y){e=o,localStorage.setItem(U,o),d.textContent=o,p.classList.add("hidden"),p.querySelectorAll(".ds-item").forEach(S=>{S.classList.toggle("active",S.textContent.trim()===o)}),s(k,y)}p.querySelectorAll(".ds-item").forEach(o=>{o.addEventListener("click",()=>{let k=o.dataset.key,y=F(k);h(o.textContent.trim(),y.from,y.to)})}),c.addEventListener("change",()=>{c.value&&h("Jahr "+c.value,c.value+"-01-01",c.value+"-12-31")}),b.addEventListener("click",()=>{u.value&&g.value&&h("Individuell",u.value,g.value)});let v={Heute:"today",Gestern:"gestern","Letzte 7 Tage":"7tage","Letzte 30 Tage":"30tage","Dieser Monat":"monat"};if(v[e]){let o=F(v[e]);h(e,o.from,o.to)}else if(e.startsWith("Jahr ")){let o=e.replace("Jahr ","");h(e,o+"-01-01",o+"-12-31")}else{let o=F("30tage");h("Letzte 30 Tage",o.from,o.to)}}function tt(){let t=document.getElementById("app-root");t&&(t.innerHTML=`
    <div class="header" style="position: relative; padding-right: 20px;">

        <div class="title-info">
            <h1 id="title">Verbrauch <span style="color: #f59e0b;">Gas</span> & <span style="color: #0ea5e9;">Wasser</span></h1>
            <div class="subtitle" id="subtitle">Echtzeit-Verbrauchs\xFCberwachung \xB7 ESPHOME Meters</div>
        </div>

        <div class="header-right">
            <span id="header-update" class="header-update-pill"></span>
        </div>

        <!-- \u{1F31F} HIER AKTUALISIERT: Gasflamme in Gelb/Orange und Wassertropfen in Blau -->
        <div class="header-bg-wrapper" style="position: absolute; right: 20px; top: 50%; transform: translateY(-50%); pointer-events: none; z-index: 1;">
          <svg style="width: auto; height: 75px; stroke: currentColor; stroke-width: 2; fill: none; stroke-linecap: round; stroke-linejoin: round; opacity: 0.55;" viewBox="0 0 800 200">
            <!-- \u{1F525} Gasflamme links (Gelb/Orange mit warmem Fill) -->
            <path d="M 170 120 C 170 90, 190 60, 205 40 C 210 55, 220 70, 225 80 C 235 65, 245 50, 245 30 C 255 55, 260 85, 245 115 C 235 130, 215 140, 205 140 C 185 140, 170 130, 170 120 Z" stroke="#f59e0b" fill="#f59e0b" fill-opacity="0.2" stroke-width="4" />
            <path d="M 190 120 C 190 105, 200 90, 205 80 C 210 90, 220 105, 220 120 C 220 130, 210 135, 205 135 C 200 135, 190 130, 190 120 Z" stroke="#ef4444" fill="#ef4444" fill-opacity="0.3" stroke-width="3" />

            <!-- \u26A1 Verbindungslinie & Puls (Bleibt dezent in der Textfarbe) -->
            <path d="M 50 100 L 150 100 M 260 100 L 290 100 L 305 100 L 315 50 L 330 160 L 345 20 L 360 130 L 370 100 L 410 100" stroke="currentColor" stroke-width="5" />
            <path d="M 410 100 L 460 100 L 470 60 L 485 150 L 500 30 L 515 120 L 525 100 L 580 100" stroke="currentColor" stroke-width="5" />

            <!-- \u{1F4A7} Wassertropfen rechts (Klares Blau mit frischem Fill) -->
            <path d="M 620 115 C 620 135, 638 150, 660 150 C 682 150, 700 135, 700 115 C 700 95, 660 40, 660 40 C 660 40, 620 95, 620 115 Z" stroke="#0ea5e9" fill="#0ea5e9" fill-opacity="0.2" stroke-width="5" />
            <path d="M 640 110 C 640 100, 650 90, 655 85" stroke="#38bdf8" stroke-width="3" />

            <path d="M 700 100 L 750 100" stroke="currentColor" stroke-width="5" />
          </svg>
        </div>

    </div>
    <div class="dashboard-container">

      <section id="live-cards" class="cd-grid"></section>

      <section id="kpi-cards" class="cd-grid"></section>

      <section class="chart-section">
        <div class="chart-header">
          <h2>\u{1F4C8} Verbrauchsverlauf</h2>
          <div id="ds-container"></div>
        </div>
        <div class="chart-wrap">
          <canvas id="consumptionChart"></canvas>
        </div>
        <div class="chart-kpi-bar" id="consumption-kpi"></div>
      </section>

      <section class="chart-section">
        <div class="chart-header">
          <h2>\u{1F4B0} Kostenverlauf</h2>
        </div>
        <div class="chart-wrap">
          <canvas id="costChart"></canvas>
        </div>
        <div class="chart-kpi-bar" id="cost-kpi"></div>
      </section>

      <section class="table-section" id="closing-section">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 class="table-title" style="margin:0">\u{1F4CB} Monatsabschluss Z\xE4hlerst\xE4nde</h3>
          <div id="closing-pager" style="display:flex;gap:8px;align-items:center;"></div>
        </div>
        <div id="closing-content"></div>
      </section>

      <section class="table-section" id="history-table-section" style="display:none">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 class="table-title" style="margin:0">\u{1F4CB} Historiendaten</h3>
          <button class="csv-btn" id="csvBtnHistory">\u2B07 CSV</button>
        </div>
        <div class="table-wrap" id="history-table"></div>
      </section>
    </div>

    <!-- \u{1F31F} HIER NEU: Der Design-Umschalter sitzt jetzt sicher im Footer-Text -->
    <footer style="text-align:center;color:var(--muted);font-size:.7rem;padding:16px;user-select:none;">
        Verbrauchsmonitor  \xB7 Auto-Refresh <span id="refreshInterval">60</span>s
        <span style="margin: 0 8px; color: var(--border);">|</span>
        <span id="themeToggleFooter" style="cursor:pointer; font-weight:500; text-decoration:underline;">\u{1F313} Design wechseln</span>
    </footer>
  `)}function et(t,s){return t.map(a=>{let e=a.zeitraum;if(e&&e.includes(" "))try{let[i,r]=e.split(" "),l=i.split("-");s?e=r.substring(0,5):e=`${l[2]}.${l[1]}.${l[0].slice(-2)} ${r.substring(0,5)}`}catch{}else if(e&&e.includes("-W"))try{e="KW "+parseInt(e.split("W")[1],10)}catch{}else if(e&&e.includes("-"))try{let i=e.split("-");i.length===3?e=`${i[2]}.${i[1]}.${i[0].slice(-2)}`:i.length===2&&(e=`${i[1]}.${i[0].slice(-2)}`)}catch{}return{...a,zeit:e}})}var st=!0,E="",$="",at="health-theme";async function R(t,s){E=t,$=s;try{let a=await fetch(`api/v1/consumption/range?start=${t}&end=${s}`);if(!a.ok)return;let e=await a.json();if(O(e),e.ts&&N(e.ts),e.verlauf&&e.verlauf.length>0){let i=t===s,r=et(e.verlauf,i);st?(P("consumptionChart",r),st=!1):j(r),A("costChart",r),q(r),V(r),Z(e,e.verlauf),J(r);let l=document.getElementById("header-update");if(l){let d=new Date,p=d.toLocaleDateString("sv-SE"),c=d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});l.textContent=`${p} um ${c} Uhr`}let n=document.getElementById("no-data-banner");n&&n.remove()}else{let i=document.getElementById("no-data-banner");if(!i){i=document.createElement("div"),i.id="no-data-banner",i.style.cssText="padding:16px;margin:12px 0;border-radius:10px;background:var(--bg3,#22263a);border:1px solid var(--orange,#f59e0b);color:var(--orange,#f59e0b);text-align:center;font-weight:600;font-size:14px;";let r=document.getElementById("consumptionChart");r&&r.parentNode.insertBefore(i,r)}i.textContent=`\u26A0 Keine Messdaten f\xFCr den gew\xE4hlten Zeitraum (${t} \u2013 ${s})`}}catch(a){console.error("API-Fehler:",a)}}function it(){let t=localStorage.getItem(at)||"light";document.documentElement.setAttribute("data-theme",t);let s=document.getElementById("themeToggleFooter");s&&(s.innerHTML=t==="dark"?"\u2600\uFE0F Helles Design":"\u{1F319} Dunkles Design")}function dt(){tt(),it(),Q(document.getElementById("ds-container"),R),Y(),setInterval(()=>{E&&$&&R(E,$)},3e4)}dt();document.addEventListener("click",t=>{if(t.target&&t.target.id==="themeToggleFooter"){let a=(document.documentElement.getAttribute("data-theme")||"light")==="dark"?"light":"dark";document.documentElement.setAttribute("data-theme",a),localStorage.setItem(at,a),t.target.innerHTML=a==="dark"?"\u2600\uFE0F Helles Design":"\u{1F319} Dunkles Design",E&&$&&R(E,$)}});console.info("%c \u{1F4A7} Wasser & Gas Dashboard %c ESM v2.1.0 ","color:#fff;background:#0ea5e9;padding:4px 8px;border-radius:4px 0 0 4px;font-size:11px","color:#1a1a2e;background:#a8dadc;padding:4px 8px;border-radius:0 4px 4px 0;font-size:11px");
//# sourceMappingURL=main.bundle.js.map
