import { THREE_MIN_JS } from './threeSource';

export type UnifiedSceneType =
  | 'christmas'
  | 'lunar-new-year'
  | 'valentine'
  | 'halloween'
  | 'spring'
  | 'autumn'
  | 'winter';

/**
 * Extracts only the scene script body (excluding THREE_MIN_JS) from any
 * standalone scene HTML builder so it can be hot-swapped inside the persistent
 * Three.js WebView host without re-parsing 600 KB of Three.js.
 */
export function extractSceneScript(standaloneHtml: string): string {
  const start = standaloneHtml.lastIndexOf('<script>');
  const end = standaloneHtml.lastIndexOf('</script>');
  if (start === -1 || end === -1 || end <= start) {
    return '';
  }
  return standaloneHtml.slice(start + 8, end);
}

/**
 * Persistent WebView host that parses THREE_MIN_JS ONCE at startup and hot-swaps
 * individual seasonal 3D scenes via `window.__HOST.mount(sceneCode, sceneType)`,
 * automatically cleaning up RAF loops, timers, listeners, and WebGL contexts.
 */
export function buildUnifiedSceneHostHtml(
  initialSceneType: UnifiedSceneType,
  initialSceneScript: string,
): string {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;}
html,body{width:100%;height:100%;overflow:hidden;background:transparent;touch-action:none;}
#cvw{
  position:fixed;inset:0;width:100%;height:100%;
  -webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 76%,transparent 100%);
  mask-image:linear-gradient(to bottom,#000 0%,#000 76%,transparent 100%);
}
#cvw.full{
  -webkit-mask-image:none;
  mask-image:none;
}
#cv,#sky,#garden{
  position:absolute;inset:0;width:100%;height:100%;display:block;
}
</style>
</head>
<body>
<div id="cvw"></div>
<script>${THREE_MIN_JS}</script>
<script>
(function(){
  'use strict';
  var post = function(obj){
    try{
      if(window.ReactNativeWebView && window.ReactNativeWebView.postMessage){
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }catch(_){}
  };

  var origRAF = window.requestAnimationFrame.bind(window);
  var origCAF = window.cancelAnimationFrame.bind(window);
  var origST = window.setTimeout.bind(window);
  var origCT = window.clearTimeout.bind(window);
  var origWinAdd = window.addEventListener.bind(window);
  var origWinRem = window.removeEventListener.bind(window);
  var origDocAdd = document.addEventListener.bind(document);
  var origDocRem = document.removeEventListener.bind(document);

  var trackedRafs = new Set();
  var trackedTimers = new Set();
  var trackedWinListeners = [];
  var trackedDocListeners = [];
  var activeCanvases = [];

  window.requestAnimationFrame = function(cb){
    var id = origRAF(function(ts){
      trackedRafs.delete(id);
      cb(ts);
    });
    trackedRafs.add(id);
    return id;
  };
  window.cancelAnimationFrame = function(id){
    trackedRafs.delete(id);
    return origCAF(id);
  };
  window.setTimeout = function(fn, ms){
    var id = origST(function(){
      trackedTimers.delete(id);
      if(typeof fn === 'function') fn();
    }, ms);
    trackedTimers.add(id);
    return id;
  };
  window.clearTimeout = function(id){
    trackedTimers.delete(id);
    return origCT(id);
  };
  window.addEventListener = function(type, fn, opts){
    trackedWinListeners.push([type, fn, opts]);
    return origWinAdd(type, fn, opts);
  };
  document.addEventListener = function(type, fn, opts){
    trackedDocListeners.push([type, fn, opts]);
    return origDocAdd(type, fn, opts);
  };

  function unmount(){
    try{
      if(window.__LG3D && window.__LG3D.setPaused){
        window.__LG3D.setPaused(true);
      }
    }catch(_){}
    window.__LG3D = null;
    trackedRafs.forEach(function(id){ origCAF(id); });
    trackedRafs.clear();
    trackedTimers.forEach(function(id){ origCT(id); });
    trackedTimers.clear();
    for(var i = 0; i < trackedWinListeners.length; i++){
      var wl = trackedWinListeners[i];
      origWinRem(wl[0], wl[1], wl[2]);
    }
    trackedWinListeners = [];
    for(var j = 0; j < trackedDocListeners.length; j++){
      var dl = trackedDocListeners[j];
      origDocRem(dl[0], dl[1], dl[2]);
    }
    trackedDocListeners = [];
    // Explicitly release previous WebGL context so Android GPU memory is freed immediately
    for(var c = 0; c < activeCanvases.length; c++){
      try{
        var gl = activeCanvases[c].getContext('webgl2') || activeCanvases[c].getContext('webgl');
        if(gl){
          var ext = gl.getExtension('WEBGL_lose_context');
          if(ext) ext.loseContext();
        }
      }catch(_){}
    }
    activeCanvases = [];
  }

  function mount(sceneCode, sceneType){
    unmount();
    var host = document.getElementById('cvw');
    if(!host) return;
    host.innerHTML = '';
    if(sceneType === 'valentine'){
      var sky = document.createElement('canvas');
      sky.id = 'sky';
      var garden = document.createElement('canvas');
      garden.id = 'garden';
      host.appendChild(sky);
      host.appendChild(garden);
      activeCanvases.push(garden);
    }else{
      var cv = document.createElement('canvas');
      cv.id = 'cv';
      host.appendChild(cv);
      activeCanvases.push(cv);
    }
    try{
      (new Function(sceneCode))();
    }catch(err){
      post({
        type: 'webglError',
        scene: sceneType,
        reason: String(err),
        stack: err && err.stack ? String(err.stack) : undefined
      });
    }
  }

  function setFullMask(isFull){
    var host = document.getElementById('cvw');
    if(!host) return;
    if(isFull) host.classList.add('full');
    else host.classList.remove('full');
  }

  window.__HOST = { mount: mount, unmount: unmount, setFullMask: setFullMask };
  post({ type: 'hostReady' });
  mount(${JSON.stringify(initialSceneScript)}, ${JSON.stringify(initialSceneType)});
})();
</script>
</body>
</html>`;
}
