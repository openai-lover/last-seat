import init from '@elemental-zcash/zaddr_wasm_parser/zaddr_wasm_parser_bg.wasm?init'
import * as bindings from '@elemental-zcash/zaddr_wasm_parser/zaddr_wasm_parser_bg.js'

const instance=await init({'./zaddr_wasm_parser_bg.js':bindings})
bindings.__wbg_set_wasm(instance.exports)
const start=instance.exports.__wbindgen_start
if(typeof start!=='function')throw Error('Unsupported receiver parser')
start()
export const {is_valid_zcash_address,get_address_receivers}=bindings
