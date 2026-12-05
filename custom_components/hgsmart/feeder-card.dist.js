var P=globalThis,L=P.ShadowRoot&&(P.ShadyCSS===void 0||P.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,it=Symbol(),st=new WeakMap,I=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==it)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(L&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=st.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&st.set(e,t))}return t}toString(){return this.cssText}},U=o=>new I(typeof o=="string"?o:o+"",void 0,it);var ot=(o,t)=>{if(L)o.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=P.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,o.appendChild(s)}},j=L?o=>o:o=>o instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return U(e)})(o):o;var{is:Lt,defineProperty:Ut,getOwnPropertyDescriptor:Rt,getOwnPropertyNames:zt,getOwnPropertySymbols:Ht,getPrototypeOf:Ft}=Object,R=globalThis,nt=R.trustedTypes,jt=nt?nt.emptyScript:"",Kt=R.reactiveElementPolyfillSupport,A=(o,t)=>o,K={toAttribute(o,t){switch(t){case Boolean:o=o?jt:null;break;case Object:case Array:o=o==null?o:JSON.stringify(o)}return o},fromAttribute(o,t){let e=o;switch(t){case Boolean:e=o!==null;break;case Number:e=o===null?null:Number(o);break;case Object:case Array:try{e=JSON.parse(o)}catch{e=null}}return e}},at=(o,t)=>!Lt(o,t),rt={attribute:!0,type:String,converter:K,reflect:!1,useDefault:!1,hasChanged:at};Symbol.metadata??=Symbol("metadata"),R.litPropertyMetadata??=new WeakMap;var g=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=rt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&Ut(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:n}=Rt(this.prototype,t)??{get(){return this[e]},set(r){this[e]=r}};return{get:i,set(r){let a=i?.call(this);n?.call(this,r),this.requestUpdate(t,a,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??rt}static _$Ei(){if(this.hasOwnProperty(A("elementProperties")))return;let t=Ft(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(A("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(A("properties"))){let e=this.properties,s=[...zt(e),...Ht(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(j(i))}else t!==void 0&&e.push(j(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return ot(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:K).toAttribute(e,s.type);this._$Em=t,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:K;this._$Em=i;let a=r.fromAttribute(e,n.type);this[i]=a??this._$Ej?.get(i)??a,this._$Em=null}}requestUpdate(t,e,s,i=!1,n){if(t!==void 0){let r=this.constructor;if(i===!1&&(n=this[t]),s??=r.getPropertyOptions(t),!((s.hasChanged??at)(n,e)||s.useDefault&&s.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:n},r){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??e??this[t]),n!==!0||r!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:r}=n,a=this[i];r!==!0||this._$AL.has(i)||a===void 0||this.C(i,void 0,n,a)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};g.elementStyles=[],g.shadowRootOptions={mode:"open"},g[A("elementProperties")]=new Map,g[A("finalized")]=new Map,Kt?.({ReactiveElement:g}),(R.reactiveElementVersions??=[]).push("2.1.2");var J=globalThis,lt=o=>o,z=J.trustedTypes,ct=z?z.createPolicy("lit-html",{createHTML:o=>o}):void 0,mt="$lit$",v=`lit$${Math.random().toFixed(9).slice(2)}$`,gt="?"+v,Vt=`<${gt}>`,x=document,k=()=>x.createComment(""),T=o=>o===null||typeof o!="object"&&typeof o!="function",X=Array.isArray,Wt=o=>X(o)||typeof o?.[Symbol.iterator]=="function",V=`[ 	
\f\r]`,C=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,dt=/-->/g,ht=/>/g,y=RegExp(`>|${V}(?:([^\\s"'>=/]+)(${V}*=${V}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),pt=/'/g,ut=/"/g,ft=/^(?:script|style|textarea|title)$/i,Z=o=>(t,...e)=>({_$litType$:o,strings:t,values:e}),d=Z(1),de=Z(2),he=Z(3),w=Symbol.for("lit-noChange"),c=Symbol.for("lit-nothing"),_t=new WeakMap,b=x.createTreeWalker(x,129);function vt(o,t){if(!X(o)||!o.hasOwnProperty("raw"))throw Error("invalid template strings array");return ct!==void 0?ct.createHTML(t):t}var Yt=(o,t)=>{let e=o.length-1,s=[],i,n=t===2?"<svg>":t===3?"<math>":"",r=C;for(let a=0;a<e;a++){let l=o[a],u,p,h=-1,m=0;for(;m<l.length&&(r.lastIndex=m,p=r.exec(l),p!==null);)m=r.lastIndex,r===C?p[1]==="!--"?r=dt:p[1]!==void 0?r=ht:p[2]!==void 0?(ft.test(p[2])&&(i=RegExp("</"+p[2],"g")),r=y):p[3]!==void 0&&(r=y):r===y?p[0]===">"?(r=i??C,h=-1):p[1]===void 0?h=-2:(h=r.lastIndex-p[2].length,u=p[1],r=p[3]===void 0?y:p[3]==='"'?ut:pt):r===ut||r===pt?r=y:r===dt||r===ht?r=C:(r=y,i=void 0);let f=r===y&&o[a+1].startsWith("/>")?" ":"";n+=r===C?l+Vt:h>=0?(s.push(u),l.slice(0,h)+mt+l.slice(h)+v+f):l+v+(h===-2?a:f)}return[vt(o,n+(o[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},N=class o{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let n=0,r=0,a=t.length-1,l=this.parts,[u,p]=Yt(t,e);if(this.el=o.createElement(u,s),b.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=b.nextNode())!==null&&l.length<a;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(mt)){let m=p[r++],f=i.getAttribute(h).split(v),D=/([.?@])?(.*)/.exec(m);l.push({type:1,index:n,name:D[2],strings:f,ctor:D[1]==="."?Y:D[1]==="?"?B:D[1]==="@"?q:E}),i.removeAttribute(h)}else h.startsWith(v)&&(l.push({type:6,index:n}),i.removeAttribute(h));if(ft.test(i.tagName)){let h=i.textContent.split(v),m=h.length-1;if(m>0){i.textContent=z?z.emptyScript:"";for(let f=0;f<m;f++)i.append(h[f],k()),b.nextNode(),l.push({type:2,index:++n});i.append(h[m],k())}}}else if(i.nodeType===8)if(i.data===gt)l.push({type:2,index:n});else{let h=-1;for(;(h=i.data.indexOf(v,h+1))!==-1;)l.push({type:7,index:n}),h+=v.length-1}n++}}static createElement(t,e){let s=x.createElement("template");return s.innerHTML=t,s}};function S(o,t,e=o,s){if(t===w)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,n=T(t)?void 0:t._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(o),i._$AT(o,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=S(o,i._$AS(o,t.values),i,s)),t}var W=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??x).importNode(e,!0);b.currentNode=i;let n=b.nextNode(),r=0,a=0,l=s[0];for(;l!==void 0;){if(r===l.index){let u;l.type===2?u=new O(n,n.nextSibling,this,t):l.type===1?u=new l.ctor(n,l.name,l.strings,this,t):l.type===6&&(u=new G(n,this,t)),this._$AV.push(u),l=s[++a]}r!==l?.index&&(n=b.nextNode(),r++)}return b.currentNode=x,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},O=class o{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=c,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=S(this,t,e),T(t)?t===c||t==null||t===""?(this._$AH!==c&&this._$AR(),this._$AH=c):t!==this._$AH&&t!==w&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Wt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==c&&T(this._$AH)?this._$AA.nextSibling.data=t:this.T(x.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=N.createElement(vt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let n=new W(i,this),r=n.u(this.options);n.p(e),this.T(r),this._$AH=n}}_$AC(t){let e=_t.get(t.strings);return e===void 0&&_t.set(t.strings,e=new N(t)),e}k(t){X(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let n of t)i===e.length?e.push(s=new o(this.O(k()),this.O(k()),this,this.options)):s=e[i],s._$AI(n),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=lt(t).nextSibling;lt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},E=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,n){this.type=1,this._$AH=c,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=c}_$AI(t,e=this,s,i){let n=this.strings,r=!1;if(n===void 0)t=S(this,t,e,0),r=!T(t)||t!==this._$AH&&t!==w,r&&(this._$AH=t);else{let a=t,l,u;for(t=n[0],l=0;l<n.length-1;l++)u=S(this,a[s+l],e,l),u===w&&(u=this._$AH[l]),r||=!T(u)||u!==this._$AH[l],u===c?t=c:t!==c&&(t+=(u??"")+n[l+1]),this._$AH[l]=u}r&&!i&&this.j(t)}j(t){t===c?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},Y=class extends E{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===c?void 0:t}},B=class extends E{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==c)}},q=class extends E{constructor(t,e,s,i,n){super(t,e,s,i,n),this.type=5}_$AI(t,e=this){if((t=S(this,t,e,0)??c)===w)return;let s=this._$AH,i=t===c&&s!==c||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,n=t!==c&&(s===c||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},G=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){S(this,t)}};var Bt=J.litHtmlPolyfillSupport;Bt?.(N,O),(J.litHtmlVersions??=[]).push("3.3.3");var $t=(o,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let n=e?.renderBefore??null;s._$litPart$=i=new O(t.insertBefore(k(),n),n,void 0,e??{})}return i._$AI(o),i};var Q=globalThis,$=class extends g{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=$t(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return w}};$._$litElement$=!0,$.finalized=!0,Q.litElementHydrateSupport?.({LitElement:$});var qt=Q.litElementPolyfillSupport;qt?.({LitElement:$});(Q.litElementVersions??=[]).push("4.2.2");var M=["feed","progress","supplies","lid","schedule","today","events","settings"],H=["feed","progress","supplies","schedule"],F="mdi:paw";var yt=["online","lid","battery_level"],bt=new Set(["online","lid"]),xt=["today_portions","today_food_dispensed","eating_count","eating_duration","left_eating_count","left_eating_duration","right_eating_count","right_eating_duration","last_meal_duration","last_scheduled_feed","last_manual_feed"],wt={"1_1":{icon:"mdi:calendar-clock",kind:"feed"},"1_2":{icon:"mdi:hand-pointing-down",kind:"feed"},"1_9":{icon:"mdi:alpha-l-circle",kind:"eat"},"1_10":{icon:"mdi:alpha-r-circle",kind:"eat"}},St={icon:"mdi:silverware-fork-knife",kind:"eat"},Et=["meal_call","meal_call_sound","button_lockout","lid_mode","lid_close_speed","lid_close_delay","grams_per_portion"];var At={select_feeder:"Select a feeder",unknown_sections:"Unknown sections: {sections}. Use: {valid}",not_found:"Feeder not found",card_description:"Status, manual feeding and schedule for an HGSmart feeder",low_food:"Low food",food:"Food",food_level:"Food level",desiccant:"Desiccant",reset:"Reset",portions_group:"Portions",fewer_portions:"Fewer portions",more_portions:"More portions",portion:"portion",portions:"portions",feed:"Feed",tap_to_confirm:"Tap to confirm",schedule:"Schedule",active:"{count} active",edit:"Edit",done:"Done",today:"Today",events:"Events",nothing_yet:"Nothing yet today",daily_progress:"Daily progress",enable_sensor:"Enable the {sensor} sensor to follow today's food.",open_device:"Open device",kpi_portions:"Portions",kpi_grams:"Grams",next_meal:"Next meal {when}",no_meals:"No meals planned",in_time:"in {time}",lid:"Lid",open:"Open",close:"Close",settings:"Settings",left:"Left",right:"Right","section.feed":"Manual feed","section.progress":"Daily progress","section.supplies":"Food and desiccant","section.lid":"Lid (SF35)","section.schedule":"Schedule","section.today":"Today's stats","section.events":"Today's events","section.settings":"Settings","stat.today_portions":"Portions dispensed","stat.today_food_dispensed":"Food dispensed","stat.eating_count":"Meals","stat.eating_duration":"Eating time","stat.left_eating_count":"{bowl} meals","stat.left_eating_duration":"{bowl} eating time","stat.right_eating_count":"{bowl} meals","stat.right_eating_duration":"{bowl} eating time","stat.last_meal_duration":"Last meal","stat.last_scheduled_feed":"Last scheduled feed","stat.last_manual_feed":"Last manual feed","setting.meal_call":"Meal call","setting.meal_call_sound":"Meal call sound","setting.button_lockout":"Button lockout","setting.lid_mode":"Lid mode","setting.lid_close_speed":"Lid close speed","setting.lid_close_delay":"Lid close delay","setting.grams_per_portion":"Grams per portion","editor.device_id":"Feeder","editor.title":"Title","editor.icon":"Icon","editor.sections":"Sections","editor.sections_helper":"Shown in this order, drag to rearrange. Left empty, the card shows the default ones","editor.confirm_feed":"Tap Feed twice to feed","editor.bowls":"Bowl names (two-bowl feeders)","editor.left":"Left bowl","editor.right":"Right bowl"},Gt={select_feeder:"Seleziona un distributore",unknown_sections:"Sezioni sconosciute: {sections}. Usa: {valid}",not_found:"Distributore non trovato",card_description:"Stato, pasti manuali e programmazione di un distributore HGSmart",low_food:"Cibo in esaurimento",food:"Cibo",food_level:"Livello del cibo",desiccant:"Essiccante",reset:"Azzera",portions_group:"Porzioni",fewer_portions:"Meno porzioni",more_portions:"Pi\xF9 porzioni",portion:"porzione",portions:"porzioni",feed:"Eroga",tap_to_confirm:"Tocca per confermare",schedule:"Programmazione",active:"{count} attivi",edit:"Modifica",done:"Fine",today:"Oggi",events:"Eventi",nothing_yet:"Ancora niente oggi",daily_progress:"Andamento di oggi",enable_sensor:"Attiva il sensore {sensor} per seguire il cibo di oggi.",open_device:"Apri dispositivo",kpi_portions:"Porzioni",kpi_grams:"Grammi",next_meal:"Prossimo pasto {when}",no_meals:"Nessun pasto programmato",in_time:"tra {time}",lid:"Coperchio",open:"Apri",close:"Chiudi",settings:"Impostazioni",left:"sinistra",right:"destra","section.feed":"Pasto manuale","section.progress":"Andamento di oggi","section.supplies":"Cibo ed essiccante","section.lid":"Coperchio (SF35)","section.schedule":"Programmazione","section.today":"Statistiche di oggi","section.events":"Eventi di oggi","section.settings":"Impostazioni","stat.today_portions":"Porzioni erogate","stat.today_food_dispensed":"Cibo erogato","stat.eating_count":"Pasti","stat.eating_duration":"Tempo al pasto","stat.left_eating_count":"Pasti \xB7 {bowl}","stat.left_eating_duration":"Tempo al pasto \xB7 {bowl}","stat.right_eating_count":"Pasti \xB7 {bowl}","stat.right_eating_duration":"Tempo al pasto \xB7 {bowl}","stat.last_meal_duration":"Ultimo pasto","stat.last_scheduled_feed":"Ultimo pasto programmato","stat.last_manual_feed":"Ultimo pasto manuale","setting.meal_call":"Richiamo pasto","setting.meal_call_sound":"Suono del richiamo","setting.button_lockout":"Blocco tasti","setting.lid_mode":"Modalit\xE0 coperchio","setting.lid_close_speed":"Velocit\xE0 di chiusura","setting.lid_close_delay":"Ritardo di chiusura","setting.grams_per_portion":"Grammi per porzione","editor.device_id":"Distributore","editor.title":"Titolo","editor.icon":"Icona","editor.sections":"Sezioni","editor.sections_helper":"Mostrate in quest'ordine, trascina per riordinarle. Se vuoto, la scheda mostra quelle predefinite","editor.confirm_feed":"Tocca Eroga due volte per erogare","editor.bowls":"Nomi delle ciotole (distributori a due ciotole)","editor.left":"Ciotola sinistra","editor.right":"Ciotola destra"},Jt={en:At,it:Gt},Xt=()=>document.documentElement.lang||navigator.language,_=(o,t,e={})=>(Jt[(o??Xt()).split("-")[0]]??At)[t].replace(/\{(\w+)\}/g,(i,n)=>String(e[n]??""));var Ct=()=>({schema:[{name:"device_id",required:!0,selector:{device:{integration:"hgsmart"}}},{name:"title",selector:{text:{}}},{name:"icon",selector:{icon:{placeholder:F}}},{name:"sections",selector:{select:{multiple:!0,reorder:!0,options:M.map(o=>({value:o,label:_(void 0,`section.${o}`)}))}}},{name:"confirm_feed",selector:{boolean:{}}},{type:"expandable",name:"bowls",title:_(void 0,"editor.bowls"),schema:[{name:"left",selector:{text:{}}},{name:"right",selector:{text:{}}}]}],computeLabel:o=>_(void 0,`editor.${o.name}`),computeHelper:o=>o.name==="sections"?_(void 0,"editor.sections_helper"):void 0}),kt=o=>({device_id:Object.values(o.entities).find(e=>e.platform==="hgsmart"&&e.device_id)?.device_id??"",sections:[...H]});var Tt=`:host {
  --mdc-icon-size: 20px;
  --low-color: var(--warning-color, #ffa600);
  --eat-color: var(--success-color, #43a047);
}
button {
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.muted {
  color: var(--secondary-text-color);
}

.header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 16px 12px;
}
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--primary-color) 15%, transparent);
  color: var(--primary-color);
  --mdc-icon-size: 26px;
}
.heading {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.title {
  font-size: 1.25em;
  font-weight: 500;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 10px;
  color: var(--secondary-text-color);
  font-size: 0.875em;
}
.chip {
  display: flex;
  align-items: center;
  gap: 3px;
  --mdc-icon-size: 16px;
}
.chip.alert {
  color: var(--error-color, #db4437);
}

.content {
  display: grid;
  gap: 12px;
  padding: 0 16px 16px;
}
h3 {
  margin: 4px 0 -4px;
  font-size: 0.8em;
  font-weight: 500;
  color: var(--secondary-text-color);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

/* Manual feed */
.feed {
  display: flex;
  align-items: center;
  gap: 12px;
}
.stepper {
  display: flex;
  align-items: center;
  flex: 1;
  border-radius: 24px;
  background: var(--secondary-background-color);
}
.stepper > button:not(.count) {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
}
.count {
  flex: 1;
  color: var(--secondary-text-color);
}
.count-value {
  font-size: 1.25em;
  font-weight: 500;
  color: var(--primary-text-color);
  font-variant-numeric: tabular-nums;
}
.feed-button {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 20px;
  border-radius: 20px;
  background: var(--primary-color);
  color: var(--text-primary-color);
  font-weight: 500;
  white-space: nowrap;
}
.feed-button.confirming {
  background: var(--low-color);
}

/* Food and desiccant */
.supplies {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
}
.tile {
  display: grid;
  gap: 8px;
  padding: 10px 12px 12px;
  border-radius: 12px;
  background: var(--secondary-background-color);
  --bar-color: var(--primary-color);
}
.tile.low {
  --bar-color: var(--low-color);
}
.tile-head {
  display: flex;
  align-items: center;
  gap: 6px;
  text-align: start;
  --mdc-icon-size: 18px;
}
.tile-head ha-state-icon {
  color: var(--bar-color);
}
.tile-label {
  flex: 1;
}
.tile-value {
  font-weight: 500;
}
.tile.low .tile-value {
  color: var(--low-color);
}
.tile-body {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 16px;
}
.bar,
.level {
  flex: 1;
  height: 6px;
  margin: 0;
  border-radius: 3px;
  background: linear-gradient(
    to right,
    var(--bar-color) var(--level),
    var(--divider-color) var(--level)
  );
}
.level {
  appearance: none;
  cursor: pointer;
}
.level::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--bar-color);
  border: 2px solid var(--card-background-color);
}
.level::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--bar-color);
  border: 2px solid var(--card-background-color);
}
.link {
  color: var(--primary-color);
  font-size: 0.875em;
  font-weight: 500;
}

/* Daily progress */
.progress {
  display: grid;
  gap: 10px;
}
.segments {
  display: grid;
  gap: 4px;
}
.segment {
  height: 10px;
  border-radius: 5px;
  background: var(--divider-color);
  overflow: hidden;
}
.segment span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--primary-color);
}
.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
  gap: 8px;
}
.kpi {
  display: grid;
  gap: 2px;
  padding: 4px;
  border-radius: 8px;
  text-align: center;
}
.kpi-value {
  font-size: 1.3em;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.kpi-value small {
  margin-left: 2px;
  font-size: 0.65em;
  font-weight: 400;
  color: var(--secondary-text-color);
}
.kpi-label {
  font-size: 0.75em;
  color: var(--secondary-text-color);
}
.note {
  margin: 0;
  font-size: 0.875em;
  color: var(--secondary-text-color);
}

/* Schedule */
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
}
.name {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  text-align: start;
}
.name ha-state-icon,
.name ha-icon {
  color: var(--state-icon-color);
}
.pill {
  padding: 3px 10px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--primary-color) 15%, transparent);
  color: var(--primary-color);
  font-size: 0.875em;
  font-weight: 500;
  white-space: nowrap;
}
.action {
  padding: 4px 14px;
  border-radius: 16px;
  border: 1px solid var(--divider-color);
}
.meals {
  margin: -4px 0 0 9px;
  padding-left: 20px;
  border-left: 2px solid var(--divider-color);
}
.meal.off > :not(ha-switch) {
  opacity: 0.5;
}
.days {
  flex: 1;
  font-size: 0.875em;
  color: var(--secondary-text-color);
}

/* Today */
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
}
.stat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--secondary-background-color);
  text-align: start;
}
.stat ha-state-icon {
  color: var(--state-icon-color);
}
.stat-text {
  display: grid;
  min-width: 0;
}
.stat-value {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.stat-label {
  font-size: 0.75em;
  color: var(--secondary-text-color);
}

/* Events */
.timeline {
  margin: 0;
  padding: 0;
  list-style: none;
}
.event {
  position: relative;
  display: grid;
  grid-template-columns: 3.2em 24px 1fr;
  align-items: center;
  gap: 10px;
  min-height: 34px;
}
/* The rail joining one dot to the next */
.event:not(:last-child)::before {
  content: "";
  position: absolute;
  left: calc(3.2em + 10px + 11px);
  top: 50%;
  height: 100%;
  border-left: 2px dotted var(--divider-color);
}
.time {
  color: var(--secondary-text-color);
  font-variant-numeric: tabular-nums;
}
.dot {
  position: relative;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  --mdc-icon-size: 14px;
}
.dot.feed {
  background: color-mix(in srgb, var(--primary-color) 18%, var(--card-background-color));
  color: var(--primary-color);
}
.dot.eat {
  background: color-mix(in srgb, var(--eat-color) 18%, var(--card-background-color));
  color: var(--eat-color);
}
.empty {
  color: var(--secondary-text-color);
}

input,
select {
  padding: 4px 8px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  background: var(--card-background-color);
  color: var(--primary-text-color);
  font: inherit;
  color-scheme: light dark;
}
input[type="number"] {
  width: 3.5em;
}
.unit {
  min-width: 1.5em;
  color: var(--secondary-text-color);
}
`;var Nt=["mon","tue","wed","thu","fri","sat","sun"],Qt=o=>Nt[(o.getDay()+6)%7],Ot=(o,t)=>!o.days||o.days.includes(Qt(t)),Mt=(o,t)=>o.filter(e=>e.time.includes(":")&&e.portions&&Ot(e,t)).sort((e,s)=>e.time.localeCompare(s.time)),Dt=(o,t)=>{let e=t;return o.map(s=>{let i=Math.min(e,s.portions);return e-=i,i/s.portions*100})},tt=(o,t,e=new Date)=>{let s;for(let a of o){if(!a.time.includes(":"))continue;let[l,u]=a.time.split(":").map(Number);for(let p=0;p<8;p++){let h=new Date(e.getFullYear(),e.getMonth(),e.getDate()+p,l,u);if(!(h<=e||!Ot(a,h))){(!s||h<s)&&(s=h);break}}}if(!s)return;let i=s.toLocaleTimeString(t,{hour:"2-digit",minute:"2-digit"});if(s.toDateString()!==e.toDateString())return{time:i,when:s.toLocaleDateString(t,{weekday:"short"})};let n=Math.ceil((s.getTime()-e.getTime())/6e4),r=Math.floor(n/60);return{time:i,when:_(t,"in_time",{time:`${r?`${r}h `:""}${n%60}m`})}},Pt=(o,t)=>new Date(2024,0,1+Nt.indexOf(o)).toLocaleDateString(t,{weekday:"short"}),It=(o,t,e=new Date)=>{let s=o.toLocaleTimeString(t,{hour:"2-digit",minute:"2-digit"}),i=a=>new Date(a.getFullYear(),a.getMonth(),a.getDate()).getTime(),n=Math.round((i(e)-i(o))/864e5);return n===0?s:n===1?`${new Intl.RelativeTimeFormat(t,{numeric:"auto"}).format(-1,"day")} ${s}`:`${n>1&&n<7?o.toLocaleDateString(t,{weekday:"short"}):o.toLocaleDateString(t,{day:"numeric",month:"short"})} ${s}`};var et=class extends ${static properties={hass:{attribute:!1},_config:{state:!0},_keys:{state:!0},_scheduleOpen:{state:!0},_confirming:{state:!0}};_resolvedFor;_confirmTimer;static getConfigForm=Ct;static getStubConfig=kt;setConfig(t){if(!t.device_id)throw new Error(_(void 0,"select_feeder"));let e=t.sections?.filter(s=>!M.includes(s));if(e?.length)throw new Error(_(void 0,"unknown_sections",{sections:e.join(", "),valid:M.join(", ")}));this._config=t}willUpdate(){this.hass&&this._resolvedFor!==this._config.device_id&&(this._resolvedFor=this._config.device_id,this._keys=void 0,this._resolveKeys(this._config.device_id))}async _resolveKeys(t){let e=Object.values(this.hass.entities).filter(a=>a.device_id===t).map(a=>a.entity_id),s=await this.hass.callWS({type:"config/entity_registry/get_entries",entity_ids:e}),i=Object.values(s).find(a=>a?.unique_id.endsWith("_feed")),n=i?i.unique_id.slice(0,-4):"",r={};for(let[a,l]of Object.entries(s))l?.unique_id.startsWith(n)&&(r[l.unique_id.slice(n.length)]=a);this._resolvedFor===t&&(this._keys=r)}_t(t,e){return _(this.hass.language,t,e)}_state(t){let e=this._keys?.[t];return e?this.hass.states[e]:void 0}_call(t,e,s,i={}){this.hass.callService(t,e,{entity_id:this._keys[s],...i})}_moreInfo(t){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:this._keys[t]},bubbles:!0,composed:!0}))}render(){if(!this.hass||!this._config)return c;let t=this.hass.devices[this._config.device_id];if(!t)return d`<ha-card><div class="content">${this._t("not_found")}</div></ha-card>`;let e={feed:()=>this._feed(),supplies:()=>this._supplies(),schedule:()=>this._schedule(),today:()=>this._today(),events:()=>this._events(),progress:()=>this._progress(),lid:()=>this._lid(),settings:()=>this._settings()};return d`<ha-card>
      <div class="header">
        <div class="avatar"><ha-icon icon=${this._config.icon||F}></ha-icon></div>
        <div class="heading">
          <div class="title">${this._config.title||(t.name_by_user??t.name)}</div>
          ${this._keys?this._status():c}
        </div>
      </div>
      ${this._keys?d`<div class="content">
            ${(this._config.sections?.length?this._config.sections:H).map(s=>e[s]())}
          </div>`:c}
    </ha-card>`}_status(){let t=this._state("battery_charging")?.state==="on";return d`<div class="status">
      ${yt.filter(e=>this._state(e)).map(e=>{let s=this._state(e),i=this.hass.formatEntityState(s),n=bt.has(e);return d`<button
          class="chip ${n?"icon":""} ${e==="online"&&s.state!=="on"?"alert":""}"
          title="${s.attributes.friendly_name}: ${i}"
          aria-label="${s.attributes.friendly_name}: ${i}"
          @click=${()=>this._moreInfo(e)}
        >
          <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
          ${n?c:i}
          ${e==="battery_level"&&t?d`<ha-icon icon="mdi:flash"></ha-icon>`:c}
        </button>`})}
      ${this._state("low_food")?.state==="on"?d`<button class="chip alert" @click=${()=>this._moreInfo("low_food")}>
            <ha-icon icon="mdi:bowl-outline"></ha-icon>
            ${this._t("low_food")}
          </button>`:c}
    </div>`}_row(t,e,s){let i=this._state(t);return i?d`<div class="row">
      <button class="name" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${i}></ha-state-icon>
        ${e}
      </button>
      ${s}
    </div>`:c}_supplies(){let t=this._state("set_food_remaining"),e=this._state("desiccant_expiry");if(!t&&!e)return c;let s=Number(e?.state);return d`<div class="supplies">
      ${t?this._tile("set_food_remaining",this._t("food"),Number(t.state)<20,d`<input
              type="range"
              class="level"
              min="0"
              max="100"
              aria-label=${this._t("food_level")}
              .value=${t.state}
              style="--level: ${Number(t.state)}%"
              @change=${i=>this._call("number","set_value","set_food_remaining",{value:i.target.value})}
            />`):c}
      ${e?this._tile("desiccant_expiry",this._t("desiccant"),s<=7,d`<div class="bar" style="--level: ${Math.min(100,s/30*100)}%"></div>
              <button class="link" @click=${()=>this._call("button","press","reset_desiccant")}>${this._t("reset")}</button>`):c}
    </div>`}_tile(t,e,s,i){let n=this._state(t);return d`<div class="tile ${s?"low":""}">
      <button class="tile-head" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${n}></ha-state-icon>
        <span class="tile-label">${e}</span>
        <span class="tile-value">${this.hass.formatEntityState(n)}</span>
      </button>
      <div class="tile-body">${i}</div>
    </div>`}_feed(){let t=this._state("manual_feed_portions");if(!t)return c;let e=Number(t.state),{min:s=1,max:i=9}=t.attributes,n=r=>this._call("number","set_value","manual_feed_portions",{value:r});return d`<div class="feed">
      <div class="stepper" role="group" aria-label=${this._t("portions_group")}>
        <button aria-label=${this._t("fewer_portions")} ?disabled=${e<=s} @click=${()=>n(e-1)}>
          <ha-icon icon="mdi:minus"></ha-icon>
        </button>
        <button class="count" @click=${()=>this._moreInfo("manual_feed_portions")}>
          <span class="count-value">${t.state}</span>
          ${this._t(e===1?"portion":"portions")}
        </button>
        <button aria-label=${this._t("more_portions")} ?disabled=${e>=i} @click=${()=>n(e+1)}>
          <ha-icon icon="mdi:plus"></ha-icon>
        </button>
      </div>
      <button class="feed-button ${this._confirming?"confirming":""}" @click=${this._pressFeed}>
        <ha-icon icon="mdi:food"></ha-icon>
        ${this._t(this._confirming?"tap_to_confirm":"feed")}
      </button>
    </div>`}_pressFeed(){if(clearTimeout(this._confirmTimer),this._config.confirm_feed&&!this._confirming){this._confirming=!0,this._confirmTimer=window.setTimeout(()=>this._confirming=!1,3e3);return}this._confirming=!1,this._call("button","press","feed")}_slots(){return Object.keys(this._keys).map(t=>/^schedule_(\d+)_time$/.exec(t)?.[1]).filter(t=>t!==void 0).sort((t,e)=>Number(t)-Number(e))}_activeMeals(){return this._slots().filter(t=>this._state(`schedule_${t}_enabled`)?.state==="on").map(t=>({time:this._state(`schedule_${t}_time`)?.state??"",portions:Number(this._state(`schedule_${t}_portions`)?.state)||0,days:this._state(`schedule_${t}_enabled`)?.attributes.days}))}_schedule(){let t=this._slots();if(!t.length)return c;let e=this._activeMeals(),s=tt(e,this.hass.language),i=()=>this._scheduleOpen=!this._scheduleOpen;return d`<div class="row schedule">
        <button class="name" @click=${i}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          <span>${this._t("schedule")} <span class="muted">· ${this._t("active",{count:e.length})}</span></span>
        </button>
        ${s?d`<span class="pill">${s.time} · ${s.when}</span>`:c}
        <button class="action" aria-expanded=${String(!!this._scheduleOpen)} @click=${i}>
          ${this._t(this._scheduleOpen?"done":"edit")}
        </button>
      </div>
      ${this._scheduleOpen?this._meals(t):c}`}_meals(t){return d`<div class="meals">
      ${t.map(e=>{let s=this._state(`schedule_${e}_time`),i=this._state(`schedule_${e}_enabled`),n=this._state(`schedule_${e}_portions`),r=i?.attributes.days;return d`<div class="row meal ${i?.state==="on"?"":"off"}">
          <ha-switch
            .checked=${i?.state==="on"}
            @change=${()=>this._call("switch","toggle",`schedule_${e}_enabled`)}
          ></ha-switch>
          <input
            type="time"
            .value=${s?.state.includes(":")?s.state.slice(0,5):""}
            @change=${a=>this._call("time","set_value",`schedule_${e}_time`,{time:`${a.target.value}:00`})}
          />
          <span class="days">${r?.map(a=>Pt(a,this.hass.language)).join(" ")}</span>
          ${n?this._numberInput(`schedule_${e}_portions`,n):c}
        </div>`})}
    </div>`}_today(){let t=xt.filter(e=>this._state(e));return t.length?d`<h3>${this._t("today")}</h3>
      <div class="stats">
        ${t.map(e=>d`<button class="stat" @click=${()=>this._moreInfo(e)}>
            <ha-state-icon .hass=${this.hass} .stateObj=${this._state(e)}></ha-state-icon>
            <span class="stat-text">
              <span class="stat-value">${this._statValue(this._state(e))}</span>
              <span class="stat-label">${this._statLabel(e)}</span>
            </span>
          </button>`)}
      </div>`:c}_events(){let t=this._state("today_events")?.attributes.events??[];return d`<h3>${this._t("events")}</h3>
      ${t.length?d`<ol class="timeline">
            ${t.slice(0,5).map(e=>{let{icon:s,kind:i}=wt[e.event??""]??St;return d`<li class="event">
                <span class="time">${e.createTime?.split(" ").pop()}</span>
                <span class="dot ${i}"><ha-icon icon=${s}></ha-icon></span>
                <span>${e.eventDesc}</span>
              </li>`})}
          </ol>`:d`<div class="empty">${this._t("nothing_yet")}</div>`}`}_statLabel(t){let e=t.startsWith("left_")?"left":t.startsWith("right_")?"right":void 0,s=e?this._config.bowls?.[e]||this._t(e):"";return this._t(`stat.${t}`,{bowl:s})}_statValue(t){let e=new Date(t.state);return t.attributes.device_class!=="timestamp"||isNaN(e.getTime())?this.hass.formatEntityState(t):It(e,this.hass.language)}_progress(){let t=this._state("today_portions");if(!t){let[p,h]=this._t("enable_sensor").split("{sensor}");return d`<h3>${this._t("daily_progress")}</h3>
        <p class="note">
          ${p}<b>Today's Dispensed Portions</b>${h}
          <button class="link" @click=${this._openDevice}>${this._t("open_device")}</button>
        </p>`}let e=this._activeMeals(),s=Mt(e,new Date),i=Number(t.state)||0,n=s.reduce((p,h)=>p+h.portions,0),r=Dt(s,i),a=this._state("today_food_dispensed"),l=Number(this._state("grams_per_portion")?.state),u=tt(e,this.hass.language);return d`<h3>${this._t("daily_progress")}</h3>
      <div class="progress">
        <div class="segments" style="grid-template-columns: ${s.map(p=>`${p.portions}fr`).join(" ")||"1fr"}">
          ${s.length?s.map((p,h)=>d`<div class="segment" title="${p.time.slice(0,5)} · ${p.portions} ${this._t(p.portions===1?"portion":"portions")}">
                  <span style="width: ${r[h]}%"></span>
                </div>`):d`<div class="segment"><span style="width: ${i?100:0}%"></span></div>`}
        </div>
        <div class="kpis">
          <button class="kpi" @click=${()=>this._moreInfo("today_portions")}>
            <span class="kpi-value">${i}${n?d`<small>/${n}</small>`:c}</span>
            <span class="kpi-label">${this._t("kpi_portions")}</span>
          </button>
          ${a&&l?d`<button class="kpi" @click=${()=>this._moreInfo("today_food_dispensed")}>
                <span class="kpi-value">
                  ${Math.round(Number(a.state))}${n?d`<small>/${Math.round(n*l)}</small>`:c}
                  <small>g</small>
                </span>
                <span class="kpi-label">${this._t("kpi_grams")}</span>
              </button>`:c}
          <button class="kpi" @click=${()=>this._scheduleOpen=!0}>
            <span class="kpi-value">${u?.time??"\u2013"}</span>
            <span class="kpi-label">${u?this._t("next_meal",{when:u.when}):this._t("no_meals")}</span>
          </button>
        </div>
      </div>`}_openDevice(){history.pushState(null,"",`/config/devices/device/${this._config.device_id}`),window.dispatchEvent(new CustomEvent("location-changed"))}_lid(){if(!this._keys.open_lid)return c;let t=this._state("lid");return this._row(t?"lid":"open_lid",this._t("lid"),d`${t?d`<span class="value">${this.hass.formatEntityState(t)}</span>`:c}
        <button class="action" @click=${()=>this._call("button","press","open_lid")}>${this._t("open")}</button>
        <button class="action" @click=${()=>this._call("button","press","close_lid")}>${this._t("close")}</button>`)}_settings(){let t=Et.filter(e=>this._state(e));return t.length?d`<h3>${this._t("settings")}</h3>
      ${t.map(e=>this._row(e,this._t(`setting.${e}`),this._control(e,this._state(e))))}`:c}_control(t,e){switch(e.entity_id.split(".")[0]){case"switch":return d`<ha-switch
          .checked=${e.state==="on"}
          @change=${()=>this._call("switch","toggle",t)}
        ></ha-switch>`;case"select":return d`<select
          @change=${s=>this._call("select","select_option",t,{option:s.target.value})}
        >
          ${(e.attributes.options??[]).map(s=>d`<option .value=${s} ?selected=${s===e.state}>${s}</option>`)}
        </select>`;case"number":return d`${this._numberInput(t,e)}
          ${e.attributes.unit_of_measurement?d`<span class="unit">${e.attributes.unit_of_measurement}</span>`:c}`;default:return d`<span class="value">${this.hass.formatEntityState(e)}</span>`}}_numberInput(t,e){let{min:s,max:i,step:n}=e.attributes;return d`<input
      type="number"
      .value=${e.state}
      min=${s}
      max=${i}
      step=${n}
      @change=${r=>this._call("number","set_value",t,{value:r.target.value})}
    />`}static styles=U(Tt)};customElements.define("hgsmart-feeder-card",et);(window.customCards??=[]).push({type:"hgsmart-feeder-card",name:"HGSmart Pet Feeder",description:_(void 0,"card_description"),preview:!0});
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
