function M(){let e=document.getElementById("app-root");e&&(e.innerHTML=`
    <div class="dashboard-container">
      <header>
        <h1>\u{1F4CA} Verbrauch Gas & Wasser</h1>
        <p class="subtitle">Echtzeit-Verbrauchs\xFCberwachung \xB7 ESPHOME Meters</p>
      </header>

      <section id="live-cards" class="cd-grid"></section>

      <section class="chart-section">
        <div class="chart-header">
          <h2>\u{1F4C8} Verbrauchsverlauf</h2>
          <div id="ds-container"></div>
        </div>
        <div class="chart-wrap">
          <canvas id="consumptionChart"></canvas>
        </div>
      </section>

      <section id="kpi-cards" class="cd-grid"></section>

      <section class="table-section" id="closing-section">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 class="table-title" style="margin:0">\u{1F4CB} Monatsabschluss Z\xE4hlerst\xE4nde</h3>
          <div id="closing-pager" style="display:flex;gap:8px;align-items:center;"></div>
        </div>
        <div id="closing-content"></div>
      </section>

      <section class="table-section" id="history-table-section" style="display:none">
        <h3 class="table-title">\u{1F4CB} Historiendaten</h3>
        <div class="table-wrap" id="history-table"></div>
      </section>
    </div>

    <footer>
      <span>Verbrauchsmonitor \xB7 ESPHOME Meters</span>
      <span id="ts-display"></span>
    </footer>
  `)}var I="waga-period-label";function w(e){let a=new Date,s=new Date,t=new Date;switch(s.setHours(0,0,0,0),t.setHours(23,59,59,999),e){case"today":break;case"gestern":s.setDate(a.getDate()-1),t.setDate(a.getDate()-1);break;case"7tage":s.setDate(a.getDate()-6);break;case"30tage":s.setDate(a.getDate()-29);break;case"monat":s.setDate(1);break}return{from:W(s),to:W(t)}}function W(e){return e.getFullYear()+"-"+String(e.getMonth()+1).padStart(2,"0")+"-"+String(e.getDate()).padStart(2,"0")}function H(e,a,s=""){let t=localStorage.getItem(I)||"Letzte 30 Tage";if(!["Heute","Gestern","Letzte 7 Tage","Letzte 30 Tage","Dieser Monat","Individuell"].includes(t)&&!t.startsWith("Jahr ")&&(t="Letzte 30 Tage"),!document.getElementById("ds-styles")){let n=document.createElement("style");n.id="ds-styles",n.textContent=`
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
    `,document.head.appendChild(n)}let d=new Date().getFullYear(),i="";for(let n=d;n>=2024;n--)i+=`<option value="${n}">Jahr ${n}</option>`;let r=document.createElement("div");r.className="ds-wrap",r.innerHTML=`
    <button class="ds-btn" id="dsBtn">${t}</button>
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
        ${i}
      </select>
      <div class="ds-section" style="cursor:pointer" id="dsCustomToggle">Benutzerdefiniert\u2026</div>
      <div class="ds-custom" id="dsCustom">
        <input type="date" id="dsFrom">
        <input type="date" id="dsTo">
        <button id="dsApply">Anwenden</button>
      </div>
    </div>
  `,e.appendChild(r);let u=r.querySelector("#dsBtn"),c=r.querySelector("#dsDrop"),p=r.querySelector("#dsYear"),v=r.querySelector("#dsCustomToggle"),N=r.querySelector("#dsCustom"),S=r.querySelector("#dsFrom"),z=r.querySelector("#dsTo"),O=r.querySelector("#dsApply");u.addEventListener("click",n=>{n.stopPropagation(),c.classList.toggle("hidden")}),document.addEventListener("click",()=>c.classList.add("hidden")),c.addEventListener("click",n=>n.stopPropagation()),v.addEventListener("click",()=>N.classList.toggle("show"));function h(n,x,f){t=n,localStorage.setItem(I,n),u.textContent=n,c.classList.add("hidden"),c.querySelectorAll(".ds-item").forEach(_=>{_.classList.toggle("active",_.textContent.trim()===n)}),a(x,f)}c.querySelectorAll(".ds-item").forEach(n=>{n.addEventListener("click",()=>{let x=n.dataset.key,f=w(x);h(n.textContent.trim(),f.from,f.to)})}),p.addEventListener("change",()=>{p.value&&h("Jahr "+p.value,p.value+"-01-01",p.value+"-12-31")}),O.addEventListener("click",()=>{S.value&&z.value&&h("Individuell",S.value,z.value)});let D={Heute:"today",Gestern:"gestern","Letzte 7 Tage":"7tage","Letzte 30 Tage":"30tage","Dieser Monat":"monat"};if(D[t]){let n=w(D[t]);h(t,n.from,n.to)}else if(t.startsWith("Jahr ")){let n=t.replace("Jahr ","");h(t,n+"-01-01",n+"-12-31")}else{let n=w("30tage");h("Letzte 30 Tage",n.from,n.to)}}var m=null;function G(e,a){let s=document.getElementById(e);if(!s)return;m&&m.destroy();let t=a.map(r=>r.zeit||r.zeitraum),o=a.map(r=>r.wasser),d=a.map(r=>r.gas),i=a.map(r=>r.warmwasser);m=new Chart(s,{type:"line",data:{labels:t,datasets:[{label:"Wasser (m\xB3)",data:o,borderColor:"#38bdf8",backgroundColor:"rgba(56, 189, 248, 0.05)",borderWidth:1.8,pointRadius:1.5,pointHoverRadius:4,tension:.2,yAxisID:"y"},{label:"Warmwasser (m\xB3)",data:i,borderColor:"#f43f5e",backgroundColor:"rgba(244, 63, 94, 0.05)",borderWidth:1.8,pointRadius:1.5,pointHoverRadius:4,tension:.2,yAxisID:"y"},{label:"Gas (m\xB3)",data:d,borderColor:"#fb923c",backgroundColor:"rgba(251, 146, 60, 0.05)",borderWidth:1.8,pointRadius:1.5,pointHoverRadius:4,tension:.2,yAxisID:"yGas"}]},options:{responsive:!0,maintainAspectRatio:!1,scales:{x:{grid:{color:"#334155"},ticks:{color:"#94a3b8",autoSkip:!0,autoSkipPadding:20,maxTicksLimit:12,maxRotation:0}},y:{position:"left",grid:{color:"#334155"},ticks:{color:"#94a3b8"},title:{display:!0,text:"Wasser / Warmwasser m\xB3",color:"#94a3b8"}},yGas:{position:"right",grid:{drawOnChartArea:!1},ticks:{color:"#94a3b8"},title:{display:!0,text:"Gas m\xB3",color:"#94a3b8"}}}}})}function B(e){!m||!e||!e.length||(m.data.labels=e.map(a=>a.zeit||a.zeitraum),m.data.datasets[0].data=e.map(a=>a.wasser),m.data.datasets[1].data=e.map(a=>a.warmwasser),m.data.datasets[2].data=e.map(a=>a.gas),m.update())}function k(e,a="var(--color-water)",s=80,t=24){if(!e||e.length<2)return"";let o=Math.max(...e),d=Math.min(...e),i=o-d||1,r=s/(e.length-1),u=e.map((c,p)=>`${(p*r).toFixed(1)},${(t-2-(c-d)/i*(t-4)).toFixed(1)}`).join(" ");return`<svg width="${s}" height="${t}" style="display:block;flex-shrink:0;"><polyline points="${u}" fill="none" stroke="${a}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`}function g(e,a,s,t=[],o="",d="",i=""){let r=t.map(c=>`<div class="cd-row"><span class="cd-lbl">${c.label}</span><span class="cd-val" style="${c.color?"color:"+c.color:""}">${c.value}</span></div>`).join(""),u=o?`<span class="cd-badge" style="background:${d||"var(--text-muted)"}20;color:${d||"var(--text-muted)"}">${o}</span>`:"";return`<div class="cd">
    <div class="cd-hdr"><span class="cd-title">${e}</span>${u}</div>
    <div class="cd-hero-row">
      <div class="cd-hero">${a}</div>
      ${i?'<div class="cd-spark">'+i+"</div>":""}
    </div>
    ${s?'<div class="cd-sub">'+s+"</div>":""}
    ${r?'<div class="cd-rows">'+r+"</div>":""}
  </div>`}var l=(e,a)=>Number(e||0).toLocaleString("de-AT",{minimumFractionDigits:a,maximumFractionDigits:a});function F(e){let a=document.getElementById("live-cards");if(!a||!e)return;let s=e.live,t=e.kpi;if(!s||!t)return;let o=s.wasser_current||0,d=s.warmwasser_current||0,i=o>0?Math.round(d/o*1e3)/10:0,r=v=>{if(!v)return"\u2013";try{return new Date(v).toLocaleString("de-DE",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return"\u2013"}},u=g("Z\xE4hler Wasser",l(s.watermeter,3)+" m\xB3",r(s.watermeter_ts),[{label:"Fluss aktuell",value:l(s.wasser_current,1)+" L/min",color:"var(--color-water)"}],"\u{1F6B0}","var(--color-water)"),c=g("Z\xE4hler Warmwasser",l(s.warmwasser,3)+" m\xB3",r(s.warmwasser_ts),[{label:"Dusch-Faktor",value:i.toFixed(1)+" %",color:"var(--color-warmwater)"}],"\u2668\uFE0F","var(--color-warmwater)"),p=g("Z\xE4hler Gas",l(s.gasmeter,2)+" m\xB3",r(s.gasmeter_ts),[{label:"Trend",value:(t.stats.trend_gas>0?"\u25B2 ":"\u25BC ")+l(Math.abs(t.stats.trend_gas),1)+" m\xB3",color:t.stats.trend_gas>0?"var(--color-gas)":"var(--color-water)"}],"\u{1F525}","var(--color-gas)");a.innerHTML=u+c+p}function A(e,a){let s=document.getElementById("kpi-cards");if(!s||!e||!e.kpi)return;let t=e.kpi,o=(t.kosten.kosten_wasser||0)+(t.kosten.kosten_gas||0),d=a&&a.length>2?k(a.map(p=>p.wasser||0),"var(--color-water)",90,28):"",i=a&&a.length>2?k(a.map(p=>p.gas||0),"var(--color-gas)",90,28):"",r=g("Wasser Gesamt",l(t.verbrauch_total_wasser,3)+" m\xB3","",[{label:"Warmwasser",value:l(t.verbrauch_total_warmwasser,3)+" m\xB3",color:"var(--color-warmwater)"},{label:"Kaltwasser",value:l(t.verbrauch_total_kaltwasser,3)+" m\xB3",color:"var(--color-water)"},{label:"\xD8 pro Eintrag",value:l(t.stats.mean_wasser,3)+" m\xB3"}],"","",d),u=g("Gasverbrauch",l(t.verbrauch_total_gas,3)+" m\xB3","",[{label:"\xD8 pro Eintrag",value:l(t.stats.mean_gas,3)+" m\xB3"},{label:"Trend",value:(t.stats.trend_gas>0?"\u25B2":"\u25BC")+" "+l(Math.abs(t.stats.trend_gas),2)+" m\xB3",color:t.stats.trend_gas>0?"var(--color-gas)":"var(--color-water)"}],"","",i),c=g("Kosten Zeitraum",l(o,2)+" \u20AC","",[{label:"Wasser",value:l(t.kosten.kosten_wasser,2)+" \u20AC",color:"var(--color-water)"},{label:"Gas",value:l(t.kosten.kosten_gas,2)+" \u20AC",color:"var(--color-gas)"}]);s.innerHTML=r+u+c}function P(e){let a=document.getElementById("ts-display");if(!(!a||!e))try{let[s,t]=e.split("T");a.textContent="Aktualisiert: "+t.slice(0,8)}catch{a.textContent=""}}function q(e){let a=document.getElementById("history-table-section"),s=document.getElementById("history-table");if(!s||!e||!e.length){a&&(a.style.display="none");return}a.style.display="";let t='<table class="data-table"><thead><tr><th>Zeitraum</th><th>Wasser (m\xB3)</th><th>Warmwasser (m\xB3)</th><th>Gas (m\xB3)</th></tr></thead><tbody>';e.forEach(o=>{t+=`<tr>
      <td>${o.zeit||o.zeitraum||"\u2013"}</td>
      <td class="n" style="color:var(--color-water)">${l(o.wasser,3)}</td>
      <td class="n" style="color:var(--color-warmwater)">${l(o.warmwasser,3)}</td>
      <td class="n" style="color:var(--color-gas)">${l(o.gas,3)}</td>
    </tr>`}),t+="</tbody></table>",s.innerHTML=t}var $=(e,a)=>Number(e||0).toLocaleString("de-AT",{minimumFractionDigits:a,maximumFractionDigits:a}),j=["","Januar","Februar","M\xE4rz","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],y=[],b=0,L=3;async function R(){try{let e=await fetch("api/v1/meter/closing?months=12");if(!e.ok)return;y=(await e.json()).closings||[],b=0,E()}catch(e){console.error("Closing load error:",e)}}function E(){let e=document.getElementById("closing-content"),a=document.getElementById("closing-pager");if(!e||!y.length){e&&(e.innerHTML='<p style="color:var(--text-muted);font-size:.8rem">Keine Daten</p>');return}let s=Math.ceil(y.length/L),t=b*L,o=y.slice(t,t+L),d='<table class="data-table"><thead><tr><th>Monat</th><th>Wasser (m\xB3)</th><th>Warmwasser (m\xB3)</th><th>Gas (m\xB3)</th><th>Ablesung</th></tr></thead><tbody>';if(o.forEach(i=>{let[r,u]=(i.monat||"").split("-"),p=`${j[parseInt(u)]||i.monat} ${r}`,v=i.letzte_ablesung?i.letzte_ablesung.substring(0,16):"\u2013";d+=`<tr>
      <td><strong>${p}</strong></td>
      <td class="n" style="color:var(--color-water)">${$(i.wasser_m3,3)}</td>
      <td class="n" style="color:var(--color-warmwater)">${$(i.warmwasser_m3,3)}</td>
      <td class="n" style="color:var(--color-gas)">${$(i.gas_m3,2)}</td>
      <td style="font-size:.72rem;color:var(--text-muted)">${v}</td>
    </tr>`}),d+="</tbody></table>",e.innerHTML=d,a){let i=`${b+1} / ${s}`;a.innerHTML=`
      <button class="pager-btn" id="closing-prev" ${b===0?"disabled":""}>\u25C0</button>
      <span style="font-size:.75rem;color:var(--text-muted);min-width:50px;text-align:center">${i}</span>
      <button class="pager-btn" id="closing-next" ${b>=s-1?"disabled":""}>\u25B6</button>
    `,document.getElementById("closing-prev")?.addEventListener("click",()=>{b--,E()}),document.getElementById("closing-next")?.addEventListener("click",()=>{b++,E()})}}function J(e,a){return e.map(s=>{let t=s.zeitraum;if(t&&t.includes(" "))try{let[o,d]=t.split(" "),i=o.split("-");a?t=d.substring(0,5):t=`${i[2]}.${i[1]}.${i[0].slice(-2)} ${d.substring(0,5)}`}catch{}else if(t&&t.includes("-W"))try{t="KW "+parseInt(t.split("W")[1],10)}catch{}else if(t&&t.includes("-"))try{let o=t.split("-");o.length===3?t=`${o[2]}.${o[1]}.${o[0].slice(-2)}`:o.length===2&&(t=`${o[1]}.${o[0].slice(-2)}`)}catch{}return{...s,zeit:t}})}var K=!0,C="",T="";async function Z(e,a){C=e,T=a;try{let s=await fetch(`api/v1/consumption/range?start=${e}&end=${a}`);if(!s.ok)return;let t=await s.json();if(F(t),t.ts&&P(t.ts),t.verlauf&&t.verlauf.length>0){let o=e===a,d=J(t.verlauf,o);K?(G("consumptionChart",d),K=!1):B(d),A(t,t.verlauf),q(d)}}catch(s){console.error("API-Fehler:",s)}}function Y(){M(),H(document.getElementById("ds-container"),Z),R(),setInterval(()=>{C&&T&&Z(C,T)},3e4)}Y();console.info("%c \u{1F4A7} Wasser & Gas Dashboard %c ESM v2.0.0 ","color:#fff;background:#0ea5e9;padding:4px 8px;border-radius:4px 0 0 4px;font-size:11px","color:#1a1a2e;background:#a8dadc;padding:4px 8px;border-radius:0 4px 4px 0;font-size:11px");
//# sourceMappingURL=main.bundle.js.map
