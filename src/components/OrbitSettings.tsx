import {useEffect,useState,type ReactNode} from "react";
import {Settings2,Monitor,Sun,Moon,Orbit,RefreshCw,Info,UserRound,ArrowUpRight,Download,ShieldCheck,Command,X,Radio} from "lucide-react";
import {useAppearance} from "../context/AppearanceContext";
import {useNexus} from "../context/NexusContext";
import {useNex} from "../context/NexContext";
import {emitUI} from "../lib/ui-events";
import {navigate} from "../lib/router";
import {ModalSurface} from "./ModalSurface";

const sections=[
 {id:"general",label:"Geral",Icon:Settings2},
 {id:"appearance",label:"Aparência",Icon:Monitor},
 {id:"orb",label:"ORB e conexões",Icon:Orbit},
 {id:"updates",label:"Atualizações",Icon:RefreshCw},
 {id:"about",label:"Sobre",Icon:Info},
] as const;
type Section=typeof sections[number]["id"];
type NativeState={version:string;automatic:boolean};
type NativeAction="status"|"check"|"enable"|"disable";
function nativePort(){return (window as Window & {webkit?:{messageHandlers?:{orbitPreferences?:{postMessage:(action:NativeAction)=>void}}}}).webkit?.messageHandlers?.orbitPreferences;}
function SettingRow({title,description,children}:{title:string;description?:string;children:ReactNode}){
 return <div className="orbit-settings-row"><div><strong>{title}</strong>{description&&<p>{description}</p>}</div><div className="orbit-settings-row__control">{children}</div></div>;
}
function Toggle({label,checked,disabled,onChange}:{label:string;checked:boolean;disabled?:boolean;onChange:()=>void}){
 return <button type="button" className="orbit-settings-toggle" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} onClick={onChange}><i/></button>;
}
export function OrbitSettings({onClose,onInstall,initialSection="general"}:{onClose:()=>void;onInstall?:()=>void;initialSection?:Section}){
 const [section,setSection]=useState<Section>(initialSection);
 useEffect(()=>setSection(initialSection),[initialSection]);
 const [native,setNative]=useState<NativeState|null>(null);
 const appearance=useAppearance(),{workspace,userId}=useNexus(),nex=useNex();
 const isNative=!!nativePort();
 useEffect(()=>{
   const receive=(e:Event)=>{
     const d=(e as CustomEvent<unknown>).detail;
     if(!d||typeof d!=="object")return;
     const v=d as Partial<NativeState>;
     if(typeof v.version==="string"&&/^\d+\.\d+\.\d+$/.test(v.version)&&typeof v.automatic==="boolean")setNative({version:v.version,automatic:v.automatic});
   };
   window.addEventListener("orbit:native-preferences",receive);
   nativePort()?.postMessage("status");
   return()=>window.removeEventListener("orbit:native-preferences",receive);
 },[]);
 const selected=sections.find(s=>s.id===section)!;
 const releaseURL="https://github.com/Gabriel2069/Orbit/releases/latest";
 function orbSettings(){onClose();navigate("/nex");nex.setSettingsRequested(true);}
 return <ModalSurface label="Ajustes do Orbit" onClose={onClose} className="overlay orbit-settings-overlay">
   <section className="orbit-settings-window">
     <header className="orbit-settings-titlebar"><img src="/nexos-app-icon.svg" alt=""/><div><span className="eyebrow">Orbit Midnight</span><h2>Ajustes</h2></div><button className="icon-button" aria-label="Fechar ajustes" onClick={onClose}><X size={18}/></button></header>
     <div className="orbit-settings-layout">
       <nav className="orbit-settings-navigation" aria-label="Categorias de ajustes">{sections.map(({id,label,Icon})=><button key={id} aria-current={section===id?"page":undefined} onClick={()=>setSection(id)}><span><Icon size={17}/></span>{label}</button>)}<div className="orbit-settings-nav-foot"><img src="/nexos-mark.svg" alt=""/><small>{native?"Orbit "+native.version:"Orbit · espaço pessoal"}</small></div></nav>
       <div className="orbit-settings-content" key={section}>
         <header className="orbit-settings-heading"><span className="orbit-settings-emblem"><selected.Icon size={24}/></span><div><h3>{selected.label}</h3><p>{({general:"Seu espaço e atalhos.",appearance:"Material, tema e movimento.",orb:"Inteligência e serviços conectados.",updates:"Distribuição e versão instalada.",about:"Seu sistema operacional pessoal."})[section]}</p></div></header>
         {section==="general"&&<>
           <section className="orbit-settings-group"><h4>Seu perfil</h4><SettingRow title={workspace.profile?.display_name??"Perfil pessoal"} description="Identidade, avatar e metas de experiência."><button className="secondary-button" onClick={()=>emitUI("profile")}><UserRound size={15}/> Editar</button></SettingRow><SettingRow title="Notificações" description="Consulte lembretes e avisos do seu espaço."><button className="secondary-button" onClick={()=>emitUI("notifications")}>Abrir</button></SettingRow></section>
           <section className="orbit-settings-group"><h4>Atalhos</h4><SettingRow title="Buscar no Orbit"><kbd><Command size={12}/> K</kbd></SettingRow><SettingRow title="Captura rápida"><kbd>N</kbd></SettingRow>{isNative&&<SettingRow title="Ajustes"><kbd><Command size={12}/> ,</kbd></SettingRow>}</section>
           {onInstall&&<section className="orbit-settings-group"><h4>Aplicativo web</h4><SettingRow title="Instalar Orbit" description="Adicione o Orbit aos aplicativos do dispositivo."><button className="secondary-button" onClick={onInstall}><Download size={15}/> Instalar</button></SettingRow></section>}
         </>}
         {section==="appearance"&&<>
           <section className="orbit-settings-group"><h4>Aparência</h4><div className="orbit-theme-options">{([{id:"system",label:"Automática",Icon:Monitor},{id:"light",label:"Clara",Icon:Sun},{id:"dark",label:"Escura",Icon:Moon}] as const).map(({id,label,Icon})=><button className="orbit-theme-option" key={id} data-preview={id} aria-pressed={appearance.themeMode===id} onClick={()=>appearance.setThemeMode(id)}><span className="orbit-theme-preview"><i/><i/><i/></span><span><Icon size={14}/>{label}</span></button>)}</div><p className="orbit-settings-note">A opção automática acompanha a aparência do dispositivo.</p></section>
           <section className="orbit-settings-group"><h4>Movimento e desempenho</h4><SettingRow title="Atmosfera animada" description={appearance.reduced?"O dispositivo solicita movimento reduzido.":"Movimento de fundo e efeitos ambientais."}><Toggle label="Atmosfera animada" checked={appearance.atmosphere} disabled={appearance.reduced} onChange={appearance.toggleAtmosphere}/></SettingRow><SettingRow title="Movimento holográfico do ORB" description="Órbitas, varredura e resposta visual na central."><Toggle label="Movimento holográfico do ORB" checked={appearance.orbMotion&&!appearance.reduced} disabled={appearance.reduced} onChange={()=>appearance.setOrbMotion(!appearance.orbMotion)}/></SettingRow></section>
         </>}
         {section==="orb"&&<>
           <section className="orbit-settings-group"><h4>Inteligência</h4><SettingRow title="Motor local" description="Comandos locais sem consumo de IA."><span className="orbit-settings-status"><i/> Disponível</span></SettingRow><SettingRow title="IA externa" description={nex.useAI?"Uso opcional habilitado na sessão.":"Desligada na sessão atual."}><button className="secondary-button" onClick={orbSettings}>Configurar <ArrowUpRight size={14}/></button></SettingRow><SettingRow title="Compartilhamento de contexto" description={nex.share?"Autorizado na sessão atual.":"Privado na sessão atual."}><ShieldCheck size={17}/></SettingRow></section>
           <section className="orbit-settings-group"><h4>Integrações</h4><SettingRow title="Google e provedores" description="Conexões, permissões, memória e voz nos ajustes próprios do ORB."><button className="secondary-button" onClick={orbSettings}>Abrir ORB <ArrowUpRight size={14}/></button></SettingRow>{userId&&<SettingRow title="Controle local do Mac" description="Pareamento e permissões da ponte local."><button className="secondary-button" onClick={()=>emitUI("nexMac")}><Radio size={15}/> Abrir</button></SettingRow>}</section>
         </>}
         {section==="updates"&&<>
           <section className="orbit-settings-group"><h4>Aplicativo</h4><SettingRow title="Versão instalada" description={isNative?"Cliente nativo macOS.":"Interface web."}><strong>{native?.version??(isNative?"Consultando…":"Web")}</strong></SettingRow>{native&&<SettingRow title="Buscar atualizações automaticamente" description="Consulta periódica enquanto o aplicativo estiver aberto."><Toggle label="Buscar atualizações automaticamente" checked={native.automatic} onChange={()=>nativePort()?.postMessage(native.automatic?"disable":"enable")}/></SettingRow>}{isNative?<SettingRow title="Verificar agora" description="Usa o atualizador integrado e mantém a confirmação de instalação."><button className="primary-button" onClick={()=>nativePort()?.postMessage("check")}><RefreshCw size={15}/> Buscar atualizações</button></SettingRow>:<SettingRow title="Atualizador nativo indisponível" description="Esta janela não tem acesso ao atualizador do Mac. Abra a versão nativa compatível; a interface web pode ser atualizada abaixo."><a className="secondary-button" href={releaseURL} target="_blank" rel="noreferrer">Versões <ArrowUpRight size={14}/></a></SettingRow>}</section>
           <section className="orbit-settings-group"><h4>Interface e dados</h4><SettingRow title="Interface web" description="Recarrega a página para receber a versão publicada."><button className="secondary-button" onClick={()=>window.location.reload()}><RefreshCw size={14}/> Recarregar</button></SettingRow><p className="orbit-settings-note">Atualizações não exigem apagar a conta nem reinstalar o aplicativo.</p></section>
         </>}
         {section==="about"&&<><div className="orbit-settings-about"><img src="/nexos-app-icon.svg" alt=""/><h3>Orbit</h3><span>Midnight</span><p>{native?"Versão "+native.version:"Interface web"} · Sistema operacional pessoal</p></div><section className="orbit-settings-group"><SettingRow title="Projeto e versões" description="Repositório oficial."><a className="secondary-button" href={releaseURL} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14}/></a></SettingRow><SettingRow title="Privacidade" description="As preferências de aparência ficam no dispositivo. As conexões do ORB mantêm seus próprios controles de autorização."><ShieldCheck size={19}/></SettingRow></section></>}
       </div>
     </div>
     <footer className="orbit-settings-footer"><span>Orbit · Preferências do dispositivo</span><button className="secondary-button" onClick={onClose}>Concluído</button></footer>
   </section>
 </ModalSurface>;
}
