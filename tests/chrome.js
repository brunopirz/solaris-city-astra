import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {homedir} from 'node:os'
export async function launch(){
 const local=homedir()+'/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome'
 const executablePath=process.env.CHROME_PATH||(existsSync(local)?local:undefined)
 return chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage',...(process.env.GPU?['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']:[])]})
}
