import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'

// Use the package's own WebAssembly binary in Vite and its native entry in Node.
export default defineConfig({
  resolve:{alias:[{find:/^@elemental-zcash\/zaddr_wasm_parser$/,replacement:fileURLToPath(new URL('./src/adapter/browser-parser.ts',import.meta.url))}]},
  build:{target:'es2022',assetsInlineLimit:0},
  optimizeDeps:{exclude:['@elemental-zcash/zaddr_wasm_parser']}
})
