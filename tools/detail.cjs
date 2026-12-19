// Offline 2x detail layer. Load raw float tensors from the official SRVGGNetCompact
// checkpoint without executing the Python pickle. Mirror-pad patches for context.
const fs=require('fs'), sharp=require('sharp'), ort=require('onnxruntime-node')
const {onnx}=require('onnx-proto')
const {execFileSync}=require('child_process')
const file=process.argv[2],dir=process.argv[3]
if(require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')!=='8dc7edb9ac80ccdc30c3a5dca6616509367f05fbc184ad95b731f05bece96292')throw Error('Expected realesr-general-x4v3.pth')
const pad=16, side=384, size=side+2*pad, area=size*size
function model(){
 const node=[],initializer=[]
 const tensor=(name,c)=>({name,type:{tensorType:{elemType:1,shape:{dim:[1,c,size,size].map(dimValue=>({dimValue}))}}}})
 function param(dims){
  const id=initializer.length,name='w'+id
  const rawData=execFileSync('unzip',['-p',file,'archive/data/'+id])
  if(rawData.length!==4*dims.reduce((a,b)=>a*b))throw Error(name)
  initializer.push({name,dims,rawData,dataType:1})
  return name
 }
 let x='rgb'
 for(let i=0;i<34;i++){
  const out=i===33?48:64
  node.push({opType:'Conv',input:[x,param([out,i?64:3,3,3]),param([out])],output:['c'+i],attribute:[{name:'pads',type:7,ints:[1,1,1,1]}]})
  x='c'+i
  if(i<33){
   node.push({opType:'PRelu',input:[x,param([64,1,1])],output:['p'+i]})
   x='p'+i
  }
 }
 return onnx.ModelProto.encode({irVersion:8,opsetImport:[{version:13}],graph:{name:'detail',input:[tensor('rgb',3)],output:[tensor(x,48)],node,initializer}}).finish()
}
async function build(){
 const session=await ort.InferenceSession.create(model(),{intraOpNumThreads:4})
 fs.mkdirSync('detail',{recursive:true})
 for(const i of [5,0,1,2,3,4,6,7,8,9]){
  const source=sharp(dir+'/'+i+'.png').removeAlpha()
  const pieces=[]
  for(let y=0;y<768;y+=side)for(let x=0;x<1536;x+=side){
   const input=await sharp(await source.clone().extend({top:pad,left:pad,right:pad,bottom:pad,extendWith:'mirror'}).png().toBuffer()).extract({left:x,top:y,width:size,height:size}).raw().toBuffer()
   const floats=new Float32Array(3*area)
   for(let k=0;k<area;k++)for(let c=0;c<3;c++)floats[c*area+k]=input[k*3+c]/255
   const {c33}=await session.run({rgb:new ort.Tensor('float32',floats,[1,3,size,size])})
   const data=c33.data,buf=Buffer.alloc(side*side*48)
   for(let t=0;t<side*4;t++)for(let u=0;u<side*4;u++){
    const k=(pad+(t>>2))*size+pad+(u>>2)
    for(let c=0;c<3;c++){
     const v=input[3*k+c]+255*data[(16*c+4*(t%4)+u%4)*area+k]
     buf[(t*side*4+u)*3+c]=Math.min(255,Math.max(0,Math.round(v)))
    }
   }
   const patch=await sharp(buf,{raw:{width:side*4,height:side*4,channels:3}}).resize(side*2).png().toBuffer()
   pieces.push({input:patch,left:x*2,top:y*2})
   console.log(i,x,y,new Date())
  }
  const raw={width:3072,height:1536,channels:3}
  const out=await sharp(await sharp({create:{...raw,background:'black'}}).composite(pieces).png().toBuffer()).removeAlpha().raw().toBuffer()
  const base=await source.resize(3072).raw().toBuffer()
  for(let k=0;k<base.length;k++)base[k]=Math.round(.72*out[k]+.28*base[k])
  for(let j=0;j<2;j++)await sharp(base,{raw}).extract({left:j*1536,top:0,width:1536,height:1536}).webp({quality:90,effort:5}).toFile('detail/'+i+'-'+j+'.webp')
 }
}
build()
