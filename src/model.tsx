import {useEffect,useState} from "react";
import QRCode from "qrcode";
import zxcvbn from "zxcvbn";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import {amount,choices,int,metric,number} from "./types";
import type {Inputs,Model} from "./types";

const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,-./:;<=>?@[]^_{|}~";
const pick=(n:number)=>{
 const max=4294967296-(4294967296%n),buf=new Uint32Array(1);
 do{crypto.getRandomValues(buf);}while(buf[0]>=max);
 return buf[0]%n;
};
function Secrets({v}:{v:Inputs}){
 const [secret,setSecret]=useState(""),[qr,setQr]=useState(""),[status,setStatus]=useState(""),[inspect,setInspect]=useState("");
 useEffect(()=>{setSecret("");setQr("");setInspect("");setStatus("");},[v.mode]);
 const generate=()=>{
  try{
   const n=int(v.length,8,128),count=int(v.words,3,8);
   let result="";
   switch(v.mode){
    case "Passphrase":result=Array.from({length:count},()=>wordlist[pick(wordlist.length)]).map(word=>v.cap==="true"?word[0].toUpperCase()+word.slice(1):word).join(v.separator)+(v.suffix==="true"?String(pick(100)).padStart(2,"0"):"");break;
    case "Password":result=Array.from({length:n},()=>alphabet[pick(alphabet.length)]).join("");break;
    default:{const bytes=crypto.getRandomValues(new Uint8Array(32));result=v.mode==="256-bit Hex"?Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join(""):btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");}
   }
   setSecret(result);setQr("");setStatus("");
  }catch(error){setStatus(error instanceof Error?error.message:"Generation failed.");}
 };
 const audit=v.mode==="Audit"&&inspect?zxcvbn(inspect):undefined,alphabetGuess=Number(/[a-z]/.test(inspect))*26+Number(/[A-Z]/.test(inspect))*26+Number(/[0-9]/.test(inspect))*10+Number(/[^a-zA-Z0-9]/.test(inspect))*32;
 const entropy=[...new Set(inspect)].reduce((n,x)=>{const p=[...inspect].filter(c=>c===x).length/[...inspect].length;return n-p*Math.log2(p);},0)*[...inspect].length;
 return <section className="bench-label">
  {v.mode==="Audit"?<><label>Audit a password locally <input type="password" autoComplete="off" value={inspect} maxLength={128} onChange={e=>setInspect(e.target.value)}/></label>
  {audit&&<p>Pattern-aware guess estimate: {number(Math.log2(audit.guesses),1)} bits · Uniform-pool upper estimate: {number([...inspect].length*Math.log2(Math.max(1,alphabetGuess)),1)} bits · Character-distribution score: {number(entropy,1)} bits · Modeled time at {v.guesses} guesses/s: {number(audit.guesses/(Math.max(1,Number(v.guesses))||1),3)} seconds. {audit.feedback.warning} {audit.feedback.suggestions.join(" ")}</p>}</>:
   <><button type="button" className="ui-btn-primary" onClick={generate}>Generate secret</button>
   {secret&&<><pre className="tool-code">{secret}</pre><div className="tool-actions"><button type="button" className="button-outline" onClick={()=>void navigator.clipboard.writeText(secret).then(()=>setStatus("Copied."),()=>setStatus("Clipboard unavailable."))}>Copy secret</button><button type="button" className="button-outline" onClick={()=>qr?setQr(""):void QRCode.toDataURL(secret,{width:320,margin:4}).then(setQr,()=>setStatus("QR generation failed."))}>{qr?"Hide QR":"Show temporary QR"}</button><button type="button" className="button-outline" onClick={()=>{setSecret("");setQr("");}}>Clear secret</button></div>{qr&&<img className="bench-image" src={qr} alt="Temporary QR containing this secret"/>}</>}</>}
  {status&&<p role="status">{status}</p>}
 </section>;
}
export const model:Model={initial:{mode:"Passphrase",words:"6",separator:"-",cap:"false",suffix:"false",length:"32",guesses:"10000000000"},
 persistentKeys:["mode","words","separator","cap","suffix","length","guesses"],extra:({inputs})=><Secrets v={inputs}/>,
 fields:[{key:"mode",label:"Mode",kind:"select",options:choices(["Passphrase","Password","256-bit Hex","256-bit Base64URL","Audit"])},
 {key:"words",label:"Passphrase word count",kind:"number",min:3,max:8},{key:"separator",label:"Word separator",maxLength:8},{key:"cap",label:"Capitalize each word",kind:"check"},{key:"suffix",label:"Add a two-digit random suffix",kind:"check"},{key:"length",label:"Password length",kind:"number",min:8,max:128},{key:"guesses",label:"Assumed offline guesses per second",kind:"number",min:1,max:1e15}],
 run(v){const words=int(v.words,3,8),length=int(v.length,8,128);amount(v.guesses,1,1e15);
  const bits=v.mode==="Passphrase"?words*Math.log2(wordlist.length)+(v.suffix==="true"?Math.log2(100):0):v.mode==="Password"?length*Math.log2(alphabet.length):256;
  return {metrics:[metric("Local cryptographic RNG","Web Crypto"),metric("Generated search space",v.mode==="Audit"?"See local strength review":number(bits,1)+" bits")],
   caption:"The generator uses a 2,048-word English list and unbiased samples. Audit times depend on the guess rate and hashing method. Generated and audited secrets stay in memory and never enter saved workspaces."};}
};
