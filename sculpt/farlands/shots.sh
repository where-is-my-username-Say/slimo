python3 lay.py && gcc -O3 -march=native -ffast-math land.c -o land -lm 2>&1 | grep error; ./land && python3 view.py 2>/dev/null
python3 -c "import numpy as np;c=np.load('col.npy')[...,::-1].clip(0,255).astype(np.float32);c.tofile('col.f32')"
./see a1.ppm 900 110 5500 2053 200 1208 50; ./see a2.ppm 3377 300 5400 3377 60 2500 60; ./see a3.ppm 3300 60 3142 2200 190 1500 55; ./see a4.ppm 5650 120 2500 5300 20 900 70; ./see a5.ppm 4500 60 4300 4900 80 2000 62; ./see a6.ppm 3300 1500 5900 3375 0 3300 80
montage a[1-6].ppm -tile 2x -geometry 900x+2+2 v.jpg
