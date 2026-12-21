npx esbuild main.js --bundle --minify --format=iife --target=es2020 --loader:.jpg=dataurl --loader:.png=dataurl --outfile=o.js --log-level=warning && python3 -I -c "
import sys
s=open('page.html').read().replace('__JS__',open('o.js').read().replace('</script','<\\\\/script'));open(sys.argv[1],'w').write(s);print(len(s)/1e6,'MB')" "$1"
