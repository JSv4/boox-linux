// Draws a 1-bit fractal: every pixel is pure black or pure white. Used by wallpapers.py.
// Arguments: width height kind(0 Mandelbrot, 1 Julia, +2 checkered) center-x center-y span julia-re julia-im rotation merge contours
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main(int c_, char **v){ int W=atoi(v[1]),H=atoi(v[2]),kind=atoi(v[3]); double cx=atof(v[4]),cy=atof(v[5]),span=atof(v[6]),jr=atof(v[7]),ji=atof(v[8]),rot=atof(v[9])*M_PI/180,merge=atof(v[10]),k=atof(v[11]); int N=6000,julia=kind&1,deco=kind&2;
 double px=span/W,U=W/3200.0; unsigned char*o=calloc(W*H,1); long black=0;
#pragma omp parallel for schedule(dynamic,8) reduction(+:black)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){ double u=(x-W/2.+.5)*px,w=(y-H/2.+.5)*px,a=cx+u*cos(rot)-w*sin(rot),b=cy+u*sin(rot)+w*cos(rot);
  double zr=julia?a:0,zi=julia?b:0,cr=julia?jr:a,ci=julia?ji:b,dr=julia?1:0,di=0; int n=0; double r=0;
  for(;n<N;n++){ double t=2*(zr*dr-zi*di)+(julia?0:1); di=2*(zr*di+zi*dr); dr=t; t=zr*zr-zi*zi+cr; zi=2*zr*zi+ci; zr=t; r=zr*zr+zi*zi; if(r>1e10)break; }
  int ink; if(n==N) ink=1; else { double L=.5*log(r),m=sqrt(r),dz=sqrt(dr*dr+di*di),d=m*L/dz/px/U; // pixels to the set
   double mu=n+1-log(L)/M_LN2; double gap=d*M_LN2/k; double f=mu*k; double off=fabs(f-floor(f)-.5)*gap; // pixels to the nearest contour
   if(d<merge) ink=1; else { double lw=2.3+1.6*exp(-d/90.0); ink = gap>9 && off<lw; if(gap<=9) ink=0; if(deco){ ink = zi>0; if(gap<9) ink=1; } } }
  o[y*W+x]=ink?0:255; black+=ink; }
 printf("P5\n%d %d\n255\n",W,H); fwrite(o,1,W*H,stdout); fprintf(stderr,"%.0f%% black\n",100.*black/W/H); }
