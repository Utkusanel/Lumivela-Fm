// Rude: çalan sese göre hareket eden, rengi duygusuna göre değişen küre.
// Dokunmaya ve imlece tepki vermez, yalnızca yanlış şifrede kızarır. Çok nadiren
// glitch ile iki saniyeliğine kendi renginde bir kalbe döner.
const RUDE_FRAG = `precision highp float;
// L: titreşimin boyu, N: titreşimin anı. U, M, V: bas, orta, tiz. Bas ağır akar, boyu vuruşla değişmez: Rude kalp gibi atmaz.
// VR: son dört vuruş (yönü, yaşı, gücü). Her biri yüzeyde bir yerden doğup iki yana yürüyen bir dalgadır, sonra halkalara geçer.
// B: uyku, C: konuşurken kıpırtı, I: yeni şarkıya kulak kabartma.
// U: bas, M: orta, V: tiz, A: sinir. Y açık, O orta, P ikinci, Q koyu renk. D: dürtülen yer ve derinliği.
uniform float T,E,K,G,Z,U,M,V,A,F,H,X,J,L,N,R,B,C,I,X2,EV;uniform vec2 S;uniform vec3 Y,O,P,Q,D,VR[4];
// MR: kürenin yeri, boyu ve görünürlüğü. Rude ikiye ayrılınca her küre kendi yerinde çizilir.
// MS: ikiye bölünürken kürenin hangi yanda kaldığı (yön) ve ne kadar ayrıldığı.
uniform vec4 MR;uniform vec3 MS;
float Kp;
const vec3 W=vec3(1.,.95,.92);
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
// Cam kürenin içindeki bir ışık tülü: gürültünün orta çizgisi boyunca parlayan yumuşak kıvrım.
float tul(vec2 p,float w){float v=ns(p)*.6+ns(p*2.03+3.7)*.28+ns(p*4.1-1.3)*.12;return exp(-pow((v-.5)*w,2.));}
vec3 pal(float x){x=fract(x)*4.;return x<1.?mix(Y,O,x):x<2.?mix(O,P,x-1.):x<3.?mix(P,W,x-2.):mix(W,Y,x-3.);}

// gec: halkalar vuruşu biraz sonra duyar. Karşılıklı iki yandan doğar, küre ne büyür ne yerinden oynar.
float vurus(float a,float gec){float t=0.;for(int i=0;i<4;i++){float y=VR[i].y-gec;if(VR[i].z<=0.||y<=0.)continue;
float u=acos(min(1.,abs(cos(a-VR[i].x)))),o=y*1.3;vec3 k=vec3(u-o,u+o,u-3.1416+o)*1.6;
t+=VR[i].z*smoothstep(0.,.3,y)*exp(-2.2*y)*(exp(-k.x*k.x)+exp(-k.y*k.y)+exp(-k.z*k.z)-1.1);}return t;}
// Kp: bu noktada küreden kalbe geçiş.
vec4 sahne(vec2 p){
float r=length(p),a=atan(p.y,p.x);
float vur=fract(T*.55),bt=(exp(-9.*vur)+.6*exp(-9.*fract(vur+.72)))*E*(.35+.65*Kp);
float s=1.04+.1*bt;vec2 q=p/s;
// Hafifçe yana yatık, bir yanı biraz daha dolgun kalp.
q=mat2(.99,.14,-.14,.99)*q;q.x*=q.x<0.?.95:1.05;
q+=vec2(0.,.55);q.x=abs(q.x);float hh;
if(q.y+q.x>1.)hh=length(q-vec2(.25,.75))-.35355;else hh=min(length(q-vec2(0.,1.)),length(q-.5*max(q.x+q.y,0.)))*sign(q.x-q.y);
float gun=1.-Kp;
// Çekirdek hep küre kalır, jöle gibi hafifçe esner: F kadar H yöne uzar, yüzeyi yumuşakça dalgalanır.
float ana=r-.495+.035*I-.022*U-.02*E-.016*sin(T*1.7)*cos(2.*a);
// Karşılıklı noktalar birlikte itilir: biçim değişir, kürenin merkezi yerinden oynamaz.
vec2 yn=vec2(cos(a),sin(a))*1.3,ak=vec2(T*.8,-T*.6);
float itme=(ns(yn+ak)+ns(ak-yn)-1.)*(.032+.03*M+.045*U)+(ns(p*2.6+vec2(-T*.5,T*.6))-.5)*(.012+.02*V);
float vr=vurus(a,0.)*(1.-.75*B)*(1.-.8*I)*(1.-Kp);
itme*=(1.-.75*B)*(1.-.8*I);
// Konuşurken yüzeyinde iki yandan yürüyen küçük dalgalar gezer, küre büyüyüp küçülmez.
itme+=C*(.017*sin(3.*a-N*.42)+.011*sin(4.*a+N*.31+1.));
// Titreşim yüzeyde duran dalga gibi hızla gidip gelir.
itme+=L*(cos(6.*a+T*.6)*sin(N)+.6*cos(9.*a-T*.8)*sin(N*1.31+1.)+.22*cos(13.*a+T)*sin(N*1.73));
// Dürtülen yer içe çöker, sinirlenince yüzey diken diken olur.
itme-=D.z*exp(-dot(p-D.xy,p-D.xy)*9.);
itme+=A*(.03+.17*pow(ns(vec2(cos(a),sin(a))*4.5+vec2(T*1.1,-T*.9)),2.));
float d=mix(ana-F*cos(a*H+X)-itme-.062*vr,hh*s,Kp);
float ic=smoothstep(.008,-.008,d),k=1.-exp(min(d,0.)*7.);
// Cam küre: kenardan içeri derinlik (z), içinde ayrı hızlarda dönen üç ışık tülü. Uzak tül daha koyu ve ağır.
float ice=clamp(-d/.5,0.,1.),z=sqrt(max(0.,1.-(1.-ice)*(1.-ice)));vec2 u=p/(z*.55+.5);
float don=T*.09;vec2 eg=vec2(ns(u*1.4+vec2(T*.22,-T*.1)),ns(u*1.4+vec2(-T*.16,T*.2)+7.))-.5;
mat2 dd=mat2(cos(don),sin(don),-sin(don),cos(don));
float t1=tul(dd*u*1.1+eg*1.5+vec2(T*.05,2.),4.6),t2=tul(u*dd*1.7+eg*2.2+vec2(5.,-T*.09),6.),t3=tul(dd*dd*u*2.5+eg*2.8+vec2(-T*.12,9.),8.);
vec3 y=mix(Q*.55,mix(Q,O,.5),smoothstep(-.1,1.1,.5+dot(u,vec2(-.3,.45))));
y=mix(y,mix(O,P,.45)*.85,t1*.6);y=mix(y,mix(O,Y,.35),t2*.5*(.4+.6*z));y=mix(y,Y,t3*t3*.55*(.3+.7*z));y=mix(y,W,t2*t3*.38);
y*=mix(.55,1.08,smoothstep(.15,.95,z));
y+=Y*gun*V*.3*t3;
// Vuruşun geçtiği yan içeriden ışıldar.
y+=mix(O,Y,.6)*max(vr,0.)*.2*smoothstep(.12,.46,r);
// Üstten yumuşak ışık, altta içeride toplanan parıltı, küçük bir cam yansıması.
float isik=dot(p,vec2(-.62,.78));y*=.92+.5*isik;
y+=mix(O,Y,.5)*.3*exp(-dot(p-vec2(.15,-.27),p-vec2(.15,-.27))*17.)*gun;
y+=W*.3*exp(-dot(p-vec2(-.17,.22),p-vec2(-.17,.22))*24.);
vec2 ya=mat2(.8,.6,-.6,.8)*(p-vec2(-.2,.27));y+=W*.5*exp(-(ya.x*ya.x*160.+ya.y*ya.y*1100.))*gun;
y+=mix(O,Y,.45)*(exp(d*20.)*.6+pow(1.-z,3.)*.12)+(bt*Kp+U*.3*gun)*.12;
// Çekirdeği saran ışık pusu: çizgisi yok, kenarda yoğun, dışarı doğru erir ve ağır ağır dolanır.
float dis=max(d,0.),fl=ns(p*2.1+vec2(T*.3,-T*.22))*.65+ns(p*4.3+vec2(-T*.35,T*.28))*.35;
float boy=(.075+.13*fl)*(1.+.3*E+.35*bt*Kp+gun*(.45*U+.35*M))*(1.-.45*B)*(1.-.5*I);float al1=exp(-dis/boy)*(.5+.32*fl);
vec3 hc=vec3(0.);float ha=0.;
for(int i=0;i<5;i++){float f=float(i);
float o=(.2-.03*I-.02*B)+.028*f+sin(a*(2.+mod(f,3.))+T*(.7+f*.17)+f*1.9)*(.03+.06*E*Kp+.012*M)*(1.-.6*I)*(1.-.5*B)+.05*bt*Kp+gun*(.035*U+L*.8*sin(a*(8.+f*2.)+f)*sin(N*.9+f*1.3))
+gun*V*.012*sin(a*(9.+f*4.)+T*(5.+f))*(.5+.5*sin(a*2.-T*1.5+f));
float e=.8-.09*f; // Halkalar çekirdeğin biçimini izler, dıştakiler daha az ve gecikmeli.
float dh=mix(ana-e*(F*cos(a*H+X-.16*f)+itme)-.052*vurus(a,.05+.045*f)*(1.-B)*(1.-I),hh*s,Kp),w=.0065/(abs(dh-o)+.005);hc+=pal(f*.21)*w;ha+=w*.75;}
hc/=max(ha/.75,.0001);
float son=smoothstep(1.28,1.1,r);al1*=son;ha=clamp(ha*son,0.,1.);
vec3 fc=mix(mix(Q,O,.75),Y,smoothstep(.15,.7,al1));fc=mix(fc,Y,smoothstep(.5,.85,al1)*.5);
float al=1.-(1.-al1)*(1.-ha);vec3 c=(fc*al1*(1.-ha)+hc*ha)/max(al,.001);
c=mix(c,y,ic);al=mix(al,1.,ic);return vec4(clamp(c*(1.-.3*B),0.,1.)*al,al)*(1.-.12*B*(1.-ic));}
// Glitch: Rude kendi renginde kalır, arkasından iki evrenin gölgesi kayar.
// Solda Miles (siyah, kırmızı), sağda Gwen (pembe, camgöbeği). J: şerit şerit biçim değiştirme.
vec4 golge(vec2 p,vec3 a,vec3 b,vec3 c){vec4 s=sahne(p);
float l=dot(s.rgb,vec3(.35,.45,.2))/max(s.a,.01);
return vec4(l<.5?mix(a,b,smoothstep(.12,.42,l)):mix(b,c,smoothstep(.5,.85,l)),1.)*smoothstep(.12,.7,s.a);}
// İkimizin şarkısı: Rude kendi renginde kalır, ışığının solu Miles'ın, sağı Gwen'in evreninden gelir. İki yan ortada buluşmaz.
vec4 evren(vec4 s,vec2 p){float l=clamp(dot(s.rgb,vec3(.35,.45,.2))/max(s.a,.01)*1.25,0.,1.),yan=p.x+.1*sin(p.y*3.+T*.5);
vec3 m=l<.5?mix(vec3(.2,.0,.04),vec3(.95,.07,.16),l*2.):mix(vec3(.95,.07,.16),vec3(1.,.62,.55),l*2.-1.);
vec3 g=l<.5?mix(vec3(.3,.05,.28),vec3(1.,.38,.72),l*2.):mix(vec3(1.,.38,.72),vec3(.45,.96,1.),l*2.-1.);
float dis=smoothstep(.4,.62,length(p)),ara=smoothstep(.0,.3,abs(yan));
return vec4(mix(s.rgb,mix(m,g,smoothstep(-.2,.2,yan))*s.a,EV*mix(.22,.82,dis)*mix(.6,1.,ara)),s.a);}
void main(){vec2 p=((gl_FragCoord.xy/S*2.-1.)*1.298-MR.xy)/MR.z;
if(max(abs(p.x),abs(p.y))>1.3){gl_FragColor=vec4(0.);return;}
float dk=dot(p*MR.z+MR.xy,MS.xy),en=.05+.4*smoothstep(.45,.9,length(p*MR.z+MR.xy)),yari=mix(smoothstep(-en,en,dk+.045*sin(dot(p*MR.z+MR.xy,vec2(-MS.y,MS.x))*6.)),1.,MS.z);
// Uyurken küçülür, uzun uzun nefes alır.
p*=1.+B*(.15-.035*X2);
float kenar=smoothstep(1.29,1.02,max(abs(p.x),abs(p.y)));
float serit=floor(p.y*3.2+h2(vec2(Z,4.))*3.+.5*sin(p.y*7.+Z)),n=h2(vec2(serit,Z));
Kp=J<0.?K:step(h2(vec2(serit,11.))+.001,J);
if(G<.01){vec4 s=sahne(p*(1.+.25*R));if(EV>.001)s=evren(s,p);gl_FragColor=s*kenar*MR.w*yari*(1.-smoothstep(.1,.5,R));return;}
float kay=(n-.5)*.5*G*step(.5,h2(vec2(serit,Z+2.)));
float ac=(.07+.13*G)*(.6+.8*h2(vec2(Z,8.)))*min(G*4.,1.);
vec4 c=sahne(p+vec2(kay*.3,0.));
vec4 m=golge(p+vec2(ac+kay,-.03*G),vec3(.03,.01,.05),vec3(.93,.06,.16),vec3(1.,.25,.25));
vec4 g=golge(p-vec2(ac-kay,-.03*G),vec3(.95,.2,.55),vec3(1.,.5,.75),vec3(.2,.93,.97));
vec4 arka=mix(m+g*(1.-m.a),g+m*(1.-g.a),smoothstep(-.35,.35,p.x+(n-.5)*.5));
vec4 son=c+arka*(1.-c.a);
// Birkaç şeritte bir anlığına evrenlerden biri öne geçer.
vec4 on=n>.5?m:g;
son=mix(son,on+c*(1.-on.a),step(1.-.22*G,h2(vec2(serit,Z+6.))));
gl_FragColor=son*kenar;}`;

// Zambak: her ipliği bir "seni seviyorum" olan on üç çiçek. Rude'un küresi sözlerine ayrılır, sözler çiçeğe dönüşür.
// a: açık hali, b: tomurcuk hali, e.x: gecikme. Yüzeyler çizilmez, yalnızca arkada kalan sözleri örter.
// e.x: gecikme + 2 * çiçeğin sırası. Her çiçek kendi ekseninde salınır, nefes alır, yaprakları dalgalanır, arada bir kapanıp yeniden açar.
const HAREKET = `uniform vec3 CM[13],CE[13];vec3 orta(float n){return CM[int(n+.5)];}vec3 eksen(float n){return CE[int(n+.5)];}
vec3 don(vec3 p,vec3 k,float w){float c=cos(w),s=sin(w);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}
vec3 oynat(vec3 a,vec3 b,float n,float g){
vec3 m=orta(n),k=eksen(n),q=a-m;float u=length(q),f=n*2.1;
vec3 x=normalize(cross(vec3(0.,1.,0.),k)),y=cross(k,x);float aci=atan(dot(q,y),dot(q,x));
float kapan=pow(max(0.,sin(T*.2+f)),26.);
float ac=smoothstep(.3,1.,g)*(.95+.05*sin(T*.7+f)-.42*kapan);
q=mix(b-m,q,ac);
q+=k*u*u*(.13*sin(T*1.25-u*3.+aci*2.+f)+.05*sin(T*2.1+aci*3.-f))*g;
q=don(q,k,.2*sin(T*.33+f)+.1*kapan);
q=don(q,x,.13*sin(T*.47+f*1.7));q=don(q,y,.15*sin(T*.39+f*.8));
return m+q;}`;
const ORTU_VERT = `attribute vec3 a,b;attribute vec3 e;uniform float R,T;varying float g;
HAREKET
void main(){float n=floor(e.x*.5),gc=e.x-n*2.;g=clamp(R*1.45-gc*.45,0.,1.);g=g*g*(3.-2.*g);vec3 q=oynat(a,b,n,g);
float p=1./(1.-q.z*.16);gl_Position=vec4(q.xy*p/1.6,-q.z*.4,1.);}`;
const ORTU_FRAG = "precision mediump float;varying float g;void main(){if(g<.9)discard;gl_FragColor=vec4(0.);}";

// Çiçeği dokuyan sözler. Boyları farklı ki her yaprağa sığan bir tanesi bulunsun.
const SOZLER = "Seni seviyorum|seni seviyorum|Seviyorum seni|Seni çok seviyorum|Çok seviyorum seni".split("|");
const YAZI_VERT = `attribute vec3 a,b,c;attribute vec3 e;attribute vec4 l;uniform float R,T,U;uniform vec3 Y,O,P;varying vec4 v;varying vec2 w;
HAREKET
void main(){float n=floor(e.x*.5),gc=e.x-n*2.,g=clamp(R*1.45-gc*.45,0.,1.);g=g*g*(3.-2.*g);vec3 q=oynat(a,b,n,g);
// Göbekten uçlara doğru yürüyen ışık, arada tek tek parlayan sözler.
float uz=length(a-orta(n)),isik=.6*pow(.5+.5*sin(uz*7.-T*1.5+n*2.1),5.)+.7*pow(max(0.,sin(T*.9+e.y*91.)),30.);
float u=e.y*6.2832,z=fract(e.y*57.31)*2.-1.,k=sqrt(1.-z*z);vec3 kure=vec3(k*cos(u+T*.3),z,k*sin(u+T*.3))*(.5+.02*U)+vec3(l.xy,0.);
q=mix(kure,q,smoothstep(0.,.8,g));float p=1./(1.-q.z*.16);gl_Position=vec4(q.xy*p/1.6,-q.z*.4,1.);
vec3 r=mix(mix(O,P,fract(e.y*13.7)),Y,.5+.5*z);// Küredeyken Rude gibi ışık alır, tek tek belirip tek tek dokusuna karışır.
r*=.5+.55*smoothstep(-.6,.6,dot(kure,vec3(-.62,.78,.5)));v=vec4(mix(r,c,smoothstep(.25,.85,g))*(1.+isik*g),e.z*smoothstep(0.,.1,R-.02-.3*fract(e.y*31.7))*mix(.2+.6*smoothstep(-.1,.45,kure.z),1.,g));w=l.zw;}`;
const YAZI_FRAG = "precision mediump float;uniform sampler2D D;varying vec4 v;varying vec2 w;void main(){float a=min(texture2D(D,w).a*1.35,1.)*v.a;if(a<.02)discard;gl_FragColor=vec4(min(v.rgb,1.)*a,a);}";
// Işık taşması: aynı görüntü küçük resme çizilir, yumuşatılır ve üstüne ışık olarak eklenir.
const TAM_VERT = "attribute vec2 a;varying vec2 w;void main(){w=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
const BUGU_FRAG = "precision mediump float;uniform sampler2D D;uniform vec2 S;varying vec2 w;void main(){vec4 t=vec4(0.);float n=0.;for(int i=-7;i<=7;i++){float f=float(i),g=exp(-f*f*.05);t+=texture2D(D,w+S*f)*g;n+=g;}gl_FragColor=t/n;}";
const ISIK_FRAG = "precision mediump float;uniform sampler2D D,E;uniform float R;varying vec2 w;void main(){vec3 a=texture2D(D,w).rgb,b=texture2D(E,w).rgb;float k=dot(b,vec3(.33));b=max(b+(b-k)*.7,0.);vec3 r=(a*a*.22+a*.2+b*.56)*smoothstep(.12,.5,R);r*=smoothstep(0.,.06,min(min(w.x,1.-w.x),min(w.y,1.-w.y)));gl_FragColor=vec4(r,max(r.r,max(r.g,r.b)));}";
// Bütün sözler tek resme yazılır. Cihazda yazı karakteri olmayan dil atlanır.
function sozResmi() {
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), yer = [];
  c.width = 1024; c.height = 2048;
  x.font = "600 44px system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans',sans-serif";
  x.fillStyle = "#fff"; x.textBaseline = "middle"; x.textAlign = "center";
  const iz = h => { x.clearRect(0, 0, 64, 64); x.fillText(h, 32, 32); return x.getImageData(0, 0, 64, 64).data.join(); };
  const kutu = iz("\u{10FFFE}"), var_ = SOZLER.filter(s => ![...s].some(h => h > "\u024f" && !/\p{M}/u.test(h) && iz(h) === kutu));
  x.clearRect(0, 0, 64, 64);
  var_.forEach((s, i) => {
    const sut = i % 2, sat = i >> 1, en = Math.min(500, x.measureText(s).width + 8);
    x.fillText(s, sut * 512 + 256, sat * 64 + 33, 492);
    yer.push([(sut * 512 + 256 - en / 2) / 1024, (sut * 512 + 256 + en / 2) / 1024, sat / 32, (sat + 1) / 32, en / 64]);
  });
  return { c, yer };
}

// Üreteç olarak yazıldı: kareler arasında azar azar örülür, ekranı dondurmaz.
// Çiçeklerin [yeri, ekseni, boyu, dönüklüğü, renkleri: ana, açık, koyu]. Ortadaki büyük, ötekiler çevresini sarar.
const PEMBE_Z = [[1, .02, .3], [1, .26, .55], [.55, 0, .16]], GUL = [[1, .2, .5], [1, .52, .74], [.66, .04, .26]], KIRMIZI_Z = [[.95, .03, .1], [1, .3, .3], [.5, 0, .05]],
  MERCAN = [[1, .2, .14], [1, .5, .4], [.62, .05, .05]], MOR = [[.62, .08, .8], [.86, .4, 1], [.3, .01, .45]];
const CICEKLER = [
  [[.03, .02, .46], [-.08, .06, 1], .76, .25, ...PEMBE_Z],
  [[-0.43, 0.55, 0.28], [-0.16, 0.20, 1], 0.58, 0.7, ...GUL],
  [[0.57, 0.44, 0.24], [0.20, 0.16, 1], 0.58, 0.1, ...KIRMIZI_Z],
  [[0.51, -0.53, 0.3], [0.19, -0.19, 1], 0.6, 0.45, ...MERCAN],
  [[-0.52, -0.47, 0.24], [-0.19, -0.17, 1], 0.58, 0.9, ...MOR],
  [[0.10, 0.99, 0.04], [0.04, 0.36, 1], 0.5, 0.6, ...MERCAN],
  [[1.07, 0.15, 0.04], [0.39, 0.05, 1], 0.48, 0.8, ...MOR],
  [[0.04, -1.02, 0.06], [0.01, -0.37, 1], 0.5, 0.15, ...GUL],
  [[-1.05, 0.11, 0.04], [-0.38, 0.04, 1], 0.49, 0.35, ...KIRMIZI_Z],
  [[-0.72, 0.95, -0.12], [-0.26, 0.34, 1], 0.42, 0.3, ...MOR],
  [[0.77, 0.92, -0.12], [0.28, 0.33, 1], 0.42, 0.95, ...GUL],
  [[1.02, -0.64, -0.12], [0.37, -0.23, 1], 0.42, 0.5, ...PEMBE_Z],
  [[-0.99, -0.67, -0.12], [-0.36, -0.24, 1], 0.42, 0.05, ...MERCAN]];

function* zambakOr(soz) {
  let tohum = 7;
  const rs = () => (tohum = tohum * 16807 % 2147483647) / 2147483647, ar = (a, b) => a + (b - a) * rs();
  const topla = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const car = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const bir = a => { const u = Math.hypot(...a) || 1; return [a[0] / u, a[1] / u, a[2] / u]; };
  const kar = (a, b, k) => { k = Math.min(1, Math.max(0, k)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const yum = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const ucgen = [], yazi = [];
  const ort = (a, b, gec) => ucgen.push(a[0], a[1], a[2], b[0], b[1], b[2], gec + cicekNo * 2, 0, 0);
  const ISIK = bir([-.45, .7, .75]);
  let KIRMIZI, ACIK, KOYU;
  const TUY = [.95, .84, .98], SARI = [.86, .8, .2], YESIL = [.62, .74, .16], BENEK = [.42, .0, .12];

  // Sözler torbadan karışık çekilir: hepsi kullanılmadan aynısı pek yinelenmez.
  let torba = [], cicekNo = 0;
  function cek(enUzun) {
    if (torba.length < soz.length / 2) torba.push(...soz.map((_, i) => [rs(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]));
    const i = torba.findIndex(k => soz[k][4] <= enUzun);
    return i < 0 ? soz.reduce((e, s, k) => s[4] < soz[e][4] ? k : e, 0) : torba.splice(i, 1)[0];
  }
  // Tek bir sözü iplik gibi serer. f(x, y): söz boyunca x, enine y kadar ötedeki [açık yer, tomurcuktaki yer, renk]. x: 0-1.
  function ser(f, k, h, gc, al, n = 3) {
    const [u0, u1, v0, v1, oran] = soz[k], w = oran * h, r = rs();
    // Yazı hep soldan sağa ve düz okunsun diye gerekirse çevrilir.
    const o = f(.5, 0)[0], ox = topla(f(.6, 0)[0], o, -1), oy = topla(f(.5, h / 4)[0], o, -1);
    const sx = ox[0] < 0 ? -1 : 1, sy = sx * (ox[0] * oy[1] - ox[1] * oy[0] < 0 ? -1 : 1), kose = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) {
      const X = i / n, [p, q, c] = f(sx > 0 ? X : 1 - X, (j - .5) * h * sy);
      kose.push([...p, ...q, ...c, gc + cicekNo * 2, r, al, (X - .5) * w, (j - .5) * h, u0 + (u1 - u0) * X, v1 + (v0 - v1) * j]);
    }
    for (let i = 0; i < n; i++) for (const m of [0, 2, 1, 2, 3, 1]) yazi.push(...kose[i * 2 + m]);
  }

  // Çiçeğin ekseni ve ona dik iki yön.
  const cati = eksen => { const z = bir(eksen), x = bir(car(Math.abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z)); return { x, y: car(z, x), z }; };
  // Yaprağın orta çizgisi: dipte borudur, sonra dışa açılır, ucu geriye kıvrılır.
  function egri(kivrim) {
    const n = 48, d = [[0, 0, 0]];
    let r = .015, z = 0;
    for (let i = 1; i <= n; i++) { const t = i / n, a = kivrim(t); r += Math.sin(a) / n; z += Math.cos(a) / n; d.push([r, z, a]); }
    return t => { const x = Math.min(.9999, Math.max(0, t)) * n, i = Math.floor(x), f = x - i; return [0, 1, 2].map(k => d[i][k] + (d[i + 1][k] - d[i][k]) * f); };
  }
  function* yaprak(m, ct, yon, boy, en, faz, geri) {
    const acik = egri(t => .3 + 1.15 * yum(.02, .5, t) + geri * yum(.45, 1, t)), kapali = egri(t => .16 - .2 * t);
    const radyal = topla([0, 0, 0].map((_, k) => ct.x[k] * Math.cos(yon)), ct.y, Math.sin(yon)), yan = car(ct.z, radyal);
    const gen = t => en * Math.pow(Math.max(0, t + .03), .62) * Math.pow(Math.max(0, 1 - t), .5) * 1.95 * (1 + .07 * Math.sin(t * 19) * yum(.2, .6, t));
    const nokta = (t, s, ac) => {
      const [r, z, a] = (ac ? acik : kapali)(t), g = gen(t) * (ac ? 1 : .55);
      const nor = topla(ct.z.map(k => k * Math.sin(a)), radyal, -Math.cos(a));
      // Ortadaki oluk, kenarların geriye dönmesi ve dalgası.
      const yuk = ac ? -.32 * g * s * s + .05 * g * Math.exp(-s * s * 40) * -2 + boy * (.05 * Math.sin(t * 14 + faz + (s > 0 ? 1.7 : 0)) + .022 * Math.sin(t * 31 + faz * 2 + s)) * s * s * yum(.15, .6, t) : .5 * g * s * s;
      return topla(topla(topla(topla(m, radyal, r * boy), ct.z, z * boy), yan, s * g * boy), nor, yuk * boy);
    };
    const normal = (t, s) => bir(car(topla(nokta(Math.min(1, t + .02), s, 1), nokta(t - .02, s, 1), -1), topla(nokta(t, s + .06, 1), nokta(t, s - .06, 1), -1)));
    const boya = (t, s, r) => {
      const k = Math.abs(s), n = normal(t, s), on = n[2] < 0 ? -1 : 1, l = Math.max(0, ic(n, ISIK) * on);
      const damar = .5 + .5 * Math.cos(s * 21 + Math.sin(t * 6 + faz) * .7);
      let c = kar(KIRMIZI, ACIK, .5 * yum(.35, .85, k) + .25 * (r - .5));
      c = kar(c, KOYU, .12 * damar * yum(1, .3, k) + .35 * Math.exp(-s * s * 160) * yum(.95, .5, t));
      c = kar(c, SARI, Math.exp(-((k - .15) ** 2) * 38) * yum(.66, .24, t));
      c = kar(c, YESIL, yum(.24, .04, t));
      c = kar(c, kar(ACIK, TUY, .35), .6 * yum(.6, .92, k) * yum(.1, .35, t));
      c = kar(c, TUY, .95 * yum(.84, .98, k) * yum(.08, .3, t));
      if (on * 1 < 0) c = kar(c, KOYU, .35);
      const p = .34 + .5 * l + .55 * l ** 6 * .5 + .2 * yum(.1, .5, t);
      return c.map(x => x * p);
    };
    const N = 15, M = 6, tepe = [], gecik = .35 * rs();
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const t = i / N, s = j / M * 2 - 1;
      tepe.push([topla(nokta(t, s * .97, 1), [0, 0, -.05]), nokta(t, s, 0)]);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const q = i * (M + 1) + j;
      for (const k of [q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1]) ort(...tepe[k], gecik);
    }
    const yer = (t, s, y, c) => { const n = normal(t, s); return [topla(nokta(t, s, 1), n, n[2] < 0 ? -y : y), nokta(t, s, 0), c]; };
    // Yüzey: sözler dipten uca akar, üst üste biner. Alttakiler küçük ve koyu, üsttekiler parlaktır.
    const say = Math.round(980 * (boy / .8) ** 1.6 * (en > .22 ? 1 : .78));
    for (let i = 0; i < say; i++) {
      if (i % 12 === 0) yield;
      const ust = i / say, h = ar(.0115, .015) + .003 * (ust > .8), t0 = Math.pow(rs(), .8) * .9 + .03, k = cek(Math.max(3.2, (1 - t0) * boy / h));
      const w = soz[k][4] * h / boy, t1 = Math.min(t0, .985 - w), s0 = ar(-.96, .96), kay = ar(-.06, .06), benek = t0 < .75 && Math.abs(s0) < .8 && rs() < .1;
      const isik = (.92 + .6 * ust) * ar(.85, 1.2), kalk = .004 + .012 * ust, r = rs();
      ser((x, y) => {
        const t = Math.max(.02, t1 + w * x), s = Math.max(-1.05, Math.min(1.05, s0 + kay * (x - .5) + y / Math.max(.03, gen(t) * boy)));
        return yer(t, s, kalk, benek && ust > .5 ? BENEK : boya(t, s, r).map((q, n) => q * isik * 1.35 + [.12, .02, .05][n]));
      }, k, h, gecik * .5 + .3 * rs(), 1, 1);
    }
    // Kenar: beyaz sözler tüy gibi dışarı uzanır.
    const tuy = Math.round(170 * boy / .8);
    for (let i = 0; i < tuy; i++) {
      if (i % 12 === 0) yield;
      const s = i % 2 ? 1 : -1, t = .1 + .88 * (i + rs()) / tuy, h = ar(.008, .011), p = nokta(t, s * .93, 1), p0 = nokta(t, s, 0);
      const dis = bir(topla(topla(nokta(t, s, 1), nokta(t, s * .8, 1), -1), topla(nokta(Math.min(1, t + .03), s, 1), nokta(t, s, 1), -1), ar(.1, 1.5))), yn = bir([-dis[1], dis[0], 0]);
      const k = cek(ar(4, 6.5)), w = soz[k][4] * h, c = kar(TUY, ACIK, ar(0, .25));
      ser((x, y) => [topla(topla(topla(p, dis, x * w), yn, y), [0, 0, 1], .012), p0, c], k, h, gecik * .5 + .3 * rs(), .95, 1);
    }
    // Yaprak boyunca, kenarı çizen sözler.
    for (const s of [-1, 1]) for (let t = .08; t < .93;) {
      const h = .0115, k = cek(9), w = soz[k][4] * h / boy, t0 = t;
      ser((x, y) => { const q = Math.min(.995, t0 + w * x); return yer(q, s * (.95 + y / Math.max(.04, gen(q) * boy)), .017, TUY); }, k, h, gecik * .5 + .3 * rs(), .95);
      t += w * .9;
    }
  }
  // Yol boyunca ince boru ve üzerinde iplikler. Sap, ercik ve başçıkta kullanılır.
  function boru(yol, kalin, renk, kapaliYol, sik, gecik = .2, boyut = .019) {
    const N = 14, M = 7;
    const cember = (t, a, y) => { const p = y(t), q = bir(topla(y(Math.min(1, t + .02)), y(Math.max(0, t - .02)), -1)), c = cati(q), k = kalin(t); const n = topla(c.x.map(x => x * Math.cos(a)), c.y, Math.sin(a)); return [topla(p, n, k), n]; };
    const isik = (t, n, r) => kar(renk(t), [1, 1, .8], .12 * r).map(x => x * (.62 + .55 * Math.max(0, ic(n, ISIK)) + .15 * r));
    const kose = (i, j) => [topla(kar(yol(i / N), cember(i / N, j / M * 6.2832, yol)[0], .3), [0, 0, -.03]), cember(i / N, j / M * 6.2832, kapaliYol)[0]];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) for (const [x, y] of [[0, 0], [0, 1], [1, 0], [0, 1], [1, 1], [1, 0]]) ort(...kose(i + x, j + y), gecik);
    // Sözler yol boyunca uzanır. İnce yolda düz durur, kalın yolda yuvarlağa sarılır.
    let uz = 0;
    for (let i = 0; i < 12; i++) uz += Math.hypot(...topla(yol((i + 1) / 12), yol(i / 12), -1));
    for (let i = 0; i < sik; i++) {
      const h = boyut * ar(.85, 1.15), k = cek(Math.max(3.2, uz / h)), w = Math.min(.98, soz[k][4] * h / uz), t0 = (sik < 8 ? (i + rs() * .3) / sik : rs()) * (1 - w), a = ar(-1.3, 1.3), r = rs();
      ser((x, y) => {
        const t = t0 + w * x, q = yol(t), d = bir(topla(yol(Math.min(1, t + .02)), yol(Math.max(0, t - .02)), -1)), yn = bir([-d[1], d[0], .0001]), kl = kalin(t);
        const ac = Math.max(-1.5, Math.min(1.5, a + y / Math.max(kl, .012))), en = kl < .02 ? kl * a * .5 + y : Math.sin(ac) * kl, n = topla([0, 0, Math.cos(ac)], yn, Math.sin(ac));
        return [topla(topla(q, yn, en), [0, 0, 1], (kl < .02 ? kl : Math.cos(ac) * kl) + .006), kapaliYol(t), isik(t, n, r).map(z => z * 1.3 + .12)];
      }, k, h, gecik * .5 + .3 * rs(), 1);
    }
  }
  const bez = (a, b, c) => t => [0, 1, 2].map(k => a[k] * (1 - t) ** 2 + 2 * b[k] * t * (1 - t) + c[k] * t * t);
  function* cicek(m, eksen, boy, don) {
    const ct = cati(eksen);
    for (let i = 0; i < 6; i++) yield* yaprak(m, ct, don + i * Math.PI / 3 + ar(-.06, .06), boy * (i % 2 ? 1.0 : .97) * ar(.96, 1.04), i % 2 ? .19 : .265, rs() * 6.3, ar(.55, 1.3));
    for (let i = 0; i < 7; i++) {
      const orta = i === 6, a = don + .5 + i * Math.PI / 3 + ar(-.12, .12), ac = orta ? .06 : ar(.3, .42), u = boy * (orta ? .92 : ar(.68, .8));
      const rd = topla(ct.x.map(x => x * Math.cos(a)), ct.y, Math.sin(a)), son = topla(topla(m, ct.z, u), rd, u * ac), y = bez(m, topla(topla(m, ct.z, u * .6), rd, u * ac * .3), son);
      const kp = bez(m, topla(m, ct.z, u * .3), topla(topla(m, ct.z, u * .62), rd, .01));
      yield;
      boru(y, t => boy * (orta ? .015 : .011) * (1.2 - .5 * t), t => kar([.7, .82, .2], [.93, .87, .35], t), kp, 34, .3, .0115);
      const uc = kar(ct.z, rd, .35), en = bir(car(uc, topla(rd, ct.z, ar(-.4, .4)))), yb = orta ? .02 : .05;
      boru(t => topla(topla(son, en, (t * 2 - 1) * yb * boy / .6), uc, -.014 * (t * 2 - 1) ** 2), t => boy * (orta ? .03 : .024) * Math.sqrt(Math.max(.02, 1 - (t * 2 - 1) ** 2)), () => orta ? [.5, .68, .25] : [.95, .42, .08], () => kp(1), 26, .4, .0105);
    }
  }
  for (const [i, [m, e, b, d, ana, acik, koyu]] of CICEKLER.entries()) {
    [cicekNo, KIRMIZI, ACIK, KOYU] = [i, ana, acik, koyu];
    yield* cicek(m, e, b, d);
  }
  const son = [];
  for (const x of [ucgen, yazi]) { yield; son.push(new Float32Array(x)); }
  return son;
}

// Takanaka: sörf tahtası gitar, gökkuşağı ve deniz. Zambak gibi hepsi sözlerden örülür.
// e.x: gecikme + 2 * parça. Parça 0: gitar, 1: teller, 2: gökkuşağı, 3: deniz. b: parçanın kendi ölçüleri.
// Gitar kendi ekseninde kayıtlıdır (y: boyu, x: eni). Dalgada salınır, teller müzikle titreşir, deniz akar.
const TAKA_HAREKET = `uniform float M;
float dalga(float x,float s){return (.5*sin(x*3.4+s*5.+T*1.5)+.3*sin(x*6.1-s*7.+T*1.1)+.2*sin(x*2.1+s*11.-T*.8))*(.35+.65*s);}
vec3 oynat(vec3 a,vec3 b,float n){
if(n>2.5){float h=dalga(a.x,b.x);return a+vec3(.03*cos(a.x*3.4+b.x*5.+T*1.5),.15*h,.05*h);}
if(n>1.5)return a+vec3(normalize(a.xy-vec2(0.,-.58))*.012*sin(T*.8-b.x*9.),0.);
if(n>.5)a.x+=sin(b.x*3.1416)*(.0035+.011*M)*sin(T*34.+b.y*2.3);
float w=.32*sin(T*.45),c=cos(w),s=sin(w);a=vec3(a.x*c+a.z*s,a.y,a.z*c-a.x*s);
w=.07*sin(T*.37+1.);c=cos(w);s=sin(w);a=vec3(a.x,a.y*c-a.z*s,a.z*c+a.y*s);
w=-.6+.055*sin(T*.62);c=cos(w);s=sin(w);
return vec3(a.x*c-a.y*s,a.x*s+a.y*c,a.z)+vec3(.03,.07+.035*sin(T*.9),-.06);}`;
const TAKA_ORTU = `attribute vec3 a,b;attribute vec3 e;uniform float R,T;varying float g;
HAREKET
void main(){float n=floor(e.x*.5),gc=e.x-n*2.;g=clamp(R*1.45-gc*.45,0.,1.);g=g*g*(3.-2.*g);vec3 q=oynat(a,b,n);
float p=1./(1.-q.z*.16);gl_Position=vec4(q.xy*p/1.6,-q.z*.4,1.);}`;
const TAKA_YAZI = `attribute vec3 a,b,c;attribute vec3 e;attribute vec4 l;uniform float R,T,U;uniform vec3 Y,O,P;varying vec4 v;varying vec2 w;
HAREKET
void main(){float n=floor(e.x*.5),gc=e.x-n*2.,g=clamp(R*1.45-gc*.45,0.,1.);g=g*g*(3.-2.*g);vec3 q=oynat(a,b,n),k=c;
// Tek tek parlayan sözler, tahtada gezen cila, gökkuşağında akan ışık, dalga tepesinde köpük.
float isik=.6*pow(max(0.,sin(T*.9+e.y*91.)),30.);
if(n>2.5){float h=dalga(a.x,b.x);k=mix(c*(.62+.5*smoothstep(-.6,.6,h)),vec3(.86,.98,1.),smoothstep(.22,.62,h)*(.25+.65*fract(e.y*7.7)));}
else if(n>1.5)isik+=.55*pow(.5+.5*sin(b.x*9.-T*1.3),6.);
else if(n>.5)isik+=.5*M;
else isik+=.75*pow(.5+.5*sin(a.y*2.3+a.x*1.6-T*1.1),14.);
float u=e.y*6.2832,z=fract(e.y*57.31)*2.-1.,m=sqrt(1.-z*z);vec3 kure=vec3(m*cos(u+T*.3),z,m*sin(u+T*.3))*(.5+.02*U)+vec3(l.xy,0.);
q=mix(kure,q,smoothstep(0.,.8,g));float p=1./(1.-q.z*.16);gl_Position=vec4(q.xy*p/1.6,-q.z*.4,1.);
vec3 r=mix(mix(O,P,fract(e.y*13.7)),Y,.5+.5*z);
r*=.5+.55*smoothstep(-.6,.6,dot(kure,vec3(-.62,.78,.5)));v=vec4(mix(r,k,smoothstep(.25,.85,g))*(1.+isik*g),e.z*smoothstep(0.,.1,R-.02-.3*fract(e.y*31.7))*mix(.2+.6*smoothstep(-.1,.45,kure.z),1.,g));w=l.zw;}`;
function* takaOr(soz) {
  let tohum = 11, parca = 0, torba = [];
  const rs = () => (tohum = tohum * 16807 % 2147483647) / 2147483647, ar = (a, b) => a + (b - a) * rs();
  const kar = (a, b, k) => { k = Math.min(1, Math.max(0, k)); return a.map((x, i) => x + (b[i] - x) * k); };
  const yum = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const ucgen = [], yazi = [], C = Math.cos(-.6), S = Math.sin(-.6);
  const ekranda = p => parca < 2 ? [p[0] * C - p[1] * S, p[0] * S + p[1] * C] : p;
  const ort = (gec, ...k) => k.forEach(([a, b]) => ucgen.push(...a, ...b, gec + parca * 2, 0, 0));
  function cek(enUzun) {
    if (torba.length < soz.length / 2) torba.push(...soz.map((_, i) => [rs(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]));
    const i = torba.findIndex(k => soz[k][4] <= enUzun);
    return i < 0 ? soz.reduce((e, s, k) => s[4] < soz[e][4] ? k : e, 0) : torba.splice(i, 1)[0];
  }
  // f(x, y): söz boyunca x (0-1), enine y kadar ötedeki [yer, ölçü, renk]. Söz ekranda hep soldan sağa okunur.
  function ser(f, k, h, gc, al = 1, n = 1) {
    const [u0, u1, v0, v1, oran] = soz[k], w = oran * h, r = rs(), o = ekranda(f(.5, 0)[0]), ox = ekranda(f(.6, 0)[0]), oy = ekranda(f(.5, h / 4)[0]);
    const X = ox[0] - o[0], Y = ox[1] - o[1], sx = X < 0 ? -1 : 1, sy = sx * (X * (oy[1] - o[1]) - Y * (oy[0] - o[0]) < 0 ? -1 : 1), kose = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) {
      const x = i / n, [p, q, c] = f(sx > 0 ? x : 1 - x, (j - .5) * h * sy);
      kose.push([...p, ...q, ...c, gc + parca * 2, r, al, (x - .5) * w, (j - .5) * h, u0 + (u1 - u0) * x, v1 + (v0 - v1) * j]);
    }
    for (let i = 0; i < n; i++) for (const m of [0, 2, 1, 2, 3, 1]) yazi.push(...kose[i * 2 + m]);
  }
  // Bir çizgi boyunca art arda sözler.
  function cizgi(yol, uz, h, renk, z, gc = .5, al = 1) {
    for (let t = 0; t < 1;) {
      const k = cek(Math.max(3.2, (1 - t) * uz / h)), w = soz[k][4] * h / uz, t0 = Math.min(t, Math.max(0, 1 - w));
      ser((x, y) => {
        const q = Math.min(1, t0 + w * x), [px, py] = yol(q), [ax, ay] = yol(Math.max(0, q - .004)), [bx, by] = yol(Math.min(1, q + .004)), u = Math.hypot(bx - ax, by - ay) || 1;
        return [[px - (by - ay) / u * y, py + (bx - ax) / u * y, z(px, py)], [q, 0, 0], renk.map(c => c * (.92 + .16 * ((t * 7) % 1)))];
      }, k, h, gc, al, 2);
      t += w * .97;
    }
  }

  // Tahta: burnu yukarıda, kuyruğu denizde.
  const BOY = 1.3, en = t => .4 * Math.pow(Math.max(0, 1 - Math.abs(t) ** (t > 0 ? 2.3 : 3.2)), t > 0 ? .6 : .55);
  const kub = (x, y) => { const s = x / Math.max(.02, en(y / BOY)); return .1 * Math.sqrt(Math.max(0, 1 - s * s * .96)); };
  const KIRMIZI = [.9, .035, .04], ALEV = [1, .3, .12], BORDO = [.36, 0, .03], KREM = [1, .9, .72], ALTIN = [1, .72, .25], AKCA = [.93, .62, .3], METAL = [.86, .9, .96], GECE = [.1, .05, .07];
  // Gövde: iki boynuzlu gitar, tahtanın alt yarısına oyulmuş durur.
  const YARIM = [[.055, -.3], [.09, -.27], [.125, -.16], [.185, -.1], [.235, -.17], [.235, -.29], [.205, -.42], [.225, -.55], [.285, -.68], [.285, -.8], [.2, -.92], [.08, -.965]];
  const CEVRE = [...YARIM, ...YARIM.map(([x, y]) => [-x, y + (y > -.35 ? .035 : 0)]).reverse()];
  const govde = t => {
    const n = CEVRE.length, x = (t % 1) * n, i = Math.floor(x), f = x - i, [a, b, c, e] = [-1, 0, 1, 2].map(k => CEVRE[(i + k + n) % n]);
    return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * f ** 3));
  };
  const G = Array.from({ length: 72 }, (_, i) => govde(i / 72));
  const icinde = (x, y) => { let k = false; for (let i = 0, j = 71; i < 72; j = i++) if (G[i][1] > y !== G[j][1] > y && x < (G[j][0] - G[i][0]) * (y - G[i][1]) / (G[j][1] - G[i][1]) + G[i][0]) k = !k; return k; };
  for (let i = 0; i < 40; i++) for (let j = 0; j < 8; j++) {
    const k = (i, j) => { const y = (i / 20 - 1) * BOY, x = (j / 4 - 1) * en(y / BOY) * .97; return [[x, y, kub(x, y) - .03], [0, 0, 0]]; };
    ort(.25, k(i, j), k(i, j + 1), k(i + 1, j), k(i, j + 1), k(i + 1, j + 1), k(i + 1, j));
  }
  for (let i = 0; i < 5400; i++) {
    if (i % 60 === 0) yield;
    const ust = i / 5400, y = ar(-.985, .97) * BOY, g = en(y / BOY), x = ar(-.97, .97) * g;
    if (rs() > g / .43 + .06) continue;
    const h = ar(.0135, .0185), k = cek(9), w = soz[k][4] * h, s = x / g, ic = icinde(x, y), r = rs();
    if (Math.abs(y) + w / 2 > BOY * .985) continue;
    let c = kar(KIRMIZI, ALEV, .75 * yum(.1, -.85, s) * yum(-1.2, .6, y) + .2 * r);
    c = kar(c, BORDO, .62 * yum(.35, 1, s) + .12 * r);
    if (ic) c = kar(kar(ALTIN, [.95, .3, .05], yum(.05, .22, Math.abs(x)) * .9 + .15 * r), BORDO, .55 * yum(.17, .3, Math.hypot(x, (y + .58) * .62)));
    c = c.map(q => q * (.72 + .5 * ust) * ar(.85, 1.15));
    ser((X, Y) => { const yy = y + (X - .5) * w, xx = Math.max(-1, Math.min(1, s)) * en(yy / BOY) * .985 + Y; return [[xx, yy, kub(xx, yy) + .004 + .006 * ust], [0, 0, 0], c]; }, k, h, .2 + .5 * rs());
  }
  // Tahtanın kenarı ve gövdenin çevresi krem sözlerle çizilir.
  for (const s of [-1, 1]) for (const [ic, h, c] of [[1, .021, KREM], [.955, .015, KREM], [.9, .012, ALEV]]) { yield; cizgi(t => { const y = -Math.cos(t * 3.1416); return [s * en(y) * ic, y * BOY]; }, 2.75, h, c, (x, y) => kub(x, y) + .014, .6); }
  for (const h of [.019, .014]) cizgi(t => { const [x, y] = govde(t); return h > .015 ? [x, y] : [x * .94, -.55 + (y + .55) * .955]; }, 2.75, h, KREM, (x, y) => kub(x, y) + .016, .7);
  // Dikdörtgen parça: [x, y] ortası, yarım eni ve boyu. Sözler boyuna ya da enine dizilir.
  function* kutu(x, y, gx, gy, z, renk, enine, h = .013, kat = 2.6) {
    const K = (i, j) => [[x + gx * i * .97, y + gy * j * .99, z - .012], [0, 0, 0]];
    ort(.6, K(-1, -1), K(1, -1), K(-1, 1), K(1, -1), K(1, 1), K(-1, 1));
    const L = enine ? gx : gy, W = enine ? gy : gx, say = Math.max(3, Math.round(4 * L * W / (h * h * 5) * kat));
    for (let i = 0; i < say; i++) {
      if (i % 60 === 0) yield;
      const hh = h * ar(.9, 1.15), k = cek(Math.max(3.2, 2 * L / hh)), w = Math.min(2 * L, soz[k][4] * hh), a = ar(-L + w / 2, L - w / 2), b = ar(-W + hh * .3, W - hh * .3), p = .72 + .45 * i / say, c = renk(b / W, a / L).map(q => q * p * ar(.88, 1.12));
      ser((X, Y) => { const u = a + (X - .5) * w, v = b + Y; return [enine ? [x + u, y + v, z + .004 * i / say] : [x + v, y + u, z + .004 * i / say], [0, 0, 0], c]; }, k, hh, .5 + .4 * rs());
    }
  }
  // Sap, perdeler, burguluk, manyetikler, köprü ve düğmeler.
  const Z = .125, SAP = [-.33, .83], KOPRU = -.68, ESIK = .84;
  yield* kutu(0, (SAP[0] + SAP[1]) / 2, .058, (SAP[1] - SAP[0]) / 2, Z, b => kar(AKCA, [.45, .2, .06], .75 * yum(.1, 1, b)), false);
  for (let i = 1; i < 20; i++) { const y = ESIK - (ESIK - KOPRU) * (1 - 2 ** (-i / 12)); if (y > SAP[0] + .02) cizgi(t => [-.056 + .112 * t, y], .112, .0125, METAL, () => Z + .009, .8); }
  for (const i of [3, 5, 7, 9, 12, 15]) { const y = ESIK - (ESIK - KOPRU) * (1 - 2 ** (-(i - .5) / 12)); yield* kutu(0, y, .021, .011, Z + .008, () => [1, .97, .9], true, .011, 3); }
  yield* kutu(0, .95, .078, .115, Z, (b, a) => kar(GECE, [.42, .12, .1], .5 + .4 * a), false);
  for (const s of [-1, 1]) { cizgi(t => [s * (.062 + .02 * Math.sin(t * 3.14)), .83 + .235 * t], .24, .014, KREM, () => Z + .012, .8); for (let i = 0; i < 3; i++) yield* kutu(s * .108, .885 + i * .066, .026, .016, Z, () => ALTIN, true, .0125, 4); }
  for (const y of [-.42, -.56]) { yield* kutu(0, y, .098, .04, Z - .006, b => kar(KREM, [.75, .6, .4], .5 * Math.abs(b)), true); cizgi(t => [-.085 + .17 * t, y], .17, .011, [.35, .2, .15], () => Z + .004, .8); }
  yield* kutu(0, KOPRU, .1, .02, Z, () => METAL, true); yield* kutu(0, -.765, .085, .016, Z, () => ALTIN, true);
  for (const [x, y] of [[.17, -.6], [.2, -.7], [.13, -.79]]) for (const [r, h, c] of [[.026, .013, ALTIN], [.014, .012, KREM], [.004, .012, ALTIN]]) cizgi(t => [x + r * Math.cos(-t * 6.2832), y + r * Math.sin(-t * 6.2832)], r * 6.2832, h, c, () => Z - .004, .8);
  // Altı tel: her biri ince bir söz dizisi.
  parca = 1;
  for (let i = 0; i < 6; i++) {
    yield;
    const x = (i - 2.5) / 2.5, uz = 1.53, h = .0098 + .0009 * (5 - i);
    for (let t = 0; t < .985;) {
      const k = cek(9), w = soz[k][4] * h / uz, t0 = Math.min(t, 1 - w);
      ser((X, Y) => { const q = t0 + w * X; return [[x * (.062 - .02 * q) + Y, KOPRU + (ESIK - KOPRU) * q, Z + .02], [q, i, 0], kar([1, 1, 1], [1, .85, .55], i < 3 ? .7 : .1)]; }, k, h, .85, 1, 3);
      t += w;
    }
  }
  // Gökkuşağı: yedi renk, sözler yay boyunca akar.
  parca = 2;
  const RENK = [[1, .1, .12], [1, .42, .06], [1, .82, .12], [.2, .85, .3], [.1, .68, 1], [.22, .3, 1], [.66, .2, .95]];
  for (let b = 0; b < 7; b++) for (let i = 0; i < 520; i++) {
    if (i % 60 === 0) yield;
    const r0 = 1.5 - b * .066 + ar(-.03, .03), h = ar(.015, .02), k = cek(9), w = soz[k][4] * h / r0, a = ar(0, 1 - w / 3.1416), p = (.6 + .5 * i / 520) * ar(.85, 1.15);
    const uc = Math.min(1, .25 + 3 * Math.min(a, 1 - a)), c = kar(RENK[b], [1, 1, 1], .1 * rs()).map(q => q * p);
    ser((X, Y) => { const q = 3.1416 * (1 - a) - w * X, r = r0 + Y; return [[r * Math.cos(q), -.58 + r * Math.sin(q), -.5 + .01 * i / 520], [q, b, 0], c]; }, k, h, .1 + .5 * a + .2 * rs(), uc);
  }
  // Deniz: arkadan öne gelen yüzey. s: 0 ufuk, 1 en yakın.
  parca = 3;
  const deniz = s => [-.47 - .8 * s ** 1.15, -.42 + 1.05 * s], sinir = s => 1.42 * Math.sqrt(1 - s ** 2.4 * .93);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 30; j++) {
    const k = (i, j) => { const s = i / 26, [y, z] = deniz(s); return [[(j / 15 - 1) * sinir(s) * .96, y - .02, z - .03], [s, 0, 0]]; };
    ort(.3, k(i, j), k(i, j + 1), k(i + 1, j), k(i, j + 1), k(i + 1, j + 1), k(i + 1, j));
  }
  for (let i = 0; i < 5800; i++) {
    if (i % 60 === 0) yield;
    const s = Math.min(1, rs() ** .9), g = sinir(s), h = ar(.0135, .0185) * (.85 + .3 * s), k = cek(9), w = soz[k][4] * h, x = ar(-1, 1) * g, ust = i / 5800, [y, z] = deniz(s);
    const c = kar(kar([.01, .13, .42], [.0, .5, .68], yum(0, .75, s)), [.1, .82, .74], .55 * rs() * s + .1).map(q => q * (.7 + .5 * ust) * ar(.82, 1.18));
    ser((X, Y) => [[x + (X - .5) * w, y + Y, z + .004 * ust], [s, 0, 0], c], k, h, .1 + .6 * rs(), Math.min(1, (g - Math.abs(x)) * 7 + .15));
  }
  const son = [];
  for (const x of [ucgen, yazi]) { yield; son.push(new Float32Array(x)); }
  return son;
}

function rudeKur(tuval) {
  const gl = tuval.getContext("webgl", { alpha: true });
  let yer = {}, yedek = !gl, rudePr, ucgenTampon, zambak = null, sozler = null, orulsun = false;
  // Rude'un sözlerden örülen halleri. tur: ekrandaki, istenen: sıradaki. Biri küreye toplanmadan öteki açılmaz.
  let tur = "zambak", istenen = "zambak";
  const bicimler = {
    zambak: { or: zambakOr, ortu: ORTU_VERT.replace("HAREKET", HAREKET), yazi: YAZI_VERT.replace("HAREKET", HAREKET) },
    takanaka: { or: takaOr, ortu: TAKA_ORTU.replace("HAREKET", TAKA_HAREKET), yazi: TAKA_YAZI.replace("HAREKET", TAKA_HAREKET) },
  };
  function hazirla() {
  const pr = rudePr = gl.createProgram();
  zambak = null;
  for (const n in bicimler) bicimler[n].hazir = null;
  for (const [tur, kod] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [gl.FRAGMENT_SHADER, RUDE_FRAG]]) {
    const s = gl.createShader(tur);
    gl.shaderSource(s, kod);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(pr, s);
  }
  gl.bindAttribLocation(pr, 0, "p");
  gl.linkProgram(pr);
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, ucgenTampon = gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  yer = Object.fromEntries([..."TEKGZUMVAFHXJBCILNRSYOPQD", "X2", "EV", "VR", "MR", "MS"].map(n => [n, gl.getUniformLocation(pr, n)]));
  }
  if (gl) hazirla();
  // Zambak ancak gerektiğinde örülür, sonra ekran kartında hazır bekler.
  function zambakHazirla() {
    const b = bicimler[istenen];
    if (b.hazir || yedek || !gl) return;
    if (!b.veri) {
      if (!b.orgu) { sozler ||= sozResmi(); b.orgu = b.or(sozler.yer); }
      const bas = performance.now();
      for (let a = b.orgu.next(); ; a = b.orgu.next()) {
        if (a.done) { b.veri = a.value; break; }
        if (performance.now() - bas > 5) return;
      }
    }
    const kur = (dik, renk) => {
      const pr = gl.createProgram();
      for (const [tur, kod] of [[gl.VERTEX_SHADER, dik], [gl.FRAGMENT_SHADER, renk]]) {
        const s = gl.createShader(tur);
        gl.shaderSource(s, kod);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      ["a", "b", "e", "c", "l"].forEach((n, i) => gl.bindAttribLocation(pr, i, n));
      gl.linkProgram(pr);
      return { pr, yer: Object.fromEntries([..."RTBUMYOPSDE", "CM", "CE"].map(n => [n, gl.getUniformLocation(pr, n)])) };
    };
    const doku = (en, kaynak) => {
      const t = gl.createTexture(), sar = kaynak ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (kaynak) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kaynak); gl.generateMipmap(gl.TEXTURE_2D); }
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, en, en, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, kaynak ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, sar);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, sar);
      return t;
    };
    const resim = (en, derin) => {
      const t = doku(en), f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (derin) {
        const b = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, b);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, en, en);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, b);
      }
      return { t, f, en };
    };
    const resimler = { sahne: resim(320, true), ara: resim(128), dar: resim(128), genis: resim(128) };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const soz = doku(0, sozler.c);
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    b.hazir = { soz, ...resimler, bugu: kur(TAM_VERT, BUGU_FRAG), isik: kur(TAM_VERT, ISIK_FRAG), ortu: kur(b.ortu, ORTU_FRAG), yazi: kur(b.yazi, YAZI_FRAG), parca: b.veri.map((v, i) => {
      const t = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, t);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      return { t, n: v.length / (i ? 16 : 9) };
    }) };
  }
  function zambakCiz() {
    const bagla = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
    const hedefle = h => { gl.bindFramebuffer(gl.FRAMEBUFFER, h ? h.f : null); gl.viewport(0, 0, h ? h.en : tuval.width, h ? h.en : tuval.height); };
    const { sahne, ara: arasi, dar, genis, bugu, isik } = zambak;
    // Önce ışık için küçük resme, sonra ekrana.
    if (zambak.tek = !zambak.tek) {
    hedefle(sahne);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bagla(0, zambak.soz);
    sozleriCiz();
    gl.useProgram(bugu.pr);
    gl.uniform1i(bugu.yer.D, 0);
    for (const [h, kaynak, dx, dy] of [[arasi, sahne, .003, 0], [dar, arasi, 0, .003], [arasi, dar, .013, 0], [genis, arasi, 0, .013]]) {
      hedefle(h);
      bagla(0, kaynak.t);
      gl.uniform2f(bugu.yer.S, dx, dy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    }
    hedefle(null);
    bagla(0, zambak.soz);
    sozleriCiz();
    gl.useProgram(isik.pr);
    gl.uniform1f(isik.yer.R, d.R);
    [["D", dar.t], ["E", genis.t]].forEach(([n, t], i) => { bagla(i, t); gl.uniform1i(isik.yer[n], i); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(rudePr);
  }
  function sozleriCiz() {
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
    // Önce görünmez örtü derinliği bırakır, sonra sözler çizilir.
    for (const i of [0, 1]) {
      const { pr, yer: y } = i ? zambak.yazi : zambak.ortu, { t, n } = zambak.parca[i], boy = i ? 64 : 36;
      gl.useProgram(pr);
      for (const n of "RTUM") gl.uniform1f(y[n], d[n]);
      for (const n of "YOP") if (y[n]) gl.uniform3fv(y[n], ton[n]);
      gl.uniform3fv(y.CM, CICEKLER.flatMap(c => c[0]));
      gl.uniform3fv(y.CE, CICEKLER.flatMap(c => { const u = Math.hypot(...c[1]); return c[1].map(x => x / u); }));
      gl.depthMask(!i);
      gl.colorMask(!!i, !!i, !!i, !!i);
      gl.bindBuffer(gl.ARRAY_BUFFER, t);
      // Sıra: a, b, e, c, l. Örtüde yalnızca ilk üçü kullanılır.
      (i ? [[3, 0], [3, 12], [3, 36], [3, 24], [4, 48]] : [[3, 0], [3, 12], [3, 24], [3, 0], [4, 0]]).forEach(([b, k], j) => gl.vertexAttribPointer(j, b, gl.FLOAT, false, boy, k));
      gl.drawArrays(gl.TRIANGLES, 0, n);
    }
    // Rude'un kendi çizimi için her şey eski haline döner.
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, ucgenTampon);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(rudePr);
  }
  // Ekran kartı bağlantısı koparsa boş kutu yerine CSS ile çizilen sade Rude görünür.
  const kutu = tuval.parentElement;
  kutu.classList.toggle("yedek", yedek);
  tuval.addEventListener("webglcontextlost", o => { o.preventDefault(); yedek = true; kutu.classList.add("yedek"); });
  tuval.addEventListener("webglcontextrestored", () => { hazirla(); yedek = false; kutu.classList.remove("yedek"); });

  // Çözünürlük ekrana göre seçilir, cihaz yetişemezse kademeli düşer.
  let oran = 1, zambakOran = 1, yavas = 0;
  function boyutla() {
    // Zambak açıkken küre çizilmez, boşalan güç küçük yazıların netliğine gider.
    const net = d.R > .5, b = Math.round(Math.min(net ? 1300 : 720, tuval.clientWidth * Math.min(devicePixelRatio || 1, net ? 3 : 1.6)) * (net ? zambakOran : oran));
    if (b && tuval.width !== b) tuval.width = tuval.height = b;
  }

  const sakin = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const d = { T: 4, E: 0, K: 0, G: 0, Z: 0, U: 0, M: 0, V: 0, A: 0, F: 0, H: 3, X: 0, J: -1, L: 0, N: 0, R: 0, B: 0, C: 0, I: 0, X2: 0, EV: 0 };
  const dalgalar = new Float32Array(12);
  let dalgaYon = 0, itis = 0;   // itis: vuruşun içindeki ışığa verdiği kısa hız.
  let sesOku = () => null, duyguOku = () => null;

  // Duygu, renk çemberinde bir yerdir: neşeli sarı, tutkulu pembe-kırmızı, hüzünlü mavi, huzurlu yeşil.
  // Aradaki duygular aradaki renkleri verir.
  const DURAK = [95, 5, -102, -210, -265];
  const duyguRengi = (nese, enerji) => {
    const a = ((Math.atan2(enerji, nese) * 180 / Math.PI - 45 + 360) % 360) / 90, i = Math.floor(a) % 4;
    return DURAK[i] + (DURAK[i + 1] - DURAK[i]) * (a - Math.floor(a));
  };
  // Rude'un özgün rengi pembe-mordur, öteki renkler onun aynı dokuyla boyanmış halidir.
  // [çember açısı, açık, orta, koyu tonun parlaklığı, halkaların ikinci renginin kayması, açık tonun canlılığı]
  // Kırmızı, turuncu, sarı, yeşil, turkuaz, mavi, mor, pembe.
  const SAF = [[25, .71, .61, .31, -30, .2], [55, .8, .71, .42, -25, .18], [88, .89, .8, .48, -28, .18], [150, .87, .7, .31, 35, .17],
    [195, .88, .72, .32, 35, .14], [258, .78, .6, .28, 32, .16], [303, .79, .59, .27, -30, .16], [343, .83, .64, .28, -47, .14]];
  const PEMBE = 7;
  const cember = x => ((x + 180) % 360 + 360) % 360 - 180;
  // OKLCH'den ekran rengine. Ekranın gösteremeyeceği kadar canlıysa doygunluğu azaltır.
  function lch(l, c, h) {
    const r = h * Math.PI / 180;
    for (; ; c *= .94) {
      const a = c * Math.cos(r), b = c * Math.sin(r);
      const L = (l + .3963 * a + .2158 * b) ** 3, M = (l - .1056 * a - .0639 * b) ** 3, S = (l - .0895 * a - 1.2915 * b) ** 3;
      const k = [4.0767 * L - 3.3077 * M + .231 * S, -1.2685 * L + 2.6098 * M - .3413 * S, -.0042 * L - .7034 * M + 1.7076 * S];
      if (c < .01 || k.every(x => x > -.002 && x < 1.002)) return k.map(x => { x = Math.min(1, Math.max(0, x)); return x < .0031 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055; });
    }
  }
  const ton = { Y: [1, .62, .9], O: [.88, .2, .72], P: [.56, .24, 1], Q: [.4, .04, .42] };
  const ruh = { nese: 0, enerji: 0, guc: 0, renk: 343, no: PEMBE, degisebilir: 0, sarki: null, kay: 0 };
  // Her şarkının kendi rengi ve hareketi vardır. Renk duygusuna en yakın olandır, ama öteki şarkılardan ve bir öncekinden ayrışır.
  // mod seçilmişse renk onundur: mutluluk sarı-turuncu-pembe, huzur yeşil-turkuaz, hüzün mavi-mor, sinir kırmızı.
  const MODLAR = { mutluluk: [[2, 1, 7], .7, .5], huzur: [[3, 4], .4, -.4], huzun: [[5, 6], -.6, -.4], sinir: [[0], -.5, .8] };
  const sarkilar = new Map();
  let evrenHedef = 0, yerOku = () => null;
  // İkimizin şarkısı: Rude ikiye ayrılır. Solda Miles'ın siyah-kırmızı, sağda Gwen'in pembe-camgöbeği küresi.
  // Şarkı boyunca yaklaşıp birbirlerine uzanırlar ama değemezler, son yirmi saniyede kavuşup tek Rude olurlar.
  const MILES = { Y: [1, .42, .36], O: [.86, .05, .12], P: [.5, .01, .1], Q: [.07, 0, .025] }, GWEN = { Y: [1, .74, .9], O: [1, .3, .66], P: [.3, .88, 1], Q: [.5, .07, .4] };
  const iki = { a: 0, x: .5, uzan: 0, aci: 0, birlik: 0 };
  function ikiAdim(dt) {
    const y = evrenHedef && kalpAni < 0 ? yerOku() : null, h = { a: 0, x: .5, uzan: 0, aci: 0, birlik: y ? iki.birlik : 0 };
    if (y && y[1] > 60) {
      const [t, sure] = y, son = sure - 20;
      h.birlik = ara(0, 1, (t - son) / 5);
      h.a = ara(0, 1, (t - 8) / 4) * (1 - h.birlik);
      const yakin = sakin ? .5 : (.5 - .5 * Math.cos(Math.max(0, t - 12) / 11 * Math.PI)) ** 1.5 * (.8 + .2 * t / sure);
      h.x = .52 - .125 * yakin;
      h.uzan = yakin ** 3;
      h.aci = sakin ? 0 : .2 * Math.sin(t * .14);
    }
    const k = kalpAni >= 0 ? 1 : 1 - Math.exp(-dt / .5);
    for (const n in iki) iki[n] += (h[n] - iki[n]) * k;
  }
  function sarkiSec(ad, ort, mod = "") {
    const m = MODLAR[mod];
    ad += mod;
    if (m && ort && sarkilar.has(ad)) [sarkilar.get(ad).nese, sarkilar.get(ad).enerji] = ort;   // Renk kalır, akış şarkının kendi iniş çıkışını izler.
    if (!sarkilar.has(ad)) {
      const [nese, enerji] = ort || (m ? m.slice(1) : [Math.random() * 2 - 1, Math.random()]), git = duyguRengi(nese, enerji), eski = [...sarkilar.values()];
      const puan = i => Math.abs(cember(SAF[i][0] - git)) + 130 * eski.filter(e => e.no === i).length
        + (ruh.sarki ? Math.max(0, 100 - Math.abs(cember(SAF[i][0] - SAF[ruh.sarki.no][0]))) : 0);
      const no = m ? m[0].reduce((en, i) => eski.filter(e => e.no === i).length < eski.filter(e => e.no === en).length ? i : en)
        : SAF.reduce((en, _, i) => puan(i) < puan(en) ? i : en, 0);
      sarkilar.set(ad, { no, mod, nese, enerji, hiz: .85 + .45 * Math.max(-.6, enerji), bicim: [[2, 3], [3, 4], [4, 2]][sarkilar.size % 3] });
    }
    if (ruh.sarki !== sarkilar.get(ad)) merakAni = performance.now();
    ruh.sarki = sarkilar.get(ad);
    ruh.no = ruh.sarki.no;
    ruh.kay = 0;
  }
  // Rude'un halleri. Uyku: müzik yokken küçülüp yavaşlar. Merak: yeni şarkıda toparlanıp dinler, sonra açılır.
  // Konuşma: sözcükler yerine otururken yüzeyi kıpırdar.
  let uyuyor = false, merakAni = -1e9, konusma = [], sozBas = 0, nefes = 0;
  function haller(s, dt) {
    // Sözünü bitirmeden uyumaz.
    const uyku = uyuyor && d.A < .05 && kalpAni < 0 && s - sozBas > (konusma.at(-1)?.[1] || 0) ? 1 : 0;
    d.B += (uyku - d.B) * (1 - Math.exp(-dt / (uyku ? 1.6 : .45)));
    if (!sakin) nefes += dt * 1.05;
    d.EV += (evrenHedef * (1 - iki.birlik) - d.EV) * (1 - Math.exp(-dt / 1.8));
    d.X2 = .5 + .5 * Math.sin(nefes);
    if (sakin) return;
    const x = (s - merakAni) / 1000;
    d.I = x < .5 ? ara(0, 1, x / .5) : x < .95 ? 1 : x < 3 ? Math.exp(-3.4 * (x - .95)) * Math.cos(4.2 * (x - .95)) : 0;
    const t = s - sozBas, soz = konusma.some(([bas, son]) => t >= bas && t < son) ? 1 : 0;
    d.C += (soz - d.C) * (1 - Math.exp(-dt * (soz ? 9 : 5)));
  }
  // Sinir 0-1 arası. sinirBitis'e kadar yüksek kalır, sonra yavaşça geçer.
  let sinirHedef = 0, sinirBitis = 0;
  const cokme = { x: 0, y: 0, z: 0, hiz: 0 };
  function hisset(s, dt) {
    const r = duyguOku(), yavas = 1 - Math.exp(-dt / 4);
    ruh.guc += ((r ? 1 : 0) - ruh.guc) * yavas;
    if (r) { ruh.nese += (r[0] - ruh.nese) * yavas; ruh.enerji += (r[1] - ruh.enerji) * yavas; }
    if (s > sinirBitis) sinirHedef = 0;
    d.A += (sinirHedef - d.A) * (1 - Math.exp(-dt / (sinirHedef > d.A ? .18 : 1.3)));
    // Müzik yokken özgün pembe-mor. Çalarken en yakın renge ağır ağır geçer ve orada en az 20 saniye kalır.
    const git = r ? duyguRengi(ruh.nese, ruh.enerji) : SAF[PEMBE][0];
    // Şarkının içinde de durmaz: coşan yerde bir komşu renge, sakin yerde ötekine kayar.
    const sr = ruh.sarki;
    if (sr && r) ruh.kay += (Math.min(1, Math.max(-1, (r[1] - sr.enerji) * 2.2 + (r[0] - sr.nese) * .8)) * 26 - ruh.kay) * (1 - Math.exp(-dt / 2.5));
    const uzak = i => Math.abs(cember(SAF[i][0] - git)) - (i === ruh.no ? 12 : 0);
    const yeni = SAF.reduce((en, _, i) => uzak(i) < uzak(en) ? i : en, ruh.no);
    if (!sr && yeni !== ruh.no && s > ruh.degisebilir) { ruh.no = yeni; ruh.degisebilir = s + (r ? 20000 : 0); }
    ruh.renk += cember(SAF[ruh.no][0] + (sr ? ruh.kay * (sr.mod ? .55 : 1) : 0) - ruh.renk) * (1 - Math.exp(-dt / 1.1));
    // Sinirlenince kırmızıya döner.
    const k = Math.min(1, d.A * 1.15), h = ((ruh.renk + cember(25 - ruh.renk) * k) % 360 + 360) % 360;
    // Geçerken iki komşu rengin tonları arasında kalır.
    const i = SAF.findLastIndex(q => q[0] <= h), a = SAF.at(i), b = SAF[(i + 1) % 8];
    const oran = ((h - a[0] + 360) % 360) / ((b[0] - a[0] + 360) % 360);
    const [acik, orta, koyu, kay, canli] = [1, 2, 3, 4, 5].map(n => a[n] + (b[n] - a[n]) * oran);
    ton.Y = lch(acik, canli, h);
    ton.O = lch(orta, .25, h);
    ton.P = lch(orta - .06, .26, h + kay);
    ton.Q = lch(koyu, .17, h - 12);
    // Dürtülen yer yaylanarak geri çıkar.
    if (sakin) cokme.z = 0;
    else for (let i = 0; i < 2; i++) {
      cokme.hiz += (-190 * cokme.z - 11 * cokme.hiz) * dt / 2;
      cokme.z += cokme.hiz * dt / 2;
    }
  }
  let hedef = 0, kalpAni = -1, zambakYol = 0, zambakAcik = false, zaman = 4, once = performance.now();
  const ara = (a, b, x) => a + (b - a) * Math.min(1, Math.max(0, x)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, x)));

  // Küre arada bir hafifçe uzar, sonra yumuşakça yaylanıp geri toplanır.
  const GENLIK = { 2: .05, 3: .02, 4: .013 };
  let bicim = { n: 3, bas: 0, sure: 3, faz: 0 };
  function bicimDene(s, dt) {
    let u = (s - bicim.bas) / 1000 / bicim.sure;
    if (u >= 1) {
      const aday = (ruh.sarki?.bicim || [2, 3, 4]).filter(n => n !== bicim.n);
      bicim = { n: aday[Math.floor(Math.random() * aday.length)], bas: s, sure: 4.5 + Math.random() * 2.5, faz: Math.random() * 6.3 };
      u = 0;
    }
    const zorla = ara(0, 1, u / .5), birak = Math.max(0, u - .62) * bicim.sure;
    const guc = birak ? Math.exp(-2.6 * birak) * Math.cos(6 * birak) : zorla;
    d.F = sakin ? 0 : GENLIK[bicim.n] * (1 + .5 * d.U + .5 * ruh.enerji * ruh.guc) * guc * (1 - .8 * d.B);
    d.H = bicim.n;
    d.X = bicim.faz += dt * .2;
  }

  // Glitch ile gelir, 2 saniye kalp olarak durur, doğrudan küreye döner.
  const GELIS = .75, KALP_SURE = GELIS + 2;
  // [an, şiddet, süre]: gelişte üst üste patlar, dururken temizdir.
  const PATLAMA = [[0, .7, .3], [.25, .9, .3], [.5, 1, .5]];
  function kalpSahnesi(x) {
    if (sakin) { Object.assign(d, { K: ara(0, 1, Math.min(x, KALP_SURE - x) * 2), J: -1, G: 0 }); return; }
    let g = 0;
    for (const [an, siddet, boy] of PATLAMA) if (x >= an && x < an + boy) g = Math.max(g, siddet * (1 - (x - an) / boy) ** .6);
    const kare = Math.floor(x * 14);
    // Bozuk kare bazen bir sonrakinde de takılı kalır.
    d.Z = (kare - (kare % 3 === 1 ? 1 : 0)) % 89;
    d.G = g;
    d.K = 1;
    d.J = x < .22 ? 0 : x < .32 ? .4 : x < .42 ? .15 : x < .56 ? .65 : -1;
  }
  // Yavaş yükselir, daha yavaş iner: vuruşu değil şarkının gidişini izler. Müzik yokken de nefes alıp dalgalanır, hiç durmaz.
  function dinle(dt) {
    const n1 = Math.sin(zaman * 1.5), n2 = Math.sin(zaman * .83 + 1);
    const taban = sakin ? [0, 0, 0] : [.2 + .16 * n1, .3 + .2 * n2, .1 + .07 * n1 * n2];
    const s = sesOku() || [0, 0, 0], g = sakin ? .3 : 1;
    ["U", "M", "V"].forEach((n, i) => {
      const h = Math.max(s[i] * g, taban[i]);
      d[n] += (h - d[n]) * (1 - Math.exp(-dt * (n === "U" ? h > d[n] ? 2.2 : .8 : h > d[n] ? 5 : 2)));
    });
    if (sakin) return;
    for (let i = 0; i < 12; i += 3) if ((dalgalar[i + 1] += dt) > 2) dalgalar[i + 2] = 0;
    itis *= Math.exp(-dt * 2.5);
    if (s[3] > 0) {
      itis = Math.max(itis, s[3] * .8);
      // Her vuruş başka bir yandan gelir, en eski dalganın yerini alır.
      dalgaYon = (dalgaYon + 1.2 + .5 * Math.random()) % 3.1416;
      dalgalar.copyWithin(3, 0, 9);
      dalgalar.set([dalgaYon, 0, s[3]]);
    }
    // Titreşim hiç durmaz ama ince bir mırıltıdır.
    d.L = .0016 + .0018 * d.U;
    d.N = (d.N + dt * 19) % 6283.1853;
  }
  const renk = () => `rgb(${ton.Y.map(x => Math.round(x * 255)).join()})`;
  function ciz() {
    if (yedek) {
      kutu.style.setProperty("--ton", renk());
      kutu.style.setProperty("--boy", (.9 + .2 * d.U - .13 * d.B).toFixed(3));
      return;
    }
    if (!tuval.clientWidth) return;   // Görünmüyorsa çizmez.
    boyutla();
    gl.viewport(0, 0, tuval.width, tuval.height);
    for (const n in yer) if (n in d) gl.uniform1f(yer[n], d[n]);
    gl.uniform2f(yer.S, tuval.width, tuval.height);
    for (const n in ton) gl.uniform3fv(yer[n], ton[n]);
    gl.uniform3fv(yer.VR, dalgalar);
    gl.uniform3f(yer.D, cokme.x, cokme.y, cokme.z);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(yer.MR, 0, 0, 1, 1);
    gl.uniform3f(yer.MS, 0, 0, 1);
    if (iki.a > .01 && d.R < .5) ikisiniCiz();
    else if (d.R < .5) gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (d.R > 0 && zambak) zambakCiz();
  }
  function ikisiniCiz() {
    // Ayrılırken iki sabun baloncuğu gibidirler: tek küre önce iki renge boyanır, ortasından bölünür, sonra uzaklaşır.
    const gor = ara(0, 1, iki.a / .16), ac = ara(0, 1, (iki.a - .16) / .84), boy = 1 - .4 * ac, c = Math.cos(iki.aci), e = Math.sin(iki.aci), u = iki.x * ac;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (gor < 1) { gl.uniform4f(yer.MR, 0, 0, 1, 1 - gor); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.uniform1f(yer.EV, 0);
    // Işıkları kesiştiği yerde birbirine eklenir.
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    for (const [r, yon] of [[MILES, -1], [GWEN, 1]]) {
      for (const n in r) gl.uniform3fv(yer[n], r[n]);
      // Ayrıldıkça içlerindeki ışık başka akar. Yaklaşınca birbirlerine doğru uzanırlar.
      gl.uniform1f(yer.T, d.T + (yon > 0 ? 9 * ac : 0));
      gl.uniform3f(yer.D, -yon * .5 * c, -yon * .5 * e, -.13 * iki.uzan * ac);
      gl.uniform4f(yer.MR, yon * u * c, yon * u * e, boy, gor);
      gl.uniform3f(yer.MS, yon * c, yon * e, ara(0, 1, (ac - .75) / .2));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
  }
  function kare(s) {
    // Saniyede 30 kare, uyurken 20: göz farkı görmez, telefon ısınmaz.
    if (s - once < (d.B > .9 && !zambakYol ? 48 : 31)) { requestAnimationFrame(kare); return; }
    const gecen = s - once, dt = Math.min(.05, gecen / 1000);
    yavas = gecen > 52 && gecen < 400 && d.B < .5 ? yavas + 1 : Math.max(0, yavas - 1);
    if (yavas > 45) {
      if (d.R > .5) { if (zambakOran > .5) zambakOran *= .85; } else if (oran > .4) oran *= .8;
      yavas = 0;
    }
    once = s;
    d.E += (hedef - d.E) * Math.min(1, dt * 4);
    dinle(dt);
    hisset(s, dt);
    haller(s, dt);
    bicimDene(s, dt);
    ikiAdim(dt);
    zaman += dt * (sakin ? 0 : d.K ? 1 + d.E : .45 * (ruh.sarki?.hiz || 1) + .5 * itis + .4 * d.U + .25 * d.M + .2 * d.V + .25 * ruh.enerji * ruh.guc + .9 * d.A) * (1 - .55 * d.B) * (1 - .5 * Math.max(0, d.I));
    if (kalpAni >= 0) {
      const x = (s - kalpAni) / 1000;
      if (x < KALP_SURE) kalpSahnesi(x); else sifirla();
      document.documentElement.style.setProperty("--bozuk", d.G.toFixed(2));
    }
    // Zambak: sözler sakince çiçeğe döner, şarkı bitene kadar öyle kalır, sonra yine küreye toplanır.
    if (orulsun) zambakHazirla();
    if (!zambakYol) tur = istenen;
    zambak = bicimler[tur].hazir;
    zambakYol = kalpAni >= 0 ? 0 : Math.min(1, Math.max(0, zambakYol + (zambakAcik && zambak && tur === istenen ? dt / 3.2 : -dt / 2.6)));
    d.R = ara(0, 1, zambakYol);
    d.T = zaman;
    // Rude yerinden oynamaz, bütün hareket kendi küresinin içindedir. Yalnızca yanlış şifrede titrer.
    const titre = sakin || d.A < .02 ? 0 : d.A ** 2 * .7;
    tuval.style.transform = titre ? `translate(${(titre * Math.sin(s * .071)).toFixed(2)}%,${(titre * Math.sin(s * .093)).toFixed(2)}%)` : "";
    ciz();
    requestAnimationFrame(kare);
  }
  function sifirla() { kalpAni = -1; Object.assign(d, { K: 0, G: 0, J: -1 }); }
  requestAnimationFrame(kare);
  return {
    renk,
    // oku(): o anki [bas, orta, tiz] değerlerini 0-1 arası verir, müzik yoksa null.
    dinle(oku) { sesOku = oku; },
    // oku(): çalan şarkının o anki [neşe, enerji] değeri, -1 ile 1 arası. Yoksa null.
    duygu(oku) { duyguOku = oku; },
    // Şarkı değişince çağrılır. ort: şarkının ortalama [neşe, enerji] değeri, bilinmiyorsa null.
    sarki: sarkiSec,
    // Ekrandaki noktadan dürtülür, orası içe çöker. sinir: 0-1, sure: kaç milisaniye süreceği.
    durt(ex, ey, sinir, sure) {
      const k = tuval.getBoundingClientRect();
      cokme.x = ((ex - k.left) / k.width * 2 - 1) * 1.298;
      cokme.y = (1 - (ey - k.top) / k.height * 2) * 1.298;
      cokme.hiz += 2.6;
      if (performance.now() > sinirBitis || sinir > sinirHedef) { sinirHedef = sinir; sinirBitis = performance.now() + sure; }
    },
    // soz: her sözcüğün [başlama, oturma] anı, milisaniye.
    konus(soz = []) { hedef = 1; konusma = soz; sozBas = performance.now(); },
    // Müzik yokken uyur, çalınca uyanır.
    uyu(evet) { uyuyor = evet; },
    // acik: true ise zambağa ya da Takanaka'nın gitarına döner ve öyle kalır, false ise küreye toplanır. Araya kalp girerse sonra yine açar.
    zambak(acik, hangi = "zambak") { zambakAcik = acik; if (acik) { istenen = hangi; orulsun = true; } },
    // İkimizin şarkısı çalarken iki evrene ayrılır. oku(): şarkının [yeri, süresi], saniye.
    evren(acik, oku) { evrenHedef = acik ? 1 : 0; if (oku) yerOku = oku; },
    // Birazdan açacaksa iplikleri önceden örmeye başlar.
    zambakOr(hangi = "zambak") { istenen = hangi; orulsun = true; },
    kalp() { hedef = 1; kalpAni = performance.now(); },
    sus() { hedef = 0; },
  };
}
