// The heights of the Farlands: layers.f32 and pts.txt (from the owner's map) -> h.f32, one height every 5 units. Water lies at 0.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define W 1351
#define H 1201
#define ST 5.f
#define N (W*H)
static float h[N],L[12][N],keep[N],fix[N]; static float P[400][4],R[200][6],Q[100][4]; static int np,nr,nq;
static float cl(float v,float a,float b){return v<a?a:v>b?b:v;} static float ss(float a,float b,float v){v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v);} 
static float hs(int x,int y,int s){unsigned n=x*374761393u+y*668265263u+s*1440662683u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffffff)/16777215.f;}
static float ns(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);float p=hs(i,j,s)*(1-a)+hs(i+1,j,s)*a,q=hs(i,j+1,s)*(1-a)+hs(i+1,j+1,s)*a;return p*(1-b)+q*b;}
static float fbm(float x,float y,int s,int o){float v=0,a=.5,t=0;for(int i=0;i<o;i++){v+=a*ns(x,y,s+i);t+=a;float u=x*1.6f+y*1.2f;y=-x*1.2f+y*1.6f;x=u;a*=.5;}return v/t;}
static float gn(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j,r[4];for(int k=0;k<4;k++){int p=k&1,q=k>>1;float t=hs(i+p,j+q,s)*6.2832f;r[k]=cosf(t)*(a-p)+sinf(t)*(b-q);}a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);return ((r[0]*(1-a)+r[1]*a)*(1-b)+(r[2]*(1-a)+r[3]*a)*b)*1.5f;}
static float ridge(float x,float y,int s,int o){float v=0,a=.5,t=0,w=1;for(int i=0;i<o;i++){float r=1-fabsf(gn(x,y,s+i))*1.7f;r=r<0?0:r;r*=r;v+=a*r*w;t+=a;w=cl(r*1.6f,0,1);float u=x*1.6f+y*1.2f;y=-x*1.2f+y*1.6f;x=u;a*=.5;}return v/t;}
static float rnd(){return rand()/(float)RAND_MAX;}
static float bil(float*a,float x,float z){x/=ST;z/=ST;x=cl(x,0,W-1.001f);z=cl(z,0,H-1.001f);int i=x,j=z;float u=x-i,v=z-j;a+=j*W+i;return (a[0]*(1-u)+a[1]*u)*(1-v)+(a[W]*(1-u)+a[W+1]*u)*v;}
static void pads(){float*co=L[0];for(int q=0;q<nq;q++){float s=0,w=0;int i0=Q[q][0]/ST,j0=Q[q][1]/ST,r=Q[q][2]/ST;for(int j=j0-r;j<=j0+r;j++)for(int i=i0-r;i<=i0+r;i++)if(i>=0&&j>=0&&i<W&&j<H&&co[j*W+i]>10){s+=h[j*W+i];w++;}float y=Q[q][3]>0?Q[q][3]:fmaxf(4.2f,w?s/w:4.2f);int rr=Q[q][2]*2.6f/ST;for(int j=j0-rr;j<=j0+rr;j++)for(int i=i0-rr;i<=i0+rr;i++){if(i<0||j<0||i>=W||j>=H)continue;int k=j*W+i;float d=hypotf(i*ST-Q[q][0],j*ST-Q[q][1]),g=(1-ss(Q[q][2]*.9f,Q[q][2]*2.6f,d))*ss(0,24,co[k]);h[k]=h[k]*(1-g)+y*g;}}}
int main(){FILE*f=fopen("layers.f32","rb");if(fread(L,4,12*N,f)!=12*N)return 1;fclose(f);f=fopen("pts.txt","r");
 fscanf(f,"%d",&np);for(int i=0;i<np;i++)for(int k=0;k<4;k++)fscanf(f,"%f",&P[i][k]);fscanf(f,"%d",&nr);for(int i=0;i<nr;i++)for(int k=0;k<6;k++)fscanf(f,"%f",&R[i][k]);fscanf(f,"%d",&nq);for(int i=0;i<nq;i++)for(int k=0;k<4;k++)fscanf(f,"%f",&Q[i][k]);
 float*co=L[0],*ri=L[1],*la=L[2],*po=L[3],*ma=L[4],*ba=L[5],*ch=L[6],*ro=L[7],*ra=L[8],*gw=L[9],*sh=L[10];
 float cx=(769-59)*6750/1417.f,cz=(449-54)*6000/760.f,cr=524;
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){int k=j*W+i;float x=i*ST,z=j*ST,wx=x+(fbm(x*.0045f,z*.0045f,11,4)-.5f)*170,wz=z+(fbm(x*.0045f,z*.0045f,31,4)-.5f)*170,v;
  float c=co[k],inn=ss(10,520,c),roll=fbm(x*.0022f,z*.0022f,51,5),fine=fbm(x*.011f,z*.011f,61,4);
  // the plain: low at the sea, up to forty in the middle, soft hills
  float base=3.2f*ss(0,26,c)+ss(20,900,c)*20+inn*(roll-.32f)*62+(fine-.5f)*7*ss(10,90,c);
  // cliffs where the picture has them: the shores in the south east and in the west
  float cw=ss(-.1f,.25f,gn(x*.0016f,z*.0016f,77))*ss(3400,4300,x)*ss(2500,3300,z)+ss(1000,700,x)*ss(2700,2400,z)*ss(1500,1900,z);cw=cl(cw,0,1);base+=cw*13*ss(2,16,c+ (fine-.5f)*22);
  // mountains: feet from the map, ridges from noise, saddles between the ones that belong together
  float m=0,near1=0;for(int p=0;p<np;p++){float dx=wx-P[p][0],dz=wz-P[p][1],d=sqrtf(dx*dx+dz*dz*1.15f)/(P[p][3]*1.42f);if(d<1){float e=powf(1-d,1.45f);m=fmaxf(m,P[p][2]*e)+.10f*fminf(m,P[p][2]*e);near1=fmaxf(near1,1-d);}}
  for(int p=0;p<nr;p++){float ax=R[p][0],az=R[p][1],bx=R[p][3]-ax,bz=R[p][4]-az,t=cl(((wx-ax)*bx+(wz-az)*bz)/(bx*bx+bz*bz),0,1),dx=wx-ax-bx*t,dz=wz-az-bz*t,d=sqrtf(dx*dx+dz*dz),top=R[p][2]*(1-t)+R[p][5]*t;top*=.62f+.38f*fabsf(2*t-1);float wd=150+top*.75f;if(d<wd){float e=powf(1-d/wd,1.35f);m=fmaxf(m,top*.86f*e);near1=fmaxf(near1,1-d/wd);}}
  if(m>0){float r=ridge(wx*.0052f,wz*.0052f,101,6),r2=ridge(wx*.0021f+3,wz*.0021f,141,4);m*=.60f+.52f*r+.40f*r2+.22f*ss(.72f,.98f,near1);m+=near1*26*r;m*=ss(-6,120,c);}
  v=base+m;
  // ice shelves: flat, a wall at the sea, low waves
  float s=sh[k]*(1-ss(30,120,m));if(s>.02f){float sv=15+4*(roll-.5f)*4+(fine-.5f)*3;sv*=ss(-1,7,c);v=v*(1-s)+(sv+m)*s;}
  // north and north east lie high: the plateau round the field of the Crown
  float pl=ss(3300,4300,x)*ss(2350,1500,z);v+=pl*ss(0,60,c)*46;
  float bk=ba[k];if(bk>-60){float south=ss(1250,1650,z+ (x-4900)*.10f);float cut=ss(-6,20,bk+(fine-.5f)*30)*(1-south);float fl=16+(roll-.5f)*14+ (fine-.5f)*3;v=v*(1-cut)+fl*cut;float soft=ss(-60,520,bk)*south;v=v*(1-soft)+fl*soft;}
  // the split across the plateau
  float cd=ch[k]+(fine-.5f)*30;if(cd>-14){float e=ss(-4,16,cd);v=v*(1-e)+(-34-12*fine)*e;}
  // the hanging wall of the glacier in the west
  float gd=gw[k];(void)gd;
  {float r=fmaxf(ri[k],la[k]);if(r>-300){float e=ss(-300,-12,r)*.86f*(1-ss(60,160,m));v=v*(1-e)+fminf(v,4.5f+fine*3-.02f*r)*e;}}
  // marsh: hardly above the water
  float mm=ss(-70,60,ma[k]);if(mm>0){float mv=1.5f+3.2f*fbm(x*.013f,z*.013f,91,3)*fbm(x*.004f,z*.004f,95,2)*2;v=v*(1-mm)+mv*fmaxf(.0f,ss(0,12,c))*mm;}
  // the plain of the city, and level places where something will stand
  float dc=hypotf(x-cx,z-cz);float e=1-ss(cr+70,cr+360,dc);v=v*(1-e)+22*e;
  for(int q=0;q<nq;q++){float d=hypotf(x-Q[q][0],z-Q[q][1]);if(d<Q[q][2]*2.6f){float g=1-ss(Q[q][2]*.9f,Q[q][2]*2.6f,d);keep[k]=fmaxf(keep[k],g);}}
  h[k]=v; }
 // level places: at the height that is there, but not under four
 pads();
 for(int k=0;k<N;k++){float y=h[k];if(y>55){int i=k%W,j=k/W;float x=i*ST,z=j*ST,t=y+fbm(x*.004f,z*.004f,301,3)*70,s=30,q=t/s-floorf(t/s),g=ss(.30f,.95f,q);h[k]=y+(g-q)*s*.34f*ss(55,110,y);}}
 int RR=3;for(int n=0;n<1500000;n++){float px=2+rnd()*(W-5),py=2+rnd()*(H-5),dx=0,dy=0,sp=1,wa=1,se=0;if(h[(int)py*W+(int)px]<26)continue;for(int t=0;t<80;t++){int i=px,j=py;float u=px-i,v=py-j;float*a=&h[j*W+i];float gx=(a[1]-a[0])*(1-v)+(a[W+1]-a[W])*v,gy=(a[W]-a[0])*(1-u)+(a[W+1]-a[1])*u,h0=a[0]*(1-u)*(1-v)+a[1]*u*(1-v)+a[W]*(1-u)*v+a[W+1]*u*v;dx=dx*.08f-gx*.92f;dy=dy*.08f-gy*.92f;float l=sqrtf(dx*dx+dy*dy);if(l<1e-5)break;dx/=l;dy/=l;px+=dx;py+=dy;if(px<RR+1||py<RR+1||px>W-RR-2||py>H-RR-2)break;int i2=px,j2=py;float u2=px-i2,v2=py-j2;float*b=&h[j2*W+i2];float h1=b[0]*(1-u2)*(1-v2)+b[1]*u2*(1-v2)+b[W]*(1-u2)*v2+b[W+1]*u2*v2,dh=h1-h0;float cap=fmaxf(-dh,.05f)*sp*wa*2.4f;if(se>cap||dh>0){float dep=dh>0?fminf(dh,se):(se-cap)*.25f;se-=dep;a[0]+=dep*(1-u)*(1-v);a[1]+=dep*u*(1-v);a[W]+=dep*(1-u)*v;a[W+1]+=dep*u*v;}else{float er=fminf((cap-se)*.20f,-dh);float wt=0;for(int q=-RR;q<=RR;q++)for(int p=-RR;p<=RR;p++){float d=sqrtf(p*p+q*q);if(d<RR)wt+=RR-d;}for(int q=-RR;q<=RR;q++)for(int p=-RR;p<=RR;p++){float d=sqrtf(p*p+q*q);if(d<RR)h[(j+q)*W+i+p]-=er*(RR-d)/wt;}se+=er;}sp=sqrtf(fmaxf(0,sp*sp-dh*.35f));if(sp>6)sp=6;wa*=.975f;if(h1<14)break;}}
 for(int t=0;t<40;t++)for(int j=1;j<H-1;j++)for(int i=1;i<W-1;i++){int k=j*W+i;if(ch[k]>-30||(ba[k]>-60&&ba[k]<60)||co[k]<40)continue;float*a=&h[k];int o[4]={1,-1,W,-W};for(int q=0;q<4;q++){float d=a[0]-a[o[q]];if(d>ST*1.5f){float m=(d-ST*1.5f)*.25f;a[0]-=m;a[o[q]]+=m;}}}
 pads();
 // roads and rails: a line that climbs no faster than allowed, the ground follows it
 int nw;fscanf(f,"%d",&nw);static float wy[N],ww[N];for(int w=0;w<nw;w++){int n;float wd,gr;fscanf(f,"%d %f %f",&n,&wd,&gr);float*X=malloc(n*12),*Z=X+n,*Y=Z+n;for(int i=0;i<n;i++)fscanf(f,"%f %f",&X[i],&Z[i]);
  for(int i=0;i<n;i++){float y=bil(h,X[i],Z[i]);Y[i]=fmaxf(y,3.4f);} // rivers are cut later: here is still ground
  for(int t=0;t<30;t++){for(int i=1;i<n-1;i++)Y[i]=Y[i]*.5f+(Y[i-1]+Y[i+1])*.25f;}
  float*A=malloc(n*8),*B=A+n;memcpy(A,Y,n*4);memcpy(B,Y,n*4);for(int i=1;i<n;i++){float g=gr*hypotf(X[i]-X[i-1],Z[i]-Z[i-1]);A[i]=fminf(A[i],A[i-1]+g);B[i]=fmaxf(B[i],B[i-1]-g);}for(int i=n-2;i>=0;i--){float g=gr*hypotf(X[i]-X[i+1],Z[i]-Z[i+1]);A[i]=fminf(A[i],A[i+1]+g);B[i]=fmaxf(B[i],B[i+1]-g);}for(int i=0;i<n;i++)Y[i]=(A[i]+B[i])/2;
  // at the city every way is as high as the city, at a marked place as high as that place
  for(int i=0;i<n;i++){float yy=-1;if(hypotf(X[i]-cx,Z[i]-cz)<cr+14)yy=22;for(int q=0;q<nq;q++)if(Q[q][3]>0&&hypotf(X[i]-Q[q][0],Z[i]-Q[q][1])<62)yy=Q[q][3];if(yy>0){Y[i]=yy;float s=0;for(int e=-1;e<2;e+=2){s=0;for(int p=i+e;p>=0&&p<n;p+=e){s+=hypotf(X[p]-X[p-e],Z[p]-Z[p-e]);if(s*gr>120)break;Y[p]=cl(Y[p],yy-gr*s,yy+gr*s);}}}}
  // where an earlier way already lies, take its height at the end points
  for(int e=0;e<2;e++){int i=e?n-1:0,k=(int)(Z[i]/ST+.5f)*W+(int)(X[i]/ST+.5f);if(ww[k]>.5f){float d=wy[k]-Y[i];float s=0;for(int q=0;q<n;q++){int p=e?n-1-q:q;if(q)s+=hypotf(X[p]-X[e?p+1:p-1],Z[p]-Z[e?p+1:p-1]);float g=1-s/fmaxf(60,fabsf(d)/(gr*.5f));if(g<=0)break;Y[p]+=d*g;}}}
  static float bw[N],by[N];memset(bw,0,sizeof bw);for(int i=0;i<n;i++){int r=(wd+46)/ST+1,i0=X[i]/ST,j0=Z[i]/ST;for(int j=j0-r;j<=j0+r;j++)for(int q=i0-r;q<=i0+r;q++){if(q<0||j<0||q>=W||j>=H)continue;float d=hypotf(q*ST-X[i],j*ST-Z[i]),g=1-ss(wd,wd+46,d);int k=j*W+q;if(g>bw[k]){bw[k]=g;by[k]=Y[i];}}}
  for(int k=0;k<N;k++)if(bw[k]>0){float g=bw[k]*(1-.0f);if(ww[k]>.95f&&bw[k]<.95f)continue;h[k]=h[k]*(1-g)+by[k]*g;if(g>ww[k]){ww[k]=g;wy[k]=by[k];}}
  free(X);free(A);}
 fclose(f);
 for(int k=0;k<N;k++){int i=k%W,j=k/W;float fine=fbm(i*ST*.011f,j*ST*.011f,61,4),cd=ch[k]+(fine-.5f)*30;if(cd>-9){float e=ss(-9,14,cd);h[k]=h[k]*(1-e)+fminf(h[k],-34-12*fine)*e;}}
 // water: beds of rivers and lakes, then the sea floor
 for(int k=0;k<N;k++){float bank=ww[k];float r=ri[k];if(r>-40){float bed=-3.2f-ss(0,20,r)*2.4f;float e=ss(-26,1,r)*(ma[k]>-20?ss(-9,1,r):1);if(r>1)h[k]=bed;else{float edge=1.0f;float t=h[k];h[k]=t*(1-e)+fminf(t,edge)*e;if(bank>.5f)h[k]=t*(1-ss(-9,1,r))+fminf(t,edge)*ss(-9,1,r);}}
  float l=fmaxf(la[k],po[k]);if(l>-110){if(l>0)h[k]=-2-ss(0,120,l)*16;else{float e=ss(-110,0,l)*(1-bank*(l<-8)),t=h[k];h[k]=t*(1-e)+fminf(t,1.1f)*e;}}
  float c=co[k];if(c<0)h[k]=-2.2f-ss(0,60,-c)*8-ss(40,600,-c)*34; else if(h[k]<.9f&&ri[k]<=1&&l<=0&&ch[k]<-4)h[k]=.9f; }
 f=fopen("h.f32","wb");fwrite(h,4,N,f);fclose(f);
 float mx=0;for(int k=0;k<N;k++)mx=fmaxf(mx,h[k]);printf("top %.0f\n",mx);return 0;}
