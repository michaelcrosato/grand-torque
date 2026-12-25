
try{
const [__webgpu,__tsl]=await Promise.all([import("three/webgpu"),import("three/tsl"),globalThis.__torqueGraphics.decided]).catch(err=>{window.boot.fail(err,HTMLScriptElement.supports?.("importmap")?"network":"graphics");throw err});
if (globalThis.__torqueVR) await globalThis.__torqueGraphics.selectBackend();
