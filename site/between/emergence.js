import { createBrowserEmergence } from '../emergence/browser.js?v=2';

export function bindEmergence(){
  const session=createBrowserEmergence('between','station');
  let pin=null;
  const active=()=>pin??session.active();
  return {
    ...session,
    active,
    resume(recordId){pin=session.records().find(r=>r.id===recordId&&r.snapshot.world==='between'&&r.snapshot.area==='station')??active();return pin;},
    enter(){pin=session.discover(active());return pin;},
    exit(){pin=null;session.clearReplay();},
    diagnostics:session.diagnostics?()=>({...session.diagnostics(),active:active()?.id??null}):null
  };
}
