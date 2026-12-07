// Catch failures of this application's module graph, not unrelated window errors.
import('./main.js').catch(error=>{
 console.error('Sugar Atelier module initialization:',error);
 window.sugarBootError?.('三维资源加载失败，请重新加载。','resource');
});
