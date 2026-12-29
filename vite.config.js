import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'

const notices=readFileSync(new URL('./THIRD-PARTY.txt',import.meta.url),'utf8')
export default defineConfig({
  base:'./',
  plugins:[viteSingleFile(),{
    name:'offline-licenses',
    apply:'build',
    generateBundle: {
      order:'post',
      handler(_,bundle){
        const page=bundle['index.html']
        page.source=page.source.replace('</body>',()=>'<script type="text/plain" id="licenses">'+notices+'</script></body>')
      }
    }
  }],
  build:{ target:'es2022', chunkSizeWarningLimit:6000 },
})
