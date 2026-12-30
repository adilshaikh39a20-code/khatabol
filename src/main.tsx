import React from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App';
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

registerSW({immediate:true});
createRoot(document.getElementById('root')!).render(<React.StrictMode><AppErrorBoundary><App/></AppErrorBoundary></React.StrictMode>);
