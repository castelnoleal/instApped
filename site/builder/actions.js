/* Runtime for the isolated editor and the optional action mirror. */
(function(){
  function bridge(mirror){
    const handlers=new WeakMap(), listen=EventTarget.prototype.addEventListener;
    const send=(kind,data={})=>parent.postMessage({stage:kind,...data},'*');
    EventTarget.prototype.addEventListener=function(type,handler,...args){
      if((type==='click'||type==='submit') && typeof handler==='function' && this.nodeType===1)handlers.set(this,handler);
      return listen.call(this,type,handler,...args);
    };
    function path(el){
      let parts=[];
      for(let n=el;n&&n!==document.documentElement;n=n.parentElement){
        if(n.id && document.getElementById(n.id)===n){parts.unshift('#'+CSS.escape(n.id));break;}
        parts.unshift(n.localName+':nth-child('+(Array.prototype.indexOf.call(n.parentElement.children,n)+1)+')');
      }
      return parts.join('>');
    }
    let selected,playing=mirror,forward=false,oldOutline='';
    function clear(){
      if(selected)selected.style.outline=oldOutline;
      selected=null;
    }
    function act(el){
      if(!el||!el.isConnected)return send('miss');
      forward=true;
      try{el.focus?.({preventScroll:true});el.click();}finally{forward=false;}
    }
    listen.call(window,'click',e=>{
      if(mirror){
        const link=e.target.closest?.('a[href]');
        if(link&&!link.dataset.iabPage&&!link.getAttribute('href').startsWith('#'))e.preventDefault();
      }
      if(forward||playing){
        if(playing&&!mirror&&!forward){
          const target=e.target.closest?.('button,a,[role=button],[role=tab],[onclick],[data-nav]');
          if(target)send('followed',{path:path(target)});
        }
        return;
      }
      const el=e.target;
      if(!el.closest)return;
      let a=el.closest('button,a,input,select,textarea,[role=button],[role=tab],[onclick],[data-nav],[data-action]');
      for(let n=el;n&&n!==a;n=n.parentElement)if(handlers.has(n)||n.onclick){a=n;break;}
      a=a||el;
      e.preventDefault();e.stopImmediatePropagation();
      clear();selected=a;oldOutline=a.style.outline;a.style.outline='3px solid #398bff';
      const fn=handlers.get(a)||a.onclick||handlers.get(a.form)||a.form?.onsubmit;
      send('select',{path:path(a),tag:a.localName,id:a.id,label:(a.getAttribute('aria-label')||a.textContent||a.title||'').trim().slice(0,120),
        href:a.getAttribute('data-iab-page')||a.getAttribute('href')||a.dataset.nav||a.dataset.action||a.getAttribute('aria-controls')||'',
        handler:(a.getAttribute('onclick')||fn?.toString()||'').slice(0,4000),
        text:a.children.length?null:a.textContent.slice(0,2000)});
    },true);
    listen.call(window,'message',async e=>{
      if(e.source!==parent||!e.data)return;
      const d=e.data;
      if(d.cmd==='play'){playing=!!d.on;clear();}
      if(d.cmd==='go'){const a=selected;clear();act(a);}
      if(d.cmd==='edit'&&selected){
        if(d.text!==null)selected.textContent=d.text;
        if(d.color)selected.style.color=d.color;
        clear();
      }
      if(mirror&&d.cmd==='replay'){
        for(const selector of d.paths){
          let el;
          for(let i=0;i<30&&!el;i++){
            el=document.querySelector(selector);
            if(!el)await new Promise(r=>setTimeout(r,80));
          }
          if(!el)return send('miss');
          act(el);
          await new Promise(r=>setTimeout(r,160));
        }
        const header=document.querySelector('h1:not([hidden]),h2:not([hidden]),[aria-current=page]');
        send('replayed',{title:(header?.textContent||document.title||'').trim().slice(0,50)});
      }
    });
    listen.call(window,'error',e=>{if(e.message)send('failure',{message:e.message.slice(0,160)});});
    listen.call(window,'load',()=>send('ready'));
  }

  function doc(p,path,mirror){
    const html=window.IABuilderHtml.inline(p,path,{nav:true,preview:true});
    const policy=mirror?'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' data: blob:; style-src \'unsafe-inline\' data:; img-src data: blob:; font-src data:; form-action \'none\'; base-uri \'none\'">':'';
    return html.replace(/<head(?:\s[^>]*)?>/i,h=>h+policy+'<script>('+bridge.toString()+')('+mirror+')</script>');
  }

  // Match the original listener before falling back to markup or a JSX label.
  function locate(project,page,d){
    const sources=[page,...Object.keys(project.files).filter(k=>k!==page && /\.[jt]sx?$/i.test(k)&&!/^instapped-(runtime|web)\.js$/.test(k))];
    const candidates=[];
    const add=(text,rank)=>{if(text)candidates.push([text,rank]);};
    add(d.handler,95);
    const call=d.handler.match(/^(?:return\s+)?([\w$]+)\s*\(/);
    if(call)add('function '+call[1]+'(',110);
    if(d.id)for(const q of ['"',"'","`"]){
      add('id='+q+d.id+q,70);add('id: '+q+d.id+q,70);
      add('getElementById('+q+d.id+q+')',85);
      add('querySelector('+q+'#'+d.id+q+')',85);
      add('$('+q+d.id+q+')',84);
    }
    if(d.label){
      add('title="'+d.label+'"',68);add("title='"+d.label+"'",68);
      add('>'+d.label+'<',60);add('"'+d.label+'"',45);add("'"+d.label+"'",45);add(d.label,20);
    }
    if(d.href)add(d.href,25);
    let best=null;
    for(const file of sources){
      const text=project.files[file]?.text;
      if(!text)continue;
      for(const [needle,weight] of candidates){
        let pos=-1;
        for(let i=0;i<30;i++){
          pos=text.indexOf(needle,pos+1);if(pos<0)break;
          const start=text.lastIndexOf('\n',pos)+1, end=text.indexOf('\n',pos+needle.length);
          const line=text.slice(start,end<0?text.length:end);
          const score=weight+(/onclick|onPress|addEventListener|<button|<Pressable/i.test(line)?8:0)+(d.id&&line.includes(d.id)?6:0);
          if(best&&best.score>=score)continue;
          let startPos=pos,endPos=pos+needle.length;
          if(needle.startsWith("function ")&&line.includes("}"))endPos=start+line.lastIndexOf("}")+1;
          if(/\.[jt]sx?$/.test(file)){
            const press=line.match(/on(?:Press|Click)\s*=\s*\{[^\n]+?\}(?=\s*[/\w>])/);
            if(press){startPos=start+press.index;endPos=startPos+press[0].length;}
          }
          best={score,file,pos:startPos,end:endPos,line:text.slice(0,pos).split('\n').length,snippet:line.length<350?line.trim():text.slice(Math.max(start,pos-60),pos+180)};
        }
      }
    }
    return best;
  }
  window.IABActions={doc,locate};
})();
