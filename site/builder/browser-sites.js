// ES5 for the legacy browser builder.
window.browserSites = [
 ["studio","Portfolio","Forma Studio","#924328","#fff4e8","Design for everyday places.","Selected work","Courtyard house|Garden room|Harbour loft","Architecture and interiors in Cebu."],
 ["menu","Restaurant","Daybreak","#185747","#f5f6dc","Breakfast by the sea.","Our menu","Mango toast · ₱160|Eggs & rice · ₱180|Cold brew · ₱120","Open Tuesday to Sunday, 7 am to 2 pm."],
 ["business","Services","Orbit Works","#3542a2","#edf1ff","Put your business online.","Services","Brand identity|Web design|Launch support","From a first sketch to a working storefront."],
 ["event","Event","Night Market","#ffcf65","#192036","Meet the makers.","Programme","4 pm · Food stalls|6 pm · Workshops|8 pm · Live music","Saturday at the waterfront. Free entry."],
 ["journal","Journal","Field Notes","#5b4631","#faf6ef","Letters from the islands.","Latest stories","A walk in Daraga|The last ferry|A morning in Parian","A monthly collection of travel stories."],
 ["store","Catalogue","Clay House","#943f60","#ffeef0","Small batches, made by hand.","Collection","Tea bowl · ₱480|Dinner plate · ₱650|Stoneware vase · ₱920","Email us to order or arrange studio pickup."]
];
window.browserPage = function(t,name,color){
 var ink=color||t[3], bg=t[4], dark=t[0]==='event';
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="apple-mobile-web-app-capable" content="yes"><title>'+name+'</title><style>'+
 '*{box-sizing:border-box}body{margin:0;background:'+bg+';color:'+(dark?'white':'#202327')+';font:17px/1.5 Arial,sans-serif}main,nav,footer{max-width:1220px;margin:auto;padding:24px 6%}nav,footer{border-bottom:1px solid;border-top:1px solid}nav b{display:inline-block;margin-right:12%}a{color:inherit;margin-right:20px;display:inline-block;padding:8px 0}h1{font:normal 76px/1.04 '+(/studio|journal|menu/.test(t[0])?'Georgia,serif':'Arial,sans-serif')+';letter-spacing:-.04em;color:'+ink+';max-width:14em;margin:64px 0 20px}section{margin:56px 0}article{display:inline-block;vertical-align:top;width:31%;padding:24px 0;margin-right:2%;border-top:5px solid '+ink+'}h3{margin:8px 0}small{letter-spacing:2px}@media(max-width:700px){nav b,article{display:block;width:100%}h1{font-size:44px;margin-top:20px}section{margin:32px 0}}'+
 '</style></head><body><nav><b>'+name+'</b><a href="#collection">'+t[6]+'</a><a href="#contact">Contact</a></nav><main><h1>'+t[5]+'</h1><p>'+t[8]+'</p><section id="collection"><h2>'+t[6]+'</h2>'+t[7].split('|').map(function(x,i){return '<article><small>0'+(i+1)+'</small><h3>'+x+'</h3></article>';}).join('')+'</section></main><footer id="contact"><b>Get in touch</b><br><a href="mailto:hello@example.com">hello@example.com</a></footer></body></html>';
};
