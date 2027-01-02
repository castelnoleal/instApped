// Compile source only. User code executes exclusively inside the project sandbox.
(function(){
  let ready;
  function compiler(){
    if(!ready)ready=new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.src='/builder/vendor/transform.js';
      el.onload=resolve; el.onerror=()=>{ready=null;reject(Error('Cannot load JSX compiler.'));};
      document.head.append(el);
    });
    return ready;
  }
  function boot(entry,modules){
    const {React,createRoot,RN}=window.__native;
    const cache=new Map([['react',React],['react-native',RN],['react-native-web',RN]]);
    function load(id,from=''){
      if(id.startsWith('.')){
        const base=from.split('/');base.pop();
        for(const s of id.split('/'))if(s==='..')base.pop();else if(s!=='.')base.push(s);
        id=base.join('/');
      }
      if(cache.has(id))return cache.get(id);
      const file=['','.web.tsx','.web.jsx','.web.js','.tsx','.jsx','.js','.ts','.json','/index.js','/index.tsx','/index.jsx'].map(x=>id+x).find(x=>Object.hasOwn(modules,x));
      if(!file)throw Error('Missing web dependency: '+id+'. Include a web build with index.html for native packages.');
      if(cache.has(file))return cache.get(file);
      const mod={exports:{}};
      cache.set(file,mod.exports);
      modules[file](mod,mod.exports,x=>load(x,file),React);
      cache.set(file,mod.exports);return mod.exports;
    }
    const root=document.getElementById('rn-root');
    try{
      const app=load(entry);
      createRoot(root,{onUncaughtError:e=>root.textContent=e.message}).render(React.createElement(app.default||app));
    }catch(e){root.textContent=e.message;}
  }
  async function rebuild(p){
    const files=p.files, index=files['index.html']?.text||'';
    const marker=index.match(/<meta name="instapped-entry" content="([\w./ -]+)">/);
    if(!marker||!files['instapped-web.js'])return;
    await compiler();
    const modules=[];
    for(const [path,file] of Object.entries(files)){
      if(file.data&&/\.(png|jpe?g|gif|webp|svg)$/i.test(path)){
        modules.push('['+JSON.stringify(path)+']:function(module){module.exports={uri:'+JSON.stringify(file.data)+'}}');continue;
      }
      if(!file.text||path==='instapped-web.js'||path==='instapped-runtime.js')continue;
      let code;
      if(/\.json$/i.test(path))code='module.exports=JSON.parse('+JSON.stringify(file.text)+');';
      else if(/\.[jt]sx?$/i.test(path)){
        const transforms=['jsx','imports'];
        if(/\.tsx?$/.test(path))transforms.unshift('typescript');
        code=window.jsxTransform(file.text,{transforms,production:true,filePath:path}).code;
      }else continue;
      modules.push('['+JSON.stringify(path)+']:function(module,exports,require,__React){\n'+(!/\b(?:import\s+(?:\* as )?React\b|(?:const|let|var)\s+React\b)/.test(file.text)?'var React=__React;\n':'')+code+'\n}');
    }
    files['instapped-web.js'].text='('+boot.toString()+')('+JSON.stringify(marker[1])+',{'+modules.join(',\n')+'});';
  }
  async function fromFiles(list,options){
    const HP=window.IABuilderHtml;
    if(list.some(f=>/\.html?$/i.test(f.name)&&!/(^|\/)node_modules\//.test(f.name)))return HP.fromFiles(list,options);
    const entry=list.find(f=>/(^|\/)app\.[jt]sx?$/i.test(f.name))||list.find(f=>/(^|\/)index\.[jt]sx?$/i.test(f.name));
    if(!entry)return HP.fromFiles(list,options);
    const response=await fetch('/builder/vendor/native.js');
    if(!response.ok)throw Error('Cannot load React Native Web.');
    const dir=entry.name.slice(0,entry.name.lastIndexOf('/')+1);
    const root=list.every(f=>f.name.startsWith(dir))?dir:'';
    const name=entry.name.slice(root.length);
    if(!/^[\w./ -]+$/.test(name))throw Error('Rename your entry file to App.jsx.');
    const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="instapped-entry" content="'+name+'"><title>React Native Web</title><style>html,body,#rn-root{height:100%;margin:0}#rn-root{display:flex;flex-direction:column}</style></head><body><div id="rn-root"></div><script src="instapped-runtime.js"></script><script src="instapped-web.js"></script></body></html>';
    const notices=await fetch('/builder/vendor/licenses.txt');
    if(!notices.ok)throw Error('Unable to load Web runtime notices.');
    const p=HP.fromFiles([...list,{name:root+'runtime-notices.txt',data:await notices.text()},{name:root+'index.html',data:html},{name:root+'instapped-runtime.js',data:await response.text()},{name:root+'instapped-web.js',data:''}],options);
    await rebuild(p);return p;
  }
  window.nativeImport={fromFiles,rebuild};
})();
