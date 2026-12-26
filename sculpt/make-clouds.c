// Makes ../clouds.bin: all noise of the sky, seamless in every direction, so the game does not have to work it out.
// 80^3 Perlin-Worley (the big soft shapes) | 32^3 Worley (the crumbly edge) | 128^2 x 2 curl (swirl) | 256^2 x 3 weather map (where, which kind, towers)
// gcc -O3 -march=native -ffast-math -o /tmp/mkclouds sculpt/make-clouds.c -lm && /tmp/mkclouds clouds.bin
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
static unsigned h3(int x,int y,int z,int s){unsigned h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;return h^(h>>13);}
static float r(int x,int y,int z,int s){return (h3(x,y,z,s)&0xffffff)/16777216.f;}
static int m(int a,int n){a%=n;return a<0?a+n:a;}
static float cl(float v){return v<0?0:v>1?1:v;}
static float remap(float v,float a,float b,float c,float d){return c+(v-a)/(b-a)*(d-c);}
static float worley(float x,float y,float z,int n,int s){x*=n;y*=n;z*=n;int X=floorf(x),Y=floorf(y),Z=floorf(z);float b=9;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){int a=m(X+i,n),c=m(Y+j,n),d=m(Z+k,n);float u=X+i+r(a,c,d,s)-x,v=Y+j+r(a,c,d,s+1)-y,w=Z+k+r(a,c,d,s+2)-z,q=u*u+v*v+w*w;if(q<b)b=q;}return cl(1-sqrtf(b));}
static float grad(int x,int y,int z,int n,int s,float u,float v,float w){x=m(x,n);y=m(y,n);z=m(z,n);float a=r(x,y,z,s)*6.2831853f,t=r(x,y,z,s+7)*2-1,q=sqrtf(1-t*t);return cosf(a)*q*u+sinf(a)*q*v+t*w;}
static float f5(float t){return t*t*t*(t*(t*6-15)+10);}
static float perlin(float x,float y,float z,int n,int s){x*=n;y*=n;z*=n;int X=floorf(x),Y=floorf(y),Z=floorf(z);float u=x-X,v=y-Y,w=z-Z,a=f5(u),b=f5(v),c=f5(w),o=0;for(int k=0;k<2;k++)for(int j=0;j<2;j++)for(int i=0;i<2;i++)o+=grad(X+i,Y+j,Z+k,n,s,u-i,v-j,w-k)*(i?a:1-a)*(j?b:1-b)*(k?c:1-c);return o;}
static float pf(float x,float y,float z,int n,int o,int s){float a=1,t=0,k=0;for(int i=0;i<o;i++){t+=perlin(x,y,z,n<<i,s+i*13)*a;k+=a;a*=.55f;}return t/k;}
static float wf(float x,float y,float z,int n,int s){return worley(x,y,z,n,s)*.625f+worley(x,y,z,n*2,s+5)*.25f+worley(x,y,z,n*4,s+11)*.125f;}
static void put(float v,FILE*f){fputc((int)(cl(v)*255+.5f),f);}
int main(int c,char**v){FILE*f=fopen(v[1],"wb");enum{N=80,D=32,C=128,W=256};
 float*a=malloc(N*N*N*4),lo=9,hi=-9;for(int k=0;k<N;k++)for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=i/(float)N,y=j/(float)N,z=k/(float)N,p=cl(pf(x,y,z,4,5,3)*1.25f+.5f),w=wf(x,y,z,4,40),q=remap(p,0,1,w,1),e=wf(x,y,z,9,80);q=remap(q,e*.42f-.12f,1,0,1);a[(k*N+j)*N+i]=q;if(q<lo)lo=q;if(q>hi)hi=q;}
 // Spread evenly from 0 to 1, so "a third of the sky" means a third.
 static int H[4096];for(int i=0;i<N*N*N;i++)H[(int)((a[i]-lo)/(hi-lo)*4095)]++;static float S[4096];float t=0;for(int i=0;i<4096;i++){t+=H[i];S[i]=t/(N*N*N);}
 for(int i=0;i<N*N*N;i++){float u=(a[i]-lo)/(hi-lo);put(u*.45f+S[(int)(u*4095)]*.55f,f);}
 for(int k=0;k<D;k++)for(int j=0;j<D;j++)for(int i=0;i<D;i++)put(wf(i/(float)D,j/(float)D,k/(float)D,3,200)*1.15f-.05f,f);
 for(int j=0;j<C;j++)for(int i=0;i<C;i++){float x=i/(float)C,y=j/(float)C,e=1.f/C;float dy=(pf(x,y+e,.3f,4,3,300)-pf(x,y-e,.3f,4,3,300))/(2*e),dx=(pf(x+e,y,.3f,4,3,300)-pf(x-e,y,.3f,4,3,300))/(2*e);put(dy*.07f+.5f,f);put(-dx*.07f+.5f,f);}
 float*M=malloc(W*W*4);lo=9;hi=-9;for(int j=0;j<W;j++)for(int i=0;i<W;i++){float x=i/(float)W,y=j/(float)W,p=pf(x,y,.6f,5,4,400)*1.2f+.5f,w=worley(x,y,.2f,7,410)*.6f+worley(x,y,.2f,15,420)*.4f,q=p*.55f+w*.45f;M[j*W+i]=q;if(q<lo)lo=q;if(q>hi)hi=q;}
 for(int i=0;i<4096;i++)H[i]=0;for(int i=0;i<W*W;i++)H[(int)((M[i]-lo)/(hi-lo)*4095)]++;t=0;for(int i=0;i<4096;i++){t+=H[i];S[i]=t/(W*W);}
 for(int j=0;j<W;j++)for(int i=0;i<W;i++){float x=i/(float)W,y=j/(float)W;put(S[(int)((M[j*W+i]-lo)/(hi-lo)*4095)],f);put(pf(x,y,.15f,3,2,500)*1.5f+.55f,f);float b=worley(x,y,.8f,4,520);put((b-.45f)*2.2f,f);}
 fclose(f);return 0;}
