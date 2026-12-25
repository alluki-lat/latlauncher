import subprocess,sys,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
subprocess.run('npx esbuild src/main.js --bundle --minify --charset=utf8 --format=iife --target=safari15 --loader:.bin=binary --outfile=out/main.js --log-level=warning',shell=True,check=True)
subprocess.run('npx esbuild src/vc-worker.js --bundle --minify --charset=utf8 --format=esm --target=safari15 --external:node:* --outfile=vc/worker.js --log-level=warning',shell=True,check=True)
R=lambda p:open(p,encoding='utf8').read()
# общий блок <!--nozoom--> (масштаб, полный экран на планшетах) всегда берём свежий из лаунчера
L=next((p for p in (os.environ.get('LAT','')+'/index.html','../../index.html') if os.path.exists(p) and '<!--nozoom-->' in R(p)),None)
if L:
    s=R(L);i=s.index('<!--nozoom-->');j=s.index('</script>',i)+9;v=s.index('<meta name="viewport"',j);open('src/nozoom.html','w',encoding='utf8').write(s[i:j]+s[v:s.index('>',v)+1])
js=R('out/main.js').replace('</script','<\\/script')
h=R('src/page.html').replace('/*CSS*/',R('src/fonts.css')+R('src/style.css')).replace('<!--NZ-->',R('src/nozoom.html')).replace('/*JS*/',js)
out=sys.argv[1] if len(sys.argv)>1 else 'out/index.html'
open(out,'w',encoding='utf8').write(h);print(out,len(h))
