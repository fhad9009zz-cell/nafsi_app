import fs from "node:fs";
import zlib from "node:zlib";
const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);T[n]=c>>>0;}
function crc32(b){let c=0xffffffff;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function chk(type,data){const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length,0);b.write(type,4,4,"ascii");data.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,8+data.length)),8+data.length);return b;}
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);},mx=(a,b,t)=>a+(b-a)*t;
const sBox=(x,y,bx,by,r)=>{const qx=Math.abs(x)-bx+r,qy=Math.abs(y)-by+r;return Math.min(Math.max(qx,qy),0)+Math.hypot(Math.max(qx,0),Math.max(qy,0))-r;};
const sOct=(x,y,h,r)=>Math.min(sBox(x,y,h,h,r),sBox((x+y)*0.7071,(y-x)*0.7071,h,h,r));
const sRing=(x,y,rad,th)=>Math.abs(Math.hypot(x,y)-rad)-th;
function makeIcon(out,size,sc,bg){
  const raw=Buffer.alloc((size*4+1)*size),cx=size/2,cy=size/2;
  for(let y=0;y<size;y++){const row=y*(size*4+1);raw[row]=0;for(let x=0;x<size;x++){
    let r=0,g=0,b=0,a=0;
    const dx=(x-cx)/sc,dy=(y-cy)/sc;
    if(bg){a=255;r=250;g=246;b=236;}
    const ov=(cr,cg,cb,cov)=>{const k=cl(cov,0,1);if(k<=0)return;if(!bg&&a<255){const na=k+a/255*(1-k);if(na>0){r=(cr*k+r*(a/255)*(1-k))/na;g=(cg*k+g*(a/255)*(1-k))/na;b=(cb*k+b*(a/255)*(1-k))/na;a=na*255;}}else{r=mx(r,cr,k);g=mx(g,cg,k);b=mx(b,cb,k);a=255;}};
    const dOut=sOct(dx,dy,320,26);
    ov(197,155,56,sm(1.5,-1.5,Math.abs(dOut)-3.5));
    const dMed=sOct(dx,dy,296,24);
    ov(23,89,69,sm(1.5,-1.5,dMed));
    ov(212,175,78,sm(1.5,-1.5,Math.abs(dMed)-6));
    const dIn=sOct(dx,dy,264,20);
    ov(235,204,120,sm(1.5,-1.5,Math.abs(dIn)-2.2)*0.75);
    const dRos=sRing(dx,dy+120,38,2.5);
    ov(235,204,120,sm(1.5,-1.5,dRos));
    ov(212,175,78,sm(1.5,-1.5,Math.hypot(dx,dy+120)-12));
    const dCov=sBox(dx,dy-38,224,132,20);
    ov(15,63,49,sm(1.5,-1.5,dCov));
    ov(218,178,84,sm(1.5,-1.5,Math.abs(dCov)-3.5));
    const arch=20*Math.sin(cl(Math.abs(dx)/204,0,1)*Math.PI*0.86);
    const dPg=sBox(dx,dy-26+arch*0.45,204,116,12);
    const sh=1-0.18*Math.exp(-Math.abs(dx)/13);
    ov(255*sh,253*sh,247*sh,sm(1.5,-1.5,dPg));
    if(Math.abs(dx)>24&&Math.abs(dx)<172){const ly=dy-22+arch*0.45;for(let k=-2;k<=2;k++){const dl=Math.abs(ly-k*30)-2.4;if(dl<1.5)ov(186,148,74,sm(1.5,-1.5,dl)*0.6);}}
    const dRib=sBox(dx,dy-158,10,46,3);if(dRib<1.5&&dy<202-Math.abs(dx)*1.2)ov(186,78,58,sm(1.5,-1.5,dRib));
    const p=row+1+x*4;raw[p]=r|0;raw[p+1]=g|0;raw[p+2]=b|0;raw[p+3]=a|0;
  }}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(size,0);ih.writeUInt32BE(size,4);ih[8]=8;ih[9]=6;
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chk("IHDR",ih),chk("IDAT",zlib.deflateSync(raw,{level:6})),chk("IEND",Buffer.alloc(0))]);
  fs.writeFileSync(out,png);console.log("✅ icon written:",out,png.length);
}
makeIcon("assets/icon.png",1024,1.0,true);
makeIcon("assets/adaptive-icon.png",1024,0.68,false);
makeIcon("assets/splash-icon.png",1024,0.82,false);
