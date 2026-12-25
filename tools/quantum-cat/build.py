import subprocess,sys,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
subprocess.run('npx esbuild src/main.js --bundle --minify --charset=utf8 --format=iife --target=safari15 --loader:.bin=binary --outfile=out/main.js --log-level=warning',shell=True,check=True)
R=lambda p:open(p,encoding='utf8').read()
js=R('out/main.js').replace('</script','<\\/script')
h=R('src/page.html').replace('/*CSS*/',R('src/fonts.css')+R('src/style.css')).replace('<!--NZ-->',R('src/nozoom.html')).replace('/*JS*/',js)
out=sys.argv[1] if len(sys.argv)>1 else 'out/index.html'
open(out,'w',encoding='utf8').write(h);print(out,len(h))
