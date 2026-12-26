// ./see out.ppm x y z tx ty tz fov : a look over h.f32 with col.f32
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define W 1351
#define H 1201
static float h[W*H],c[W*H][3];static unsigned char o[540*960*3];
static float cl(float v,float a,float b){return v<a?a:v>b?b:v;}
static float at(float x,float z){x/=5;z/=5;if(x<0||z<0||x>=W-1||z>=H-1)return -40;int i=x,j=z;float u=x-i,v=z-j,*a=h+j*W+i;return (a[0]*(1-u)+a[1]*u)*(1-v)+(a[W]*(1-u)+a[W+1]*u)*v;}
int main(int n,char**v){FILE*f=fopen("h.f32","rb");fread(h,4,W*H,f);fclose(f);f=fopen("col.f32","rb");fread(c,12,W*H,f);fclose(f);float e[3]={atof(v[2]),atof(v[3]),atof(v[4])},t[3]={atof(v[5]),atof(v[6]),atof(v[7])},fv=tanf(atof(v[8])*.00872665f);e[1]+=fmaxf(0,at(e[0],e[2]));
float d[3]={t[0]-e[0],t[1]-e[1],t[2]-e[2]},l=sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);for(int i=0;i<3;i++)d[i]/=l;float r[3]={-d[2],0,d[0]};l=hypotf(r[0],r[2]);r[0]/=l;r[2]/=l;float u[3]={r[1]*d[2]-r[2]*d[1],r[2]*d[0]-r[0]*d[2],r[0]*d[1]-r[1]*d[0]};
#pragma omp parallel for
for(int y=0;y<540;y++)for(int x=0;x<960;x++){float R[3]={0};for(int s=0;s<4;s++){float a=((x+.25f+.5f*(s&1))/960*2-1)*fv*960/540,b=(1-(y+.25f+.5f*(s>>1))/540*2)*fv,q[3];for(int i=0;i<3;i++)q[i]=d[i]+r[i]*a+u[i]*b;float m=sqrtf(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]);for(int i=0;i<3;i++)q[i]/=m;float T=1,p=0;int hit=0;float X,Y,Z;while(T<7500){X=e[0]+q[0]*T;Y=e[1]+q[1]*T;Z=e[2]+q[2]*T;if(X<0||Z<0||X>6750||Z>6000)break;float g=at(X,Z);if(g<0&&g>-900)g=fmaxf(g,g<-30&&0?g:0);if(Y<g){float lo=p,hi=T;for(int k=0;k<10;k++){float mm=(lo+hi)/2;if(e[1]+q[1]*mm<fmaxf(0,at(e[0]+q[0]*mm,e[2]+q[2]*mm)))hi=mm;else lo=mm;}T=hi;hit=1;break;}if(Y>480&&q[1]>0)break;p=T;T+=fmaxf(1.2f,(Y-g)*.35f);}
 float sk=cl(q[1]*2.2f,0,1),S[3]={225-105*sk,232-70*sk,238-38*sk},C[3];if(hit){X=e[0]+q[0]*T;Z=e[2]+q[2]*T;float fx=cl(X/5,0,W-1.01f),fz=cl(Z/5,0,H-1.01f);int i=fx,j=fz;float a1=fx-i,b1=fz-j;for(int k=0;k<3;k++){float*w=&c[j*W+i][k];C[k]=(w[0]*(1-a1)+w[3]*a1)*(1-b1)+(w[W*3]*(1-a1)+w[W*3+3]*a1)*b1;}float G=fmaxf(0,at(X,Z)),sh=1;for(float w=6;w<700;w*=1.13f){float o1=at(X-.66f*w,Z-.52f*w);sh=fminf(sh,cl(1+(G+.62f*w+2-o1)/(w*.05f+2),0,1));}float k=.58f+.42f*sh;C[0]*=k*.98f;C[1]*=k;C[2]*=fminf(1,k*1.08f);float fo=1-expf(-T*.00017f);for(int z=0;z<3;z++)C[z]=C[z]*(1-fo)+S[z]*fo;}else for(int z=0;z<3;z++)C[z]=S[z];for(int z=0;z<3;z++)R[z]+=C[z]/4;}
 for(int z=0;z<3;z++)o[(y*960+x)*3+z]=cl(R[z],0,255);}
f=fopen(v[1],"wb");fprintf(f,"P6 960 540 255\n");fwrite(o,1,sizeof o,f);fclose(f);}
