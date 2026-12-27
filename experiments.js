/* Independent drawer demos. Based on the eight projects' public examples. */
(() => {
  'use strict';
  const styles = `
    .xp-demo {--xp-dim:#bdbcd3; --xp-track:#353649; display:grid; gap:12px; color:#f4f4ff; line-height:1.45; font-size:.9375rem; text-align:left; letter-spacing:0; font-variant-numeric:tabular-nums}
    .xp-demo * {box-sizing:border-box}
    .xp-demo .xp-top {display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:4px 10px; font-weight:600}
    .xp-demo .xp-tag {font-size:.875rem; font-weight:400; color:var(--xp-dim)}
    .xp-demo .xp-frame {display:grid; gap:9px; min-width:0}
    .xp-demo .xp-viz {display:block; width:100%; height:auto; max-width:312px; justify-self:center; color:var(--xp-accent); overflow:visible; fill:none}
    .xp-demo .xp-viz text {font-family:inherit; font-size:16px; fill:#d1d1e6; stroke:none; text-anchor:middle}
    .xp-demo .xp-viz text.xp-hi {fill:currentColor; font-weight:600}
    .xp-demo .xp-result {font-size:1rem; font-weight:600; color:var(--xp-accent)}
    .xp-demo .xp-note {color:var(--xp-dim); font-size:.875rem; margin-top:3px; line-height:1.55}
    .xp-demo .xp-actions {display:flex; padding:3px; gap:3px; background:rgba(255,255,255,.045); border-radius:11px}
    .xp-demo .xp-actions button {flex:1; cursor:pointer; min-width:0; min-height:38px; width:auto; height:auto; padding:5px 2px; margin:0; border:0; border-radius:8px; font:inherit; font-size:.875rem; color:#d0d0e4; background:none; letter-spacing:0; line-height:1.3}
    .xp-demo .xp-actions button:hover {background:rgba(255,255,255,.09); color:white}
    .xp-demo .xp-actions button[aria-pressed=true] {background:var(--xp-accent); color:#111121; font-weight:600}
    .xp-demo .xp-actions button:focus-visible, .xp-demo input:focus-visible {outline:2px solid white; outline-offset:2px}
    .xp-demo .xp-tune {display:flex; align-items:center; gap:12px; color:#dcdaed; font-size:.875rem}
    .xp-demo .xp-tune input {flex:1; min-width:0; height:38px; margin:0; cursor:pointer; accent-color:var(--xp-accent)}
    .xp-demo .xp-tune output {min-width:45px; text-align:right; font-weight:600; color:var(--xp-accent)}
    .xp-demo .xp-grid {display:grid; grid-template-columns:repeat(3,1fr); gap:8px; text-align:center; font-size:.875rem; color:var(--xp-dim)}
    .xp-demo .xp-grid b {display:block; font-size:1rem; font-weight:600; color:var(--xp-accent); margin-top:3px}
  `;
  const svg = (height, shapes) => `<svg class="xp-viz" viewBox="0 0 300 ${height}" aria-hidden="true">${shapes}</svg>`;
  const seq = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
  const label = (x,y,value,hi=false) => `<text x="${x}" y="${y}" class="${hi?'xp-hi':''}">${value}</text>`;
  const result = (value, note) => `<div><div class="xp-result">${value}</div><div class="xp-note">${note}</div></div>`;
  const grid = (cells) => `<div class="xp-grid">${cells.map(([key,value]) => `<div>${key}<b>${value}</b></div>`).join('')}</div>`;

  function routes(index) {
    // A schematic with 19 stops. The totals come from the 'rush' scenario.
    const stops=[[22,19],[63,19],[97,19],[49,49],[20,78],[60,85],[97,66],[113,38],[106,99],[185,20],[226,20],[277,20],[207,45],[191,76],[227,74],[258,50],[278,90],[237,99],[188,98]];
    const paths = index ? [
      [3,1,2,9,10,11,15,12,9,2,7,3],
      [3,6,8,18,17,16,14,13,18,8,5,3],
      [3,0,4,3],
    ] : [
      [3,7,2,9,10,12,9,2,3],
      [3,5,6,8,18,13,14,17,18,8,3],
      [3,1,0,4,3],
    ];
    const route=(ids,color)=>`<polyline points="${ids.map(i=>stops[i].join(',')).join(' ')}" stroke="${color}" stroke-linejoin="round" stroke-width="2.4"/>`;
    return svg(113, `
      <g stroke="#8382b5" stroke-opacity=".13">${seq(17,i=>`<path d="M${6+18*i} 5v103"/>`)}${seq(6,i=>`<path d="M4 ${10+18*i}h292"/>`)}</g>
      <path d="M148 -1C175 36 126 64 157 114" stroke="#244466" stroke-width="25"/>
      <path d="M117 19H182 M117 57H182 M117 99H182" stroke="#595c77" stroke-width="6"/>
      <circle cx="146" cy="57" r="8" fill="#562939"/><path d="M142 53l8 8m0-8l-8 8" stroke="#ff9e91" stroke-width="2"/>
      ${route(paths[0], 'currentColor')}${route(paths[1],'#92e8e1')}${route(paths[2],'#ffd075')}
      ${stops.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#15162a" stroke="${paths[0].includes(i)?'currentColor':paths[1].includes(i)?'#92e8e1':paths[2].includes(i)?'#ffd075':'#ff9e91'}" stroke-width="2.3"/>`).join('')}`) +
      result(index?'送达 19 站 · 39.0 km':'送达 16 站 · 50.4 km', index?'仍用 3 辆车，多送 3 站，少跑 11.4 公里。':'中桥封闭，红圈是 3 个未送达的站点。');
  }

  function ranking(index) {
    // Top five document IDs from docs/report.json for q23 and q17.
    const from = index ? 'E5' : 'BM25';
    const target = index ? [0,2] : [3,0];
    const links = index ? [[1,0],[2,4]] : [[0,3],[1,2],[2,4]];
    const y = n => 11+n*20;
    const line=([a,b],active=false)=>`<path d="M101 ${y(a)}C149 ${y(a)} 151 ${y(b)} 199 ${y(b)}" stroke="${active?'currentColor':'#51526d'}" stroke-width="${active?3:1.6}"/>`;
    return svg(102, label(31,56,from) + label(270,56,'RRF') +
      links.map(l=>line(l)).join('') + line(target,true) +
      seq(2,c=>seq(5,i=>`<rect x="${c?195:77}" y="${y(i)-4}" width="28" height="8" rx="4" fill="${i===target[c]?'currentColor':'#41435c'}"/>${i===target[c]?label(c?234:66,y(i)+5,i+1,true):''}`))) +
      result(index?'正确文档从第 1 名降至第 3 名':'正确文档从第 4 名升至第 1 名', index?'Q17　钱已扣，订单却仍显示待付款。':'Q23　刚下单，为什么暂时查不到详情？');
  }

  function inventory(index) {
    const cubes=seq(5,i=>{
      const reserved = i>=3 && index===0;
      const sold = i>=3 && index===1;
      return `<g transform="translate(${38+i*56},33)" stroke="${sold?'#727189':reserved?'#ffcc88':'currentColor'}" stroke-width="1.4" stroke-linejoin="round" ${sold?'stroke-dasharray="3 3"':''}>
        <path d="M0 -24L22 -12V12L0 24L-22 12V-12Z" fill="${sold?'none':reserved?'#ffcc88':'currentColor'}" fill-opacity=".16"/>
        <path d="M-22 -12L0 0L22 -12M0 0V24"/>${sold?'':'<path d="M-11 -18L11 -6V3" stroke-width="4"/>'}</g>`;
    });
    return svg(64, cubes) + grid([['实际库存',index===1?3:5],['已预留',index===0?2:0],['可售数量',index===2?5:3]]) +
      `<div class="xp-note">${['买家下单 2 件，先锁定库存，等候支付。','付款成功，扣减 2 件库存并解除预留。','超时关单，2 件商品重新可售。'][index]}</div>`;
  }

  function pixel(index) {
    const red='#fa6659', white='#fff5e9';
    const samples=[[16,5],[38,16],[6,27],[27,38]];
    return svg(108,`
      <path d="M8 95H96M20 101H70M14 87H86" stroke="#6d89b6" stroke-width="2"/>
      <path d="M18 92L31 77H63L86 92Z" fill="#555578"/>
      <path d="M35 81L40 24H54L60 81Z" fill="${white}"/>
      <path d="M37 56L39 39H56L57 56Z" fill="${red}"/>
      <path d="M37 24H57V15L47 7L37 15Z" fill="${red}"/>
      <path d="M39 16H55V24H39Z" fill="#ffd493"/>
      <path d="M41 77V68Q47 62 53 68V77Z" fill="#3d3b56"/>
      <rect x="49" y="51" width="10" height="10" stroke="currentColor" stroke-width="2"/>
      <path d="M59 51L113 19M59 61L113 63" stroke="currentColor" stroke-dasharray="3 4" opacity=".8"/>
      <g transform="translate(113,19)"><rect width="44" height="44" fill="${white}"/><path d="M0 0H44V24L0 32Z" fill="${red}"/>
      ${(index?samples:[[22,22]]).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.4" fill="#11111e" stroke="white"/>`).join('')}</g>
      <path d="M179 38H200M179 45H200" stroke="#b6b6cd" stroke-width="2"/>
      <rect x="224" y="19" width="44" height="44" rx="3" fill="${index?'#fb8a7d':red}"/>
      ${label(135,91,index?'4 个样本':'中心采样')}${label(246,91,'像素颜色')}`) +
      result(index?'3 处采到红色，1 处采到白色':'中心点落在红色条纹内',index?'四个样本取平均，边缘呈现浅红色。':'只采样一次，像素就只保留红色。');
  }

  // Kepler Q1 and Q3 measurements from foldlight/data. Values are median
  // flux residuals (ppm) in 20 min bins within ±8 h of predicted transit.
  const curves = [
    [-9,5,24,9,3,-32,3,-18,-54,-22,-20,-41,-111,-13,-18,-57,-12,55,-1944,-4467,-6053,-6452,-6586,-6699,-6700,-6683,-6472,-6069,-5490,-2079,-75,-64,-17,41,18,-21,-17,-9,5,-5,3,8,-61,0,33,-15,21,-23],
    [-1,11,-32,9,-11,11,-3,35,13,-2,7,-32,32,0,-27,-13,-11,-56,-99,-2697,-5371,-6042,-6361,-6608,-6690,-6676,-6570,-6333,-6011,-4853,-1649,-63,-42,-6,-14,-19,-13,-32,-28,0,-21,3,8,-21,-7,-16,-14,10],
    [-2380,-6051,-6501,-6269,-6467,-6548,-6386,-6459,-6059,-6132,-2863,-80,-124,-51,-71,-45,-39,-30,1,-1,-16,0,7,1,-15,-38,13,5,-1,-6,43,11,19,-14,3,42,14,27,21,15,56,20,3,17,43,49,53,40]
  ];
  function transit(index) {
    const points = curves[index].map((ppm,i)=>[9+6*i,13-ppm*.009]);
    const path = points.map(([x,y])=>x+','+y.toFixed(2)).join(' ');
    return svg(106,`<path d="M6 13H294M6 43H294M6 73H294" stroke="#32334c" stroke-dasharray="3 3"/>
      <rect x="118.5" y="4" width="63" height="78" fill="currentColor" fill-opacity=".12"/>
      <path d="M150 4V82" stroke="currentColor" stroke-opacity=".55" stroke-dasharray="2 4"/>
      <polyline points="${path}" stroke="currentColor" stroke-width="1.7"/>
      ${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.7" fill="currentColor"/>`).join('')}
      ${label(23,101,'−8 h')}${label(150,101,'预测时刻')}${label(277,101,'+8 h')}`) +
      result(index===2?'周期增加 5 分钟':'凌星周期 2.2045633 天', ['Q1 窗口内平均变暗 6,003 ppm。','Q3 窗口内平均变暗 5,856 ppm。','实际变暗已提前到预测窗口外。'][index]);
  }

  function recovery(index) {
    const [bytes, tile7, tile8, rev]=[[105,'sea','land','无'],[173,'sea','land','无'],[174,'reed','已删除','2'],[229,'reed','已删除','3']][index];
    const groups = [[0,105],[105,69],[174,55]];
    const x=b=>6+288*b/229;
    return svg(58,groups.map(([start,size])=>{
      const width=(x(start+size)-x(start))-4;
      const complete=bytes>=start+size;
      const partial=bytes>start&&!complete;
      return `<rect x="${x(start)+2}" y="30" width="${width}" height="18" rx="4" fill="${complete?'currentColor':'#37374b'}"/>
        ${partial?`<rect x="${x(start)+2}" y="30" width="${width-2}" height="18" rx="4" fill="#ffb485" opacity=".75"/>`:''}`;
    }).join('')+`<path d="M${x(bytes)} 22v32" stroke="white" stroke-width="1.5"/>`+label(Math.min(x(bytes),271),15,bytes+' B',true)) +
      grid([['tile/7',tile7],['tile/8',tile8],['rev',rev]]) + `<div class="xp-note">${['前两批完整写入，第三批尚未开始。','第三批只差 1 字节，整批修改都未生效。','补齐最后 1 字节，三项修改同时生效。','四批写入都已完成，版本号更新为 3。'][index]}</div>`;
  }

  function lighting(watts) {
    const lamps=seq(36,i=>{
      const x=18+(i%12)*24, y=14+Math.floor(i/12)*26;
      return `<circle cx="${x}" cy="${y}" r="11" fill="currentColor" fill-opacity="${watts/140}"/>
      <circle cx="${x}" cy="${y}" r="7" fill="currentColor" fill-opacity="${watts/58}"/>
      <circle cx="${x}" cy="${y}" r="4" fill="currentColor" fill-opacity="${.28+watts/34}"/>`;
    });
    return svg(80,lamps) + result(`28 天用电 ${(watts*36*7.5*28/1000).toFixed(2)} kWh`, `36 盏灯每天亮 7.5 小时，总功率 ${36*watts} W。`);
  }

  function matrix(index) {
    const A = [1,2,3,4], B = [2,1,4,3];
    const row=Math.floor(index/2), col=index%2;
    const product = (i,j) => A[2*i]*B[j]+A[2*i+1]*B[j+2];
    const matrixAt = (offset,values,selected) => seq(4,i=>{
      const x=offset+(i%2)*34,y=6+Math.floor(i/2)*34;
      return `<rect x="${x}" y="${y}" width="31" height="31" rx="4" fill="${selected(i)?'currentColor':'#41425d'}" fill-opacity="${selected(i) ? .22 : .35}"/>`+label(x+15.5,y+21,values[i],selected(i));
    });
    return svg(78, matrixAt(9,A,i=>Math.floor(i/2)===row) + label(97,44,'×') + matrixAt(117,B,i=>i%2===col) +
      label(204,44,'=') + matrixAt(225,[0,1,2,3].map(i=>product(Math.floor(i/2),i%2)),i=>i===index)) +
      result(`${A[2*row]} × ${B[col]} + ${A[2*row+1]} × ${B[col+2]} = ${product(row,col)}`, '选个位置，查看对应的行与列如何求积。');
  }

  const projects = {
    'bridge-route': ['中桥施工', '路线示意', routes, ['就近派送','优化方案']],
    'retrieval-diff': ['融合前后排名', '前 5 名', ranking, ['Q23 · 查不到订单','Q17 · 已扣款']],
    'mall-swarm-tradeflow': ['库存变化', '模拟订单', inventory, ['下单','支付成功','超时关闭']],
    'raster-peel': ['灯塔条纹边缘', '采样示意', pixel, ['单点采样','4× MSAA']],
    'foldlight': ['HAT-P-7 b', 'Kepler 实测', transit, ['Q1 拟合','Q3 验证','Q3 +5 分钟']],
    'tornlog': ['保留多少字节？', '日志恢复', recovery, ['105 B','173 B','174 B','229 B'], 1],
    'unitspan': ['展厅照明', '能耗试算', lighting, null, 18],
    'llm-learning': ['矩阵乘法', '2 × 2 示例', matrix, ['左上','右上','左下','右下']]
  };

  window.showExperiment = function(el, slug, accentHex) {
    el.replaceChildren();
    if (!Object.prototype.hasOwnProperty.call(projects,slug)) return;
    if (!document.getElementById('xp-styles')) {
      const style=document.createElement('style');
      style.id='xp-styles';
      style.textContent=styles;
      document.head.appendChild(style);
    }
    const [title,tag,draw,choices,start=0]=projects[slug];
    const root=document.createElement('div');
    root.className='xp-demo';
    root.style.setProperty('--xp-accent',accentHex || '#c2b6ff');
    root.innerHTML=`<div class="xp-top"><span>${title}</span><span class="xp-tag">${tag}</span></div>
      <div class="xp-frame" aria-live="polite" aria-atomic="true"></div>
      ${choices?`<div class="xp-actions" role="group" aria-label="${title}">${choices.map(name=>`<button type="button">${name}</button>`).join('')}</div>`:
        `<label class="xp-tune">单灯功率<input aria-label="单灯功率（瓦）" type="range" min="6" max="24" step="1" value="${start}"><output></output></label>`}`;
    el.appendChild(root);
    const frame=root.querySelector('.xp-frame');
    const buttons=root.querySelectorAll('button');
    const slider=root.querySelector('input');
    const update=value=>{
      frame.innerHTML=draw(value);
      buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed', String(i===value)));
      if (slider) root.querySelector('output').value=value+' W';
    };
    buttons.forEach((btn,i)=>btn.addEventListener('click',()=>update(i)));
    if (slider) slider.addEventListener('input',()=>update(Number(slider.value)));
    update(start);
  };
})();
