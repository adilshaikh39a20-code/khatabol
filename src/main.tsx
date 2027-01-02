import React from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App';
import {ensureStartupSnapshot,exportRawLocalStorage} from './startup-snapshot.mjs';
import './style.css';

class AppErrorBoundary extends React.Component<{children:React.ReactNode},{error:string|null}> {
  state={error:null as string|null};
  static getDerivedStateFromError(error:Error){return {error:error?.message||'Unknown rendering error'};}
  componentDidCatch(error:Error,info:React.ErrorInfo){console.error('KhataPro render error:',error,info.componentStack);}
  render(){
    if(this.state.error)return <div style={{maxWidth:520,margin:'48px auto',padding:24,fontFamily:'Arial,sans-serif',color:'#243328',background:'#fff',borderRadius:16}}>
      <h2>KhataPro load nahi ho paya</h2>
      <p>App mein ek error aaya. Aapka local hisaab data delete nahi hua.</p>
      <pre style={{whiteSpace:'pre-wrap',fontSize:12,color:'#a12626'}}>{this.state.error}</pre>
      <button onClick={()=>window.location.reload()} style={{padding:'12px 20px',border:0,borderRadius:10,background:'#16843b',color:'#fff'}}>Reload App</button>
    </div>;
    return this.props.children;
  }
}

function showSnapshotFailure(error:unknown) {
  const root=createRoot(document.getElementById('root')!);
  const message=error instanceof Error?error.message:'Unknown IndexedDB error';
  root.render(<div style={{maxWidth:520,margin:'32px auto',padding:24,fontFamily:'Arial,sans-serif',color:'#243328',background:'#fff',borderRadius:16,lineHeight:1.5}}>
    <h2>KhataPro safety check ruk gaya</h2>
    <p>Device storage full hai ya IndexedDB available nahi hai. Aapka purana hisaab abhi change nahi hua.</p>
    <p>App ne koi customer, entry, balance ya photo write nahi ki. Pehle backup download karein, phir device storage free karke app dobara kholein.</p>
    <p style={{fontSize:12,color:'#a12626'}}>{message}</p>
    <button id="download-raw-backup" style={{padding:'12px 20px',border:0,borderRadius:10,background:'#16843b',color:'#fff',fontWeight:700}}>Download full data backup</button>
    <button onClick={()=>window.location.reload()} style={{marginLeft:8,padding:'12px 20px',border:'1px solid #16843b',borderRadius:10,background:'#fff',color:'#16843b'}}>Try again</button>
    <p id="backup-error" role="alert" style={{color:'#a12626'}}></p>
  </div>);
  document.getElementById('download-raw-backup')?.addEventListener('click',()=>{
    try {
      const backup=exportRawLocalStorage(localStorage);
      const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;
      link.download='KhataPro_Raw_Recovery_Backup.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch {
      const target=document.getElementById('backup-error');
      if(target)target.textContent='Backup read nahi ho saka. Storage access allow karke dobara try karein.';
    }
  });
}

async function bootstrap() {
  try {
    await ensureStartupSnapshot(localStorage,indexedDB,'v112');
  } catch(error) {
    showSnapshotFailure(error);
    return;
  }
  registerSW({immediate:true});
  createRoot(document.getElementById('root')!).render(<React.StrictMode><AppErrorBoundary><App/></AppErrorBoundary></React.StrictMode>);
}

void bootstrap();
