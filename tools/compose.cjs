const sharp=require('sharp'),fs=require('fs')
const W=1536,H=768,R=930-W/2
const src=Array(10)
// Bias the path around important silhouettes in the 324-pixel overlap.
function seamGuide(i,y){
 if(i===7 && y>490) return 220 // restaurant
 if(i===5) return 102+37*Math.cos((y-200)*.007) // station rib
 if(i===2 && y>440) return 165-85*Math.min(1,(y-440)/120) // greenhouse
 if(i===1 && y<290) return 80+159*Math.min(1,Math.max(0,(y-125)/84)) // shuttle
 if(i===4) return 153+75*Math.exp(-(((y-650)/105)**2)) // welder
 if(i===3) return 166+32*Math.sin(y*.011) // engine drawing
 return R+51*Math.sin(y*.007+i*2)+23*Math.cos(y*.015-i)
}
// Find a low-contrast cut through the overlap, favoring curves away from the outer cloud borders.
function join(a,b,i){
 const span=R*2,back=new Int16Array(span*H)
 let cost=new Float32Array(span)
 for(let y=0;y<H;y++){
  const row=new Float32Array(span).fill(Infinity)
  const aim=seamGuide(i,y)
  for(let x=65;x<span-65;x++){
   const l=3*(y*1860+W+x),r=3*(y*1860+x)
   let d=0
   for(let c=0;c<3;c++)d+=Math.abs(a[l+c]-b[r+c])
   let min=Infinity,from=x
   for(let j=-4;j<=4;j++){
    const v=cost[x+j]+Math.abs(j)*6
    if(v<min){from=x+j;min=v}
   }
   row[x]=min+d+(i===5||i===1&&y<288||i===7&&y>510?0.55:0.026)*(x-aim)**2
   back[y*span+x]=from
  }
  cost=row
 }
 let cut=cost.indexOf(Math.min(...cost))
 for(let y=H-1;y>=0;y--){
  for(let x=0;x<span;x++){
   const l=3*(y*1860+W+x),r=3*(y*1860+x)
   const m=Math.max(0,Math.min(1,.5+(x-cut)/16))
   const f=m*m*(3-2*m)
   for(let c=0;c<3;c++)a[l+c]=b[r+c]=Math.round(a[l+c]*(1-f)+b[r+c]*f)
  }
  cut=back[y*span+cut]
 }
 // The freight concourse curves in front of the freighter.
 if(i===5){
  const d='M170 85 C96 116 174 215 129 307 S65 439 67 551 Q65 635 102 693'
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="324" height="768">'+
   [[34,'#312538'],[31,'#d6a167'],[26,'#4e3033'],[21,'#976448'],[16,'#e4bf84'],[12,'#43303b'],[9,'#c69365'],[4,'#ffe1a4']].map(([w,c])=>'<path d="'+d+'" stroke="'+c+'" fill="none" stroke-width="'+w+'"/>').join('')+
   '<path d="'+d+'" stroke="#472e2d" stroke-dasharray="2 27" fill="none" stroke-width="23"/></svg>'
  return sharp(Buffer.from(svg)).raw().toBuffer().then(buf=>{
   for(let y=0;y<H;y++)for(let x=0;x<span;x++){
    const p=4*(span*y+x),alpha=buf[p+3]/255*Math.min(1,Math.max(0,(y-85)/45),Math.max(0,(693-y)/47))
    const l=3*(y*1860+W+x),r=3*(y*1860+x)
    for(let c=0;c<3;c++)a[l+c]=b[r+c]=Math.round(a[l+c]*(1-alpha)+buf[p+c]*alpha)
   }
  })
 }
}
async function build(){
 fs.mkdirSync("scroll",{recursive:true})
 for(let i=0;i<10;i++){
  const input=(process.argv[2]||"../qingming-art")+"/"+i+".png"
  src[i]=await sharp(input).resize(1860,846,{fit:'fill'}).extract({left:0,top:39,width:1860,height:H}).removeAlpha().raw().toBuffer()
  if(i===3)src[i]=await sharp(input).resize(1570,846,{fit:'fill'}).extract({left:0,top:39,width:1570,height:H}).extend({left:145,right:145,extendWith:'mirror'}).removeAlpha().raw().toBuffer()
 }
 for(let i=9;i>0;i--)if(src[i]&&src[i-1])await join(src[i],src[i-1],i)
 const masters=process.argv[3]
 if(masters)fs.mkdirSync(masters,{recursive:true})
 for(let i=0;i<10;i++){
  const tile=sharp(src[i],{raw:{width:1860,height:H,channels:3}})
   .extract({left:i===9?0:R,top:0,width:i===0||i===9?W+R:W,height:H})
   .resize(W,H,{fit:'fill'})
  if(masters)await tile.clone().png().toFile(masters+'/'+i+'.png')
  await tile.webp({quality:94,effort:5}).toFile('scroll/'+i+'.webp')
 }
}
build()
