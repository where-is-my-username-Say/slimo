#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
// The mountains between the old sea and the storm: gcc -O3 -march=native -ffast-math f.c -o f -lm && ./f && python3 enc.py (writes slimo-fjord.js)
#define W 1228
#define H 1800
#define ST 5.f
#define X0 -8700.f
#define Z0 -4500.f
static float h[W*H], hard[W*H];
static float cl(float v,float a,float b){return v<a?a:v>b?b:v;} static float ss(float a,float b,float v){v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v);} 
static float hs(int x,int y,int s){unsigned n=x*374761393u+y*668265263u+s*1440662683u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffffff)/16777215.f;}
static float ns(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);float p=hs(i,j,s)*(1-a)+hs(i+1,j,s)*a,q=hs(i,j+1,s)*(1-a)+hs(i+1,j+1,s)*a;return p*(1-b)+q*b;}
static float fbm(float x,float y,int s,int o){float v=0,a=.5,t=0;for(int i=0;i<o;i++){v+=a*ns(x,y,s+i);t+=a;float u=x*1.6f+y*1.2f;y=-x*1.2f+y*1.6f;x=u;a*=.5;}return v/t;}
static float gn(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j,r[4];for(int k=0;k<4;k++){int p=k&1,q=k>>1;float t=hs(i+p,j+q,s)*6.2832f;r[k]=cosf(t)*(a-p)+sinf(t)*(b-q);}a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);return ((r[0]*(1-a)+r[1]*a)*(1-b)+(r[2]*(1-a)+r[3]*a)*b)*1.5f;}
static float ridge(float x,float y,int s,int o){float v=0,a=.5,t=0,w=1;for(int i=0;i<o;i++){float r=1-fabsf(gn(x,y,s+i))*1.7f;r=r<0?0:r;r*=r;v+=a*r*w;t+=a;w=cl(r*1.6f,0,1);float u=x*1.6f+y*1.2f;y=-x*1.2f+y*1.6f;x=u;a*=.5;}return v/t;}

static float rnd(){return rand()/(float)RAND_MAX;}
static float mixf(float a,float b,float t){return a+(b-a)*t;}
#define NP 47
// The way, the same points as PATH in slimo-farroad.js.
static float P[][2]={
#include "path.h"
};
static int np=sizeof(P)/sizeof(P[0]);
static float S[4000][2],SL[4000]; static int ns1=0;
static void curve(){for(int i=0;i<np-1;i++){float*a=P[i?i-1:0],*b=P[i],*c=P[i+1],*d=P[i+2<np?i+2:np-1];for(int k=0;k<16;k++){float t=k/16.f;for(int e=0;e<2;e++)S[ns1][e]=.5f*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t*t+(3*b[e]-a[e]-3*c[e]+d[e])*t*t*t);ns1++;}}S[ns1][0]=P[np-1][0];S[ns1][1]=P[np-1][1];ns1++;}
static float seg(float x,float z,const float*a,const float*b,float*u){float dx=b[0]-a[0],dz=b[1]-a[1],t=cl(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz+1e-6f),0,1);*u=t;return hypotf(x-a[0]-dx*t,z-a[1]-dz*t);}
int main(){curve();
 float L[3][4]={{-4790,0,450,500},{-5890,0,510,530},{-7750,0,610,620}};
 // Fjords that lead nowhere: from, over, to; how wide at the mouth.
 float A[][7]={{-2760,-560,-2950,-250,-3080,-420,40},{-2890,-1230,-2700,-1700,-2990,-2350,46},{-3330,-1800,-3250,-2150,-3520,-2480,44},{-3660,-900,-4000,-1000,-4180,-1500,44},{-3500,-1240,-3350,-1000,-3170,-900,34},{-3250,130,-2980,250,-2900,620,46},{-3430,470,-3650,360,-3680,80,36},{-3160,1220,-2900,1450,-2990,1900,44},{-3560,1810,-3700,2200,-4100,2300,50},{-3850,1580,-4200,1500,-4500,1850,44},{-4900,-420,-4600,-900,-4750,-1500,60},{-5150,420,-5250,1000,-4900,1450,58},{-5700,-480,-5450,-1100,-5750,-1700,60},{-5650,-1300,-6000,-1500,-6150,-2100,36},{-6100,480,-6500,700,-6420,1350,64},{-6460,1000,-6900,1150,-7000,1750,44},{-6760,-1440,-6500,-1800,-6700,-2350,46},{-7060,-960,-7350,-1150,-7400,-1600,40},{-7500,560,-7200,900,-7350,1500,56},{-8050,520,-8300,1100,-7950,1800,60},{-7950,-540,-7800,-1100,-8150,-1700,58},{-2650,900,-2850,1050,-2760,1500,54}};int na=sizeof(A)/sizeof(A[0]);
 float*dd=malloc(W*H*4);
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float x=X0+i*ST,z=Z0+j*ST,wx=x+(fbm(x*.005f,z*.005f,11,4)-.5f)*170,wz=z+(fbm(x*.005f,z*.005f,31,4)-.5f)*170;
  float best=1e9,bk=0;for(int k=0;k<ns1-1;k+=4){float u,q[2]={S[k+4<ns1?k+4:ns1-1][0],S[k+4<ns1?k+4:ns1-1][1]};float d=seg(x,z,S[k],q,&u);if(d<best){best=d;bk=k;}} int k0=bk-6<0?0:bk-6;for(int k=k0;k<bk+8&&k<ns1-1;k++){float u;float d=seg(x,z,S[k],S[k+1],&u);if(d<best)best=d;}
  float w=41+26*(fbm(x*.0055f,z*.0055f,51,3)-.5f)*2; w=w<34?34:w; float d=best-w+(fbm(x*.024f,z*.024f,61,3)-.5f)*20;
  for(int k=0;k<3;k++){float ex=(wx-L[k][0])/L[k][2],ez=(wz-L[k][1])/L[k][3],r=sqrtf(ex*ex+ez*ez),q=(r-1)*(L[k][2]+L[k][3])*.5f+(fbm(x*.0042f,z*.0042f,81+k,5)-.5f)*400;if(q<d)d=q;}
  for(int k=0;k<na;k++){float b=1e9,bt=0;for(int e=0;e<12;e++){float t=e/12.f,s=(e+1)/12.f,p[2],q[2];for(int m=0;m<2;m++){p[m]=A[k][m]*(1-t)*(1-t)+2*A[k][2+m]*t*(1-t)+A[k][4+m]*t*t;q[m]=A[k][m]*(1-s)*(1-s)+2*A[k][2+m]*s*(1-s)+A[k][4+m]*s*s;}float u,g=seg(wx,wz,p,q,&u);if(g<b){b=g;bt=t+u/12;}}float q=b-A[k][6]*(1-.72f*bt)+(bt>.98f?20:0);q=q+ (fbm(x*.02f,z*.02f,66,3)-.5f)*22;if(q<d)d=q;}
  // The outline. No box: a long range that swings, broad in the middle where the lakes lie, thinner to the north and the south, and there it breaks into capes, sounds and islands.
  { float ax=x+(fbm(x*.0011f,z*.0011f,71,5)-.5f)*1500, az=z+(fbm(x*.0011f,z*.0011f,79,5)-.5f)*1500, u=az/4050, mid=-5650+420*sinf(az*.00105f+.6f)*ss(1300,2600,fabsf(az)), wide=2700*sqrtf(fmaxf(0,1-u*u))*(.72f+.28f*(1-ss(1700,3300,fabsf(az))));
   float body=wide-fabsf(ax-mid)+(fbm(x*.0036f,z*.0036f,93,5)-.5f)*760; if(fabsf(u)>=1)body=fminf(body,(1-fabsf(u))*1400);
   // The first canyon keeps its wall towards the old sea, the last lake its rim towards the storm.
   float zz=z+(fbm(x*.0021f,z*.0021f,55,4)-.5f)*1300,keepE=ss(-2900,-1950,zz)*(1-ss(900,1700,zz)),keepW=1-ss(700,1500,fabsf(z)); float coastE=-2600-x+(fbm(z*.0032f,x*.0012f,71,5)-.5f)*300-60-(1-.93f*keepE)*300*ss(.34f,.70f,fbm(z*.0016f,5,95,4)), coastW=x+8620+(fbm(z*.003f,7,75,5)-.5f)*300-90;
   if(x>-4300)body=fmaxf(body,fminf(coastE,mixf(-900,400,keepE))); if(x<-7000)body=fmaxf(body,fminf(coastW,mixf(-900,400,keepW)));
   float isle=(fbm(x*.0062f,z*.0062f,88,4)-.60f)*900; if(body<isle&&body>-520)body=isle; float in=fminf(fminf(coastE,x+8670),4400-fabsf(z)); body=fminf(body,in); if(fabsf(z)<150&&x<-8300)body=fminf(body,fabsf(z)-90);
   /* Sounds that wind in from the sea in the north and the south. */ float cut=fabsf(gn(ax*.00115f+3.1f,az*.00062f+1.7f,411))*560-26-46*ss(2000,3400,fabsf(z))+(1-ss(1900,2500,fabsf(zz)))*600+(fbm(x*.012f,z*.012f,44,3)-.5f)*50; body=fminf(body,cut);
   d=fminf(d,body); } dd[j*W+i]=d;
  float v; if(d<=0){v=-14+d*.35f;if(v<-40)v=-40;} else { float r=ridge(wx*.0031f,wz*.0031f,101,7),r2=ridge(wx*.0085f,wz*.0085f,141,5),big=fbm(x*.0016f,z*.0016f,131,3);
   float wall=ss(0,42,d),up=ss(8,150,d),far=ss(120,420,d); v=-14+wall*(46+58*r2)+up*(250+250*r+90*r2)*(.86f+.4f*big)+far*(20+330*r*r*(.4f+1.2f*big)+170*r2); float fl=ss(30,92,d)*(395+90*r2); if(v<fl)v=fl; }
  h[j*W+i]=v; }
 fprintf(stderr,"shape\n");
 // layers of harder and softer stone make steps
 for(int k=0;k<W*H;k++){float y=h[k];if(y>4){int i=k%W,j=k/W;float x=i*ST,z=j*ST,t=y+fbm(x*.004f,z*.004f,301,3)*70,s=26,f=t/s-floorf(t/s),g=ss(.30f,.95f,f);h[k]=y+(g-f)*s*.30f*ss(4,40,y);}}
 // rain
 int R=3;for(int n=0;n<4200000;n++){float px=2+rnd()*(W-5),py=2+rnd()*(H-5),dx=0,dy=0,sp=1,wa=1,se=0;if(h[(int)py*W+(int)px]<6)continue;for(int t=0;t<70;t++){int i=px,j=py;float u=px-i,v=py-j;float*a=&h[j*W+i];float gx=(a[1]-a[0])*(1-v)+(a[W+1]-a[W])*v,gy=(a[W]-a[0])*(1-u)+(a[W+1]-a[1])*u,h0=a[0]*(1-u)*(1-v)+a[1]*u*(1-v)+a[W]*(1-u)*v+a[W+1]*u*v;dx=dx*.08f-gx*.92f;dy=dy*.08f-gy*.92f;float l=sqrtf(dx*dx+dy*dy);if(l<1e-5)break;dx/=l;dy/=l;px+=dx;py+=dy;if(px<R+1||py<R+1||px>W-R-2||py>H-R-2)break;int i2=px,j2=py;float u2=px-i2,v2=py-j2;float*b=&h[j2*W+i2];float h1=b[0]*(1-u2)*(1-v2)+b[1]*u2*(1-v2)+b[W]*(1-u2)*v2+b[W+1]*u2*v2,dh=h1-h0;float cap=fmaxf(-dh,.05f)*sp*wa*2.6f;if(se>cap||dh>0){float dep=dh>0?fminf(dh,se):(se-cap)*.25f;se-=dep;a[0]+=dep*(1-u)*(1-v);a[1]+=dep*u*(1-v);a[W]+=dep*(1-u)*v;a[W+1]+=dep*u*v;}else{float er=fminf((cap-se)*.22f,-dh);float wt=0;for(int q=-R;q<=R;q++)for(int p=-R;p<=R;p++){float d=sqrtf(p*p+q*q);if(d<R)wt+=R-d;}for(int q=-R;q<=R;q++)for(int p=-R;p<=R;p++){float d=sqrtf(p*p+q*q);if(d<R)h[(j+q)*W+i+p]-=er*(R-d)/wt;}se+=er;}sp=sqrtf(fmaxf(0,sp*sp-dh*.35f));if(sp>6)sp=6;wa*=.975f;if(h1<-2)break;}}

 for(int t=0;t<46;t++)for(int j=1;j<H-1;j++)for(int i=1;i<W-1;i++){float*a=&h[j*W+i];int o[4]={1,-1,W,-W};for(int k=0;k<4;k++){float d=a[0]-a[o[k]];if(d>ST*2.7f){float m=(d-ST*2.7f)*.25f;a[0]-=m;a[o[k]]+=m;}}}
 // The shore is not a comb: small teeth are washed away.
 {static float t[W*H];for(int n=0;n<8;n++){memcpy(t,h,sizeof h);for(int j=1;j<H-1;j++)for(int i=1;i<W-1;i++){float y=t[j*W+i];if(y>48)continue;float m=(t[j*W+i+1]+t[j*W+i-1]+t[j*W+i+W]+t[j*W+i-W]+t[j*W+i+W+1]+t[j*W+i+W-1]+t[j*W+i-W+1]+t[j*W+i-W-1])/8,f=1-ss(20,48,y);h[j*W+i]=y+(m-y)*f*.8f;}}}
 // The way stays open.
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float x=X0+i*ST,z=Z0+j*ST,b=1e9;if(h[j*W+i]<-12)continue;if(dd[j*W+i]>70)continue;for(int k=0;k<ns1-1;k+=2){float u;float d=seg(x,z,S[k],S[k+2<ns1?k+2:ns1-1],&u);if(d<b)b=d;}if(b<31)h[j*W+i]=-12;else if(b<42&&h[j*W+i]>0)h[j*W+i]*=(b-31)/11;}
 // Where the lakes are nobody meets a hidden reef.
 for(int k=0;k<W*H;k++)if(dd[k]<-14&&h[k]>-10)h[k]=-12;
 FILE*f=fopen("h.f32","wb");for(int j=0;j<H;j+=2)for(int i=0;i<W;i+=2){float v=(h[j*W+i]*2+h[j*W+(i+1)%W]+h[((j+1)%H)*W+i])/4;fwrite(&v,4,1,f);}fclose(f);return 0;}
