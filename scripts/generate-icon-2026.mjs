import fs from "node:fs";
import zlib from "node:zlib";
const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);T[n]=c>>>0;}
function crc32(b){let c=0xffffffff;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function chk(type,data){const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length,0);b.write(type,4,4,"ascii");data.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,8+data.length)),8+data.length);return b;}
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);},mx=(a,b,t)=>a+(b-a)*t;
const sBox=(x,y,bx,by,r)=>{const qx=Math.abs(x)-bx+r,qy=Math.abs(y)-by+r;return Math.min(Math.max(qx,qy),0)+Math.hypot(Math.max(qx,0),Math.max(qy,0))-r;};
const sOct=(x,y,h,r)=>Math.min(sBox(x,y,h,h,r),sBox((x+y)*0.7071,(y-x)*0.7071,h,h,r));
const sCres=(x,y,r1,ox,oy,r2)=>Math.max(Math.hypot(x,y)-r1,-(Math.hypot(x-ox,y-oy)-r2));
function makeIcon(out,size,sc,bg){
  const raw=Buffer.alloc((size*4+1)*size),cx=size/2,cy=size/2;
  for(let y=0;y<size;y++){const row=y*(size*4+1);raw[row]=0;for(let x=0;x<size;x++){
    let r=0,g=0,b=0,a=0;
    const dx=(x-cx)/sc,dy=(y-cy)/sc,rad=Math.hypot(x-cx,y-cy)/(size*0.58);
    if(bg){a=255;const t=cl(rad,0,1);r=mx(18,6,t);g=mx(68,24,t);b=mx(56,20,t);const glow=Math.exp(-rad*rad*3.2)*26;r=cl(r+glow*1.2,0,255);g=cl(g+glow*0.95,0,255);b=cl(b+glow*0.45,0,255);}
    const ov=(cr,cg,cb,cov)=>{const k=cl(cov,0,1);if(k<=0)return;if(!bg&&a<255){const na=k+a/255*(1-k);if(na>0){r=(cr*k+r*(a/255)*(1-k))/na;g=(cg*k+g*(a/255)*(1-k))/na;b=(cb*k+b*(a/255)*(1-k))/na;a=na*255;}}else{r=mx(r,cr,k);g=mx(g,cg,k);b=mx(b,cb,k);a=255;}};
    const dOct=sOct(dx,dy+12,295,28);
    ov(10,42,33,sm(1.5,-1.5,dOct));ov(218,176,78,sm(1.5,-1.5,Math.abs(dOct)-7)*(0.82+0.18*Math.sin((dx-dy)*0.01)));
    const dOctIn=sOct(dx,dy+12,262,22);ov(232,194,104,sm(1.5,-1.5,Math.abs(dOctIn)-2.2)*0.65);
    const dCov=sBox(dx,dy-38,244,148,22);ov(14,58,46,sm(1.5,-1.5,dCov));ov(216,174,80,sm(1.5,-1.5,Math.abs(dCov)-3.5));
    const arch=24*Math.sin(cl(Math.abs(dx)/224,0,1)*Math.PI*0.86);
    const dPg=sBox(dx,dy-24+arch*0.48,224,132,14);
    const sh=1-0.24*Math.exp(-Math.abs(dx)/13),gT=cl((dy+120)/260,0,1);
    ov(mx(253,234,gT)*sh,mx(247,221,gT)*sh,mx(231,191,gT)*sh,sm(1.5,-1.5,dPg));
    if(Math.abs(dx)>28&&Math.abs(dx)<192){const ly=dy-20+arch*0.48;for(let k=-2;k<=2;k++){const dl=Math.abs(ly-k*34)-3;if(dl<1.5)ov(176,142,72,sm(1.5,-1.5,dl)*0.55);}}
    const dRib=sBox(dx,dy-182,11,54,3);if(dRib<1.5&&dy<235-Math.abs(dx)*1.3)ov(186,74,56,sm(1.5,-1.5,dRib));
    const dCr=sCres(dx,dy+205,40,-13,-12,33);ov(242,213,128,sm(1.5,-1.5,dCr));
    const p=row+1+x*4;raw[p]=r|0;raw[p+1]=g|0;raw[p+2]=b|0;raw[p+3]=a|0;
  }}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(size,0);ih.writeUInt32BE(size,4);ih[8]=8;ih[9]=6;
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chk("IHDR",ih),chk("IDAT",zlib.deflateSync(raw,{level:6})),chk("IEND",Buffer.alloc(0))]);
  fs.writeFileSync(out,png);console.log("✅ icon written:",out,png.length);
}
makeIcon("assets/icon.png",1024,1.0,true);
makeIcon("assets/adaptive-icon.png",1024,0.68,false);
makeIcon("assets/splash-icon.png",1024,0.84,false);
