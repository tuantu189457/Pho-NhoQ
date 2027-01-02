// Offline only. Two replicated texels in an eight-texel guard on every side.
const size=2048,pad=8,extrude=2;
function packRects(images,size=2048){
 const pages=[];
 for(const m of images.slice().sort((a,b)=>b.height-a.height||b.width-a.width)){
  const w=m.width+2*pad,h=m.height+2*pad;
  if(!(m.width>0&&m.height>0&&w<=size&&h<=size))throw Error('Invalid atlas rectangle');
  let placed=false;
  for(let i=0;!placed;i++){
   const p=pages[i]??(pages[i]={rows:[],end:0,items:[]});
   let row=p.rows.find(r=>r.x+w<=size&&h<=r.h);
   if(!row&&p.end+h<=size){
    row={x:0,y:p.end,h};p.rows.push(row);p.end+=h;
   }
   if(row){
    p.items.push({...m,x:row.x+pad,y:row.y+pad,page:i});
    row.x+=w;placed=true;
   }
  }
 }
 return pages;
}
function blit(dst,src,stride,m,channels){
 for(let v=-extrude;v<m.height+extrude;v++){
  const row=Math.max(0,Math.min(v,m.height-1))*m.width;
  const out=(m.y+v)*stride+m.x;
  dst.set(src.subarray(row*channels,(row+m.width)*channels),out*channels);
  for(let i=0;i<channels;i++)for(let j=1;j<=extrude;j++){
   dst[(out-j)*channels+i]=src[row*channels+i];
   dst[(out+m.width-1+j)*channels+i]=src[(row+m.width-1)*channels+i];
  }
 }
}
module.exports={size,pad,extrude,packRects,blit};
