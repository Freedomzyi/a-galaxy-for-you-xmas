// Textured curved relief, reconstructed from the silhouette of the cut-out tree.
function crystalRenderer(source){
  const layer=document.createElement('canvas');layer.className='relief';layer.setAttribute('aria-hidden','true');
  const gl=layer.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
  if(!gl)return null;
  const vs=`attribute vec2 uv;attribute vec3 position;varying vec2 tex;varying float face;
  uniform float angle,time;void main(){
    tex=uv;float c=cos(angle),s=sin(angle);
    float x=c*position.x+s*position.z;
    float z=c*position.z-s*position.x;
    gl_Position=vec4(x*.94,(1.-uv.y*2.)*.97+z*.013,0.,1.);
    face=position.z;
  }`;
  const fs=`precision mediump float;varying vec2 tex;varying float face;uniform sampler2D art;uniform float time,grown;
  void main(){vec4 p=texture2D(art,tex);float f=smoothstep(1.-tex.y-.08,1.-tex.y+.08,grown);
    float v=sin(tex.y*58.+tex.x*15.-time*1.15)*.5+.5;
    float lum=dot(p.rgb,vec3(.32,.48,.20));float gleam=pow(v,12.)*smoothstep(.60,.94,lum);
    vec3 col=p.rgb*vec3(1.055,.994,1.045)+vec3(.45,.20,.28)*gleam*(.5+face);
    float edge=(1.-f)*f*4.;gl_FragColor=vec4(col+edge*vec3(.88,.47,.54),p.a*f);
  }`;
  function shader(type,code){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const map=document.createElement('canvas');map.width=96;map.height=88;const g=map.getContext('2d');g.drawImage(source,0,0,96,88);
  const data=g.getImageData(0,0,96,88).data, verts=[],indices=[];
  for(let j=0;j<=88;j++){
    let left=95,right=0;for(let i=0;i<96;i++){if(data[(Math.min(j,87)*96+i)*4+3]>40){left=Math.min(i,left);right=Math.max(i,right)}}
    const cx=(left+right+1)/192,r=Math.max(.017,(right-left+2)/192);
    for(let i=0;i<=40;i++){
      const u=i/40,z=r*2*Math.sqrt(Math.max(0,1-((u-cx)/r)**2));
      verts.push(u,j/88,u*2-1,1-j/44,z);
      if(i<40&&j<88){const k=j*41+i;indices.push(k,k+41,k+1,k+41,k+42,k+1)}
    }
  }
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  for(const [name,count,offset] of [['uv',2,0],['position',3,8]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,count,gl.FLOAT,false,20,offset)}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
  const a=gl.getUniformLocation(program,'angle'),t=gl.getUniformLocation(program,'time'),f=gl.getUniformLocation(program,'grown');
  document.getElementById('film').after(layer);layer.hidden=true;
  let lost=false;
  layer.addEventListener('webglcontextlost',ev=>{ev.preventDefault();lost=true;layer.hidden=true});
  return {hide(){layer.hidden=true},paint(L,time,grown,dpr){
    if(lost)return false;
    const w=L.tw/.94,h=L.th/.97;
    const px=Math.max(1,Math.round(w*dpr)),py=Math.max(1,Math.round(h*dpr));
    if(layer.width!==px||layer.height!==py){layer.width=px;layer.height=py;gl.viewport(0,0,px,py)}
    layer.style.cssText='position:absolute;pointer-events:none;width:'+w+'px;height:'+h+'px;left:'+(L.x-w/2)+'px;top:'+(L.tip+(L.th-h)/2)+'px';
    layer.hidden=false;gl.uniform1f(a,.134*sinus(time*.19));gl.uniform1f(t,time%1000);gl.uniform1f(f,grown*1.1);
    gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);return true
  }};
  function sinus(x){return Math.sin(x)}
}
