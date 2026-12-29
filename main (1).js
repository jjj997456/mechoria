const {app,BrowserWindow}=require('electron');
app.whenReady().then(()=>{
 const w=new BrowserWindow({width:1280,height:800,useContentSize:true,backgroundColor:'#0b0813',title:'MECHORIA'});
 w.removeMenu();
 w.webContents.on('before-input-event',(e,i)=>{if(i.type==='keyDown'&&i.key==='F11')w.setFullScreen(!w.isFullScreen())});
 w.loadFile('index.html');
});
app.on('window-all-closed',()=>app.quit());
