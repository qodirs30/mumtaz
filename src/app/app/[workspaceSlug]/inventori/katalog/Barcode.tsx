import { useEffect, useRef, useState } from 'react';

type Detector = new () => { detect(video: HTMLVideoElement): Promise<{rawValue:string}[]> };
export default function Barcode({initial}: {initial:string}) {
 const [value,setValue]=useState(initial), [active,setActive]=useState(false), [message,notify]=useState('');
 const video=useRef<HTMLVideoElement>(null);
 useEffect(()=>{
  if(!active) return;
  let closed=false, stream:MediaStream|undefined, timer:ReturnType<typeof setTimeout>;
  async function scan(){
   try {
    const Reader=(window as Window & {BarcodeDetector?:Detector}).BarcodeDetector;
    if(!Reader || !navigator.mediaDevices?.getUserMedia) throw Error();
    const reader=new Reader();
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if(closed){stream.getTracks().forEach(t=>t.stop());return;}
    const el=video.current!; el.srcObject=stream; await el.play();
    const frame = async () => {
     if(closed)return;
     try {const hits=await reader.detect(el); if(closed)return;
      if(hits[0]?.rawValue){setValue(hits[0].rawValue);notify('Barcode terbaca.');setActive(false);}else timer=setTimeout(frame,250);
     } catch {fail();}
    }
    await frame();
   } catch {fail();}
  }
  function fail(){if(!closed){notify('Pemindai tidak tersedia. Ketik barcode di kolom.');setActive(false);}}
  scan();return ()=>{closed=true;clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());};
 },[active]);
 return <div><label>Barcode<input name="barcode" value={value} onChange={e=>setValue(e.target.value)}/></label><button type="button" onClick={()=>{notify('');setActive(!active);}}>{active?'Hentikan kamera':'Pindai dengan kamera'}</button>{active&&<video ref={video} muted playsInline width="320" height="240"/>}<p role="status">{message}</p></div>;
}
