import { useEffect, useRef, useState } from 'react'
import { getApps, initializeApp } from 'firebase/app'
import { getAuth, setPersistence, browserSessionPersistence, onIdTokenChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth'
import { accountApi, accountIdentity } from '../services/liveApi.mjs'
import '../styles/station-session.css'
const config = { apiKey:import.meta.env.VITE_SF_FIREBASE_API_KEY, authDomain:import.meta.env.VITE_SF_FIREBASE_AUTH_DOMAIN, projectId:import.meta.env.VITE_SF_FIREBASE_PROJECT_ID, appId:import.meta.env.VITE_SF_FIREBASE_APP_ID }
const enabled = import.meta.env.VITE_SF_ENABLE_LIVE === 'true'
import { SessionContext, useStationSession } from './sessionContext'
export function StationSessionProvider({children}) {
  const [state,setState] = useState({mode:enabled?'checking':'demo',session:null,error:''})
  const [auth,setAuth] = useState(null)
  const [open,setOpen] = useState(false)
  const current = useRef(null)
  const signingOut = useRef(false)
  useEffect(()=>{
    if (!enabled) return
    let active = true, unsub, controller
    try {
      if (Object.values(config).some(value=>!value)) throw new Error('Firebase Web app configuration is incomplete.')
      const app = getApps().find(a=>a.name==='supportflow-auth') || initializeApp(config,'supportflow-auth')
      if (app.options.projectId !== config.projectId) throw new Error('Firebase project changed. Reload the station.')
      const instance = getAuth(app)
      setPersistence(instance,browserSessionPersistence).then(()=>{
        if (!active) return
        setAuth(instance)
        unsub = onIdTokenChanged(instance,async user=>{
          controller?.abort()
          controller = new AbortController()
          const request = controller
          if (!user) {
            signingOut.current=false
            current.current=null
            setState({mode:'demo',session:null,error:''}); return
          }
          // Remove all account-specific UI before changing identity.
          if (current.current?.uid !== user.uid) setState({mode:'checking',session:null,error:''})
          try {
            const identity = await accountIdentity(user,request.signal)
            if (!active || request.signal.aborted || signingOut.current || instance.currentUser?.uid!==user.uid) return
            const previous = current.current
            const session = previous?.uid===identity.uid && previous.role===identity.role ? previous : {...identity,client:accountApi(user,instance)}
            current.current=session
            setState({mode:'live',session,error:''}); setOpen(false)
          } catch (error) {
            if (!active || request.signal.aborted || signingOut.current) return
            current.current=null
            setState({mode:'error',session:null,error:error.message || 'Account verification failed.'})
          }
        },()=>{ if(active){current.current=null;setState({mode:'error',session:null,error:'Firebase session unavailable.'})} })
      }).catch(()=>{if(active)setState({mode:'error',session:null,error:'Firebase session storage unavailable.'})})
    } catch (error) { Promise.resolve().then(()=>{if(active)setState({mode:'error',session:null,error:error.message})}) }
    return ()=>{active=false;controller?.abort();unsub?.()}
  },[])
  async function logout() {
    signingOut.current=true; current.current=null; setState({mode:'checking',session:null,error:''})
    try { if(auth) await signOut(auth); else setState({mode:'demo',session:null,error:''}) }
    catch { setState({mode:'error',session:null,error:'Sign out failed. Reload the station before continuing.'}) }
  }
  const value = {session:state.session,enabled:enabled && Boolean(auth),openLogin:()=>setOpen(true),logout}
  return <SessionContext.Provider value={value}>
    {state.mode==='checking' ? <div className="sf-auth-screen" role="status">Connecting to the station account…</div> : state.mode==='error' ? <div className="sf-auth-screen" role="alert"><p>{state.error}</p><button onClick={()=>window.location.reload()}>Retry connection</button> <button onClick={logout}>Return to local demo</button></div> : <div key={state.session?`${state.session.uid}:${state.session.role}`:'demo'} className="sf-session-root">{children}</div>}
    {open && auth && state.mode==='demo' && <LoginDialog auth={auth} close={()=>setOpen(false)} />}
  </SessionContext.Provider>
}
function LoginDialog({auth,close}) {
  const dialog=useRef(null)
  const [email,setEmail]=useState(''), [password,setPassword]=useState(''), [register,setRegister]=useState(false), [busy,setBusy]=useState(false), [error,setError]=useState('')
  useEffect(()=>{const node=dialog.current; node?.showModal(); return ()=>node?.close()},[])
  async function submit(event) {
    event.preventDefault(); if(busy)return; setBusy(true);setError('')
    try {
      if(register) await createUserWithEmailAndPassword(auth,email.trim(),password)
      else await signInWithEmailAndPassword(auth,email.trim(),password)
      setPassword('')
    } catch(e) {
      setError(e.code==='auth/email-already-in-use'?'An account already exists. Choose sign in.':'Unable to sign in or register. Check your credentials and Firebase configuration.')
      setBusy(false)
    }
  }
  return <dialog ref={dialog} className="sf-auth-dialog" onCancel={event=>{event.preventDefault();if(!busy)close()}}>
    <p className="sf-auth-eyebrow">SUPPORTFLOW / ACCOUNT TERMINAL</p>
    <h2>{register?'create a little account.':'welcome to the station.'}</h2>
    <p>Live mode uses Firebase and real Salesforce tickets. Your local demo records stay separate.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required disabled={busy}/></label>
      <label>Password<input type="password" autoComplete={register?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}/></label>
      {error&&<p role="alert" className="sf-auth-error">{error}</p>}
      <button type="submit" disabled={busy}>{busy?'CONNECTING…':register?'CREATE CUSTOMER ACCOUNT':'SIGN IN'}</button>
      <button type="button" disabled={busy} onClick={()=>{setRegister(!register);setError('');setPassword('')}}>{register?'Already registered? Sign in':'New customer? Register'}</button>
      <button type="button" disabled={busy} onClick={close}>Stay in local demo</button>
    </form>
  </dialog>
}
export function StationAccountControl() {
  const {session,enabled,openLogin,logout}=useStationSession()
  if(!enabled)return null
  return <div className="sf-account-control">
    <span className="sf-account-mode">{session?`LIVE / ${session.role.toUpperCase()}`:'LOCAL DEMO'}</span>
    <button className="archive-nav-link" type="button" onClick={session?logout:openLogin}>{session?'sign out':'sign in'}</button>
  </div>
}
// Original demo pages remain mounted only in demo mode. Never feed live records to simulated controls.
export function DemoOnly({children}) {
  const {session,logout}=useStationSession()
  if(!session)return children
  return <div className="sf-auth-screen"><p className="sf-auth-eyebrow">SUPPORTFLOW / LOCAL DEMO STATION</p><h2>This station is not live yet.</h2><p>The original page is preserved in local demo mode. Sign out to view it, or use your browser's Back button to return to the live ticket pages.</p><button onClick={logout}>Sign out to local demo</button> <a href="/">Support Station</a></div>
}
