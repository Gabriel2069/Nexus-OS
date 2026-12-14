/** A bounded, explicit projection for the selected resource. Raw API objects,
 * arbitrary metadata and credentials never become model instructions. */
export function googleContextProjection(value:unknown){
  if(!value||typeof value!=="object")return null;
  const r=value as {service?:unknown;data?:unknown};
  if(typeof r.service!=="string"||!r.data||typeof r.data!=="object")return null;
  const data=r.data as Record<string,unknown>;
  const cut=(v:unknown,n:number)=>typeof v==="string"?v.slice(0,n):"";
  if(r.service==="docs"||r.service==="slides"){
    let content="",visited=0;
    const walk=(v:unknown,depth:number)=>{
      if(!v||typeof v!=="object"||depth>20||visited++>=4000||content.length>=1000)return;
      if(Array.isArray(v)){for(const child of v.slice(0,200))walk(child,depth+1);return;}
      const x=v as Record<string,unknown>;
      if(x.textRun&&typeof x.textRun==="object"){
        content+=cut((x.textRun as {content?:unknown}).content,1000-content.length);
        return;
      }
      for(const [key,child] of Object.entries(x))if(["content","paragraph","elements","table","tableRows","tableCells","slides","pageElements","shape","text","textElements"].includes(key))walk(child,depth+1);
    };
    walk(r.service==="docs"?data.body:data.slides,0);
    return {service:r.service,title:cut(data.title,100),excerpt:content,limited:true};
  }
  if(r.service==="sheets"){
    const values=Array.isArray(data.values)?data.values.slice(0,8).map(row=>Array.isArray(row)?row.slice(0,6).map(cell=>typeof cell==="number"||typeof cell==="boolean"?cell:cut(cell,60)):[]):undefined;
    const properties=data.properties as {title?:unknown}|undefined;
    return {service:r.service,title:cut(properties?.title,100),range:cut(data.range,100),values,limited:true};
  }
  const rows=Array.isArray(data.items)?data.items:Array.isArray(data.files)?data.files:[];
  return {service:r.service,records:rows.slice(0,5).flatMap(item=>{
    if(!item||typeof item!=="object")return [];
    const x=item as Record<string,unknown>;
    const start=x.start as {dateTime?:unknown;date?:unknown}|undefined;
    const end=x.end as {dateTime?:unknown;date?:unknown}|undefined;
    return [{title:cut(x.summary??x.name??x.title,100),id:cut(x.id,200),start:cut(start?.dateTime??start?.date,40),end:cut(end?.dateTime??end?.date,40),status:cut(x.status,30)}];
  }),limited:true};
}
