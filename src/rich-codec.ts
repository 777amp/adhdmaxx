/** Runs in the same guest as host.ui. Treat markup as text, never as DOM or a resource request. */
export const RICH_CODEC = String.raw`
const richEscape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const richUrl=s=>typeof s==='string'&&s.length<=2048&&/^https?:\/\/[^\s"<>]+$/i.test(s);
const exportRich=(runs,format)=>{
  if(!Array.isArray(runs)||runs.length>2048||!['markdown','html'].includes(format))throw bad('invalid','Invalid rich content');
  return runs.map(r=>{
    let s=String(r.text);
    if(format==='html'){
      s=richEscape(s).replace(/\n/g,'<br>');
      for(const [key,tag] of [['bold','strong'],['italic','em'],['underline','u'],['strike','s']])if(r[key])s='<'+tag+'>'+s+'</'+tag+'>';
      if(richUrl(r.link))s='<a href="'+richEscape(r.link)+'">'+s+'</a>';
      if([1,2,3].includes(r.heading))s='<h'+r.heading+'>'+s+'</h'+r.heading+'>';
      return s;
    }
    if(r.bold)s='**'+s+'**';
    if(r.italic)s='_'+s+'_';
    if(r.strike)s='~~'+s+'~~';
    if(richUrl(r.link))s='['+s+']('+r.link+')';
    if([1,2,3].includes(r.heading))s='#'.repeat(r.heading)+' '+s;
    return s;
  }).join('');
};
const importRich=(value,format)=>{
  if(typeof value!=='string'||value.length>50000||!['markdown','html'].includes(format))throw bad('invalid','Invalid rich input');
  const runs=[];
  const decode=s=>s.replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  const add=(text,style)=>{if(!text)return;if(runs.length>=2048)throw bad('limit','Too many rich runs');runs.push({...style,text})};
  if(format==='markdown'){
    value.split('\n').forEach((line,i)=>{
      if(i)add('\n',{});
      const heading=/^(#{1,3}) /.exec(line);
      const style=heading?{heading:heading[1].length}:{};
      if(heading)line=line.slice(heading[0].length);
      line=line.replace(/^[-*] /,'• ');
      const tokens=/\[([^\]\n]{1,1024})\]\((https?:\/\/[^)\s]{1,2048})\)|\*\*|~~|_|\*/g;
      let last=0,m;
      while((m=tokens.exec(line))){
        add(line.slice(last,m.index),style);
        if(m[1])add(m[1],richUrl(m[2])?{...style,link:m[2]}:style);
        else {
          const key=m[0]==='**'?'bold':m[0]==='~~'?'strike':'italic';
          if(style[key])delete style[key];else if(line.indexOf(m[0],tokens.lastIndex)>=0)style[key]=true;else add(m[0],style);
        }
        last=tokens.lastIndex;
      }
      add(line.slice(last),style);
    });
  }else{
    const stack=[{}];
    const tokens=/<[^<>]{1,4096}>/g;
    let pos=0,m;
    while((m=tokens.exec(value))){
      add(decode(value.slice(pos,m.index)),stack.at(-1));pos=tokens.lastIndex;
      const tag=/^<(\/?)([a-z0-9]+)/i.exec(m[0]);
      if(!tag)continue;
      const t=tag[2].toLowerCase();
      if(t==='br'){add('\n',stack.at(-1));continue}
      if(!['b','strong','i','em','u','s','strike','del','a','h1','h2','h3','p','li','div'].includes(t))continue;
      if(tag[1]){
        if(stack.length>1)stack.pop();
        if(['p','li','div'].includes(t))add('\n',{});
        continue;
      }
      if(stack.length>=32)throw bad('limit','HTML nested too deeply');
      const style={...stack.at(-1)};
      if(t==='li')add('• ',style);
      const key={b:'bold',strong:'bold',i:'italic',em:'italic',u:'underline',s:'strike',del:'strike',strike:'strike'}[t];
      if(key)style[key]=true;
      if(t[0]==='h')style.heading=Number(t[1]);
      const href=/\shref\s*=\s*["']([^"']+)["']/i.exec(m[0]);
      if(t==='a'&&href&&richUrl(decode(href[1])))style.link=decode(href[1]);
      stack.push(style);
    }
    add(decode(value.slice(pos)),stack.at(-1));
  }
  return runs;
};
`;
